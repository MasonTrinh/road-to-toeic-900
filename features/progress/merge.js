// MERGE RULES for two copies of progress. Imports nothing, on purpose, so `node`
// can run this file directly from scripts/test-merge.mjs without a bundler.
//
// This is where data is easiest to lose, so it has its own test:
//   npm run test:merge
//
// Progress is ONE flat store per learner, keyed by item id (not by lesson):
//
//   { vocab:  { "d1-v06": "known" | "unknown" | null },
//     word:   { "my-reluctant": { word, pos, ipa, meaningVi, example, voice, createdAt } | null },
//     star:   { "d1-v06": true },
//     listen: { "<qid>": { picked, correct, tries } },   (grammar multiple choice too)
//     dictation: { "<id>": ["line 1", …] },
//     exams:  { "<submission time>": { submitted attempt } },
//     at:     { "vocab/d1-v06": "<ISO>", … },            when each entry was last changed
//     updatedAt }
//
// `exams` holds ATTEMPTS, immutable once submitted: merging two devices is just a
// union of ids.
export const EMPTY = {
  vocab: {},
  star: {},
  word: {},
  listen: {},
  dictation: {},
  exams: {},
  at: {},
};
export const BUCKETS = ['vocab', 'star', 'word', 'listen', 'dictation', 'exams'];

/** Key of an entry in `at`: "vocab/d1-v06". */
export const keyOf = (bucket, id) => `${bucket}/${id}`;

const has = (obj, id) => Object.prototype.hasOwnProperty.call(obj || {}, id);

/** When an entry changed: its own stamp, else the whole store's (old data). */
const stampOf = (state, bucket, id) => state.at?.[keyOf(bucket, id)] || state.updatedAt || '';

/**
 * Merges two copies of progress.
 *
 * Merged ENTRY by entry (not whole copies):
 *   - entry on one side only  → kept
 *   - entry on both sides     → the side CHANGED LATER wins (by that entry's `at`)
 *   - achievements stick      → listen.correct is never unset by the other copy,
 *                               listen.tries takes the max
 *
 * `star` is deliberately NOT sticky: it is a toggle, and unstarring on one device
 * must unstar on the other, so the later change winning is correct.
 *
 * `null` is a tombstone (see resetVocab): a valid value, and a later `null` really
 * deletes, which is how "start over" can sync.
 *
 * SYMMETRIC: mergeDay(a, b) equals mergeDay(b, a). On equal times the contents are
 * compared so both orders give the same result.
 */
export function mergeDay(a = EMPTY, b = EMPTY) {
  const out = { at: {} };

  for (const bucket of BUCKETS) {
    const merged = {};
    const ids = new Set([...Object.keys(a[bucket] || {}), ...Object.keys(b[bucket] || {})]);

    for (const id of ids) {
      const inA = has(a[bucket], id);
      const inB = has(b[bucket], id);
      const x = a[bucket]?.[id];
      const y = b[bucket]?.[id];
      let winner;

      if (!inB) winner = 'a';
      else if (!inA) winner = 'b';
      else {
        const sa = stampOf(a, bucket, id);
        const sb = stampOf(b, bucket, id);
        winner = sa > sb ? 'a' : sb > sa ? 'b' : JSON.stringify(x) >= JSON.stringify(y) ? 'a' : 'b';
      }

      let value = winner === 'a' ? x : y;
      if (bucket === 'listen' && inA && inB && x && y && value) {
        value = { ...value, correct: Boolean(x.correct || y.correct), tries: Math.max(x.tries || 0, y.tries || 0) };
      }
      merged[id] = value;

      const stamp = [inA && stampOf(a, bucket, id), inB && stampOf(b, bucket, id)].filter(Boolean).sort().pop();
      if (stamp) out.at[keyOf(bucket, id)] = stamp;
    }
    out[bucket] = merged;
  }

  out.updatedAt = [a.updatedAt, b.updatedAt].filter(Boolean).sort().pop() || new Date().toISOString();
  return out;
}
