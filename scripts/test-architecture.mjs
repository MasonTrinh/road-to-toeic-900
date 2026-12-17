// Data layer boundary: only services/ may talk to Firebase.
//   npm run test:architecture
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const full = path.join(dir, name);
  if (statSync(full).isDirectory()) return walk(full);
  return /\.(js|jsx|mjs)$/.test(name) ? [full] : [];
});

const problems = [];
for (const dir of ['web/app', 'web/features', 'web/shared']) {
  const files = walk(path.join(ROOT, dir)); // a missing folder must fail, not pass silently
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    if (/from\s+['"]firebase\//.test(text)) problems.push(`${rel}: import 'firebase/*' ngoài services/`);
    // The Firebase client (db/auth) is internal to services/. Only the isConfigured flag may leave.
    for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]@\/services\/firebase['"]/g)) {
      const names = m[1].split(',').map((n) => n.trim()).filter(Boolean);
      if (names.some((n) => n !== 'isConfigured')) problems.push(`${rel}: import ${names.join(', ')} từ services/firebase — dùng một *Service`);
    }
  }
}
// The browser never talks to Firestore: data goes through the API (web/services/apiClient.js).
for (const file of walk(path.join(ROOT, 'web/services'))) {
  if (/from\s+['"]firebase\/firestore['"]/.test(readFileSync(file, 'utf8'))) problems.push(`${path.relative(ROOT, file)}: import 'firebase/firestore', dùng apiClient`);
}
assert.deepEqual(problems, [], `Vi phạm ranh giới services/:\n${problems.join('\n')}`);
console.log('✓ chỉ services/ import firebase (chỉ để đăng nhập); web không import firebase/firestore');
