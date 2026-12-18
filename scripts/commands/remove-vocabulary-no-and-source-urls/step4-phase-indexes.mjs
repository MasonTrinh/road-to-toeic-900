import { readDayIndex } from '../../lib/content.mjs';
import { buildVocabularyIndex } from '../../lib/vocabulary-index.mjs';

const LIMIT = 900_000; // same 1 MB guard as push-content

// Same builder as push-content, so `no` is the word's position. Reads the content/<slug>/ views,
// which carry the same words as the library whether or not step 1 has run.
export async function rebuildPhaseIndexes({ db, root, dryRun }) {
  const result = { phases: 0, words: 0, wordsWithChangedNo: 0, wordsMissingInFirestore: 0, wordsOnlyInFirestore: 0, overLimit: 0, failures: 0 };
  const built = await buildVocabularyIndex(root, readDayIndex(root));

  for (const [phase, words] of built) {
    try {
      result.phases += 1;
      result.words += words.length;
      if (Buffer.byteLength(JSON.stringify(words)) > LIMIT) { result.overLimit += 1; result.failures += 1; console.error(`step4 meta/vocabulary-${phase} too big`); continue; }
      const current = (await db.collection('meta').doc(`vocabulary-${phase}`).get()).data()?.words || [];
      const currentNoById = new Map(current.map((word) => [word.id, word.no]));
      const builtIds = new Set(words.map((word) => word.id));
      result.wordsWithChangedNo += words.filter((word) => currentNoById.has(word.id) && currentNoById.get(word.id) !== word.no).length;
      result.wordsMissingInFirestore += words.filter((word) => !currentNoById.has(word.id)).length;
      result.wordsOnlyInFirestore += current.filter((word) => !builtIds.has(word.id)).length;
      if (!dryRun) await db.collection('meta').doc(`vocabulary-${phase}`).set({ phase, words });
    } catch (error) {
      result.failures += 1;
      console.error(`step4 meta/vocabulary-${phase}: ${error.message}`);
    }
  }
  return result;
}
