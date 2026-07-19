require('dotenv').config();
const fs = require('fs');
const csv = require('csv-parser');
const axios = require('axios');

// Загружаем конфигурацию из .env
const CONFIG = {
  apiBaseUrl: process.env.API_BASE_URL,
  apiToken: process.env.API_TOKEN,
  dryRun: process.env.DRY_RUN === 'true',
  csvPath: process.env.CSV_PATH || './licences.csv',
  csvDateFormat: process.env.CSV_DATE_FORMAT || 'DD.MM.YYYY',
  sqlOutput: process.env.SQL_OUTPUT || './update_dates.sql',
  reportOutput: process.env.REPORT_OUTPUT || './update_report.json'
};

// Валидация конфигурации
function validateConfig() {
  const errors = [];

  if (!CONFIG.apiBaseUrl) errors.push('API_BASE_URL is required');
  if (!CONFIG.apiToken) errors.push('API_TOKEN is required');
  if (!fs.existsSync(CONFIG.csvPath)) errors.push(`CSV file not found: ${CONFIG.csvPath}`);

  if (errors.length > 0) {
    console.error('❌ Configuration errors:');
    errors.forEach(err => console.error(`   - ${err}`));
    process.exit(1);
  }

  console.log('✅ Configuration validated');
  console.log(`   Mode: ${CONFIG.dryRun ? 'DRY RUN (generate SQL only)' : 'LIVE (will execute SQL)'}`);
  console.log(`   API URL: ${CONFIG.apiBaseUrl}`);
  console.log(`   CSV file: ${CONFIG.csvPath}\n`);
}

// Парсинг CSV
async function parseCSV(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    let rowCount = 0;

    fs.createReadStream(filePath)
      .pipe(csv({
        separator: ';',
        mapHeaders: ({ header }) => header.trim()
      }))
      .on('data', (data) => {
        // Очищаем ключи и значения от кавычек и пробелов
        const cleanRow = {};
        for (const [key, value] of Object.entries(data)) {
          cleanRow[key.trim()] = value.trim().replace(/^"(.*)"$/, '$1');
        }
        results.push(cleanRow);
        rowCount++;
      })
      .on('end', () => {
        console.log(`📄 Parsed ${rowCount} rows from CSV`);
        resolve(results);
      })
      .on('error', reject);
  });
}

// Парсинг даты в Unix timestamp
function parseDateToTimestamp(dateStr, format) {
  try {
    let day, month, year;

    if (format === 'DD.MM.YYYY') {
      [day, month, year] = dateStr.split('.');
    } else if (format === 'YYYY-MM-DD') {
      [year, month, day] = dateStr.split('-');
    } else {
      throw new Error(`Unsupported date format: ${format}`);
    }

    const date = new Date(year, month - 1, day);

    if (isNaN(date.getTime())) {
      throw new Error(`Invalid date: ${dateStr}`);
    }

    // Устанавливаем начало дня в UTC
    return Math.floor(Date.UTC(year, month - 1, day) / 1000);
  } catch (error) {
    console.error(`Error parsing date "${dateStr}":`, error.message);
    return null;
  }
}

// Создание API клиента
function createApiClient() {
  return axios.create({
    baseURL: CONFIG.apiBaseUrl,
    headers: {
      'Authorization': `Bearer ${CONFIG.apiToken}`,
      'Content-Type': 'application/json'
    },
    timeout: 30000
  });
}

// Получение всех лицензий через API
async function fetchAllLicences(api) {
  try {
    console.log('🔍 Fetching all licences from API...');
    const response = await api.get('/licence/gorizont/list');

    // Адаптируйте под ваш реальный ответ API
    const licences = response.data;

    if (!Array.isArray(licences)) {
      console.log('Response structure:', JSON.stringify(response.data).substring(0, 200));
      throw new Error('Unexpected API response format. Expected array of licences.');
    }

    console.log(`✅ Fetched ${licences.length} licences`);
    return licences;
  } catch (error) {
    if (error.response) {
      console.error(`❌ API error: ${error.response.status} - ${error.response.statusText}`);
      console.error('Response:', error.response.data);
    } else {
      console.error('❌ Network error:', error.message);
    }
    throw error;
  }
}

