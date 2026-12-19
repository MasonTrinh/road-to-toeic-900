// Web layer boundaries: who may talk to Firebase and to the API.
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
const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
const read = (dir) => walk(path.join(ROOT, dir)).map((file) => ({ file: rel(file), text: readFileSync(file, 'utf8') })); // a missing folder must fail, not pass silently

const problems = [];

// 1) The Firebase SDK is for sign-in only, and only features/auth/ talks to it.
for (const { file, text } of [...read('web/app'), ...read('web/features'), ...read('web/shared'), ...read('web/api')]) {
  if (!file.startsWith('web/features/auth/') && /from\s+['"]firebase\//.test(text)) problems.push(`${file}: import 'firebase/*' ngoài features/auth/`);
  // The Firebase client itself stays inside features/auth/ and the API client (it needs the ID token). Others may only read isConfigured.
  if (!file.startsWith('web/features/auth/') && file !== 'web/api/client.js') {
    for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]@\/features\/auth\/firebase['"]/g)) {
      const names = m[1].split(',').map((n) => n.trim()).filter(Boolean);
      if (names.some((n) => n !== 'isConfigured')) problems.push(`${file}: import ${names.join(', ')} từ features/auth/firebase — chỉ isConfigured được ra ngoài`);
    }
  }
}

// 2) The browser never talks to Firestore: data goes through the API (web/api/client.js).
for (const { file, text } of [...read('web/app'), ...read('web/features'), ...read('web/shared'), ...read('web/api')]) {
  if (/from\s+['"]firebase\/firestore['"]/.test(text)) problems.push(`${file}: import 'firebase/firestore', dùng web/api`);
}

// 3) web/api sits below features: it may import nothing from them except the sign-in client.
for (const { file, text } of read('web/api')) {
  for (const m of text.matchAll(/from\s+['"]@\/features\/([^'"]+)['"]/g)) {
    if (m[1] !== 'auth/firebase') problems.push(`${file}: import @/features/${m[1]} — web/api không được phụ thuộc features`);
  }
  if (/from\s+['"]\.\.\/features\//.test(text)) problems.push(`${file}: import ../features — web/api không được phụ thuộc features`);
}

// 4) shared/ui is presentation only: it never calls the API.
for (const { file, text } of read('web/shared')) {
  if (/from\s+['"]@\/api\//.test(text)) problems.push(`${file}: import @/api — shared/ui không gọi API`);
}

assert.deepEqual(problems, [], `Vi phạm ranh giới của web:\n${problems.join('\n')}`);
console.log('✓ chỉ features/auth import firebase (đăng nhập); web không import firebase/firestore; web/api không phụ thuộc features');
