// Ranking score. Pure functions, no React, no network; tested by:
//   npm run test:score
//
// An ABSOLUTE score, not a percentage. With percentages, someone who finished one
// lesson (100%) would rank above someone at 80% of two, rewarding the wrong
// thing. An absolute score rewards doing more and keeps adding up as lessons are
// added.
//
// Each known word and each correct answer is 1 point, unweighted: nothing shows
// that a hard question is worth twice a learned word. Made-up weights would only
// make the board harder to read, not fairer.

/**
 * Score of a whole progress store (one flat store keyed by item id, see
 * packages/shared/progress/merge.js).
 *
 * It deliberately needs NO lesson content: it counts work done, not a share of
 * the total. So it can be computed without loading content, and adding a lesson
 * or moving items between lessons does not change anyone's score.
 */
export function scoreOfProgress(progress) {
  if (!progress) return 0;

  // Self-saved words (`my-…`) score nothing: anyone can add as many as they like.
  const known = Object.entries(progress.vocab || {}).filter(([id, s]) => s === 'known' && !id.startsWith('my-')).length;
  const listen = Object.values(progress.listen || {}).filter((a) => a?.correct).length;

  return known + listen;
}

/** Name shown on the board. Without one, the part of the email before @. */
export function displayNameOf({ name, email }) {
  const clean = (name || '').trim();
  if (clean) return clean;
  const local = (email || '').split('@')[0];
  return local || 'Guest learner';
}
