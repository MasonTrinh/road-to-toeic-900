// The keys that say where content came from. Removed at any depth. Values are never touched:
// `voice: 'source'` in exam speech segments stays because `voice` is not in the list.
export const PROVENANCE_KEYS = [
  'source', 'sourceUrl', 'sourceUrls', 'sourceExamId', 'sourceId', 'sourceDocument', 'sourcePages',
  'sourceCardId', 'sourceSentenceId', 'sourceHomeworkItemId', 'sourceExerciseId', 'sourceName', 'sourceDay',
  'importedAt',
];
// Listening sets also lose `hasKey` (whether a set has answers is read from the answers themselves).
export const LISTENING_KEYS = ['hasKey'];
// Only on the top level of an exam paper: the paper's note says where it came from.
export const EXAM_TOP_LEVEL_KEYS = ['note'];
// Visible warning inside set subtitles, e.g. "Class homework · AI-generated answers · listen and choose".
export const SUBTITLE_AI_PHRASE = ' · AI-generated answers';

/**
 * Copy of `value` without the listed keys. `counts` gets one tick per removed key (plus `subtitleAiPhrase`).
 * Key order and array order of everything that stays are kept.
 */
export function stripProvenance(value, { extraKeys = [], topLevelKeys = [], counts = {} } = {}) {
  const drop = new Set([...PROVENANCE_KEYS, ...extraKeys]);
  const walk = (node, depth) => {
    if (Array.isArray(node)) return node.map((item) => walk(item, depth + 1));
    if (node === null || typeof node !== 'object') return node;
    const copy = {};
    for (const [key, child] of Object.entries(node)) {
      if (drop.has(key) || (depth === 0 && topLevelKeys.includes(key))) {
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
export function countUnexpectedChanges(before, after, { extraKeys = [], topLevelKeys = [] } = {}) {
  const drop = new Set([...PROVENANCE_KEYS, ...extraKeys]);
  let problems = 0;
  const compare = (a, b, depth, key) => {
    if (Array.isArray(a)) {
      if (!Array.isArray(b) || a.length !== b.length) { problems += 1; return; }
      a.forEach((item, index) => compare(item, b[index], depth + 1));
    } else if (a !== null && typeof a === 'object') {
      if (b === null || typeof b !== 'object' || Array.isArray(b)) { problems += 1; return; }
      const expectedKeys = Object.keys(a).filter((k) => !drop.has(k) && !(depth === 0 && topLevelKeys.includes(k)));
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
export const extraKeysFor = (collection) => (collection === 'listening' ? LISTENING_KEYS : []);

/** Adds `counts` into `total` (both plain { key: number } maps). */
export function addCounts(total, counts) {
  for (const [key, n] of Object.entries(counts)) total[key] = (total[key] || 0) + n;
}
