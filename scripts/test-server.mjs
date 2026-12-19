// Runs the API server's own tests (server/test), then ESLint and Prettier over server/ (npm run lint:server).
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

if (!existsSync('node_modules/fastify')) {
  console.error('✗ the API server packages are missing. Run: npm install (repo root)');
  process.exit(1);
}
// On Windows `npm` is npm.cmd, which only runs through a shell.
const result = spawnSync('npm', ['test', '--silent'], {
  cwd: 'server',
  encoding: 'utf8',
  shell: process.platform === 'win32',
});
const summary = (result.stdout || '').split('\n').filter((line) => /^# (pass|fail)|^not ok/.test(line));
if (result.status !== 0) {
  console.error((result.stdout || '') + (result.stderr || ''));
  process.exit(1);
}
const lint = spawnSync('npm', ['run', 'lint:server', '--silent'], {
  encoding: 'utf8',
  shell: process.platform === 'win32',
});
if (lint.status !== 0) {
  console.error((lint.stdout || '') + (lint.stderr || ''));
  console.error(
    '✗ server style: fix with npx eslint -c server/eslint.config.mjs server --fix and npm run format -- server',
  );
  process.exit(1);
}
console.log('✓ API server: ' + summary.join(', ').replace(/# /g, '') + ', eslint and prettier clean');
