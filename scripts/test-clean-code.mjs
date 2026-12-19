// Clean Code rules as machine checks on the lines a branch ADDS (docs/code-rules.md, owner 2026-12-19).
// Only added lines are checked, so old code does not block a change; every function a change writes must follow them.
//
//   node scripts/test-clean-code.mjs [--base <ref>]   (part of `npm test`)
//     base: merge-base of HEAD and origin/main; the diff covers commits, staged and unstaged changes and new files.
//     exit 0 = clean, 1 = findings. A real exception carries `// clean-code-ok: <reason>` on its line; the reviewer
//     reads every such reason (.claude/ship-profile.md §11 reviewer).
//
// Checks (what the reviewer no longer has to look for by eye):
//   jsdoc            a new or changed function without a JSDoc block: role line, @param for inputs, @returns
//   magic-number     a number other than 0, 1, 2 outside a `const UPPER_CASE` line (name it where it is decided)
//   short-name       a declared name from the banned list (`deps`, `uid`, `d`, `repo`, `res`…): use whole words
//   empty-catch      a catch block with nothing but comments in it (handle the error, or let it go up)
//   step-comment     `// Step 1` inside code: each step becomes a function named after it
//   exported-arrow   `export const name = (…) =>`: write `export function name(…)`
//   absolute-path    a path of one machine (`/Users/…`, `C:/Users/…`) in code or tests

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const CODE_FILE = /^(web|server|packages|extension|scripts)\/.+\.(js|mjs|jsx)$/;
const TEST_FILE = /(\.test\.|\/test\/|scripts\/test-)/;
const SKIPPED_FILE = /(^|\/)(node_modules|\.next[^/]*)\/|\.min\.js$|^scripts\/test-clean-code\.mjs$/;
const MAX_GIT_OUTPUT_BYTES = 64 * 1024 * 1024; // a whole branch diff fits
const ESCAPE = /\/\/\s*clean-code-ok:\s*\S/;
const ALLOWED_NUMBERS = new Set(['0', '1', '2']);
// `t` is the translation function (`const t = useTranslation()`), `i`/`j` are loop counters, `_` an unused slot.
const BANNED_NAMES = new Set([
  'deps', 'dep', 'uid', 'repo', 'res', 'req', 'tmp', 'val', 'obj', 'arr', 'cb', 'fn', 'idx', 'cnt', 'msg', 'err',
  'doc', 'str', 'num', 'el', 'evt', 'ctx', 'cfg', 'opts',
  ...'abcdefghklmnopqrsuvwxyz'.split(''),
]);
const FUNCTION_START = [
  /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\w*\s*\((.*)$/,
  /^\s+(?:async\s+)?(?!if\b|for\b|while\b|switch\b|catch\b|return\b)\w+\s*\((.*)\)\s*\{\s*$/,
  /^\s*(?:export\s+)?const\s+\w+\s*=\s*(?:async\s+)?\(([^()]*)\)\s*=>/,
];

main();

/**
 * Runs every check on the added lines of the branch and prints the findings.
 * @returns {void} sets the exit code to 1 when there is a finding
 */
function main() {
  const base = baseOfBranch();
  const findings = changedCodeFiles(base).flatMap((file) => findingsInFile(file, addedLineNumbers(base, file)));
  for (const finding of findings) console.log(`  [${finding.check}] ${finding.file}:${finding.line}  ${finding.message}`);
  if (findings.length) {
    console.log(`✗ clean code: ${findings.length} finding(s) on added lines (docs/code-rules.md). Fix them, or mark a real`);
    console.log('  exception with `// clean-code-ok: <reason>` on that line.');
    process.exitCode = 1;
    return;
  }
  console.log('✓ clean code: no finding on the lines this branch adds');
}

/**
 * The commit the branch's diff starts from.
 * @returns {string} `--base <ref>` when given, else the merge-base of HEAD and origin/main (HEAD when there is none)
 */
function baseOfBranch() {
  const baseArgument = process.argv.indexOf('--base');
  if (baseArgument > -1) return process.argv[baseArgument + 1];
  try {
    return git('merge-base', 'HEAD', 'origin/main').trim();
  } catch {
    return 'HEAD'; // no origin/main (a fresh clone without remote): only uncommitted changes are checked
  }
}

/**
 * The code files the branch changes or adds, tracked or not.
 * @param {string} base - the commit the diff starts from
 * @returns {string[]} repo-relative paths that still exist
 */
function changedCodeFiles(base) {
  const changed = git('diff', '--name-only', '--diff-filter=AMR', base).split('\n');
  const untracked = git('ls-files', '--others', '--exclude-standard').split('\n');
  return [...new Set([...changed, ...untracked])]
    .filter((file) => CODE_FILE.test(file) && !SKIPPED_FILE.test(file) && existsSync(file));
}

/**
 * The line numbers (from 1) a file has that the base does not: every line of a new file.
 * @param {string} base - the commit the diff starts from
 * @param {string} file - repo-relative path
 * @returns {Set<number>} added line numbers in the working-tree file
 */
function addedLineNumbers(base, file) {
  const isTracked = git('ls-files', '--', file).trim() !== '';
  const isNewSinceBase = isTracked && git('diff', '--name-only', '--diff-filter=A', base, '--', file).trim() !== '';
  if (!isTracked || isNewSinceBase) return new Set(readLines(file).map((_, index) => index + 1));
  const added = new Set();
  let newLine = 0;
  for (const diffLine of git('diff', '-U0', base, '--', file).split('\n')) {
    const hunk = diffLine.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunk) newLine = Number(hunk[1]);
    else if (diffLine.startsWith('+') && !diffLine.startsWith('+++')) added.add(newLine++);
  }
  return added;
}

/**
 * Every rule broken on the added lines of one file.
 * @param {string} file - repo-relative path
 * @param {Set<number>} added - its added line numbers
 * @returns {{ check: string, file: string, line: number, message: string }[]} the findings
 */
function findingsInFile(file, added) {
  const lines = readLines(file);
  const isTest = TEST_FILE.test(file);
  const findings = [];
  for (const lineNumber of added) {
    const line = lines[lineNumber - 1] ?? '';
    if (ESCAPE.test(line)) continue;
    const report = (check, message) => findings.push({ check, file, line: lineNumber, message });
    const code = codeWithoutStringsAndComments(line);
    if (/\/Users\/|\/home\/\w|[A-Za-z]:[\\/]+Users[\\/]/.test(line)) report('absolute-path', 'a path of one machine; use a relative path');
    if (/^\s*\/\/\s*Step \d/i.test(line)) report('step-comment', 'make each step a function named after it');
    if (isTest || isCommentLine(line)) continue;
    const missingDoc = missingJsdoc(lines, lineNumber - 1);
    if (missingDoc) report('jsdoc', missingDoc);
    const magicNumber = magicNumberIn(code);
    if (magicNumber) report('magic-number', `${magicNumber}: give it a named constant where it is decided`);
    const shortName = bannedNameIn(code);
    if (shortName) report('short-name', `\`${shortName}\`: use a whole word that says what it holds`);
    if (isEmptyCatch(lines, lineNumber - 1)) report('empty-catch', 'handle the error here, or do not catch it');
    if (/^\s*export\s+const\s+\w+\s*=\s*(?:async\s+)?(?:\([^)]*\)|\w+)\s*=>/.test(line)) {
      report('exported-arrow', 'write `export function name(…) { … }`');
    }
  }
  return findings;
}

