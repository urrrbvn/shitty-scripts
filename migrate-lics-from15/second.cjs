require('dotenv').config();
const fs = require('fs');
const axios = require('axios');
const Papa = require('papaparse');

const {
  API_URL,
  AUTH_TOKEN,
  CSV_PATH,
  MODE,
  GET_LICENCES_URL = '/licences'
} = process.env;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Authorization': `Bearer ${AUTH_TOKEN}`,
    'Content-Type': 'application/json'
  }
});

// Надежная нормализация названий
function normalizeName(name) {
  if (!name) return '';
  return name
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[«»“”„"'\\]/g, '')
    .replace(/\s+/g, ' ')
    .normalize('NFC');
}

function parseDateToUnix(dateStr) {
  const [day, month, year] = dateStr.split('.');
  return Math.floor(Date.UTC(year, month - 1, day, 23, 59, 59) / 1000);
}

// --- НОВАЯ ФУНКЦИЯ: Загрузка всех существующих HWID ---
async function fetchAllExistingHwids() {
  console.log('Запрашиваем существующие лицензии для сбора HWID...');
  const existingHwids = new Set();

  try {
    // Делаем один единственный запрос к ручке листинга
    const response = await api.get(GET_LICENCES_URL);

    // Извлекаем массив лицензий (адаптируйте под ваш формат ответа, если нужно)
    let licences = response.data.licences || response.data.data || response.data;

    if (!Array.isArray(licences)) {
      console.error('Не удалось распознать массив лицензий в ответе API. Проверьте формат ответа.');
      throw new Error('Неверный формат ответа API');
    }

    // Проходимся по всем лицензиям и собираем HWID
    for (const lic of licences) {
      if (lic.hwids && Array.isArray(lic.hwids)) {
        for (const hw of lic.hwids) {
          if (hw.hwid) {
            // Приводим к верхнему регистру и тримим для надежного сравнения
            existingHwids.add(hw.hwid.trim().toUpperCase());
          }
        }
      }
    }

    console.log(`Всего получено лицензий: ${licences.length}. Найдено уникальных HWID в базе: ${existingHwids.size}\n`);
    return existingHwids;

  } catch (error) {
    console.error('Ошибка при получении списка лицензий:', error.response?.data || error.message);
    throw error;
  }
}

async function getOrganizationsMap() {
  try {
    console.log('Запрашиваем список организаций с сервера...');
    // Замените /organisations на ваш реальный путь получения списка, если он отличается
    const response = await api.get('/organisation/list');

    const orgs = response.data;

    if (!Array.isArray(orgs)) {
      throw new Error('Неверный формат ответа при получении списка организаций');
    }

    const orgMap = new Map();
    orgs.forEach(org => {
      // Приводим к нижнему регистру и убираем лишние пробелы для более точного сравнения
      const normalizedName = normalizeName(org.name);
      orgMap.set(normalizedName, org.organisation_uuid);
    });

    console.log(`Найдено организаций на сервере: ${orgMap.size}`);
    return orgMap;
  } catch (error) {
    console.error('Ошибка при получении списка организаций:', error.response?.data || error.message);
    throw error;
  }
}

// --- НОВАЯ ФУНКЦИЯ: Режим проверки HWID ---
async function checkHwidsMode(csvData) {
  const existingHwids = await fetchAllExistingHwids();

  let csvTotalHwids = 0;
  let existingInDbCount = 0;
  let missingInDbCount = 0;

  let licensesToCreate = 0;
  let licensesFullyExisting = 0;

  console.log('--- Анализ CSV файла ---');

  for (const row of csvData) {
    const licenseNumber = row['№'];
    const orgName = row['Организация'] || 'Без организации';
    const hwidsStr = row['HWID'] || '';

    // Парсим HWID из CSV
    const csvHwids = hwidsStr.split('|').map(h => h.trim().toUpperCase()).filter(h => h.length > 0);

    if (csvHwids.length === 0) continue;

    csvTotalHwids += csvHwids.length;

    let allExist = true;
    const missingForThisRow = [];

    for (const hwid of csvHwids) {
      if (existingHwids.has(hwid)) {
        existingInDbCount++;
      } else {
        missingInDbCount++;
        missingForThisRow.push(hwid);
        allExist = false;
      }
    }

    // Очищаем название организации от кавычек для красивого вывода
    const cleanOrgName = orgName.replace(/^"|"$/g, '').trim();

    if (!allExist) {
      console.log(`[Строка ${licenseNumber}] НАДО ДОБАВИТЬ -> Организация: "${cleanOrgName}" | Отсутствуют HWID: ${missingForThisRow.join(', ')}`);
      licensesToCreate++;
    }
  }

  console.log('\n--- Итоги проверки HWID ---');
  console.log(`Всего HWID в CSV: ${csvTotalHwids}`);
  console.log(`Уже есть в базе: ${existingInDbCount}`);
  console.log(`Отсутствует в базе: ${missingInDbCount}`);
  console.log(`---------------------------------`);
  console.log(`Строк (лицензий) в CSV, где ВСЕ HWID уже есть: ${licensesFullyExisting} (можно пропустить)`);
  console.log(`Строк (лицензий) в CSV, которые нужно добавить: ${licensesToCreate}`);
}

// --- ОБНОВЛЕННАЯ ФУНКЦИЯ: Создание лицензий с предварительной фильтрацией ---
async function createLicencesMode(csvData, isDryRun) {
  console.log(`\nРежим: ${isDryRun ? 'DRY RUN (Без создания)' : 'CREATE (Реальное создание)'}`);
  console.log('Подготовка данных: запрашиваем организации и существующие HWID...');

  // 1. Получаем словари организаций и существующих HWID параллельно
  let orgMap, existingHwids;
  try {
    [orgMap, existingHwids] = await Promise.all([
      getOrganizationsMap(),
      fetchAllExistingHwids()
    ]);
  } catch (error) {
    console.error('Не удалось получить базовые данные с сервера. Прерывание.');
    return;
  }

  const licencesToCreate = [];
  let skippedCount = 0;

  // 2. ЭТАП: Фильтрация и подготовка.payloadов
  console.log('\n--- Фильтрация CSV ---');
  for (const row of csvData) {
    const licenseNumber = row['№'];
    const orgName = row['Организация'] || '';
    const hwidsStr = row['HWID'] || '';
    const expirationDateStr = row['Дата окончания'];
    const description = row['Комментарий'] || 'Импортировано из CSV';

    const cleanOrgName = normalizeName(orgName);
    const orgUUID = orgMap.get(cleanOrgName);

    if (!orgUUID) {
      console.error(`[Строка ${licenseNumber}] Ошибка фильтрации: Организация "${orgName}" не найдена. Пропуск.`);
      continue;
    }

    const hwids = (hwidsStr.match(/[A-Za-z0-9]+/g) || [])
      .map(h => h.toUpperCase())
      .filter(h => h.length > 0);
    if (hwids.length === 0) {
      console.error(`[Строка ${licenseNumber}] Ошибка фильтрации: Не найдено ни одного HWID. Пропуск.`);
      continue;
    }

    // Проверяем, есть ли ВСЕ hwid из строки уже в базе
    const allExist = hwids.every(h => existingHwids.has(h.toUpperCase()));

    if (allExist) {
      console.log(`[Строка ${licenseNumber}] Пропуск: Все HWID уже существуют в базе (${orgName.replace(/"/g, '')})`);
      skippedCount++;
      continue;
    }

    // Если мы здесь, значит хотя бы одного HWID не хватает -> собираем payload
    const hwidsPayload = hwids.map(hwid => ({
      host_name: hwid,
      cores_count: 2,
      host_count: 1,
      hwid: hwid,
      spectator: false
    }));

    let expirationDateUnix;
    try {
      expirationDateUnix = parseDateToUnix(expirationDateStr);
    } catch (e) {
      console.error(`[Строка ${licenseNumber}] Ошибка фильтрации: Неверный формат даты ${expirationDateStr}. Пропуск.`);
      continue;
    }

    licencesToCreate.push({
      licenseNumber,
      orgName: orgName.replace(/"/g, '').trim(), // Чистое имя для логов
      hwidsString: hwids.join(', '),             // Строка хвидов для логов
      requestBody: {
        licence_name: `Лицензия ${licenseNumber}`,
        hwids: hwidsPayload,
        expiration_date: expirationDateUnix,
        organisation_uuid: orgUUID,
        description: description,
        description_type: 0
      }
    });
  }

  console.log(`\nОтфильтровано. Будет обработано: ${licencesToCreate.length}. Пропущено (уже есть): ${skippedCount}.\n`);

  if (licencesToCreate.length === 0) {
    console.log('Нет лицензий для создания. Завершение работы.');
    return;
  }

  // 3. ЭТАП: Создание лицензий (или симуляция)
  console.log(`--- ${isDryRun ? 'DRY RUN (Симуляция)' : 'Создание лицензий'} ---`);
  let successCount = 0;
  let errorCount = 0;

  for (const item of licencesToCreate) {
    if (isDryRun) {
      console.log(`[Строка ${item.licenseNumber}] DRY RUN: Подготовлен запрос | Организация: "${item.orgName}" | HWIDs: ${item.hwidsString}`);
      successCount++;
      continue;
    }

    try {
      // Замените '/licences' на ваш реальный путь, если нужно
      await api.post('/licence/gorizont/create', item.requestBody);
      console.log(`[Строка ${item.licenseNumber}] Успешно создана | Организация: "${item.orgName}" | HWIDs: ${item.hwidsString}`);
      successCount++;
      // Небольшая пауза, чтобы не перегружать сервер
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      // Извлекаем сообщение об ошибке
      const errMsg = error.response?.data?.message || error.response?.data?.error || error.message;
      // Формат вывода ошибки по требованию: "организация - хвиды - ошибка"
      console.error(`ОШИБКА: ${item.orgName} - ${item.hwidsString} - ${errMsg}`);
      errorCount++;
    }
  }

  console.log('\n--- Итоги создания ---');
  console.log(`Успешно: ${successCount}`);
  console.log(`Ошибок: ${errorCount}`);
}

async function main() {
  if (!fs.existsSync(CSV_PATH)) {
    console.error(`Файл не найден: ${CSV_PATH}`); process.exit(1);
  }

  const csvContent = fs.readFileSync(CSV_PATH, 'utf-8');
  const parsedData = Papa.parse(csvContent, {
    header: true, delimiter: ';', skipEmptyLines: true
  }).data;

  console.log(`Текущий режим: ${MODE}\n`);

  switch (MODE) {
    case 'check_hwids':
      await checkHwidsMode(parsedData);
      break;
    case 'dry_run':
      await createLicencesMode(parsedData, true);
      break;
    case 'create':
      await createLicencesMode(parsedData, false);
      break;
    default:
      console.error('Неизвестный режим. Укажите MODE=check_hwids, dry_run или create в .env');
  }
}

main().catch(err => console.error('Критическая ошибка:', err));
