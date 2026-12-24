# web/features/ — where the logic lives

Features own screens, domain state and study rules. Routes resolve parameters,
compose providers and render these screens. See [shared modules](../shared/README.md)
for reusable UI and TOEIC classifications.

| Feature | What it owns |
| --- | --- |
| `auth/` | Who is studying: anonymous or Google, Google linking and sign-out |
| `landing/` | The page at `/`: live samples and the feature guide |
| `lesson/` | A lesson: where it is loaded from, how it is assembled, the home and overview screens |
| `progress/` | Progress: localStorage and sync through the API |
| `vocabulary/` | Flashcards, the lookup table, and the filters behind both |
| `game/` | Vocabulary practice, matching, puzzles and blast modes |
| `listening/` | Listening sets: multiple-choice and dictation |
| `questions/` | Shared question practice screen, cards and question grouping |
| `exercises/` | Grammar, reading and sentence rewriting |
| `chicken/` | The angry chicken that reacts to answers, its recorded voice and the help chat |
| `practice/` | Practice by Part: rounds of random questions of one TOEIC Part |
| `exam/` | Exam selection, timed runs, grading and review |
| `customer/`, `leaderboard/` | The learner's saved preferences and per-day percent (device copy, cloud merge, batched save); score calculation and rankings |
| `extension/` | The browser extension guide and the learner's API key |
| `words/` | Select text to look up a word and save it to the learner's own list |
| `appearance/`, `settings/` | Palettes and settings |
| `navigation/` | Navigation and site event controls |
| `event/` | The site-wide event (theme): its list, colours and mascot, and the provider that hands the running event to the page |
| `theory/` | Theory blocks, one renderer per block type |
| `kit/` | The local-only `/kit` UI catalogue |

Data comes from the API through `web/adapters/` (see [its README](../adapters/README.md)); `features/auth/` is the only place that
imports the Firebase SDK, for Google sign-in. The architecture test checks both, and allows only `isConfigured`
from `features/auth/firebase.js` elsewhere.
`ProgressProvider` synchronizes after authentication changes. Its merge and sync
rules live in `packages/shared/progress/merge.js` and `progress/engine.js`. See the [data model](../../docs/data-model.md).

## How a feature is laid out

A feature with a handful of files stays flat. From about eight files it is split by role, so a reader can tell
what a file does from its folder:

- `components/` UI that belongs to this feature (a row, a card, a skeleton);
- `state/` hooks, providers and loaders (anything with React state or a network call);
- `rules/` pure functions with no React, so the Node checks in `scripts/` can import them;
- the feature's main screen stays at the feature root.

Inside a file the main function comes first and its helpers below it.

Reading and writing the browser's storage always goes through
[`shared/lib/storage/browserStorage.js`](../shared/lib/storage/browserStorage.js), and every key is listed once in
[`shared/lib/storage/storageKeys.js`](../shared/lib/storage/storageKeys.js). `dev/` holds the Dev zone: its two screens and
the server-only password session (`session.js`, `token.js`, used by the `/dev` page and `app/api/dev/*` routes).
