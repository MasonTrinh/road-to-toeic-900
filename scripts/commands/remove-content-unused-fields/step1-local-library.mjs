import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isGradable } from '../../../web/features/listening/listeningRules.js';
import { addCounts, byteLength, countUnexpectedChanges, extraKeysFor, levelKeysFor, reportSetsWithoutChoices, stripProvenance } from './strip.mjs';

/** content/library/<collection>/*.json, content/days/*.json and content/exam/*.json, backup first. content/<slug>/ views are rebuilt by build-content. */
export function removeFromLocalLibrary({ root, dryRun, backupDir }) {
  const result = {
    files: 0, filesChanged: 0, bytesSaved: 0, filesNotInWriteFormat: 0,
    removedPerCollection: {}, listeningSetsHasKeyNotEqualToAnswers: 0, unexpectedChanges: 0, failures: 0,
  };
  const targets = [
    ...readdirSync(path.join(root, 'content', 'library')).flatMap((collection) =>
      jsonFiles(path.join(root, 'content', 'library', collection)).map((file) => ({ collection, file, topLevelKeys: [] }))),
    ...jsonFiles(path.join(root, 'content', 'days')).map((file) => ({ collection: 'days', file, topLevelKeys: [] })),
    ...jsonFiles(path.join(root, 'content', 'exam')).map((file) => ({ collection: 'exam', file, topLevelKeys: ['note'] })),
  ];

  for (const { collection, file, topLevelKeys } of targets) {
    result.files += 1;
    try {
      const text = readFileSync(file, 'utf8');
      const data = JSON.parse(text);
      if (`${JSON.stringify(data, null, 2)}\n` !== text) result.filesNotInWriteFormat += 1;
      if (collection === 'listening') {
        result.listeningSetsHasKeyNotEqualToAnswers += data.items.filter((set) => Boolean(set.hasKey) !== isGradable(set)).length;
        result.failures += reportSetsWithoutChoices(path.relative(root, file), data.items);
      }
      const extraKeys = extraKeysFor(collection);
      const options = { extraKeys, ...levelKeysFor(collection), topLevelKeys };
      const { value: cleaned, counts } = stripProvenance(data, options);
      result.unexpectedChanges += countUnexpectedChanges(data, cleaned, options);
      if (!Object.keys(counts).length) continue;
      result.filesChanged += 1;
      result.bytesSaved += byteLength(data) - byteLength(cleaned);
      result.removedPerCollection[collection] ||= {};
      addCounts(result.removedPerCollection[collection], counts);
      if (dryRun) continue;
      const backupFile = path.join(backupDir, path.relative(path.join(root, 'content'), file));
      if (existsSync(backupFile)) throw new Error(`backup ${path.relative(root, backupFile)} already exists; use another backup folder name`);
      mkdirSync(path.dirname(backupFile), { recursive: true });
      copyFileSync(file, backupFile);
      writeFileSync(file, `${JSON.stringify(cleaned, null, 2)}\n`);
    } catch (error) {
      result.failures += 1;
      console.error(`step1 ${path.relative(root, file)}: ${error.message}`);
    }
  }
  return result;
}

function jsonFiles(dir) {
  return readdirSync(dir).filter((name) => name.endsWith('.json') && statSync(path.join(dir, name)).isFile()).map((name) => path.join(dir, name));
}