// Матчинг CSV данных с лицензиями
function matchLicences(csvData, licences) {
  const updates = [];
  const errors = [];
  const stats = {
    total: csvData.length,
    matched: 0,
    notFound: 0,
    invalidDates: 0,
    duplicateHWIDs: new Set()
  };

  for (const row of csvData) {
    const hwid = row['HWID'];
    const activationDateStr = row['Дата генерации'];
    const name = row['Фамилия'];

    // Валидация данных
    if (!hwid) {
      errors.push({ row, error: 'Missing HWID' });
      continue;
    }

    if (!activationDateStr) {
      errors.push({ row, error: 'Missing activation date' });
      continue;
    }

    const activationTimestamp = parseDateToTimestamp(activationDateStr, CONFIG.csvDateFormat);
    if (!activationTimestamp) {
      errors.push({ row, error: `Invalid date format: ${activationDateStr}` });
      stats.invalidDates++;
      continue;
    }

    // Ищем лицензию по HWID
    const matchingLicences = licences.filter(licence =>
      licence.hwids && licence.hwids.some(h => h.hwid === hwid)
    );

    if (matchingLicences.length === 0) {
      errors.push({
        row,
        error: `No licence found for HWID: ${hwid}`
      });
      stats.notFound++;
      continue;
    }

    if (matchingLicences.length > 1) {
      stats.duplicateHWIDs.add(hwid);
      console.warn(`⚠️  Multiple licences found for HWID ${hwid}, using first one`);
    }

    const licence = matchingLicences[0];

    updates.push({
      licence_uuid: licence.licence_uuid || licence.uuid,
      hwid: hwid,
      name: name,
      csv_activation_date: activationDateStr,
      new_activation_timestamp: activationTimestamp,
      current_activation_timestamp: licence.activation_date || licence.activationdate,
      organisation: row['Организация'] || '',
      comment: row['Комментарий'] || ''
    });

    stats.matched++;
  }

  return { updates, errors, stats };
}

// Генерация SQL скрипта
function generateSQLScript(updates) {
  let sql = `-- ============================================\n`;
  sql += `-- Licence Activation Date Update Script\n`;
  sql += `-- Generated: ${new Date().toISOString()}\n`;
  sql += `-- Total updates: ${updates.length}\n`;
  sql += `-- ============================================\n\n`;

  sql += `-- IMPORTANT: Review this script before execution!\n`;
  sql += `-- Make a backup of licence15s table first:\n`;
  sql += `-- CREATE TABLE licence15s_backup AS SELECT * FROM licence15s;\n\n`;

  sql += `BEGIN;\n\n`;

  // Группируем по UUID для избежания дубликатов
  const uniqueUpdates = new Map();
  for (const update of updates) {
    if (!uniqueUpdates.has(update.licence_uuid)) {
      uniqueUpdates.set(update.licence_uuid, update);
    }
  }

  for (const [uuid, data] of uniqueUpdates) {
    const date = new Date(data.new_activation_timestamp * 1000);
    const formattedDate = date.toISOString().split('T')[0];

    sql += `-- Licence: ${uuid}\n`;
    sql += `-- HWID: ${data.hwid}\n`;
    sql += `-- User: ${data.name}\n`;
    sql += `-- Organisation: ${data.organisation}\n`;
    sql += `-- New activation date: ${formattedDate} (from CSV)\n`;
    if (data.current_activation_timestamp) {
      const currentDate = new Date(data.current_activation_timestamp * 1000).toISOString().split('T')[0];
      sql += `-- Current activation date: ${currentDate}\n`;
    }
    if (data.comment) {
      sql += `-- Comment: ${data.comment}\n`;
    }
    sql += `UPDATE licence15s SET \n`;
    sql += `    activation_date = ${data.new_activation_timestamp},\n`;
    sql += `    changed_at = ${Math.floor(Date.now() / 1000)}\n`;
    sql += `WHERE uuid = '${uuid}';\n\n`;
  }

  sql += `COMMIT;\n\n`;

  sql += `-- Verification queries:\n`;
  sql += `-- Check updated licences:\n`;
  sql += `-- SELECT uuid, \n`;
  sql += `--        to_timestamp(activation_date) as activation_date,\n`;
  sql += `--        to_timestamp(changed_at) as last_changed\n`;
  sql += `-- FROM licence15s \n`;
  sql += `-- WHERE uuid IN (${Array.from(uniqueUpdates.keys()).map(u => `'${u}'`).join(', ')});\n`;

  return sql;
}

