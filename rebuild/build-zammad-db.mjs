#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

const COPY_TABLES = {
  organisations: ['uuid', 'external_id', 'purchased_licence_count', 'licence_count_type', 'status', 'notation'],
  users: ['uuid', 'external_id', 'role', 'status'],
  licence15: [
    'uuid',
    'name',
    'request_date',
    'expiration_date',
    'activation_date',
    'licence_data',
    'signed_by_uuid',
    'organisation_uuid',
    'status',
    'expire_type',
    'changed_at',
  ],
  descriptions: ['uuid', 'message', 'timestamp', 'user_email', 'type', 'licence_uuid'],
  hwid: [
    'uuid',
    'host_name',
    'cores_count',
    'host_count',
    'hwid',
    'status',
    'spectator',
    'activated_at',
    'changed_at',
    'last',
    'licence_uuid',
  ],
  licence20: [
    'uuid',
    'name',
    'hwid',
    'request_date',
    'expiration_date',
    'activation_date',
    'activation_code',
    'signed_by_uuid',
    'organisation_uuid',
    'status',
  ],
  licence_vdis: [
    'uuid',
    'name',
    'hwids',
    'request_date',
    'expiration_date',
    'activation_date',
    'activation_code',
    'limit',
    'type',
    'signed_by_uuid',
    'version',
    'organisation_uuid',
    'status',
  ],
  licence15_histories: [
    'uuid',
    'licence_uuid',
    'name',
    'request_date',
    'expiration_date',
    'activation_date',
    'hw_ids',
    'description',
    'status',
    'expire_type',
    'licence_count',
    'signed_by_uuid',
    'organisation_uuid',
    'created_at',
  ],
};

