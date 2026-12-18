import { isDeepStrictEqual } from 'node:util';
import { defaultChoices, isSet } from '../remove-content-unused-fields/strip.mjs';

/**
 * Copy of `sets` where every listening set without `choices` gets the default letters; all else is untouched.
 * `unexpectedChanges` is 1 when the copy, minus the keys it added, is not equal to the original.
 */
export function withDefaultChoices(sets) {
  const addedAt = new Set();
  const copy = sets.map((set, index) => {
    if (!isSet(set) || 'choices' in set) return set;
    addedAt.add(index);
    return { ...set, choices: defaultChoices(set) };
  });
  const withoutAdded = copy.map((set, index) => {
    if (!addedAt.has(index)) return set;
    const { choices, ...rest } = set;
    return rest;
  });
  const unexpectedChanges = isDeepStrictEqual(withoutAdded, sets) ? 0 : 1;
  return { sets: copy, added: addedAt.size, unexpectedChanges };
}
