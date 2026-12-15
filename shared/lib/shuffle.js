// Fisher-Yates. Returns a NEW array: a lesson's vocabulary is reused in several
// places, and shuffling in place would break them.

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffle and take the first n, used to draw distractors. */
export const pick = (arr, n) => shuffle(arr).slice(0, n);