const SIGNED_BY_TABLES = ['licence15', 'licence20', 'licence_vdis', 'licence15_histories'];
const ORG_REF_TABLES = ['licence15', 'licence20', 'licence_vdis', 'licence15_histories'];
const REQUIRED_DUMP_TABLES = Object.keys(COPY_TABLES);
const ORGANIZATION_LEGAL_FORM_MAP = new Map([
  ['ооо', 'limited_liability_company'],
  ['общество с ограниченной ответственностью', 'limited_liability_company'],
  ['ао', 'joint_stock_company'],
  ['акционерное общество', 'joint_stock_company'],
  ['оао', 'public_joint_stock_company'],
  ['открытое акционерное общество', 'public_joint_stock_company'],
  ['пао', 'public_joint_stock_company'],
  ['публичное акционерное общество', 'public_joint_stock_company'],
  ['зао', 'closed_joint_stock_company'],
  ['закрытое акционерное общество', 'closed_joint_stock_company'],
  ['ип', 'individual_entrepreneur'],
  ['индивидуальный предприниматель', 'individual_entrepreneur'],
  ['ано', 'autonomous_non_profit_organization'],
  ['автономная некоммерческая организация', 'autonomous_non_profit_organization'],
  ['нко', 'non_profit_organization'],
  ['некоммерческая организация', 'non_profit_organization'],
  ['фгбу', 'federal_state_budgetary_institution'],
  ['федеральное государственное бюджетное учреждение', 'federal_state_budgetary_institution'],
  ['фгау', 'federal_state_autonomous_institution'],
  ['федеральное государственное автономное учреждение', 'federal_state_autonomous_institution'],
  ['фгуп', 'federal_state_unitary_enterprise'],
  ['федеральное государственное унитарное предприятие', 'federal_state_unitary_enterprise'],
  ['гбу', 'state_budgetary_institution'],
  ['государственное бюджетное учреждение', 'state_budgetary_institution'],
  ['гау', 'state_autonomous_institution'],
  ['государственное автономное учреждение', 'state_autonomous_institution'],
  ['мбу', 'municipal_budgetary_institution'],
  ['муниципальное бюджетное учреждение', 'municipal_budgetary_institution'],
  ['муп', 'municipal_unitary_enterprise'],
  ['муниципальное унитарное предприятие', 'municipal_unitary_enterprise'],
  ['нп', 'non_profit_partnership'],
  ['некоммерческое партнерство', 'non_profit_partnership'],
  ['снт', 'gardening_non_profit_partnership'],
  ['тсж', 'homeowners_association'],
  ['llc', 'limited_liability_company'],
  ['jsc', 'joint_stock_company'],
  ['pjsc', 'public_joint_stock_company'],
  ['ojsc', 'public_joint_stock_company'],
  ['cjsc', 'closed_joint_stock_company'],
  ['ltd', 'limited_company'],
  ['inc', 'incorporated'],
  ['corp', 'corporation'],
]);

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  if (args.env) {
    loadEnvFile(args.env);
  }

  const dumpPath = args.dump || 'cleanup/prod-pruned.sql';
  const schemaPath = args.schema || 'migrations-new/20260626140436_init.up.sql';
  const outputPath = args.out || 'rebuild/prod-zammad.sql';
  const reportPath = args.report || 'rebuild/reports/zammad-migration-report.json';
  const csvReportPath = args['csv-report'] || process.env.CSV_REPORT_PATH || 'rebuild/reports/zammad-migration-report.csv';
  const pgRestoreBin = args['pg-restore'] || process.env.PG_RESTORE_BIN || 'pg_restore';
  const planOnly = Boolean(args['plan-only']);

  const config = readConfig();
  const schemaSql = readFileSync(schemaPath, 'utf8');
  const restoredDataSql = restoreDumpData(pgRestoreBin, dumpPath);
  const tables = parseCopyBlocks(restoredDataSql);

  requireTable(tables, 'organisations');
  requireTable(tables, 'users');

  const [zammadOrganizations, rawZammadUsers] = await Promise.all([
    fetchAllZammad('organizations', config),
    fetchAllZammad('users', config),
  ]);
  const zammadUsers = filterZammadUsersForMigration(rawZammadUsers);

  const report = createReport(dumpPath, schemaPath, config, zammadOrganizations, rawZammadUsers, zammadUsers);
  const organizationResult = buildOrganizations(tables.organisations.rows, zammadOrganizations, config, report);
  const userResult = buildUsers(tables.users.rows, zammadUsers, config, report);

  const outputTables = {
    organisations: organizationResult.rows,
    users: userResult.rows,
  };

  for (const tableName of Object.keys(COPY_TABLES)) {
    if (tableName === 'organisations' || tableName === 'users') {
      continue;
    }
    outputTables[tableName] = rewriteRows(tableName, tables[tableName]?.rows || [], userResult.uuidMap, config, report);
  }

  validateOrganizationReferences(outputTables, organizationResult.matchedUuidSet, report);

  report.totals.output = {};
  for (const [tableName, rows] of Object.entries(outputTables)) {
    report.totals.output[tableName] = rows.length;
  }

  writeJson(reportPath, report);
  writeCsvReport(csvReportPath, report);

  if (report.blockers.length > 0) {
    throw new Error(`Migration has ${report.blockers.length} blocker(s). See ${reportPath} and ${csvReportPath}.`);
  }

  if (!planOnly) {
    const outputSql = buildOutputSql(schemaSql, outputTables, report);
    writeFileSync(outputPath, outputSql);
  }

  console.log(planOnly ? `Plan written to ${reportPath}` : `SQL written to ${outputPath}`);
  console.log(`Report written to ${reportPath}`);
  console.log(`CSV report written to ${csvReportPath}`);
}

function printHelp() {
  console.log(`Usage:
  node rebuild/build-zammad-db.mjs --env .env

Options:
  --env <path>         Optional env file to load before reading process.env.
  --dump <path>        PostgreSQL custom dump or plain SQL dump. Default: cleanup/prod-pruned.sql
  --schema <path>      New schema SQL. Default: migrations-new/20260626140436_init.up.sql
  --out <path>         Generated SQL file. Default: rebuild/prod-zammad.sql
  --report <path>      JSON report file. Default: rebuild/reports/zammad-migration-report.json
  --csv-report <path>  CSV report file. Default: rebuild/reports/zammad-migration-report.csv
  --pg-restore <path>  pg_restore binary. Default: pg_restore
  --plan-only          Write only report, do not write output SQL.

Env:
  ORGANIZATION_RESOLVE_MAP_PATH  Manual old organisation UUID -> Zammad ID map.
                                 Default: rebuild/organization-resolve-map.json
`);
}

