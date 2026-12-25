// "My words" rules: what can be looked up, ids, context sentence, lossless Firestore round trip.
//   node scripts/test-words.mjs
import assert from 'node:assert/strict';
import { lookupText, sentenceAround, wordId } from '../packages/shared/words.js';
import { allKeys, docsFor, stateFromDocs } from '../packages/shared/progress/shape.js';
import { setEntry } from '../web/features/progress/engine.js';
import { EMPTY, mergeDay } from '../packages/shared/progress/merge.js';
import { scoreOfProgress } from '../packages/shared/score.js';

assert.equal(lookupText('  reluctant, '), 'reluctant');
assert.equal(lookupText('carry\n out'), 'carry out');
assert.equal(lookupText('a'), '');
assert.equal(lookupText('one two three four five'), '');
assert.equal(lookupText('góc phòng'), '');
assert.equal(wordId('Carry out'), 'my-carry-out');
assert.equal(sentenceAround('He left. She was reluctant to go. Bye.', 'reluctant'), 'She was reluctant to go.');

const T1 = '2026-12-14T10:00:00.000Z';
const T2 = '2026-12-14T11:00:00.000Z';
let s = setEntry({ ...EMPTY, updatedAt: '' }, 'word', 'my-reluctant', { word: 'reluctant', createdAt: T1 }, T1);
s = setEntry(s, 'vocab', 'my-reluctant', 'known', T1);
const rows = { vocabulary: [], words: [] };
for (const d of docsFor(s, allKeys(s))) rows[d.collection].push({ id: d.id, ...d.data });
assert.equal(rows.words[0].word, 'reluctant', 'nội dung nằm ở collection words');
assert.equal(rows.words[0].deleted, false);
assert.equal(rows.vocabulary[0].status, 'known', 'trạng thái nhớ nằm ở vocabulary');
const back = stateFromDocs(rows);
assert.deepEqual(back.word, s.word);
assert.deepEqual(back.vocab, s.vocab);

const removed = setEntry(s, 'word', 'my-reluctant', null, T2);
assert.equal(mergeDay(s, removed).word['my-reluctant'], null, 'xoá thắng bản cũ hơn');
const [gone] = docsFor(removed, ['word/my-reluctant']);
assert.equal(gone.data.deleted, true);
assert.equal(stateFromDocs({ words: [{ id: gone.id, ...gone.data }] }).word['my-reluctant'], null, 'đọc lại bia mộ');
assert.equal(scoreOfProgress(s), 0, 'từ tự lưu không tính điểm');
console.log('✓ từ tự lưu: chọn chữ, id, câu ngữ cảnh, đồng bộ, không tính điểm');

// cleanEntry: what a client may send back instead of making the server ask Gemini again.
import { cleanEntry } from '../packages/shared/words.js';
const good = {
  word: 'reluctant',
  pos: 'adj',
  ipa: { uk: '/a/', us: '/b/' },
  meaningVi: 'miễn cưỡng',
  example: { en: 'x', vi: 'y' },
  voice: { us: 'https://a/b.mp3', uk: 'javascript:1' },
};
assert.deepEqual(cleanEntry(good).voice, { us: 'https://a/b.mp3' }, 'chỉ nhận link https');
assert.equal(cleanEntry({ ...good, word: 'góc phòng' }), null);
assert.equal(cleanEntry({ ...good, meaningVi: '' }), null);
assert.equal(cleanEntry(null), null);

// The extension keeps its own copy of the lookup pattern (it cannot import app code): they must agree.
import { readFileSync } from 'node:fs';
const extensionPattern = readFileSync('extension/content.js', 'utf8').match(/const WORD_PATTERN = (\/.+\/);/)[1];
const appPattern = readFileSync('packages/shared/words.js', 'utf8').match(/return (\/\^.+\$\/)\.test\(text\)/)[1];
assert.equal(extensionPattern, appPattern, 'extension/content.js WORD_PATTERN lệch lookupText');

// The extension builds the word id itself (`PUT /public/v1/words/{id}` must match wordId(text)): same chain of replaces.
const idChain = (source) =>
  source.match(/\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\+\/g, '-'\)\.replace\(\/\^-\|-\$\/g, ''\)/)?.[0];
assert.ok(idChain(readFileSync('extension/background.js', 'utf8')), 'extension/background.js thiếu wordId');
assert.equal(
  idChain(readFileSync('extension/background.js', 'utf8')),
  idChain(readFileSync('packages/shared/words.js', 'utf8')),
  'extension/background.js wordId lệch packages/shared/words.js',
);

// The extension talks to the public API only; the old Next routes are gone.
const background = readFileSync('extension/background.js', 'utf8');
assert.ok(
  background.includes('/public/v1') && !/\/api\/(words|extension-key)/.test(background),
  'extension phải gọi /public/v1, không gọi /api/words',
);

