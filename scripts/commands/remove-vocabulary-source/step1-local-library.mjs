import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function removeFromLocalLibrary({ root, dryRun }) {
  const dir = path.join(root, 'content', 'library', 'vocabulary');
  const backupDir = path.join(root, 'content', '.backup', `remove-vocabulary-source-${new Date().toISOString().slice(0, 10)}`);
  const result = { files: 0, filesChanged: 0, words: 0, wordsWithSource: 0, failures: 0 };

  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    result.files += 1;
    const file = path.join(dir, name);
    try {
      const data = JSON.parse(readFileSync(file, 'utf8'));
      const words = data.items || [];
      result.words += words.length;
      const withSource = words.filter((word) => 'source' in word);
      result.wordsWithSource += withSource.length;
      if (!withSource.length) continue;
      result.filesChanged += 1;
      if (dryRun) continue;
      mkdirSync(backupDir, { recursive: true });
      copyFileSync(file, path.join(backupDir, name));
      for (const word of withSource) delete word.source;
      writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
    } catch (error) {
      result.failures += 1;
      console.error(`step1 ${name}: ${error.message}`);
    }
  }
  return result;
}