function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected argument: ${arg}`);
    }
    const key = arg.slice(2);
    if (key === 'help' || key === 'plan-only') {
      result[key] = true;
      continue;
    }
    const value = argv[i + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for --${key}`);
    }
    result[key] = value;
    i += 1;
  }
  return result;
}

function loadEnvFile(path) {
  const content = readFileSync(path, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function readConfig() {
  const required = ['ZAMMAD_BASE_URL', 'ZAMMAD_API_TOKEN', 'OLD_ADMIN_UUID', 'ZAMMAD_ADMIN_ID'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required env variable(s): ${missing.join(', ')}`);
  }
  const organizationResolveMapPath = process.env.ORGANIZATION_RESOLVE_MAP_PATH || 'rebuild/organization-resolve-map.json';

  return {
    zammadBaseUrl: process.env.ZAMMAD_BASE_URL,
    zammadToken: process.env.ZAMMAD_API_TOKEN,
    zammadAuthHeader: process.env.ZAMMAD_AUTH_HEADER || '',
    zammadPerPage: parsePositiveInt(process.env.ZAMMAD_PER_PAGE, 100),
    zammadMaxPages: parsePositiveInt(process.env.ZAMMAD_MAX_PAGES, 1000),
    oldAdminUuid: process.env.OLD_ADMIN_UUID,
    baseUserUuid: process.env.BASE_USER_UUID || process.env.OLD_ADMIN_UUID,
    zammadAdminId: String(process.env.ZAMMAD_ADMIN_ID),
    fallbackUserRole: process.env.BASE_USER_ROLE || '1',
    fallbackUserStatus: process.env.BASE_USER_STATUS || '1',
    userMatchMode: process.env.USER_MATCH_MODE || 'full_name',
    organizationMatchMode: process.env.ORGANIZATION_MATCH_MODE || 'exact',
    organizationResolveMapPath,
    organizationResolveMap: readOrganizationResolveMap(organizationResolveMapPath),
  };
}

function readOrganizationResolveMap(path) {
  if (!path) {
    return new Map();
  }

  const content = readFileSync(path, 'utf8');
  const parsed = JSON.parse(content);
  const result = new Map();

  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      const uuid = item.uuid || item.organisation_uuid || item.organization_uuid;
      const externalId = item.external_id || item.zammad_id || item.zammad_organization_id;
      if (!uuid || externalId == null) {
        throw new Error(`Invalid organization resolve map item in ${path}. Expected uuid and external_id/zammad_id.`);
      }
      result.set(String(uuid), String(externalId));
    }
    return result;
  }

  if (parsed && typeof parsed === 'object') {
    for (const [uuid, externalId] of Object.entries(parsed)) {
      if (externalId == null || externalId === '') {
        throw new Error(`Invalid organization resolve map value for ${uuid} in ${path}.`);
      }
      result.set(String(uuid), String(externalId));
    }
    return result;
  }

  throw new Error(`Invalid organization resolve map in ${path}. Expected object or array.`);
}

function parsePositiveInt(value, fallback) {
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function restoreDumpData(pgRestoreBin, dumpPath) {
  const fileHeader = readFileSync(dumpPath).subarray(0, 5).toString('utf8');
  if (fileHeader !== 'PGDMP') {
    return readFileSync(dumpPath, 'utf8');
  }

  const args = [
    '--data-only',
    '--no-owner',
    '--no-privileges',
    '--file',
    '-',
    ...REQUIRED_DUMP_TABLES.flatMap((tableName) => ['--table', tableName]),
    dumpPath,
  ];
  const result = spawnSync(pgRestoreBin, args, {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 1024,
  });

  if (result.error) {
    if (result.error.code === 'ENOENT') {
      throw new Error(`Cannot find ${pgRestoreBin}. Install PostgreSQL client tools or pass --pg-restore <path>.`);
    }
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${pgRestoreBin} failed: ${result.stderr || 'no stderr'}`);
  }
  return result.stdout;
}

function parseCopyBlocks(sql) {
  const tables = {};
  const lines = sql.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(/^COPY\s+(?:(?:"?public"?|\w+)\.)?"?([\w_]+)"?\s+\((.+)\)\s+FROM stdin;$/);
    if (!match) {
      continue;
    }

    const tableName = match[1];
    const columns = parseCopyColumns(match[2]);
    const rows = [];

    i += 1;
    while (i < lines.length && lines[i] !== '\\.') {
      const values = splitCopyLine(lines[i]);
      const row = {};
      columns.forEach((column, index) => {
        row[column] = values[index] ?? null;
      });
      rows.push(row);
      i += 1;
    }

    tables[tableName] = { columns, rows };
  }

  return tables;
}

