// Reminds the author which docs talk about the code a branch changed. It never fails: whether a page is
// still true is a judgement, and the answer goes in the final report (CLAUDE.md, "Docs after code").
//
//   node scripts/doc-sync.mjs [--base <ref>]   (also runs at the end of `npm test`)

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const CODE_FILE = /^(web|server|packages|extension|scripts)\/.+\.(js|mjs|jsx|py|css)$/;
const TEST_FILE = /(\.test\.|\/test\/|scripts\/test-)/;
// Decision records are dated history, so a later code change does not make them stale.
const SKIPPED_DOC = /^(docs\/decisions|\.claude|content)\//;
const LINKED_PATH = /\]\(([^)#\s]+)[^)]*\)/g;
const QUOTED_PATH = /`((?:web|server|packages|extension|scripts)\/[^`\s:]+)/g;

main();

/**
 * Prints the docs to re-read and the new code files that no doc mentions.
 * @returns {void}
 */
function main() {
  const base = baseOfBranch();
  const changed = linesOf(git('diff', '--name-only', base));
  const untracked = linesOf(git('ls-files', '--others', '--exclude-standard'));
  const added = [...linesOf(git('diff', '--name-only', '--diff-filter=A', base)), ...untracked];
  const changedCode = [...new Set([...changed, ...untracked])].filter(isCode);
  const mentions = mentionsByDoc();
  const toReview = [...mentions]
    .filter(([page]) => !changed.includes(page))
    .map(([page, paths]) => [page, changedCode.filter((file) => paths.has(file))])
    .filter(([, files]) => files.length);
  const undocumented = added.filter(isCode).filter((file) => ![...mentions.values()].some((paths) => paths.has(file)));
  for (const [page, files] of toReview) console.log(`  [check doc] ${page}  ← ${files.join(', ')}`);
  for (const file of undocumented) console.log(`  [new file, no doc mentions it] ${file}`);
  if (toReview.length || undocumented.length) {
    console.log('! docs: for each line above, update the doc, write a new one, or say why neither is needed.');
    return;
  }
  console.log('✓ docs: no unchanged page mentions the code this branch touches');
}

/**
 * The code paths every doc links to or quotes.
 * @returns {Map<string, Set<string>>} doc path to the repo paths it mentions
 */
function mentionsByDoc() {
  const docs = linesOf(git('ls-files', '*.md')).filter((page) => !SKIPPED_DOC.test(page) && existsSync(page));
  return new Map(docs.map((page) => [page, pathsIn(page, readFileSync(page, 'utf8'))]));
}

/**
 * Repo paths named in one doc.
 * @param {string} page repo path of the Markdown file, used to resolve relative links
 * @param {string} text its content
 * @returns {Set<string>} linked and backticked paths, relative to the repo root
 */
function pathsIn(page, text) {
  const linked = [...text.matchAll(LINKED_PATH)].map((match) => path.join(path.dirname(page), match[1]));
  const quoted = [...text.matchAll(QUOTED_PATH)].map((match) => match[1]);
  return new Set([...linked, ...quoted]);
}

/**
 * The commit the branch's diff starts from.
 * @returns {string} `--base <ref>` when given, else the merge-base with origin/main (HEAD when there is none)
 */
function baseOfBranch() {
  const flag = process.argv.indexOf('--base');
  if (flag !== -1) return process.argv[flag + 1];
  try {
    return git('merge-base', 'HEAD', 'origin/main').trim();
  } catch {
    return 'HEAD';
  }
}

/**
 * Tells whether a change to this file can make a doc stale.
 * @param {string} file repo path
 * @returns {boolean} true for product code and scripts, false for tests and docs
 */
function isCode(file) {
  return CODE_FILE.test(file) && !TEST_FILE.test(file);
}

/**
 * Splits git output into lines.
 * @param {string} output text of a git command
 * @returns {string[]} its non-empty lines
 */
function linesOf(output) {
  return output.split('\n').filter(Boolean);
}

/**
 * Runs one git command in the repo.
 * @param {...string} args git arguments
 * @returns {string} standard output; throws when git fails
 */
function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}
