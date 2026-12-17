// Relative path on purpose: Vercel does not copy the workspace link node_modules/@road-to-toeic/shared.
// Score rules shared with the web app (packages/shared/score.js), applied to what the server reads.

import { displayNameOf, scoreOfProgress } from '../../../packages/shared/score.js';

export const BOARD_SIZE = 20;

/** Same score the web used to compute: known lesson words (not `my-…`) + correct answers. */
export function scoreOf({ knownIds, correctAnswers }) {
  const vocab = Object.fromEntries(knownIds.map((id) => [id, 'known']));
  const listen = Object.fromEntries(Array.from({ length: correctAnswers }, (_, i) => [i, { correct: true }]));
  return scoreOfProgress({ vocab, listen });
}

export function boardNameOf(caller) {
  return displayNameOf({ name: caller.name, email: caller.email }).slice(0, 60);
}