/**
 * Why a function starting on this line lacks the JSDoc it needs, or null when it has it or is no function.
 * @param {string[]} lines - the file's lines
 * @param {number} index - index of the line to look at (from 0)
 * @returns {string | null} what is missing
 */
function missingJsdoc(lines, index) {
  const match = FUNCTION_START.map((pattern) => lines[index].match(pattern)).find(Boolean);
  if (!match) return null;
  if (lines[index - 1]?.trim() !== '*/') return 'a function without a JSDoc block (role, @param, @returns)';
  let start = index - 1;
  while (start > 0 && !lines[start].trim().startsWith('/**')) start -= 1;
  const block = lines.slice(start, index).join('\n');
  const roleLine = (lines[start].trim().replace(/^\/\*\*\s?/, '') || lines[start + 1]?.trim().replace(/^\*\s?/, '')) ?? '';
  const takesInput = lines[index].trimEnd().endsWith('(') || match[1].split(')')[0].trim() !== '';
  if (!roleLine || roleLine.startsWith('@')) return 'its JSDoc does not say what the function is for';
  if (takesInput && !block.includes('@param')) return 'its JSDoc has no @param';
  if (!block.includes('@returns')) return 'its JSDoc has no @returns';
  return null;
}

/**
 * The first number on a line that should have a name, or null.
 * @param {string} code - one line without strings and comments
 * @returns {string | null} the number as written
 */