function parseCopyColumns(rawColumns) {
  return rawColumns.split(',').map((column) => column.trim().replace(/^"|"$/g, ''));
}

function splitCopyLine(line) {
  const values = [];
  let current = '';

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '\t') {
      values.push(current === '\\N' ? null : current);
      current = '';
      continue;
    }
    if (char === '\\') {
      const next = line[i + 1];
      if (next === undefined) {
        current += char;
      } else if (next === 'N' && current === '') {
        current += '\\N';
        i += 1;
      } else {
        current += decodeCopyEscape(next);
        i += 1;
      }
      continue;
    }
    current += char;
  }

  values.push(current === '\\N' ? null : current);
  return values;
}

function decodeCopyEscape(char) {
  switch (char) {
    case 'b':
      return '\b';
    case 'f':
      return '\f';
    case 'n':
      return '\n';
    case 'r':
      return '\r';
    case 't':
      return '\t';
    case 'v':
      return '\v';
    default:
      return char;
  }
}

function requireTable(tables, tableName) {
  if (!tables[tableName]) {
    const availableTables = Object.keys(tables);
    const availableMessage = availableTables.length > 0 ? availableTables.join(', ') : 'none';
    throw new Error(
      `Dump does not contain COPY data for table "${tableName}". Available COPY tables: ${availableMessage}. ` +
        'If the dump is custom-format, make sure pg_restore selects tables by plain table name, not by public.<table>.',
    );
  }
}

async function fetchAllZammad(resource, config) {
  const items = [];

  for (let page = 1; page <= config.zammadMaxPages; page += 1) {
    const url = new URL(`${normalizedBaseUrl(config.zammadBaseUrl)}/api/v1/${resource}`);
    url.searchParams.set('page', String(page));
    url.searchParams.set('per_page', String(config.zammadPerPage));

    const pageItems = extractZammadArray(await fetchZammadJson(url, config), resource);
    items.push(...pageItems);

    if (pageItems.length < config.zammadPerPage) {
      break;
    }
  }

  return items;
}

