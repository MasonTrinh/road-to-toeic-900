import { setPathFromId } from '../../../packages/shared/setPath.js';

// The keys that say where content came from. Removed at any depth. Values are never touched:
// `voice: 'source'` in exam speech segments stays because `voice` is not in the list.
export const PROVENANCE_KEYS = [
  'source', 'sourceUrl', 'sourceUrls', 'sourceExamId', 'sourceId', 'sourceDocument', 'sourcePages',
  'sourceCardId', 'sourceSentenceId', 'sourceHomeworkItemId', 'sourceExerciseId', 'sourceName', 'sourceDay',
  'importedAt',
];
// Listening sets also lose `hasKey` (whether a set has answers is read from the answers themselves).
export const LISTENING_KEYS = ['hasKey'];
// Listening and exercise sets lose these keys at SET level only (a theory block's `type`, a reading passage's `kind`
// and an exam section's `kind` stay): `code` (the URL path is the set id without `d<number>-`), `kind`, `type`,
// `mode`, `relatedPart`. `code` and `kind` go only when they equal what the app derives; a different value is kept
// and reported in `keptSetKeys`. `choices` stays: the app reads the letters from the set only, so a listening set
// without it is a failure (`add-listening-choices` adds it before the deploy).
export const SET_LEVEL_KEYS = ['code', 'kind', 'type', 'mode', 'relatedPart'];
export const defaultChoices = (set) => (set.part === 2 ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D']);
export const keptSetKeys = [];
export const isSet = (node) => Array.isArray(node?.questions) && typeof node.id === 'string';

/** Logs every listening set in `sets` that has no `choices` (not patched here) and returns how many there are. */
export function reportSetsWithoutChoices(where, sets) {
  const missing = sets.filter((set) => isSet(set) && !('choices' in set));
  for (const set of missing) console.error(`${where}: set ${set.id} has no choices; run add-listening-choices before this command`);
  return missing.length;
}
const hasNoOptions = (set) => set.questions.every((question) => !question.options);
function isRedundantSetKey(key, node) {
  if (!SET_LEVEL_KEYS.includes(key)) return true;
  if (!isSet(node)) return false;
  if (key === 'code') return node.code === setPathFromId(node.id);
  if (key === 'kind') return node.kind === 'rewrite' ? hasNoOptions(node) : node.kind === 'choice' && !hasNoOptions(node);
  return true;
}
function noteKeptSetKey(key, node) {
  if (!SET_LEVEL_KEYS.includes(key) || !isSet(node) || keptSetKeys.some((kept) => kept.id === node.id && kept.key === key)) return;
  keptSetKeys.push({ id: node.id, key, value: node[key] });
}
// Visible warning inside set subtitles, e.g. "Class homework · AI-generated answers · listen and choose".
export const SUBTITLE_AI_PHRASE = ' · AI-generated answers';

/**
 * Copy of `value` without the listed keys. `counts` gets one tick per removed key (plus `subtitleAiPhrase`).
 * Key order and array order of everything that stays are kept.
 */
export function stripProvenance(value, { extraKeys = [], topLevelKeys = [], counts = {}, rootNode = null } = {}) {
  const drop = new Set([...PROVENANCE_KEYS, ...extraKeys]);
  const walk = (node, depth) => {
    if (Array.isArray(node)) return node.map((item) => walk(item, depth + 1));
    if (node === null || typeof node !== 'object') return node;
    const copy = {};
    for (const [key, child] of Object.entries(node)) {
      const owner = depth === 0 && rootNode ? rootNode : node;
      if (drop.has(key) && !isRedundantSetKey(key, owner)) noteKeptSetKey(key, owner);
      if ((drop.has(key) && isRedundantSetKey(key, owner)) || (depth === 0 && topLevelKeys.includes(key))) {
        counts[key] = (counts[key] || 0) + 1;
        continue;
      }
      if (key === 'subtitle' && typeof child === 'string' && child.includes(SUBTITLE_AI_PHRASE)) {
        counts.subtitleAiPhrase = (counts.subtitleAiPhrase || 0) + 1;
        copy[key] = child.split(SUBTITLE_AI_PHRASE).join('');
        continue;
      }
      copy[key] = walk(child, depth + 1);
    }
    return copy;
  };
  return { value: walk(value, 0), counts };
}

/**
 * Independent check that `after` is `before` minus the listed keys: same keys in the same order,
 * same array lengths and order, same scalars (a subtitle may lose the AI phrase). Returns the number of differences.
 */
export function countUnexpectedChanges(before, after, { extraKeys = [], topLevelKeys = [], rootNode = null } = {}) {
  const drop = new Set([...PROVENANCE_KEYS, ...extraKeys]);
  let problems = 0;
  const compare = (a, b, depth, key) => {
    if (Array.isArray(a)) {
      if (!Array.isArray(b) || a.length !== b.length) { problems += 1; return; }
      a.forEach((item, index) => compare(item, b[index], depth + 1));
    } else if (a !== null && typeof a === 'object') {
      if (b === null || typeof b !== 'object' || Array.isArray(b)) { problems += 1; return; }
      const owner = depth === 0 && rootNode ? rootNode : a;
      const expectedKeys = Object.keys(a).filter((k) => !(drop.has(k) && isRedundantSetKey(k, owner)) && !(depth === 0 && topLevelKeys.includes(k)));
      if (expectedKeys.join('\u0000') !== Object.keys(b).join('\u0000')) { problems += 1; return; }
      for (const k of expectedKeys) compare(a[k], b[k], depth + 1, k);
    } else if (a !== b) {
      const subtitleEdit = key === 'subtitle' && typeof a === 'string' && a.split(SUBTITLE_AI_PHRASE).join('') === b;
      if (!subtitleEdit) problems += 1;
    }
  };
  compare(before, after, 0);
  return problems;
}

export const byteLength = (value) => Buffer.byteLength(JSON.stringify(value));
export const extraKeysFor = (collection) => (collection === 'listening' ? [...LISTENING_KEYS, ...SET_LEVEL_KEYS] : collection === 'exercises' ? SET_LEVEL_KEYS : []);

/** Adds `counts` into `total` (both plain { key: number } maps). */
export function addCounts(total, counts) {
  for (const [key, n] of Object.entries(counts)) total[key] = (total[key] || 0) + n;
}
