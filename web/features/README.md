# web/features/ — where the logic lives

Features own screens, domain state and study rules. Routes resolve parameters,
compose providers and render these screens. See [shared modules](../shared/README.md)
for reusable UI and TOEIC classifications.

| Feature | What it owns |
| --- | --- |
| `auth/` | Who is studying: anonymous or Google, Google linking and sign-out |
| `lesson/` | A lesson: where it is loaded from, how it is assembled, the home and overview screens |
| `progress/` | Progress: localStorage, Firestore, and the rules for merging two copies |
| `vocabulary/` | Flashcards, the lookup table, and the filters behind both |
| `game/` | Vocabulary practice, matching, puzzles and blast modes |
| `listening/` | Listening sets: multiple-choice and dictation |
| `questions/` | Shared question practice screen, cards and question grouping |
| `exercises/` | Grammar, reading and sentence rewriting |
| `exam/` | Exam selection, timed runs, grading and review |
| `customer/`, `leaderboard/` | Preferences, score calculation and rankings |
| `words/` | Select text to look up a word and save it to the learner's own list |
| `language/`, `appearance/`, `settings/` | Localization, palettes and settings |
| `navigation/`, `dev/` | Navigation and site event controls |
| `theory/` | Theory blocks, one renderer per block type |
| `kit/` | The local-only `/kit` UI catalogue |

Data comes from the API through `web/api/` (see [its hooks](../api/useResource.js)); `features/auth/` is the only place that
imports the Firebase SDK, for Google sign-in. The architecture test checks both, and allows only `isConfigured`
from `features/auth/firebase.js` elsewhere.
`ProgressProvider` synchronizes after authentication changes. Its merge and sync
rules live in `progress/merge.js` and `progress/engine.js`. See the [data model](../../docs/data-model.md).
