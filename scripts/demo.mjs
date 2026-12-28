import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const folder = resolve('.demo', process.env.DEMO_INSTANCE === 'qa' ? 'qa' : '.');
await mkdir(folder, { recursive: true });
const envFile = resolve(folder, 'ops.env');
const existing = await readFile(envFile, 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '';
  throw error;
});
const key = /^KYC_ENCRYPTION_KEY=(.+)$/m.exec(existing)?.[1] ?? randomBytes(32).toString('base64');
const webPort = process.env.DEMO_WEB_PORT ?? '3000';
const apiPort = process.env.DEMO_API_PORT ?? '4000';
const database = await PGlite.create(resolve(folder, 'database'));
const server = new PGLiteSocketServer({ db: database, port: 0, host: '127.0.0.1', maxConnections: 12 });
let child;
let stopping = false;

async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  if (child?.connected) {
    const finished = new Promise(resolve => child.once('exit', resolve));
    child.send('stop');
    await finished;
  } else if (child && child.exitCode === null) {
    child.kill();
  }
  await server.stop();
  await database.close();
  process.exitCode = code;
}
process.on('SIGINT', () => void stop());
process.on('SIGTERM', () => void stop());

try {
  for (const [table, migration] of [
    ['User', '202611270001_initial'],
    ['DeliveryPartner', '202611280001_admin_operations'],
    ['ProductReview', '202612270001_product_reviews'],
    ['Address', '202612290001_addresses'],
    ['CustomerCart', '202612290002_customer_cart']
  ]) {
    const { rows } = await database.query('SELECT to_regclass($1) AS present', ['public."' + table + '"']);
    if (!rows[0].present) {
      const sql = await readFile(new URL('../prisma/migrations/' + migration + '/migration.sql', import.meta.url), 'utf8');
      await database.exec('BEGIN;\n' + sql + '\nCOMMIT;');
    }
  }

  const savedColumn = await database.query("SELECT 1 FROM information_schema.columns WHERE table_name = 'CustomerCart' AND column_name = 'saved'");
  if (!savedColumn.rows.length) await database.exec(await readFile(new URL('../prisma/migrations/202612290003_saved_products/migration.sql', import.meta.url), 'utf8'));

  const dobColumn = await database.query("SELECT 1 FROM information_schema.columns WHERE table_name = 'User' AND column_name = 'dateOfBirth'");
  if (!dobColumn.rows.length) await database.exec(await readFile(new URL('../prisma/migrations/202612290004_date_of_birth/migration.sql', import.meta.url), 'utf8'));
  await server.start();
  const port = Number(server.getServerConn().split(':').at(-1));
  const DATABASE_URL = 'postgresql://postgres@127.0.0.1:' + port + '/postgres?connection_limit=1&schema=public&sslmode=disable';
  const env = {
    ...process.env, NODE_ENV: 'development', APP_ORIGIN: 'http://localhost:' + webPort,
    API_PORT: apiPort, API_INTERNAL_URL: 'http://127.0.0.1:' + apiPort,
    DATABASE_URL, KYC_ENCRYPTION_KEY: key, PAYMENT_MODE: 'demo', ALLOW_DEMO_SEED: '1'
  };
  await writeFile(envFile, 'DATABASE_URL=' + DATABASE_URL + '\nKYC_ENCRYPTION_KEY=' + key + '\n', { mode: 0o600 });
  for (const args of [
    ['node_modules/prisma/build/index.js', 'generate'],
    ['--import', 'tsx', 'scripts/seed.ts']
  ]) {
    child = spawn(process.execPath, args, { env, stdio: 'inherit' });
    const status = await new Promise(resolve => child.once('exit', resolve));
    if (status !== 0) throw new Error('Demo setup failed.');
    if (stopping) break;
  }
  if (!stopping) {
    child = spawn(process.execPath, ['scripts/run.mjs', 'dev'], { env, stdio: ['inherit', 'inherit', 'inherit', 'ipc'] });
    child.once('exit', code => void stop(code ?? 1));
  }
} catch (error) {
  console.error(error.message);
  await stop(1);
}
