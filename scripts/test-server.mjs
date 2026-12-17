// Runs the API server's own tests (server/test). The server has its own dependencies.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

if (!existsSync('server/node_modules')) {
  console.error('✗ server/node_modules is missing. Run: npm ci --prefix server');
  process.exit(1);
}
const result = spawnSync('npm', ['test', '--silent'], { cwd: 'server', encoding: 'utf8' });
const summary = (result.stdout || '').split('\n').filter((line) => /^# (pass|fail)|^not ok/.test(line));
if (result.status !== 0) {
  console.error((result.stdout || '') + (result.stderr || ''));
  process.exit(1);
}
console.log('✓ API server: ' + summary.join(', ').replace(/# /g, ''));
