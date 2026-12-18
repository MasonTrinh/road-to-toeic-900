// Per-Phase vocabulary index for Firestore `meta/vocabulary-{phase}` (see services/vocabularyIndexService.js).
// Each word keeps only what the games and word list need; heavy fields (image, example…) are dropped.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { numberByPosition } from '../../packages/shared/vocabularyNumbers.js';
import { phaseOf } from '../../web/features/lesson/phases.js';

/** → Map<phase, word[]> for the lessons in `slugs`. Each word also gets `day` (its lesson slug). */
export async function buildVocabularyIndex(root, slugs) {
  const byPhase = new Map();
  for (const slug of slugs) {
    const dir = path.join(root, 'content', slug);
    const file = path.join(dir, 'vocabulary.json');
    if (!existsSync(file) || !existsSync(path.join(dir, 'day.json'))) continue;
    const day = JSON.parse(await readFile(path.join(dir, 'day.json'), 'utf8'));
    const { items } = JSON.parse(await readFile(file, 'utf8'));
    const phase = phaseOf(day);
    const list = byPhase.get(phase) || [];
    for (const w of numberByPosition(items)) {
      list.push({
        id: w.id, day: slug, no: w.no, word: w.word, pos: w.pos ?? null, ipa: w.ipa ?? {},
        meaningVi: w.meaningVi ?? null, voice: w.voice ?? null, group: w.group ?? null,
      });
    }
    byPhase.set(phase, list);
  }
  return byPhase;
}
