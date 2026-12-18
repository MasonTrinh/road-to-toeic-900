import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const FIELDS = ['no', 'sourceUrls'];

export function removeFromLocalLibrary({ root, dryRun }) {
  const dir = path.join(root, 'content', 'library', 'vocabulary');
  const backupDir = path.join(root, 'content', '.backup', `remove-vocabulary-no-and-source-urls-${new Date().toISOString().slice(0, 10)}`);
  const result = { files: 0, filesChanged: 0, words: 0, wordsWithNo: 0, wordsWithSourceUrls: 0, wordOrderChanged: 0, failures: 0 };

  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    result.files += 1;
    const file = path.join(dir, name);
    try {
      const data = JSON.parse(readFileSync(file, 'utf8'));
      const words = data.items || [];
      result.words += words.length;
      result.wordsWithNo += words.filter((word) => 'no' in word).length;
      result.wordsWithSourceUrls += words.filter((word) => 'sourceUrls' in word).length;
      const targets = words.filter((word) => FIELDS.some((field) => field in word));
      if (!targets.length) continue;
      result.filesChanged += 1;
      const idsBefore = words.map((word) => word.id).join('|');
      for (const word of targets) for (const field of FIELDS) delete word[field];
      // Only fields are deleted, so the list order cannot change; count it to prove that.
      if (words.map((word) => word.id).join('|') !== idsBefore) result.wordOrderChanged += 1;
      if (dryRun) continue;
      mkdirSync(backupDir, { recursive: true });
      copyFileSync(file, path.join(backupDir, name));
      writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
    } catch (error) {
      result.failures += 1;
      console.error(`step1 ${name}: ${error.message}`);
    }
  }
  return result;
}