// The extension's stylesheet copies design tokens from the app: every value must still equal tokens.css.
const declarations = (file) =>
  [...readFileSync(file, 'utf8').matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [
    name,
    value.trim(),
  ]);
const appTokens = declarations('web/styles/tokens.css');
for (const [name, value] of declarations('extension/ui.css')) {
  if (!name.startsWith('--') || /^--(?:ring)$/.test(name)) continue;
  assert.ok(
    appTokens.some(([n, v]) => n === name && v === value),
    `extension/ui.css ${name}: ${value} không khớp styles/tokens.css`,
  );
}

// The app has its own selection lookup: the extension must stay off the app's own pages (two cards at once).
const manifest = JSON.parse(readFileSync('extension/manifest.json', 'utf8'));
assert.deepEqual(
  manifest.content_scripts[0].exclude_matches,
  manifest.host_permissions.filter((origin) => origin.startsWith('https://')),
  'extension chỉ tắt trên hai domain thật của app, vẫn chạy trên localhost',
);
// On localhost a port does not identify the app, so content.js looks for its top bar.
assert.ok(
  readFileSync('extension/content.js', 'utf8').includes("'html[data-palette] .workspace-brand'") &&
    readFileSync('web/features/navigation/AppShell.js', 'utf8').includes('className="workspace-brand"'),
  'extension không còn nhận ra app trên localhost (APP_SHELL lệch AppShell.js)',
);

// API key mode: no Google sign-in, so no "identity" permission and no OAuth values in the package.
assert.ok(!manifest.permissions.includes('identity'), 'extension không còn đăng nhập Google, bỏ quyền identity');

// API keys: random, shaped like the pattern the server accepts, never the same twice.
import { isWellFormedApiKey, generateApiKey } from '../server/src/rules/apiKeyRules.js';
const keyA = generateApiKey();
assert.ok(isWellFormedApiKey(keyA), 'khoá mới đúng dạng');
assert.notEqual(keyA, generateApiKey());
assert.ok(
  !isWellFormedApiKey('rt_short') && !isWellFormedApiKey(null) && !isWellFormedApiKey(`x${keyA}`),
  'khoá sai dạng bị từ chối',
);

// Lookup limit for callers without a sign-in: LOOKUPS_PER_MINUTE per address or key owner, a new minute resets, app users are not limited.
import { LOOKUPS_PER_MINUTE, recordLookupIfAllowed } from '../server/src/middleware/limitWordLookupsPerMinute.js';
const anonymousCaller = { learnerId: null, kind: 'anonymous' };
const start = 1_000_000;
for (let i = 0; i < LOOKUPS_PER_MINUTE; i++)
  assert.ok(recordLookupIfAllowed(anonymousCaller, '1.1.1.1', start + i), `lượt ${i + 1} phải được phép`);
assert.ok(!recordLookupIfAllowed(anonymousCaller, '1.1.1.1', start + 1000), 'quá giới hạn trong 1 phút thì chặn');
assert.ok(recordLookupIfAllowed(anonymousCaller, '2.2.2.2', start + 1000), 'địa chỉ khác không bị ảnh hưởng');
assert.ok(recordLookupIfAllowed(anonymousCaller, '1.1.1.1', start + 61000), 'sang phút mới được tra lại');
assert.ok(
  recordLookupIfAllowed({ learnerId: 'u', kind: 'user' }, '1.1.1.1', start + 1000),
  'người dùng app (đã đăng nhập) không bị giới hạn',
);

// The in-app download: a zip of extension/ (config.js included) without the README.
import { buildExtensionZip } from './build-extension-zip.mjs';
const zip = buildExtensionZip();
const names = [...zip.toString('latin1').matchAll(/PK\x01\x02[\s\S]{42}([^\x00-\x1f]{3,120}?)(?=PK)/g)].map(
  (m) => m[1],
);
for (const file of ['manifest.json', 'background.js', 'content.js', 'popup.html', 'popup.js', 'ui.css', 'config.js']) {
  assert.ok(names.includes(`road-to-toeic-extension/${file}`), `zip thiếu ${file}`);
}
assert.ok(!names.some((name) => /README/.test(name)), 'zip không chứa README');
const zipText = zip.toString('utf8');
assert.ok(
  zipText.includes("APP_URL: 'https://road-to-toeic-900.meanhoang.io.vn'"),
  'config.js trong zip trỏ về site thật',
);
assert.ok(
  zipText.includes("API_URL: 'https://api.road-to-toeic-900.meanhoang.io.vn'"),
  'config.js trong zip trỏ về API thật',
);
assert.ok(
  JSON.parse(readFileSync('extension/manifest.json', 'utf8')).host_permissions.includes(
    'https://api.road-to-toeic-900.meanhoang.io.vn/*',
  ),
  'manifest phải cho phép gọi host của API',
);
assert.ok(!/OAUTH_CLIENT_ID|FIREBASE_API_KEY|AIza/.test(zipText), 'zip không chứa khoá Google/Firebase');
