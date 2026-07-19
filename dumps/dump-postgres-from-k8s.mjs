#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

main();

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  if (args.env) {
    loadEnvFile(args.env);
  }

  const config = readConfig(args);
  const remoteDumpPath = `${config.remoteDir.replace(/\/$/, '')}/${config.remoteFileName}`;

  runKubectl(config, [
    'exec',
    config.pod,
    ...containerArgs(config),
    '--',
    'pg_dump',
    '--format=custom',
    '--no-owner',
    '--no-acl',
    `--file=${remoteDumpPath}`,
    config.database,
  ]);

  runKubectl(config, [
    'exec',
    config.pod,
    ...containerArgs(config),
    '--',
    'pg_restore',
    '-l',
    remoteDumpPath,
  ]);

  for (const tableName of config.verifyTables) {
    runKubectl(config, [
      'exec',
      config.pod,
      ...containerArgs(config),
      '--',
      'pg_restore',
      '--data-only',
      `--table=${tableName}`,
      `--file=${config.remoteDir.replace(/\/$/, '')}/restore_check_${tableName}.sql`,
      remoteDumpPath,
    ]);
  }

  const remoteSize = Number.parseInt(
    runKubectl(config, ['exec', config.pod, ...containerArgs(config), '--', 'stat', '-c', '%s', remoteDumpPath]).trim(),
    10,
  );
  const remoteHash = runKubectl(config, [
    'exec',
    config.pod,
    ...containerArgs(config),
    '--',
    'sha256sum',
    remoteDumpPath,
  ]).split(/\s+/)[0];

  copyDumpFromPod(config, remoteDumpPath);

  const localSize = statSync(config.output).size;
  const localHash = sha256File(config.output);

  if (remoteSize !== localSize) {
    throw new Error(`Dump size mismatch: remote=${remoteSize}, local=${localSize}`);
  }
  if (remoteHash !== localHash) {
    throw new Error(`Dump sha256 mismatch: remote=${remoteHash}, local=${localHash}`);
  }

  console.log(`Dump written to ${config.output}`);
  console.log(`Size: ${localSize}`);
  console.log(`SHA256: ${localHash}`);
}

function printHelp() {
  console.log(`Usage:
  node dump-postgres-from-k8s.mjs --env .env

Options:
  --env <path>     Optional env file to load before reading process.env.
  --output <path>  Local dump path. Overrides DUMP_OUTPUT_PATH.

Required env:
  DUMP_K8S_POD
  DUMP_DATABASE

Optional env:
  DUMP_K8S_CONTAINER       Default: postgresql
  DUMP_K8S_NAMESPACE       Optional namespace.
  DUMP_K8S_CONTEXT         Optional kube context.
  DUMP_REMOTE_DIR          Default: /tmp
  DUMP_REMOTE_FILE_NAME    Default: licenser.dump
  DUMP_OUTPUT_PATH         Default: dumps/prod.sql
  DUMP_VERIFY_TABLES       Default: organisations,users,licence15,hwid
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
    if (key === 'help') {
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

function readConfig(args) {
  const required = ['DUMP_K8S_POD', 'DUMP_DATABASE'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required env variable(s): ${missing.join(', ')}`);
  }

  return {
    pod: process.env.DUMP_K8S_POD,
    database: process.env.DUMP_DATABASE,
    container: process.env.DUMP_K8S_CONTAINER || 'postgresql',
    namespace: process.env.DUMP_K8S_NAMESPACE || '',
    context: process.env.DUMP_K8S_CONTEXT || '',
    remoteDir: process.env.DUMP_REMOTE_DIR || '/tmp',
    remoteFileName: process.env.DUMP_REMOTE_FILE_NAME || 'licenser.dump',
    output: args.output || process.env.DUMP_OUTPUT_PATH || 'dumps/prod.sql',
    verifyTables: parseList(process.env.DUMP_VERIFY_TABLES || 'organisations,users,licence15,hwid'),
  };
}

function parseList(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function runKubectl(config, args) {
  const result = spawnSync('kubectl', [...contextArgs(config), ...args], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 1024,
  });

  if (result.error) {
    if (result.error.code === 'ENOENT') {
      throw new Error('Cannot find kubectl in PATH.');
    }
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`kubectl ${args.join(' ')} failed: ${result.stderr || result.stdout || 'no output'}`);
  }
  return result.stdout;
}

function copyDumpFromPod(config, remoteDumpPath) {
  const cpArgs = [
    'cp',
    ...namespaceArgs(config),
    ...cpContainerArgs(config),
    `${config.pod}:${remoteDumpPath}`,
    config.output,
  ];
  const cpResult = spawnSync('kubectl', [...contextArgs(config), ...cpArgs], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 1024,
  });

  if (!cpResult.error && cpResult.status === 0) {
    return;
  }

  const cpError = cpResult.error?.message || cpResult.stderr || cpResult.stdout || 'no output';
  console.warn(`kubectl cp failed, falling back to kubectl exec cat: ${cpError.trim()}`);

  const catArgs = [
    'exec',
    config.pod,
    ...containerArgs(config),
    '--',
    'cat',
    remoteDumpPath,
  ];
  const catResult = spawnSync('kubectl', [...contextArgs(config), ...catArgs], {
    encoding: 'buffer',
    maxBuffer: 1024 * 1024 * 1024,
  });

  if (catResult.error) {
    if (catResult.error.code === 'ENOENT') {
      throw new Error('Cannot find kubectl in PATH.');
    }
    throw catResult.error;
  }
  if (catResult.status !== 0) {
    const stderr = catResult.stderr ? catResult.stderr.toString('utf8') : '';
    const stdout = catResult.stdout ? catResult.stdout.toString('utf8') : '';
    throw new Error(`kubectl ${catArgs.join(' ')} failed: ${stderr || stdout || 'no output'}`);
  }

  writeFileSync(config.output, catResult.stdout);
}

function contextArgs(config) {
  return config.context ? ['--context', config.context] : [];
}

function namespaceArgs(config) {
  return config.namespace ? ['-n', config.namespace] : [];
}

function containerArgs(config) {
  return [...namespaceArgs(config), '-c', config.container];
}

function cpContainerArgs(config) {
  return config.container ? ['-c', config.container] : [];
}

function sha256File(path) {
  const hash = createHash('sha256');
  hash.update(readFileSync(path));
  return hash.digest('hex');
}
