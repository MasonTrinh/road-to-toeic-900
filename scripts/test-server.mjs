// Runs the API server's own tests (server/test). The server has its own dependencies.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

if (!existsSync('node_modules/fastify')) {
  console.error('✗ the API server packages are missing. Run: npm install (repo root)');
  process.exit(1);
}
// On Windows `npm` is npm.cmd, which only runs through a shell.
const result = spawnSync('npm', ['test', '--silent'], { cwd: 'server', encoding: 'utf8', shell: process.platform === 'win32' });
const summary = (result.stdout || '').split('\n').filter((line) => /^# (pass|fail)|^not ok/.test(line));
if (result.status !== 0) {
  console.error((result.stdout || '') + (result.stderr || ''));
  process.exit(1);
}
console.log('✓ API server: ' + summary.join(', ').replace(/# /g, ''));