function magicNumberIn(code) {
  if (/^\s*(export\s+)?const\s+[A-Z][A-Z0-9_]*\s*=/.test(code)) return null; // naming the number is the fix
  const isHttpStatusLine = /httpError\(|\.code\(|status(Code)?\b/.test(code);
  for (const [number] of code.matchAll(/(?<![\w.$])\d[\d_]*(?:\.\d+)?(?:e\d+)?n?\b/g)) {
    if (ALLOWED_NUMBERS.has(number)) continue;
    if (isHttpStatusLine && /^[1-5]\d\d$/.test(number)) continue;
    return number;
  }
  return null;
}

/**
 * The first banned short name a line declares, or null.
 * @param {string} code - one line without strings and comments
 * @returns {string | null} the name
 */
function bannedNameIn(code) {
  const declared = [
    ...[...code.matchAll(/\b(?:const|let|var)\s+(\w+)/g)].map((match) => match[1]),
    ...[...code.matchAll(/\bcatch\s*\(\s*(\w+)\s*\)/g)].map((match) => match[1]),
    ...[...code.matchAll(/(?:\bfunction\s*\w*\s*|^|[=(,:?]\s*(?:async\s*)?)\(([^()]*)\)\s*(?:=>|\{)/g)].flatMap((match) =>
      // Names inside `{ }` are property names of the object passed in (`{ uid }` of a stored row): not chosen here.
      match[1].replace(/\{[^}]*\}/g, '').split(',').map((parameter) => parameter.trim().replace(/[[\].\s]|=.*$/g, '')),
    ),
    ...[...code.matchAll(/(?:^|[=(,:?]\s*)(?:async\s+)?(\w+)\s*=>/g)].map((match) => match[1]),
  ];
  return declared.find((name) => BANNED_NAMES.has(name)) ?? null;
}

/**
 * Is the catch block that opens on this line empty but for comments.
 * @param {string[]} lines - the file's lines
 * @param {number} index - index of the line to look at (from 0)
 * @returns {boolean}
 */
function isEmptyCatch(lines, index) {
  const line = codeWithoutStringsAndComments(lines[index]);
  if (/\bcatch\b[^{]*\{\s*\}/.test(line)) return true;
  if (!/\bcatch\b[^{]*\{\s*$/.test(line)) return false;
  for (const next of lines.slice(index + 1)) {
    const trimmed = next.trim();
    if (trimmed.startsWith('}')) return true;
    if (trimmed && !/^(\/\/|\/\*|\*)/.test(trimmed)) return false;
  }
  return false;
}

/**
 * Is this line only a comment (a JSDoc or block comment line, or a `//` line).
 * @param {string} line - one source line
 * @returns {boolean}
 */
function isCommentLine(line) {
  return /^\s*(\/\/|\/\*|\*)/.test(line);
}

/**
 * A line with the text of its strings and its trailing comment removed, so only code is checked.
 * @param {string} line - one source line
 * @returns {string} the code part
 */
function codeWithoutStringsAndComments(line) {
  return line
    .replace(/(['"`])(?:\\.|(?!\1).)*\1/g, "''")
    .replace(/\/\/.*$/, '')
    .replace(/\/\*.*?\*\//g, '');
}

/**
 * A file's lines.
 * @param {string} file - repo-relative path
 * @returns {string[]} its lines, without line ends
 */
function readLines(file) {
  return readFileSync(file, 'utf8').split(/\r?\n/);
}

/**
 * Runs git and returns what it prints.
 * @param {...string} gitArguments - the git command and its arguments
 * @returns {string} standard output
 */
function git(...gitArguments) {
  return execFileSync('git', gitArguments, {
    encoding: 'utf8',
    maxBuffer: MAX_GIT_OUTPUT_BYTES,
    stdio: ['ignore', 'pipe', 'ignore'], // git's line-ending warnings are not findings
  });
}
