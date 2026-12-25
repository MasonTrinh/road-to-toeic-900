// Decides what to do with the learner's doc from the cloud, without doing it: pure, so it can be reasoned about
// (and run) without React. The cloud is the source of truth and wins, with two exceptions: a Phase picked on
// this device during this visit, and a preference the doc lacks (a new learner, or an old doc): then this
// device's value is sent up once. The percent done per lesson has its own rules (useDayPercent.js).

import { validPhase } from '@road-to-toeic/shared/customer.js';
import { isDesign } from '../appearance/designs.js';
import { isPalette } from '../appearance/palettes.js';

/**
 * @param {object|null} doc the learner's `customer/{uid}` doc, or null if there is none
 * @param {{ palette: string, design: ?string, phase: number|null, phaseTouched: boolean }} here this device right
 *   now; `design` null when none was picked here: the default is not a choice, so it is not sent up
 * @returns {{ apply: Preferences, seed: Preferences }} `apply` is what to switch on this device (a design only when it
 *   is another one: it redraws the page), `seed` is what to write to the cloud.
 * @typedef {{ palette?: string, design?: string, lastPhase?: number }} Preferences
 */
export function preferencesFromCloud(doc, here) {
  const apply = {};
  const seed = {};

  if (doc && isPalette(doc.palette)) apply.palette = doc.palette;
  else seed.palette = here.palette;

  if (isDesign(doc?.design)) {
    if (doc.design !== here.design) apply.design = doc.design;
  } else if (here.design) {
    seed.design = here.design;
  }

  if (doc && validPhase(doc.lastPhase)) {
    if (!here.phaseTouched) apply.lastPhase = doc.lastPhase;
  } else if (here.phase) {
    seed.lastPhase = here.phase;
  }

  return { apply, seed };
}
