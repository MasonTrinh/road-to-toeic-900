// Decides what to do with the learner's doc from the cloud, without doing it: pure, so it can be reasoned about
// (and run) without React. The cloud is the source of truth and wins, with two exceptions: a Phase picked on
// this device during this visit, and a preference the doc lacks (a new learner, or an old doc): then this
// device's value is sent up once. The percent done per lesson has its own rules (useDayPercent.js).

import { validPhase } from '@road-to-toeic/shared/customer.js';
import { isPalette } from '../appearance/palettes.js';
import { validLanguage } from '../language/translate.js';

/**
 * @param {object|null} doc the learner's `customer/{uid}` doc, or null if there is none
 * @param {{ locale: string, palette: string, phase: number|null, phaseTouched: boolean }} here this device right now
 * @returns {{ apply: { locale?: string, palette?: string, lastPhase?: number }, seed: { locale?: string, palette?: string, lastPhase?: number } }}
 *   `apply` is what to switch on this device, `seed` is what to write to the cloud.
 */
export function preferencesFromCloud(doc, here) {
  const apply = {};
  const seed = {};

  if (doc && validLanguage(doc.locale)) {
    if (doc.locale !== here.locale) apply.locale = doc.locale;
  } else {
    seed.locale = here.locale;
  }

  if (doc && isPalette(doc.palette)) apply.palette = doc.palette;
  else seed.palette = here.palette;

  if (doc && validPhase(doc.lastPhase)) {
    if (!here.phaseTouched) apply.lastPhase = doc.lastPhase;
  } else if (here.phase) {
    seed.lastPhase = here.phase;
  }

  return { apply, seed };
}
