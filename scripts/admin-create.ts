import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { db } from '../api/db';
import { hashPassword } from '../api/security';

async function provision() {
  const target = new URL(process.env.DATABASE_URL!);
  const host = target.hostname;
  const database = target.pathname.slice(1);
  const port = target.port || '5432';
  const label = process.argv.includes('--qa') ? 'qa' : host.endsWith('.neon.tech') ? 'neon' : 'local';
  const folder = join('.local-admin', label);
  const file = join(folder, 'admin-login.txt');
  const email = 'admin@grain.local';
  const user = await db.user.findUnique({ where: { email }, select: { role: true } });
  if (user) {
    if (user.role !== 'ADMIN') throw new Error('An existing account already uses the configured administrator email.');
    console.log('An administrator already exists. Use its existing credentials.');
    return;
  }
  await mkdir(folder, { recursive: true });
  const location = host + ':' + port + '/' + database;
  let password = randomBytes(32).toString('base64url');
  try {
    await writeFile(file, 'Database: ' + location + '\nEmail: ' + email + '\nPassword: ' + password + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    const saved = await readFile(file, 'utf8');
    const previous = /^Password: ([A-Za-z0-9_-]{43})$/m.exec(saved)?.[1];
    if (!previous || !saved.startsWith('Database: ' + location + '\n')) throw new Error('The local credentials file belongs to a different setup.');
    password = previous;
  }
  await db.user.create({ data: { name: 'Marketplace Admin', email, passwordHash: await hashPassword(password), phone: '', role: 'ADMIN' } });
  console.log('Administrator created. Sign-in details saved privately at ' + file + '.');
}

provision().catch(error => {
  console.error('Administrator setup failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
  process.exitCode = 1;
}).finally(() => db.$disconnect());
