import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const nextBin = require.resolve('next/dist/bin/next');

const [, , mode = 'dev', ...rawArgs] = process.argv;

let port = '3000';
let hostname = '0.0.0.0';
const passthrough = [];

for (let i = 0; i < rawArgs.length; i++) {
  const arg = rawArgs[i];
  if (arg === '--host' || arg === '--hostname' || arg === '-H') {
    if (i + 1 < rawArgs.length && !rawArgs[i + 1].startsWith('-')) {
      hostname = rawArgs[++i];
    }
  } else if (arg.startsWith('--host=')) {
    hostname = arg.slice('--host='.length) || '0.0.0.0';
  } else if (arg.startsWith('--hostname=')) {
    hostname = arg.slice('--hostname='.length) || '0.0.0.0';
  } else if (arg === '--port' || arg === '-p') {
    if (i + 1 < rawArgs.length && !rawArgs[i + 1].startsWith('-')) {
      port = rawArgs[++i];
    }
  } else if (arg.startsWith('--port=')) {
    port = arg.slice('--port='.length) || '3000';
  } else if (arg === '--') {
    continue;
  } else {
    passthrough.push(arg);
  }
}

const args = [nextBin, mode, '-p', port, '-H', hostname, ...passthrough];
const child = spawn(process.execPath, args, { stdio: 'inherit' });

const forward = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on('SIGINT', () => forward('SIGINT'));
process.on('SIGTERM', () => forward('SIGTERM'));

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
