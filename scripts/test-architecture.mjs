// Web layer boundaries: who may talk to Firebase, the API and the browser's storage; and file hygiene
// (line length, file size, paths in comments). The rules and the reasons are in docs/code-rules.md.
//   npm run test:architecture
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  if (name === 'node_modules' || name === '.next') return [];
  const full = path.join(dir, name);
  if (statSync(full).isDirectory()) return walk(full);
  return /\.(js|jsx|mjs)$/.test(name) ? [full] : [];
});
const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
const read = (dir) => walk(path.join(ROOT, dir)).map((file) => ({ file: rel(file), text: readFileSync(file, 'utf8') })); // a missing folder must fail, not pass silently

const problems = [];

// 1) The Firebase SDK is for sign-in only, and only features/auth/ talks to it.
for (const { file, text } of [...read('web/app'), ...read('web/features'), ...read('web/shared'), ...read('web/adapters')]) {
  if (!file.startsWith('web/features/auth/') && /from\s+['"]firebase\//.test(text)) problems.push(`${file}: import 'firebase/*' ngoài features/auth/`);
  // The Firebase client itself stays inside features/auth/ and the API client (it needs the ID token). Others may only read isConfigured.
  if (!file.startsWith('web/features/auth/') && file !== 'web/adapters/client.js') {
    for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]@\/features\/auth\/firebase['"]/g)) {
      const names = m[1].split(',').map((n) => n.trim()).filter(Boolean);
      if (names.some((n) => n !== 'isConfigured')) problems.push(`${file}: import ${names.join(', ')} từ features/auth/firebase — chỉ isConfigured được ra ngoài`);
    }
  }
}

// 2) The browser never talks to Firestore: data goes through the API (web/adapters/client.js).
for (const { file, text } of [...read('web/app'), ...read('web/features'), ...read('web/shared'), ...read('web/adapters')]) {
  if (/from\s+['"]firebase\/firestore['"]/.test(text)) problems.push(`${file}: import 'firebase/firestore', dùng web/adapters`);
}

// 3) web/adapters sits below features: it may import nothing from them except the sign-in client.
for (const { file, text } of read('web/adapters')) {
  for (const m of text.matchAll(/from\s+['"]@\/features\/([^'"]+)['"]/g)) {
    if (m[1] !== 'auth/firebase') problems.push(`${file}: import @/features/${m[1]} — web/adapters không được phụ thuộc features`);
  }
  if (/from\s+['"]\.\.\/features\//.test(text)) problems.push(`${file}: import ../features — web/adapters không được phụ thuộc features`);
}

// 4) shared/ui is presentation only: it never calls the API.
for (const { file, text } of read('web/shared')) {
  if (/from\s+['"]@\/adapters\//.test(text)) problems.push(`${file}: import @/adapters — shared/ui không gọi API`);
}

// 5) shared/ knows no feature (it is reused by all of them), except the translation hook that every control uses.
for (const { file, text } of read('web/shared')) {
  for (const m of text.matchAll(/from\s+['"]@\/features\/([^'"/]+)/g)) {
    if (m[1] !== 'language') problems.push(`${file}: import @/features/${m[1]} — shared/ không biết feature nào (trừ language). Việc này thuộc về features/${m[1]}/`);
  }
}

// 6) The browser's storage is used through ONE helper (safe on the server, never throws), and every key is listed in storageKeys.js.
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
for (const { file, text } of [...read('web/app'), ...read('web/features'), ...read('web/shared'), ...read('web/adapters')]) {
  if (file === 'web/shared/lib/storage/browserStorage.js') continue;
  if (/\b(localStorage|sessionStorage)\b/.test(stripComments(text))) problems.push(`${file}: dùng localStorage/sessionStorage trực tiếp — dùng loadText/saveText/loadJson/saveJson (shared/lib/storage/browserStorage.js) và khoá trong storageKeys.js`);
}

// 7) A readable file: no line past 220 characters (a sign several statements were pushed onto one line; run `npm run format`),
//    and no file past 400 lines (it is doing more than one job: split it by role, see docs/code-rules.md).
const MAX_LINE = 220;
const MAX_LINES = 400;
const TOO_BIG_ALLOWED = []; // a file may be listed here only with a reason, and only until it is split
for (const { file, text } of [...read('web'), ...read('server/src')]) {
  const lines = text.split('\n');
  const long = lines.findIndex((line) => line.length > MAX_LINE);
  if (long >= 0) problems.push(`${file}:${long + 1}: dòng dài ${lines[long].length} ký tự (tối đa ${MAX_LINE}) — chạy npm run format`);
  if (lines.length > MAX_LINES && !TOO_BIG_ALLOWED.includes(file)) problems.push(`${file}: ${lines.length} dòng (tối đa ${MAX_LINES}) — tách theo vai trò`);
}

// 8) A path written in a comment or a message must exist. After moving a file these go stale without any import failing
//    (npm run move rewrites imports and Markdown, not code comments).
const PATH_IN_TEXT = /(?<![\w@./-])((?:web|server|packages|scripts|docs)\/[A-Za-z0-9_.\-/[\]()]+\.(?:json|mjs|css|yaml|js|md))(?![\w])/g;
for (const { file, text } of [...read('web'), ...read('server/src'), ...read('server/test'), ...read('packages'), ...read('scripts')]) {
  for (const m of text.matchAll(PATH_IN_TEXT)) {
    if (/[*<>{}$]/.test(m[1])) continue;
    if (!existsSync(path.join(ROOT, m[1]))) problems.push(`${file}: nhắc tới ${m[1]} nhưng file này không còn — cập nhật chú thích`);
  }
}

// 9) Vercel turns every file in a top-level api/ (or pages/) folder of the web project into a Serverless Function; the Hobby
//    plan allows 12 per deployment. Calls to the API server live in web/adapters (docs/decisions/0010).
for (const folder of ['api', 'pages']) {
  if (existsSync(path.join(ROOT, 'web', folder)) && walk(path.join(ROOT, 'web', folder)).length) {
    problems.push(`web/${folder}/: Vercel biến mỗi file trong thư mục này thành một Serverless Function (gói Hobby tối đa 12) — đổi tên, API gọi từ web nằm ở web/adapters`);
  }
}

assert.deepEqual(problems, [], `Vi phạm ranh giới của web:\n${problems.join('\n')}`);
console.log('✓ chỉ features/auth import firebase; web không import firebase/firestore; web/adapters và shared không phụ thuộc features; localStorage chỉ qua helper; không dòng >220 ký tự, không file >400 dòng; chú thích không trỏ tới file đã mất');
