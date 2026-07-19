require('dotenv').config();
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const Papa = require('papaparse');

const {
  API_URL,
  AUTH_TOKEN,
  CSV_PATH,
  MODE
} = process.env;

// Настройка HTTP клиента
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Authorization': `Bearer ${AUTH_TOKEN}`,
    'Content-Type': 'application/json'
  }
});

// Функция для конвертации даты из формата DD.MM.YYYY в Unix Timestamp (секунды)
function parseDateToUnix(dateStr) {
  const [day, month, year] = dateStr.split('.');
  // Используем UTC, чтобы избежать смещения часовых поясов
  return Math.floor(Date.UTC(year, month - 1, day, 23, 59, 59) / 1000);
}

// Получение списка организаций с сервера и создание мапы "Имя -> UUID"
async function getOrganizationsMap() {
  try {
    console.log('Запрашиваем список организаций с сервера...');
    // Замените /organisations на ваш реальный путь получения списка, если он отличается
    const response = await api.get('/organisation/list');

    const orgs = response.data.organisations || response.data.data || response.data;

    if (!Array.isArray(orgs)) {
      throw new Error('Неверный формат ответа при получении списка организаций');
    }

    const orgMap = new Map();
    orgs.forEach(org => {
      // Приводим к нижнему регистру и убираем лишние пробелы для более точного сравнения
      const normalizedName = org.name.trim().toLowerCase().replace(/\\|"/g, '');


      orgMap.set(normalizedName, org.organisation_uuid);
    });

    console.log(`Найдено организаций на сервере: ${orgMap.size}`);
    return orgMap;
  } catch (error) {
    console.error('Ошибка при получении списка организаций:', error.response?.data || error.message);
    throw error;
  }
}

async function fetchAllExistingHwids() {
  console.log('Запрашиваем существующие лицензии для сбора HWID...');
  const existingHwids = new Set();
  let offset = 0;
  const limit = 100; // Размер страницы. Настройте под ваш API
  let totalFetched = 0;

  try {
    while (true) {
      // Формируем URL с пагинацией. 
      // Если ваш API использует другие параметры (например, page=1&per_page=100), измените строку ниже
      const url = `/licence/gorizont`;
      const response = await api.get(url);

      // Адаптируйте извлечение массива лицензий под ваш формат ответа
      let licences = response.data.licences || response.data.data || response.data;

      if (!Array.isArray(licences)) {
        console.error('Не удалось распознать массив лицензий в ответе API. Проверьте формат ответа.');
        break;
      }

      if (licences.length === 0) {
        break; // Достигнут конец списка
      }

      for (const lic of licences) {
        // Проверяем, есть ли в лицензии массив hwids
        if (lic.hwids && Array.isArray(lic.hwids)) {
          for (const hw of lic.hwids) {
            if (hw.hwid) {
              // Приводим к верхнему регистру и тримим для надежного сравнения
              existingHwids.add(hw.hwid.trim().toUpperCase());
            }
          }
        }
      }

      totalFetched += licences.length;
      console.log(`Загружено лицензий: ${totalFetched}. Найдено уникальных HWID: ${existingHwids.size}...`);

      // Если пришло меньше элементов, чем лимит — это последняя страница
      if (licences.length < limit) {
        break;
      }

      offset += limit;

      // Небольшая пауза, чтобы не убить сервер
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    console.log(`Всего загружено лицензий: ${totalFetched}. Всего уникальных HWID в базе: ${existingHwids.size}\n`);
    return existingHwids;

  } catch (error) {
    console.error('Ошибка при получении списка лицензий:', error.response?.data || error.message);
    throw error;
  }
}

// --- НОВАЯ ФУНКЦИЯ: Режим проверки HWID ---
async function checkHwidsMode(csvData) {
  const existingHwids = await fetchAllExistingHwids();

  let csvTotalHwids = 0;
  let existingInDbCount = 0;
  let missingInDbCount = 0;

  let licensesToCreate = 0; // Счетчик строк (лицензий), которые нужно создать
  let licensesFullyExisting = 0; // Счетчик строк, где ВСЕ hwid уже есть в базе

  console.log('--- Анализ CSV файла ---');

  for (const row of csvData) {
    const licenseNumber = row['№'];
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

    if (allExist) {
      console.log(`[Строка ${licenseNumber}] Все HWID уже существуют в базе. Создание не требуется.`);
      licensesFullyExisting++;
    } else {
      console.log(`[Строка ${licenseNumber}] Нужно создать. Отсутствуют HWID: ${missingForThisRow.join(', ')}`);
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

// Основная функция
async function main() {
  if (!fs.existsSync(CSV_PATH)) {
    console.error(`Файл не найден: ${CSV_PATH}`);
    process.exit(1);
  }

  console.log(`Режим DRY_RUN: ${MODE === 'dry_run' ? 'ВКЛЮЧЕН' : 'ВЫКЛЮЧЕН'}`);

  const orgMap = await getOrganizationsMap();
  const csvContent = fs.readFileSync(CSV_PATH, 'utf-8');

  // Парсинг CSV. Разделитель точка с запятой, первая строка - заголовок
  const parsedData = Papa.parse(csvContent, {
    header: true,
    delimiter: ';',
    skipEmptyLines: true
  }).data;

  let successCount = 0;
  let errorCount = 0;

  for (const row of parsedData) {
    const licenseNumber = row['№'];
    const orgName = row['Организация'];
    const hwidsStr = row['HWID'];
    const expirationDateStr = row['Дата окончания'];
    const description = row['Комментарий'] || 'Импортировано из CSV';

    // Удаляем кавычки из названия организации, если они есть (CSV парсер может оставить)
    const cleanOrgName = orgName.trim().toLowerCase().replace(/\\|"/g, '');
    const orgUUID = orgMap.get(cleanOrgName);

    if (!orgUUID) {
      console.error(`[Строка ${licenseNumber}] Ошибка: Организация "${cleanOrgName}" не найдена на сервере. Пропуск.`);
      errorCount++;
      continue;
    }

    // Парсим HWID (разделитель |)
    const hwids = hwidsStr.split('|').map(h => h.trim()).filter(h => h.length > 0);

    if (hwids.length === 0) {
      console.error(`[Строка ${licenseNumber}] Ошибка: Не найдено ни одного HWID. Пропуск.`);
      errorCount++;
      continue;
    }

    // Формируем массив HWID для запроса
    // Согласно требованиям: "серверы, ядра" игнорируем, используем 1 и 2
    const hwidsPayload = hwids.map(hwid => ({
      host_name: hwid, // Берем сам HWID как имя хоста
      cores_count: 2,
      host_count: 1,
      hwid: hwid,
      spectator: false
    }));

    let expirationDateUnix;
    try {
      expirationDateUnix = parseDateToUnix(expirationDateStr);
    } catch (e) {
      console.error(`[Строка ${licenseNumber}] Ошибка парсинга даты: ${expirationDateStr}. Пропуск.`);
      errorCount++;
      continue;
    }

    // Формируем тело запроса
    const requestBody = {
      licence_name: `Лицензия ${licenseNumber}`,
      hwids: hwidsPayload,
      expiration_date: expirationDateUnix,
      organisation_uuid: orgUUID,
      description: description,
      description_type: 0 // 0 - Insecure (подставьте нужное значение, если отличается)
    };

    if (MODE === 'dry_run' || MODE === 'check_hwids') {
      console.log(`\n[Строка ${licenseNumber}] DRY RUN: Подготовлен запрос для "${cleanOrgName}" (UUID: ${orgUUID})`);
      console.log(`   HWIDs: ${hwids.join(', ')}`);
      console.log(`   Дата окончания: ${expirationDateStr} (Unix: ${expirationDateUnix})`);
      successCount++;
      continue;
    }

    // Реальный запрос к API
    try {
      // Замените /licences на ваш реальный путь создания лицензии
      const response = await api.post('/licence/gorizont/creat', requestBody);
      console.log(`[Строка ${licenseNumber}] Успешно создана лицензия для "${cleanOrgName}".`);
      successCount++;

      // Небольшая задержка, чтобы не перегружать сервер
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`[Строка ${licenseNumber}] Ошибка API при создании лицензии:`, error.response?.data || error.message);
      errorCount++;
    }
  }

  console.log('\n--- Итоги ---');
  console.log(`Успешно обработано: ${successCount}`);
  console.log(`Ошибок: ${errorCount}`);
}

main().catch(err => {
  console.error('Критическая ошибка выполнения скрипта:', err);
  process.exit(1);
});
