// Builds one quiz round. Pure functions, no React: with the same word list, rounds
// differ only by randomness.

import { pick, shuffle } from '@/shared/lib/shuffle';

export const ROUND = 20;
const DISTRACTORS = 3;

/** Three distractors drawn from the same word list, so they are all real meanings, nothing made up. */
const distractorsFor = (vocab, word) => pick(vocab.filter((v) => v.id !== word.id), DISTRACTORS);

const optionsFor = (vocab, word) => shuffle([word, ...distractorsFor(vocab, word)]);

/** Both directions for a word: English to meaning, and back. */
function bothDirections(vocab, word) {
  const ipa = [word.ipa.uk, word.ipa.us !== word.ipa.uk ? word.ipa.us : null]
    .filter(Boolean)
    .join(' · ');

  return [
    {
      key: `${word.id}-en-vi`,
      word,
      dir: 'en-vi',
      prompt: word.word,
      sub: ipa,
      options: optionsFor(vocab, word),
      label: (v) => v.meaningVi,
    },
    {
      key: `${word.id}-vi-en`,
      word,
      dir: 'vi-en',
      prompt: word.meaningVi,
      sub: null,
      options: optionsFor(vocab, word),
      label: (v) => v.word,
    },
  ];
}

/** Questions from the quiz.json bank: fill the word into the blank of an example sentence. */
function clozeQuestions(vocab, bank) {
  return (bank || [])
    .filter((q) => vocab.some((v) => v.id === q.wordId))
    .map((q) => {
      const word = vocab.find((v) => v.id === q.wordId);
      return {
        key: q.id,
        word,
        dir: 'cloze',
        prompt: q.sentence,
        sub: q.hintVi || null,
        options: optionsFor(vocab, word),
        label: (v) => v.word,
      };
    });
}

/**
 * A round is up to 20 questions drawn from a mixed pool of English→Vietnamese,
 * Vietnamese→English and fill-in-the-blank, so the next kind cannot be predicted.
 */
export function buildRound(vocab, bank) {
  const pool = [...vocab.flatMap((word) => bothDirections(vocab, word)), ...clozeQuestions(vocab, bank)];
  return shuffle(pool).slice(0, ROUND);
}
