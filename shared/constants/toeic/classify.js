// What kind is a set in the app? Two families:
//
//   family 'toeic-part'   exactly one Part 1–7 of the real test   (see parts.js)
//   family 'practice'     self-practice, not a Part               (see practiceTypes.js)
//
// Data may say so with `type` ('part-3', 'grammar-drill'…); otherwise it is derived
// from `part`, `mode`, `kind`, `code`. If that fails the result is 'unknown', NOT a
// guess, so tests can catch incomplete data.

import { PRACTICE_TYPES } from './practiceTypes.js';
import { TOEIC_PARTS, getPart } from './parts.js';

export const FAMILY = Object.freeze({ TOEIC_PART: 'toeic-part', PRACTICE: 'practice', UNKNOWN: 'unknown' });

const partResult = (part, extra = {}) => ({
  family: FAMILY.TOEIC_PART, type: `part-${part}`, part, section: TOEIC_PARTS[part].section, ...extra,
});
const practiceResult = (key, extra = {}) => ({ family: FAMILY.PRACTICE, type: key, part: null, section: null, ...extra });

/**
 * @param {object} set  a `listening` set or an `exercises` set
 * @param {'listening'|'exercises'} collection  which collection it is in
 * @returns {{ family: string, type: string, part: number|null, section: string|null, relatedPart?: number|null }}
 */
export function classifySet(set, collection) {
  if (!set) return { family: FAMILY.UNKNOWN, type: 'unknown', part: null, section: null };

  // 1) The data declares it: `type: 'part-5'` or a practice type name.
  if (typeof set.type === 'string') {
    const m = /^part-([1-7])$/.exec(set.type);
    if (m) return partResult(Number(m[1]));
    if (PRACTICE_TYPES[set.type]) {
      const related = PRACTICE_TYPES[set.type].relatesToPart && getPart(set.part) ? set.part : null;
      return practiceResult(set.type, { relatedPart: related });
    }
  }

  if (collection === 'listening') {
    if (set.mode === 'dictation') {
      if (set.code === 'words') return practiceResult('vocabulary-dictation');
      return getPart(set.part)
        ? practiceResult('listening-dictation', { relatedPart: set.part })
        : practiceResult('legacy-listening');
    }
    if (getPart(set.part)?.section === 'listening') return partResult(set.part);
    if (set.part === undefined || set.part === null) return practiceResult('legacy-listening');
  }

  if (collection === 'exercises') {
    if (set.kind === 'rewrite') return practiceResult('sentence-rewrite');
    if (getPart(set.part)?.section === 'reading') return partResult(set.part);
    if (set.part === undefined || set.part === null) return practiceResult('grammar-drill');
  }

  return { family: FAMILY.UNKNOWN, type: 'unknown', part: null, section: null };
}
