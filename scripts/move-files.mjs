#!/usr/bin/env node
// Moves files and fixes every reference to them, so a reorganisation is one command instead of a hand edit.
//   npm run move -- moves.json            show what would change
//   npm run move -- moves.json --apply    do it (uses `git mv`)
// moves.json maps old path -> new path, from the repo root:
//   { "web/features/<feature>/old-name.js": "web/features/<feature>/rules/new-name.js" }
// It rewrites, in web/, server/ and scripts/ (.js .mjs .cjs): `import … from '@/…'` and relative imports, including those
// inside the moved files themselves; and in the Markdown docs: the path as written, and links relative to the doc.
// It does NOT touch paths written inside comments or strings of code: run `npm run test:architecture` after, which
// lists any path in a comment that no longer exists. Commit the move on its own, before other edits.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const [, , movesFile, ...flags] = process.argv;
if (!movesFile) {
  console.error('usage: npm run move -- moves.json [--apply]');
  process.exit(1);
}
const apply = flags.includes('--apply');
const abs = (p) => path.join(ROOT, p);
const slash = (p) => p.split(path.sep).join('/');
const moves = new Map(
  Object.entries(JSON.parse(readFileSync(movesFile, 'utf8'))).map(([from, to]) => [abs(from), abs(to)]),
);
for (const from of moves.keys()) {
  if (!existsSync(from)) {
    console.error(`missing source: ${slash(path.relative(ROOT, from))}`);
    process.exit(1);
  }
}

const SKIP = new Set(['node_modules', '.next', '.git', 'content', '.cache']);
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
const isFile = (p) => existsSync(p) && statSync(p).isFile();

const IMPORT = /(from\s+|import\s*\(\s*|import\s+)(['"])((?:@\/|\.\.?\/)[^'"]+)\2/g;

/** The file an import specifier points at, from the file `from` (as it was before any move). */
function resolve(spec, from) {
  const base = spec.startsWith('@/') ? path.join(abs('web'), spec.slice(2)) : path.resolve(path.dirname(from), spec);
  for (const suffix of ['', '.js', '.mjs', '.json', '.css', '/index.js'])
    if (isFile(base + suffix)) return base + suffix;
  return null;
}

const codeFiles = [...walk(abs('web')), ...walk(abs('server')), ...walk(abs('scripts'))].filter((filePath) => /\.(js|mjs|cjs)$/.test(filePath));
const edits = [];
for (const file of codeFiles) {
  const text = readFileSync(file, 'utf8');
  const fileAfter = moves.get(file) || file;
  const next = text.replace(IMPORT, (whole, lead, quote, spec) => {
    const target = resolve(spec, file);
    if (!target) return whole;
    const targetAfter = moves.get(target) || target;
    if (targetAfter === target && fileAfter === file) return whole;
    const keepsExtension = /\.(js|mjs|json|css)$/.test(spec);
    const strip = (s) => (keepsExtension ? s : s.replace(/\/index\.js$/, '').replace(/\.js$/, ''));
    let out;
    if (spec.startsWith('@/')) out = '@/' + strip(slash(path.relative(abs('web'), targetAfter)));
    else {
      out = strip(slash(path.relative(path.dirname(fileAfter), targetAfter)));
      if (!out.startsWith('.')) out = './' + out;
    }
    return lead + quote + out + quote;
  });
  if (next !== text) edits.push([file, next]);
}

const docs = [
  ...['docs', '.claude', 'web', 'extension', 'server'].flatMap((d) => (existsSync(abs(d)) ? walk(abs(d)) : [])),
  ...['README.md', 'AGENTS.md', 'CLAUDE.md'].map(abs),
].filter((f) => f.endsWith('.md') && isFile(f));
const docEdits = [];
for (const file of docs) {
  const text = readFileSync(file, 'utf8');
  let next = text;
  for (const [from, to] of moves) {
    const asWritten = [slash(path.relative(ROOT, from)), slash(path.relative(ROOT, to))];
    const asLinked = [slash(path.relative(path.dirname(file), from)), slash(path.relative(path.dirname(file), to))];
    next = next.split(asWritten[0]).join(asWritten[1]);
    if (asLinked[0] !== asWritten[0]) next = next.split(asLinked[0]).join(asLinked[1]);
  }
  if (next !== text) docEdits.push([file, next]);
}

console.log(`${moves.size} move(s), ${edits.length} code file(s) and ${docEdits.length} doc(s) to rewrite`);
if (!apply) {
  for (const [file] of [...edits, ...docEdits].slice(0, 15)) console.log('  ' + slash(path.relative(ROOT, file)));
  console.log('Nothing changed. Add --apply to do it.');
  process.exit(0);
}
for (const [file, text] of [...edits, ...docEdits]) writeFileSync(file, text);
for (const [from, to] of moves) {
  mkdirSync(path.dirname(to), { recursive: true });
  execFileSync('git', ['mv', from, to]);
}
console.log('Done. Now run: npm run test:architecture && npm test');
