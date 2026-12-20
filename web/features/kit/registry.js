// The kit catalogue (/kit): the app's REAL components. When adding a component to shared/ui, add
// an entry in entries/<layer>.js and a line in docs/ui-kit.md (scripts/test-ui-kit.mjs will remind you).
// Text on the kit pages is deliberately not translated.

import { FOUNDATIONS_ENTRIES } from './entries/foundations';
import { ATOMS_ENTRIES } from './entries/atoms';
import { MOLECULES_ENTRIES } from './entries/molecules';
import { PRACTICE_ENTRIES } from './entries/practice';
import { ORGANISMS_ENTRIES } from './entries/organisms';
import { TEMPLATES_ENTRIES } from './entries/templates';

export const GROUPS = [
  'Foundations',
  'Layouts',
  'Actions',
  'Forms',
  'Display',
  'Loading',
  'Navigation',
  'Media',
  'Overlays',
  'Patterns',
];

export const ENTRIES = [
  ...FOUNDATIONS_ENTRIES,
  ...ATOMS_ENTRIES,
  ...MOLECULES_ENTRIES,
  ...PRACTICE_ENTRIES,
  ...ORGANISMS_ENTRIES,
  ...TEMPLATES_ENTRIES,
];