function normalizedBaseUrl(baseUrl) {
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

async function fetchZammadJson(url, config) {
  if (typeof fetch !== 'function') {
    throw new Error('This script requires Node.js 18+ because it uses built-in fetch().');
  }

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: config.zammadAuthHeader || `Token token=${config.zammadToken}`,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Zammad API ${url.pathname} failed with ${response.status}: ${body}`);
  }

  return response.json();
}

function extractZammadArray(payload, resource) {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  if (Array.isArray(payload?.items)) {
    return payload.items;
  }
  throw new Error(`Unexpected Zammad ${resource} response shape.`);
}

function filterZammadUsersForMigration(users) {
  return users.filter((user) => hasZammadOrganization(user) && !hasZammadRole(user, 5));
}

function hasZammadOrganization(user) {
  if (user.organization_id != null && user.organization_id !== '') {
    return true;
  }
  if (Array.isArray(user.organization_ids) && user.organization_ids.length > 0) {
    return true;
  }
  if (Array.isArray(user.organizations) && user.organizations.length > 0) {
    return true;
  }
  return false;
}

function hasZammadRole(user, roleId) {
  const expected = String(roleId);
  if (Array.isArray(user.role_ids) && user.role_ids.some((id) => String(id) === expected)) {
    return true;
  }
  if (Array.isArray(user.roles) && user.roles.some((role) => String(role?.id ?? role) === expected)) {
    return true;
  }
  if (user.role_id != null && String(user.role_id) === expected) {
    return true;
  }
  return false;
}

function createReport(dumpPath, schemaPath, config, zammadOrganizations, rawZammadUsers, zammadUsers) {
  return {
    generated_at: new Date().toISOString(),
    source: {
      dump: dumpPath,
      schema: schemaPath,
    },
    config: {
      user_match_mode: config.userMatchMode,
      organization_match_mode: config.organizationMatchMode,
      organization_resolve_map_path: config.organizationResolveMapPath,
      organization_resolve_map_count: config.organizationResolveMap.size,
      old_admin_uuid: config.oldAdminUuid,
      base_user_uuid: config.baseUserUuid,
      zammad_admin_id: config.zammadAdminId,
    },
    totals: {
      zammad_organizations: zammadOrganizations.length,
      zammad_users: rawZammadUsers.length,
      zammad_users_used_for_matching: zammadUsers.length,
      zammad_users_ignored_for_matching: rawZammadUsers.length - zammadUsers.length,
    },
    blockers: [],
    warnings: [],
    organizations: {
      matched: [],
      manual_resolved: [],
      unmatched: [],
      duplicate_names: [],
    },
    users: {
      matched: [],
      fallback_to_admin: [],
      duplicate_keys: [],
    },
    references: {
      signed_by_rewrites: [],
      missing_organization_references: [],
    },
  };
}

function buildOrganizations(oldRows, zammadOrganizations, config, report) {
  const byName = new Map();
  const zammadOrganizationKeys = [];
  const zammadOrganizationsById = new Map();
  for (const organization of zammadOrganizations) {
    zammadOrganizationsById.set(String(organization.id), organization);
    const key = normalizeOrganizationName(organization.name);
    if (!key) {
      continue;
    }
    zammadOrganizationKeys.push({
      key,
      includeKey: key.toLowerCase(),
      organization,
    });
    if (!byName.has(key)) {
      byName.set(key, []);
    }
    byName.get(key).push(organization);
  }

  const rows = [];
  const matchedUuidSet = new Set();
  const usedExternalIds = new Map();

  for (const oldOrg of oldRows) {
    const manuallyResolvedExternalId = config.organizationResolveMap.get(oldOrg.uuid);
    if (manuallyResolvedExternalId) {
      const zammadOrganization = zammadOrganizationsById.get(manuallyResolvedExternalId);
      if (!zammadOrganization) {
        report.blockers.push({
          type: 'manual_organization_external_id_not_found_in_zammad',
          uuid: oldOrg.uuid,
          name: oldOrg.name,
          external_id: manuallyResolvedExternalId,
        });
        continue;
      }

      if (!addOrganizationOutputRow(oldOrg, manuallyResolvedExternalId, rows, matchedUuidSet, usedExternalIds, report)) {
        continue;
      }

      report.organizations.manual_resolved.push({
        uuid: oldOrg.uuid,
        name: oldOrg.name,
        external_id: manuallyResolvedExternalId,
        zammad_name: zammadOrganization.name,
      });
      continue;
    }

    const key = normalizeOrganizationName(oldOrg.name);
    const matches = findOrganizationMatches(key, byName, zammadOrganizationKeys, report.config.organization_match_mode);

    if (matches.length === 0) {
      report.organizations.unmatched.push({
        uuid: oldOrg.uuid,
        name: oldOrg.name,
      });
      report.blockers.push({
        type: 'organization_not_found_in_zammad',
        uuid: oldOrg.uuid,
        name: oldOrg.name,
      });
      continue;
    }

    if (matches.length > 1) {
      report.organizations.duplicate_names.push({
        uuid: oldOrg.uuid,
        name: oldOrg.name,
        zammad_ids: matches.map((item) => item.id),
      });
      report.blockers.push({
        type: 'organization_name_is_not_unique_in_zammad',
        uuid: oldOrg.uuid,
        name: oldOrg.name,
        zammad_ids: matches.map((item) => item.id),
      });
      continue;
    }

    const externalId = String(matches[0].id);
    if (!addOrganizationOutputRow(oldOrg, externalId, rows, matchedUuidSet, usedExternalIds, report)) {
      continue;
    }

    report.organizations.matched.push({
      uuid: oldOrg.uuid,
      name: oldOrg.name,
      external_id: externalId,
    });
  }

  report.totals.old_organizations = oldRows.length;
  report.totals.output_organizations = rows.length;

  return { rows, matchedUuidSet };
}

function addOrganizationOutputRow(oldOrg, externalId, rows, matchedUuidSet, usedExternalIds, report) {
  if (usedExternalIds.has(externalId)) {
    report.blockers.push({
      type: 'organization_external_id_reused',
      external_id: externalId,
      first_uuid: usedExternalIds.get(externalId),
      second_uuid: oldOrg.uuid,
    });
    return false;
  }

  usedExternalIds.set(externalId, oldOrg.uuid);
  matchedUuidSet.add(oldOrg.uuid);
  rows.push({
    uuid: oldOrg.uuid,
    external_id: externalId,
    purchased_licence_count: oldOrg.purchased_licence_count,
    licence_count_type: oldOrg.licence_count_type,
    status: oldOrg.status,
    notation: oldOrg.notation,
  });
  return true;
}

function normalizeOrganizationName(value) {
  if (value == null) {
    return '';
  }
  const withoutQuotes = String(value)
    .replace(/\\"/g, '"')
    .replace(/["'`«»„“”‘’]/g, ' ');
  return removeOrganizationLegalForms(withoutQuotes)
    .toLowerCase()
    .replace(/[.,;:()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function removeOrganizationLegalForms(value) {
  let result = ` ${value.toLowerCase()} `;
  const forms = [...ORGANIZATION_LEGAL_FORM_MAP.keys()].sort((a, b) => b.length - a.length);
  for (const form of forms) {
    const escapedForm = escapeRegExp(form).replace(/\s+/g, '\\s+');
    result = result.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapedForm}(?![\\p{L}\\p{N}])`, 'giu'), ' ');
  }
  return result;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findOrganizationMatches(key, exactIndex, includeIndex, mode) {
  if (mode === 'include') {
    const includeKey = key;
    if (!includeKey) {
      return [];
    }
    return includeIndex
      .filter((item) => item.includeKey.includes(includeKey) || includeKey.includes(item.includeKey))
      .map((item) => item.organization);
  }

  return exactIndex.get(key) || [];
}

function buildUsers(oldRows, zammadUsers, config, report) {
  const oldAdmin = oldRows.find((row) => row.uuid === config.oldAdminUuid);
  const byKey = new Map();

  for (const user of zammadUsers) {
    const key = zammadUserMatchKey(user, config.userMatchMode);
    if (!key) {
      continue;
    }
    if (!byKey.has(key)) {
      byKey.set(key, []);
    }
    byKey.get(key).push(user);
  }

  const rows = [];
  const uuidMap = new Map();
  const usedExternalIds = new Map();

  rows.push({
    uuid: config.baseUserUuid,
    external_id: config.zammadAdminId,
    role: oldAdmin?.role || config.fallbackUserRole,
    status: oldAdmin?.status || config.fallbackUserStatus,
  });
  uuidMap.set(config.oldAdminUuid, config.baseUserUuid);
  usedExternalIds.set(config.zammadAdminId, config.baseUserUuid);

  for (const oldUser of oldRows) {
    if (oldUser.uuid === config.oldAdminUuid) {
      report.users.matched.push({
        uuid: oldUser.uuid,
        output_uuid: config.baseUserUuid,
        match_key: 'admin',
        external_id: config.zammadAdminId,
      });
      continue;
    }

    const key = oldUserMatchKey(oldUser, config.userMatchMode);
    const matches = byKey.get(key) || [];

    if (!key || matches.length === 0) {
      addUserFallback(oldUser, key, config, uuidMap, report, 'user_not_found_in_zammad');
      continue;
    }

    if (matches.length > 1) {
      report.users.duplicate_keys.push({
        uuid: oldUser.uuid,
        match_key: key,
        zammad_ids: matches.map((item) => item.id),
      });
      addUserFallback(oldUser, key, config, uuidMap, report, 'user_match_is_not_unique_in_zammad');
      continue;
    }

    const externalId = String(matches[0].id);
    if (usedExternalIds.has(externalId)) {
      addUserFallback(oldUser, key, config, uuidMap, report, 'user_external_id_reused');
      continue;
    }

    rows.push({
      uuid: oldUser.uuid,
      external_id: externalId,
      role: oldUser.role,
      status: oldUser.status,
    });
    uuidMap.set(oldUser.uuid, oldUser.uuid);
    usedExternalIds.set(externalId, oldUser.uuid);
    report.users.matched.push({
      uuid: oldUser.uuid,
      output_uuid: oldUser.uuid,
      match_key: key,
      external_id: externalId,
    });
  }

  report.totals.old_users = oldRows.length;
  report.totals.output_users = rows.length;
  return { rows, uuidMap };
}

function addUserFallback(oldUser, key, config, uuidMap, report, reason) {
  uuidMap.set(oldUser.uuid, config.baseUserUuid);
  report.users.fallback_to_admin.push({
    uuid: oldUser.uuid,
    email: oldUser.email,
    name: oldUser.name,
    surname: oldUser.surname,
    match_key: key,
    reason,
    replacement_uuid: config.baseUserUuid,
  });
  report.warnings.push({
    type: 'user_reference_will_be_replaced_with_admin',
    uuid: oldUser.uuid,
    email: oldUser.email,
    reason,
  });
}

function oldUserMatchKey(user, mode) {
  switch (mode) {
    case 'email':
      return user.email || '';
    case 'name':
      return user.name || '';
    case 'login':
      return user.email || '';
    case 'full_name':
    default:
      return [user.name, user.surname].filter(Boolean).join(' ');
  }
}

function zammadUserMatchKey(user, mode) {
  switch (mode) {
    case 'email':
      return user.email || '';
    case 'name':
      return user.name || user.firstname || '';
    case 'login':
      return user.login || '';
    case 'full_name':
    default:
      return [user.firstname, user.lastname].filter(Boolean).join(' ') || user.name || '';
  }
}

function rewriteRows(tableName, rows, uuidMap, config, report) {
  if (!SIGNED_BY_TABLES.includes(tableName)) {
    return rows.map((row) => ({ ...row }));
  }

  return rows.map((row) => {
    const next = { ...row };
    const oldSignedByUuid = next.signed_by_uuid;
    if (oldSignedByUuid && !uuidMap.has(oldSignedByUuid)) {
      uuidMap.set(oldSignedByUuid, config.baseUserUuid);
      report.warnings.push({
        type: 'unknown_user_reference_will_be_replaced_with_admin',
        table: tableName,
        signed_by_uuid: oldSignedByUuid,
      });
    }

    if (oldSignedByUuid && uuidMap.get(oldSignedByUuid) !== oldSignedByUuid) {
      next.signed_by_uuid = uuidMap.get(oldSignedByUuid);
      report.references.signed_by_rewrites.push({
        table: tableName,
        row_uuid: row.uuid,
        old_signed_by_uuid: oldSignedByUuid,
        new_signed_by_uuid: next.signed_by_uuid,
      });
    }

    return next;
  });
}

function validateOrganizationReferences(outputTables, matchedUuidSet, report) {
  for (const tableName of ORG_REF_TABLES) {
    for (const row of outputTables[tableName] || []) {
      if (!row.organisation_uuid || matchedUuidSet.has(row.organisation_uuid)) {
        continue;
      }
      const problem = {
        table: tableName,
        row_uuid: row.uuid,
        organisation_uuid: row.organisation_uuid,
      };
      report.references.missing_organization_references.push(problem);
      report.blockers.push({
        type: 'row_references_unmatched_organization',
        ...problem,
      });
    }
  }
}

function buildOutputSql(schemaSql, tables, report) {
  const parts = [
    '-- Generated by build-zammad-db.mjs',
    `-- Generated at ${report.generated_at}`,
    '',
    schemaSql.trim(),
    '',
    'BEGIN;',
  ];

  for (const [tableName, columns] of Object.entries(COPY_TABLES)) {
    parts.push('');
    parts.push(buildCopyBlock(tableName, columns, tables[tableName] || []));
  }

  parts.push('');
  parts.push('COMMIT;');
  parts.push('');
  return parts.join('\n');
}

function buildCopyBlock(tableName, columns, rows) {
  const quotedColumns = columns.map((column) => `"${column}"`).join(', ');
  const lines = [`COPY "public"."${tableName}" (${quotedColumns}) FROM stdin;`];

  for (const row of rows) {
    lines.push(columns.map((column) => encodeCopyValue(row[column])).join('\t'));
  }

  lines.push('\\.');
  return lines.join('\n');
}

function encodeCopyValue(value) {
  if (value == null) {
    return '\\N';
  }
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\u0008/g, '\\b')
    .replace(/\f/g, '\\f')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/\v/g, '\\v');
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function writeCsvReport(path, report) {
  const columns = [
    'category',
    'severity',
    'type',
    'table',
    'row_uuid',
    'uuid',
    'old_uuid',
    'new_uuid',
    'organisation_uuid',
    'external_id',
    'name',
    'email',
    'match_key',
    'reason',
    'zammad_ids',
    'message',
  ];
  const rows = [];

  for (const blocker of report.blockers) {
    rows.push(csvEvent('blocker', 'error', blocker.type, blocker, blocker.type));
  }

  for (const warning of report.warnings) {
    rows.push(csvEvent('warning', 'warning', warning.type, warning, warning.type));
  }

  for (const organization of report.organizations.unmatched) {
    rows.push(csvEvent('organization', 'error', 'organization_unmatched', organization, 'Organization was not matched in Zammad'));
  }

  for (const organization of report.organizations.manual_resolved) {
    rows.push(csvEvent('organization', 'info', 'organization_manual_resolved', organization, 'Organization was resolved by manual map'));
  }

  for (const organization of report.organizations.duplicate_names) {
    rows.push(csvEvent('organization', 'error', 'organization_duplicate_name', organization, 'More than one Zammad organization matched old organization'));
  }

  for (const user of report.users.fallback_to_admin) {
    rows.push(csvEvent('user', 'warning', 'user_fallback_to_admin', user, 'User was not migrated; references are replaced with base user'));
  }

  for (const user of report.users.duplicate_keys) {
    rows.push(csvEvent('user', 'warning', 'user_duplicate_match_key', user, 'More than one Zammad user matched old user key'));
  }

  for (const reference of report.references.signed_by_rewrites) {
    rows.push(csvEvent('reference', 'warning', 'signed_by_rewrite', {
      ...reference,
      old_uuid: reference.old_signed_by_uuid,
      new_uuid: reference.new_signed_by_uuid,
    }, 'signed_by_uuid was replaced'));
  }

  for (const reference of report.references.missing_organization_references) {
    rows.push(csvEvent('reference', 'error', 'missing_organization_reference', reference, 'Row references organization that was not migrated'));
  }

  const csv = [
    columns.map(encodeCsvValue).join(','),
    ...rows.map((row) => columns.map((column) => encodeCsvValue(row[column])).join(',')),
  ].join('\n');

  writeFileSync(path, `${csv}\n`);
}

function csvEvent(category, severity, type, data, message) {
  return {
    category,
    severity,
    type,
    table: data.table,
    row_uuid: data.row_uuid,
    uuid: data.uuid,
    old_uuid: data.old_uuid,
    new_uuid: data.new_uuid,
    organisation_uuid: data.organisation_uuid,
    external_id: data.external_id,
    name: data.name,
    email: data.email,
    match_key: data.match_key,
    reason: data.reason,
    zammad_ids: Array.isArray(data.zammad_ids) ? data.zammad_ids.join('|') : data.zammad_ids,
    message,
  };
}

function encodeCsvValue(value) {
  if (value == null) {
    return '';
  }
  const stringValue = String(value);
  if (/[",\r\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}
