import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const electronPath = require('electron');

// Alguns ambientes (ex.: terminais de IDE) definem ELECTRON_RUN_AS_NODE.
// Removemos para garantir que o binário abra a janela do app, não o Node.
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, ['.'], {
  stdio: 'inherit',
  env,
});

child.on('error', (error) => {
  console.error('[pomodoro] Falha ao abrir o Electron.', error);
  process.exit(1);
});

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});
