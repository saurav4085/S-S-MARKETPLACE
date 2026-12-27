import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const mode = process.argv[2] === 'start' ? 'start' : 'dev';
const env = { ...process.env, NODE_ENV: mode === 'start' ? 'production' : 'development' };
const children = new Set();
let stopping = false;

function start(args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit', env });
  child.on('error', error => {
    console.error(error.message);
    stop(1);
  });
  children.add(child);
  child.on('exit', () => children.delete(child));
  return child;
}

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
process.on('message', message => { if (message === 'stop') stop(); });

if (mode === 'dev') {
  const compiler = start([resolve(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.api.json']);
  const status = await new Promise(resolve => compiler.once('exit', resolve));
  if (status !== 0 || stopping) process.exit(status ?? 1);
}

const api = start([resolve(root, 'dist/api/main.js')]);
const web = start([resolve(root, 'node_modules/next/dist/bin/next'), mode, '--hostname', process.env.WEB_HOST ?? 'localhost', '--port', new URL(process.env.APP_ORIGIN ?? 'http://localhost:3000').port || '3000']);
for (const child of [api, web]) child.once('exit', code => stop(code ?? 1));
