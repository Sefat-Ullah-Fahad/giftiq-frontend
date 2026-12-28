import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const nextBin = require.resolve('next/dist/bin/next');

const [, , mode = 'dev', ...rawArgs] = process.argv;

// PORT and HOST come from frontend/.env (a hosting platform may also set them).
// Command-line flags such as --port 4000 or --host 0.0.0.0 override them.
try {
  process.loadEnvFile(new URL('../.env', import.meta.url));
} catch {
  // No .env file: rely on the real environment variables.
}

let port = process.env.PORT?.trim() || '';
let hostname = process.env.HOST?.trim() || '';
const passthrough = [];

for (let i = 0; i < rawArgs.length; i++) {
  const arg = rawArgs[i];
  if (arg === '--host' || arg === '--hostname' || arg === '-H') {
    if (i + 1 < rawArgs.length && !rawArgs[i + 1].startsWith('-')) {
      hostname = rawArgs[++i];
    }
  } else if (arg.startsWith('--host=')) {
    hostname = arg.slice('--host='.length) || hostname;
  } else if (arg.startsWith('--hostname=')) {
    hostname = arg.slice('--hostname='.length) || hostname;
  } else if (arg === '--port' || arg === '-p') {
    if (i + 1 < rawArgs.length && !rawArgs[i + 1].startsWith('-')) {
      port = rawArgs[++i];
    }
  } else if (arg.startsWith('--port=')) {
    port = arg.slice('--port='.length) || port;
  } else if (arg === '--') {
    continue;
  } else {
    passthrough.push(arg);
  }
}

if (!port || !hostname) {
  console.error('[giftiq-frontend] Set PORT and HOST in frontend/.env (for example PORT=3000 and HOST=localhost) and try again.');
  process.exit(1);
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
