# 0015. The angry chicken speaks Vietnamese

**Status:** Accepted (2026-12-24)

## Context

[0012](0012-english-only-ui.md) made every screen English. The angry chicken scolds a learner for a wrong answer, and
its users are Vietnamese: an insult only works, and is only funny, in the listener's own language.

## Options

1. English lines: consistent with 0012, but a joke the learner has to translate is not one.
2. Vietnamese lines, English everything else.

## Decision

Option 2. The lines in [lines.js](../../packages/shared/angryChicken/lines.js) are Vietnamese. Buttons, labels,
settings and help texts around them stay English.

## Consequences

- An exception to 0012 for the chicken's own words only. No translation layer comes back.
- Elements that hold a line carry `lang="vi"`.
- Heat 3 swears. A new learner starts at level 1, which does not; level 3 is picked freely, with no age question
  (owner's choice, 2026-12-24).
