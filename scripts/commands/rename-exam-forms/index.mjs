#!/usr/bin/env node
// Renames the exam papers in content/exam/ so ids say only the year (or series) and the test number
// ("thaylong-2023-3" -> "2023-test-3"), gives every set the id <form>-p<part>-<first question>, and drops the fields
// about where a paper came from (rename.mjs). LOCAL ONLY: it never touches Firestore or Hugging Face.
//
//   node scripts/commands/rename-exam-forms/index.mjs [repo-root]            print the plan, change nothing
//   node scripts/commands/rename-exam-forms/index.mjs [repo-root] --apply    do it
//
// repo-root defaults to this checkout; pass the main checkout when content/ and web/public/assets/ live there.
// --apply backs up every paper it changes to content/.backup/rename-exam-forms-<date>/, writes <new id>.json, deletes the
// old file, moves web/public/assets/exam/<old>/ to <new>/ (a rename on the same disk, nothing is copied) and writes
// renames.json (old id -> new id) into the backup folder, for a later migration of saved attempts.
// Publishing is separate: `npm run push-exam -- --dry`, then `npm run push-exam`, with the owner's word.

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { renamedExamForm } from './rename.mjs';

const BACKUP_FOLDER_PREFIX = 'rename-exam-forms-';
const DATE_LENGTH = 'YYYY-MM-DD'.length;

main();

/**
 * Reads the papers, prints what would change and, with --apply, changes it.
 * @returns {void} sets the exit code to 1 when the plan is unsafe
 */
function main() {
  const commandArguments = process.argv.slice(2);
  const apply = commandArguments.includes('--apply');
  const root = path.resolve(
    commandArguments.find((argument) => !argument.startsWith('--')) ?? path.join(import.meta.dirname, '..', '..', '..'),
  );
  const plan = planRenames(root);
  const problems = unsafePlanProblems(plan, root);
  printPlan(plan, root);
  if (problems.length) {
    for (const problem of problems) console.error(`✗ ${problem}`);
    process.exitCode = 1;
    return;
  }
  if (!apply) {
    console.log('\n(chưa đổi gì: thêm --apply để chạy thật)');
    return;
  }
  const backupDir = path.join(
    root,
    'content',
    '.backup',
    `${BACKUP_FOLDER_PREFIX}${new Date().toISOString().slice(0, DATE_LENGTH)}`,
  );
  for (const entry of plan.filter((planned) => planned.changed)) applyRename(entry, root, backupDir);
  writeRenameMap(plan, backupDir);
  console.log(
    `\n✓ đã đổi ${plan.filter((planned) => planned.changed).length} đề; bản sao lưu và renames.json ở ${path.relative(root, backupDir)}`,
  );
}

/**
 * What each paper of content/exam/ becomes.
 * @param {string} root - the repository root that holds content/exam/
 * @returns {Array<{ file: string, oldFormId: string, newFormId: string, form: object, changed: boolean }>} one entry per paper
 * @throws {Error} when content/exam/ is missing
 */
function planRenames(root) {
  const examDir = path.join(root, 'content', 'exam');
  if (!existsSync(examDir)) throw new Error(`không có ${examDir}`);
  return readdirSync(examDir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const file = path.join(examDir, name);
      const text = readFileSync(file, 'utf8');
      const { oldFormId, newFormId, form } = renamedExamForm(JSON.parse(text));
      return { file, oldFormId, newFormId, form, changed: formatJson(form) !== text || name !== `${newFormId}.json` };
    });
}

/**
 * Reasons the plan must not run: two papers with one new id, or a new file or media folder already taken.
 * @param {Array<{ file: string, oldFormId: string, newFormId: string, changed: boolean }>} plan - from planRenames
 * @param {string} root - the repository root
 * @returns {string[]} empty when the plan is safe
 */
function unsafePlanProblems(plan, root) {
  const problems = [];
  const seenNewIds = new Set();
  for (const { file, oldFormId, newFormId } of plan) {
    if (seenNewIds.has(newFormId)) problems.push(`hai đề cùng thành ${newFormId}`);
    seenNewIds.add(newFormId);
    if (newFormId === oldFormId) continue;
    const newFile = path.join(path.dirname(file), `${newFormId}.json`);
    if (existsSync(newFile)) problems.push(`${path.relative(root, newFile)} đã có`);
    if (existsSync(mediaFolderOf(root, newFormId))) problems.push(`thư mục media ${newFormId} đã có`);
  }
  return problems;
}

/**
 * Prints one line per paper: old id, new id, whether its media folder moves.
 * @param {Array<{ oldFormId: string, newFormId: string, changed: boolean }>} plan - from planRenames
 * @param {string} root - the repository root
 * @returns {void}
 */
function printPlan(plan, root) {
  for (const { oldFormId, newFormId, changed } of plan) {
    if (!changed) {
      console.log(`  giữ  ${oldFormId}`);
      continue;
    }
    const media =
      newFormId !== oldFormId && existsSync(mediaFolderOf(root, oldFormId)) ? '  + chuyển thư mục media' : '';
    console.log(`  đổi  ${oldFormId} → ${newFormId}${media}`);
  }
}

/**
 * Backs up one paper, writes it under its new name, removes the old file and moves its media folder.
 * @param {{ file: string, oldFormId: string, newFormId: string, form: object }} entry - one changed paper
 * @param {string} root - the repository root
 * @param {string} backupDir - e.g. <root>/content/.backup/rename-exam-forms-2026-12-20
 * @returns {void}
 * @throws {Error} when the backup copy already exists (the run is never repeated over its own backup)
 */
function applyRename({ file, oldFormId, newFormId, form }, root, backupDir) {
  const backupFile = path.join(backupDir, 'exam', path.basename(file));
  if (existsSync(backupFile))
    throw new Error(`${path.relative(root, backupFile)} đã có: đổi tên thư mục sao lưu cũ trước`);
  mkdirSync(path.dirname(backupFile), { recursive: true });
  copyFileSync(file, backupFile);
  writeFileSync(path.join(path.dirname(file), `${newFormId}.json`), formatJson(form));
  if (newFormId === oldFormId) return;
  rmSync(file);
  if (existsSync(mediaFolderOf(root, oldFormId)))
    renameSync(mediaFolderOf(root, oldFormId), mediaFolderOf(root, newFormId));
}

/**
 * Writes renames.json: { "<old id>": "<new id>" } for every paper whose id changed.
 * @param {Array<{ oldFormId: string, newFormId: string }>} plan - from planRenames
 * @param {string} backupDir - the folder the backups went to
 * @returns {void}
 */
function writeRenameMap(plan, backupDir) {
  const renames = Object.fromEntries(
    plan
      .filter(({ oldFormId, newFormId }) => oldFormId !== newFormId)
      .map(({ oldFormId, newFormId }) => [oldFormId, newFormId]),
  );
  mkdirSync(backupDir, { recursive: true });
  writeFileSync(path.join(backupDir, 'renames.json'), formatJson(renames));
}

/**
 * The staged media folder of one paper.
 * @param {string} root - the repository root
 * @param {string} formId - e.g. "2023-test-3"
 * @returns {string} <root>/web/public/assets/exam/<formId>
 */
function mediaFolderOf(root, formId) {
  return path.join(root, 'web', 'public', 'assets', 'exam', formId);
}

/**
 * JSON as the content files store it: two-space indent and a final newline.
 * @param {unknown} data - any JSON value
 * @returns {string} the file text
 */
function formatJson(data) {
  return `${JSON.stringify(data, null, 2)}\n`;
}