// Генерация отчета
function generateReport(updates, errors, stats) {
  const report = {
    generated_at: new Date().toISOString(),
    mode: CONFIG.dryRun ? 'DRY_RUN' : 'LIVE',
    statistics: {
      total_csv_records: stats.total,
      matched_licences: stats.matched,
      not_found: stats.notFound,
      invalid_dates: stats.invalidDates,
      duplicate_hwids: stats.duplicateHWIDs.size,
      errors: errors.length
    },
    duplicate_hwid_details: Array.from(stats.duplicateHWIDs),
    updates: updates.map(u => ({
      licence_uuid: u.licence_uuid,
      hwid: u.hwid,
      name: u.name,
      organisation: u.organisation,
      csv_activation_date: u.csv_activation_date,
      new_activation_timestamp: u.new_activation_timestamp,
      new_activation_date: new Date(u.new_activation_timestamp * 1000).toISOString().split('T')[0],
      current_activation_date: u.current_activation_timestamp ?
        new Date(u.current_activation_timestamp * 1000).toISOString().split('T')[0] :
        'unknown'
    })),
    errors: errors.map(e => ({
      row_data: e.row,
      error: e.error
    }))
  };

  return report;
}

// Сохранение файлов
function saveFiles(sql, report) {
  // Сохраняем SQL
  fs.writeFileSync(CONFIG.sqlOutput, sql, 'utf8');
  console.log(`📝 SQL script saved to: ${CONFIG.sqlOutput}`);

  // Сохраняем отчет
  fs.writeFileSync(CONFIG.reportOutput, JSON.stringify(report, null, 2), 'utf8');
  console.log(`📊 Report saved to: ${CONFIG.reportOutput}`);

  // Выводим инструкции
  console.log('\n📋 To execute the SQL script:');
  console.log(`   psql -h <host> -U <user> -d <database> -f ${CONFIG.sqlOutput}`);
  console.log('\n   Or with connection string:');
  console.log(`   psql "<connection_string>" -f ${CONFIG.sqlOutput}`);
}

// Главная функция
async function main() {
  try {
    console.log('🔄 Licence Activation Date Update Tool\n');
    console.log('='.repeat(50));

    // Валидация конфигурации
    validateConfig();

    // Парсим CSV
    const csvData = await parseCSV(CONFIG.csvPath);

    // Создаем API клиент
    const api = createApiClient();

    // Получаем лицензии
    let licences;
    try {
      licences = await fetchAllLicences(api);
    } catch (error) {
      console.error('\n❌ Failed to fetch licences. Check your API configuration.');
      console.error('Make sure API_BASE_URL and API_TOKEN in .env are correct.');
      console.error('You might need to adjust the endpoint path in fetchAllLicences function.\n');
      process.exit(1);
    }

    // Матчим данные
    console.log('\n🔗 Matching CSV data with licences...');
    const { updates, errors, stats } = matchLicences(csvData, licences);

    // Выводим статистику
    console.log('\n📈 Matching statistics:');
    console.log(`   Total CSV rows: ${stats.total}`);
    console.log(`   Matched: ${stats.matched}`);
    console.log(`   Not found: ${stats.notFound}`);
    console.log(`   Invalid dates: ${stats.invalidDates}`);
    console.log(`   Duplicate HWIDs: ${stats.duplicateHWIDs.size}`);
    console.log(`   Errors: ${errors.length}`);

    // Генерируем SQL
    console.log('\n🔨 Generating SQL script...');
    const sql = generateSQLScript(updates);

    // Генерируем отчет
    const report = generateReport(updates, errors, stats);

    // Сохраняем файлы
    saveFiles(sql, report);

    // Показываем пример обновлений
    if (updates.length > 0) {
      console.log('\n📋 Sample updates:');
      updates.slice(0, 5).forEach((u, i) => {
        console.log(`   ${i + 1}. ${u.name} - HWID: ${u.hwid}`);
        console.log(`      Date: ${u.csv_activation_date} -> ${new Date(u.new_activation_timestamp * 1000).toISOString().split('T')[0]}`);
      });
      if (updates.length > 5) {
        console.log(`   ... and ${updates.length - 5} more`);
      }
    }

    // Выводим ошибки
    if (errors.length > 0) {
      console.log('\n⚠️  Errors:');
      errors.slice(0, 10).forEach((e, i) => {
        console.log(`   ${i + 1}. ${e.error}`);
        if (e.row) {
          console.log(`      Row: ${JSON.stringify(e.row)}`);
        }
      });
      if (errors.length > 10) {
        console.log(`   ... and ${errors.length - 10} more errors`);
      }
    }

    if (!CONFIG.dryRun) {
      console.log('\n⚠️  LIVE MODE is not implemented for direct DB connection.');
      console.log('Please use the generated SQL file to update your database.');
    }

    console.log('\n✅ Done!');

  } catch (error) {
    console.error('\n❌ Fatal error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Запуск
main();
