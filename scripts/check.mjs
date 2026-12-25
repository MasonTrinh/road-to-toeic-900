import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';

const content = process.argv.includes('--content');
const codeTests = [
  'docs',
  'app-guide',
  'architecture',
  'ui-kit',
  'dev-zone',
  'merge',
  'progress-shape',
  'progress-engine',
  'score',
  'google-profile',
  'cloud-preferences',
  'words',
  'dictation',
  'question-groups',
  'block-puzzle',
  'blast-motion',
  'toeic-types',
  'server',
  'saved-cards',
  'vocabulary-numbers',
  'exam-paper-identity',
  'exam-form-rename',
  'exam-items',
  'exam-summary',
  'set-path',
  'set-modes',
  'content-cache',
  'clean-code',
  'angry-chicken',
  'chicken-screens',
  'chick-pictures',
  'help-chat',
  'help-chat-bubble',
  'practice-round',
  'share',
];
const contentTests = [
  'content-library',
  'set-path',
  'set-modes',
  'cleanup-command',
  'progress-shape',
  'toeic-types',
  'ui-language',
  'lesson-phases',
  'homework-listening',
  'practice',
  'exam',
];

if (content) {
  const required = ['content/days.json', 'content/days', 'content/library', 'content/exam'];
  const missing = required.filter((file) => !existsSync(file));
  if (missing.length) {
    console.error('Restore private data before checking content. Missing:', missing.join(', '));
    process.exit(1);
  }
  // Rebuild the views before any test reads them. Old views can mask broken manifests.
  const build = spawnSync(process.execPath, ['scripts/build-content.mjs'], { stdio: 'inherit' });
  if (build.error) throw build.error;
  if (build.status !== 0) process.exit(1);
  for (const file of readdirSync('scripts').sort()) {
    if (/^test-day-\d+\.mjs$/.test(file)) contentTests.push(file.slice(5, -4));
  }
}

const tests = content ? contentTests : codeTests;
const failures = [];
for (const name of tests) {
  const file = 'scripts/test-' + name + '.mjs';
  const args = content ? [file] : [file, '--code-only'];
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) failures.push('node ' + args.join(' '));
}
if (!content) spawnSync(process.execPath, ['scripts/doc-sync.mjs'], { stdio: 'inherit' });
console.log('\nPassed ' + (tests.length - failures.length) + '/' + tests.length + ' checks.');
if (failures.length) {
  console.error('Reproduce failures individually:\n' + failures.join('\n'));
  process.exitCode = 1;
}
