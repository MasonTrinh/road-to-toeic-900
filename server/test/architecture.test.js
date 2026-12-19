// Layer rules of the server: routes → controllers → services → repositories / integrations / rules.
// A lower layer never imports a higher one, and only repositories touch Firestore.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');

// Folder → folders it may import from (besides itself, utils and the shared package).
const ALLOWED = {
  routes: ['controllers', 'middleware', 'schemas', 'rules'],
  controllers: ['services', 'rules'],
  middleware: ['services', 'utils', 'rules'],
  services: ['services', 'rules'],
  schemas: ['rules'],
  repositories: ['rules'],
  rules: [],
  integrations: [],
};

test('each layer imports only the layers below it', () => {
  const problems = [];
  for (const file of files(SRC)) {
    const layer = path.relative(SRC, file).split(path.sep)[0];
    if (!(layer in ALLOWED)) continue;
    for (const target of localImports(file)) {
      const targetLayer = path.relative(SRC, target).split(path.sep)[0];
      if (
        targetLayer.startsWith('..') ||
        targetLayer === layer ||
        targetLayer === 'utils' ||
        targetLayer === 'config.js'
      )
        continue;
      if (!ALLOWED[layer].includes(targetLayer))
        problems.push(`${path.relative(SRC, file)} imports ${path.relative(SRC, target)}`);
    }
  }
  assert.deepEqual(problems, []);
});

test('nothing imports firebase-admin/auth (it crashes on Vercel: ERR_REQUIRE_ESM)', () => {
  const offenders = files(SRC)
    .filter((file) => /from 'firebase-admin\/auth'/.test(readFileSync(file, 'utf8')))
    .map((file) => path.relative(SRC, file));
  assert.deepEqual(offenders, []);
});

test('only repositories and integrations/firebaseAdmin.js import firebase-admin', () => {
  const offenders = files(SRC)
    .filter((file) => /from 'firebase-admin/.test(readFileSync(file, 'utf8')))
    .map((file) => path.relative(SRC, file))
    .filter((file) => !file.startsWith('repositories') && file !== path.join('integrations', 'firebaseAdmin.js'));
  assert.deepEqual(offenders, []);
});

test('the server imports packages/shared by relative path, never by workspace package name', () => {
  // Vercel copies packages/shared into the function but not the workspace link
  // node_modules/@road-to-toeic/shared, so a package-name import crashes the server at start
  // (ERR_MODULE_NOT_FOUND, seen on the first deploy).
  const offenders = files(SRC)
    .filter((file) => /from '@road-to-toeic\//.test(readFileSync(file, 'utf8')))
    .map((file) => path.relative(SRC, file));
  assert.deepEqual(offenders, []);
});

// A repository runs the read or write it is given (docs/code-rules.md). Deciding the time or naming a use case belongs to a service.
test('repositories do not read the clock', () => {
  const offenders = files(path.join(SRC, 'repositories'))
    .filter((file) => /new Date\(|Date\.now\(/.test(readFileSync(file, 'utf8').replace(/\/\/.*$/gm, '')))
    .map((file) => path.relative(SRC, file));
  // contentRepository.js asks `now` of its caller for its in-memory cache; it is passed in, never read here.
  assert.deepEqual(offenders, []);
});

test('repository functions are storage operations, not use cases', () => {
  const USE_CASE = /\b(top|best|score|isSaved|markDeleted|publish|leaderboard|ranking)\w*\s*[(:]/i;
  const offenders = files(path.join(SRC, 'repositories'))
    .flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .map((line, i) => ({ file, line, i })),
    )
    .filter(({ line }) => /^\s{4}(async\s+)?\w+\s*\(/.test(line) && USE_CASE.test(line.trim().replace(/^async\s+/, '')))
    .map(({ file, line, i }) => `${path.relative(SRC, file)}:${i + 1} ${line.trim()}`);
  assert.deepEqual(
    offenders,
    [],
    'name repository functions after the storage operation (get, list, save, readChanges), and put the rule in a service',
  );
});

test('file names are camelCase (tests end in .test.js)', () => {
  const TEST = path.join(SRC, '../test');
  const offenders = [...files(SRC), ...files(TEST)]
    .map((file) => path.basename(file))
    .filter((name) => !/^[a-z][A-Za-z0-9]*(\.test)?\.js$/.test(name));
  assert.deepEqual(offenders, [], 'name files like contentController.js or saveWordForLearner.js (docs/code-rules.md)');
});

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? files(full) : full.endsWith('.js') ? [full] : [];
  });
}

function localImports(file) {
  return [...readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)'/g)].map(([, spec]) =>
    path.resolve(path.dirname(file), spec),
  );
}

// docs/code-rules.md: every function says what it is for, what it takes and what it gives back.
test('every function has a JSDoc block: its role, @param for its inputs, @returns', () => {
  const FUNCTION_START = [
    /^\s*(?:export\s+)?(?:async\s+)?function\s+\w+\s*\((.*)$/, // function declarations
    /^\s+(?:async\s+)?(?!if\b|for\b|while\b|switch\b|catch\b)\w+\s*\((.*)\)\s*\{\s*$/, // object methods
    /^\s+const\s+\w+\s*=\s*(?:async\s+)?\(([^()]*)\)\s*=>/, // helper arrows inside a function
    /^\s+return\s+async\s+function\s+\w+\s*\((.*)$/, // a returned named function
  ];
  const offenders = [];
  for (const file of files(SRC)) {
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, index) => {
      const match = FUNCTION_START.map((pattern) => line.match(pattern)).find(Boolean);
      if (!match) return;
      const where = `${path.relative(SRC, file)}:${index + 1}`;
      if (lines[index - 1]?.trim() !== '*/') return offenders.push(`${where} has no JSDoc block`);
      let start = index - 1;
      while (start > 0 && !lines[start].trim().startsWith('/**')) start -= 1;
      const block = lines.slice(start, index).join('\n');
      const signatureContinues = line.trimEnd().endsWith('(');
      const takesInput = signatureContinues || match[1].split(')')[0].trim() !== '';
      const roleLine = lines[start + 1]?.trim().replace(/^\*\s?/, '') || '';
      if (!roleLine || roleLine.startsWith('@')) offenders.push(`${where} JSDoc does not say what the function is for`);
      if (takesInput && !block.includes('@param')) offenders.push(`${where} JSDoc has no @param`);
      if (!block.includes('@returns')) offenders.push(`${where} JSDoc has no @returns`);
    });
  }
  assert.deepEqual(offenders, []);
});
