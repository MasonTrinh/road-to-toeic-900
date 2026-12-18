// Shape of a lesson and how its collection files are assembled. Source-agnostic:
// local builds in tests and Firestore data share it.

import { numberByPosition } from '@road-to-toeic/shared/vocabularyNumbers.js';
import { englishMetadata } from '../../shared/lib/englishLabels.js';

export const SCHEMA_VERSION = 1;

/**
 * Merges a lesson's collection files into one flat object for components.
 * `has()` lets the overview hide activities the lesson does not have.
 */
export function assemble(slug, files) {
  if (!files?.day) return null;
  const { day, ...collections } = files;

  for (const [name, file] of Object.entries(collections)) {
    if (!file) continue;
    if (file.schemaVersion !== SCHEMA_VERSION) {
      throw new Error(
        `${slug}/${name} uses schemaVersion ${file.schemaVersion}; the app expects ${SCHEMA_VERSION}.`,
      );
    }
    if (file.day !== slug) {
      throw new Error(`${slug}/${name} belongs to day="${file.day}" instead of ${slug}.`);
    }
  }

  const has = (name) => day.collections?.includes(name) && !!collections[name];
  const items = (name) => (has(name) ? collections[name].items.map(englishMetadata) : []);

  return {
    ...englishMetadata(day),
    has,
    grammar: items('grammar'),
    theory: items('theory'),
    vocabulary: numberByPosition(items('vocabulary')),
    listening: items('listening'),
    quiz: items('quiz'),
    exercises: items('exercises'),
  };
}
