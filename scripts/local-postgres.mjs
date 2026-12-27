import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import pg from 'pg';

const root = fileURLToPath(new URL('..', import.meta.url));
const local = resolve(root, '.local-postgres');
const cluster = join(local, 'data');
const config = join(local, 'credentials.json');
const appEnv = join(root, '.env');
const host = '127.0.0.1';
const port = 5432;
const command = process.argv[2] ?? 'start';

async function run() {
  const moduleFile = join(local, 'node_modules/@embedded-postgres/windows-x64/dist/index.js');
  if (!existsSync(moduleFile)) throw new Error('Install the portable PostgreSQL package using the command in README.md.');
  const { initdb, pg_ctl } = await import(new URL('./node_modules/@embedded-postgres/windows-x64/dist/index.js', new URL('../.local-postgres/', import.meta.url)));
  const ctl = (args, stdio) => execute(pg_ctl, ['-D', cluster, ...args], stdio);

  if (command === 'stop') {
    if (!existsSync(join(cluster, 'postmaster.pid'))) {
      console.log('Local PostgreSQL is already stopped.');
      return;
    }
    requireSuccess(ctl(['stop', '-m', 'fast', '-w', '-t', '30']));
    return;
  }
  if (command !== 'start') throw new Error('Use start or stop.');

  await mkdir(local, { recursive: true });
  const secrets = await loadCredentials();
  if (!existsSync(join(cluster, 'PG_VERSION'))) {
    const pwfile = join(local, 'init-password.tmp');
    await writeFile(pwfile, secrets.admin + '\n', { flag: 'wx', mode: 0o600 });
    try {
      requireSuccess(execute(initdb, ['-D', cluster, '-U', 'postgres', '--pwfile=' + pwfile, '--auth=scram-sha-256', '--encoding=UTF8', '--locale=C']));
    } finally {
      await rm(pwfile);
    }
  }

  const connect = async () => {
    const client = new pg.Client({ host, port, database: 'postgres', user: 'postgres', password: secrets.admin, connectionTimeoutMillis: 3000 });
    await client.connect();
    return client;
  };
  let client;
  try {
    client = await connect();
  } catch (error) {
    if (error.code !== 'ECONNREFUSED') throw error;
    const started = ctl(['-l', join(local, 'postgres.log'), '-o', '-h ' + host + ' -p ' + port, '-w', '-t', '30', 'start'], 'ignore');
    if (started.status !== 0) throw started.error ?? new Error('Could not start PostgreSQL. Check .local-postgres/postgres.log.');
    client = await connect();
  }
  try {
    const { rows } = await client.query('SHOW data_directory');
    if (resolve(rows[0].data_directory).toLowerCase() !== cluster.toLowerCase()) {
      throw new Error('Port 5432 is in use by a different PostgreSQL instance.');
    }
    const { rowCount: existingRole } = await client.query('SELECT FROM pg_roles WHERE rolname = $1', ['marketplace']);
    if (!existingRole) await client.query("CREATE ROLE marketplace LOGIN PASSWORD '" + secrets.app + "'");
    const { rowCount: existingDatabase } = await client.query('SELECT FROM pg_database WHERE datname = $1', ['marketplace']);
    if (!existingDatabase) await client.query('CREATE DATABASE marketplace OWNER marketplace');
  } finally {
    await client.end();
  }

  const existingEnv = await readFile(appEnv, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
  if (!existingEnv.trim()) {
    await writeFile(appEnv, [
      'DATABASE_URL="postgresql://marketplace:' + secrets.app + '@' + host + ':' + port + '/marketplace?schema=public"',
      'KYC_ENCRYPTION_KEY=' + secrets.kyc,
      'APP_ORIGIN=http://localhost:3000',
      'API_PORT=4000',
      'API_INTERNAL_URL=http://127.0.0.1:4000',
      'PAYMENT_MODE=demo',
      ''
    ].join('\n'), { mode: 0o600 });
    console.log('Local database connection configured in .env.');
  }
  console.log('PostgreSQL is ready at ' + host + ':' + port + '/marketplace.');
}

async function loadCredentials() {
  let secrets;
  try {
    secrets = JSON.parse(await readFile(config, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    if (existsSync(join(cluster, 'PG_VERSION'))) throw new Error('The existing PostgreSQL cluster needs its original credentials.json.');
    secrets = { admin: randomBytes(32).toString('base64url'), app: randomBytes(32).toString('base64url'), kyc: randomBytes(32).toString('base64') };
    await writeFile(config, JSON.stringify(secrets), { flag: 'wx', mode: 0o600 });
  }
  if (!/^[\w-]{43}$/.test(secrets.admin) || !/^[\w-]{43}$/.test(secrets.app) || Buffer.from(secrets.kyc, 'base64').length !== 32) {
    throw new Error('Invalid local PostgreSQL credentials file.');
  }
  return secrets;
}

function execute(file, args, stdio = 'pipe') {
  return spawnSync(file, args, { cwd: root, encoding: 'utf8', windowsHide: true, stdio });
}

function requireSuccess(result) {
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error((result.stderr || result.stdout || 'PostgreSQL command failed.').trim());
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
