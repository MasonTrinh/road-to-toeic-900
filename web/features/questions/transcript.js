// A transcript is either one string (dictation) or options A–D (multiple choice,
// the audio reads exactly those). Part 2 adds `Q`, the question read before three
// options. Screens should not need to know which form they hold.

import { CHOICES } from '../listening/listeningRules';

/** Turn either form into one readable string. */
export function transcriptText(transcript) {
  if (!transcript) return '';
  if (typeof transcript === 'string') return transcript;

  const options = CHOICES.filter((letter) => transcript[letter])
    .map((letter) => `(${letter}) ${transcript[letter]}`)
    .join('   ');
  return transcript.Q ? `${transcript.Q}   ${options}` : options;
}

/** The text of one option, for the multiple-choice screen. */
export const choiceText = (transcript, letter) =>
  (typeof transcript === 'object' && transcript?.[letter]) || null;

/** The question read before the options (Part 2), for showing it once the question is solved. */
export const spokenQuestion = (transcript) =>
  (typeof transcript === 'object' && transcript?.Q) || null;
