import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { countRemovedFields, hasRemovedField, withoutRemovedFields } from './fields.mjs';

// Local files only. A stale local copy cannot hurt here: nothing is published from it.
export function removeFromLocalLibrary({ root, dryRun }) {
  const dir = path.join(root, 'content', 'library', 'vocabulary');
  const backupDir = path.join(root, 'content', '.backup', `remove-vocabulary-unused-fields-${new Date().toISOString().slice(0, 10)}`);
  const result = { files: 0, filesChanged: 0, words: 0, wordsWithField: {}, wordOrderChanged: 0, failures: 0 };

  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    result.files += 1;
    const file = path.join(dir, name);
    try {
      const data = JSON.parse(readFileSync(file, 'utf8'));
      const words = data.items || [];
      result.words += words.length;
      countRemovedFields(words, result.wordsWithField);
      if (!words.some(hasRemovedField)) continue;
      result.filesChanged += 1;
      const cleaned = words.map(withoutRemovedFields);
      // Only fields are deleted, so the list order cannot change; count it to prove that.
      if (cleaned.map((word) => word.id).join('|') !== words.map((word) => word.id).join('|')) result.wordOrderChanged += 1;
      if (dryRun) continue;
      mkdirSync(backupDir, { recursive: true });
      copyFileSync(file, path.join(backupDir, name));
      writeFileSync(file, `${JSON.stringify({ ...data, items: cleaned }, null, 2)}\n`);
    } catch (error) {
      result.failures += 1;
      console.error(`step1 ${name}: ${error.message}`);
    }
  }
  return result;
}
