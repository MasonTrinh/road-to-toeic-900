# Development guide

After [setup](../README.md), run `npm test` to check the code on a new machine.
Pick the row closest to your change to find where to start and what to check next.

Production site: https://road-to-toiec-900.meanhoang.io.vn/ (the browser extension's `APP_URL` and `host_permissions` point here).
API: https://api.road-to-toiec-900.meanhoang.io.vn/

## Know the app first

| Question | Read |
| --- | --- |
| What is the app for, who uses it, where is it going? | [Product](product.md) |
| What are the pieces and who may call whom? | [Architecture](architecture.md) |
| Where does it run, which domains, which env variables? | [Infrastructure](infrastructure.md) |
| What does each hosted service allow for free, what do paid plans add, what runs out first? | [Services and limits](services-and-limits.md) |
| How do I deploy and check a deploy, why did a deploy fail? | [Deploy runbook](how-to/deploy.md) |
| Why was it built this way? | [Decision records](decisions/README.md) |
| Where does this file or function go, and which check enforces it? | [Code rules](code-rules.md) |

| Task | Read first | Focused check |
| --- | --- | --- |
| Show an error or a failed load | [Error page](../web/shared/ui/templates/ErrorScreen.js), [error kinds](../web/adapters/errors.js), [data hooks and the rules for `web/adapters`](../web/adapters/README.md) | `npm run test:ui-kit`, view `/kit` |
| Build or change UI | [UI kit](ui-kit.md) | `npm run test:ui-kit`, view `/kit` at 390px and 1280px |
| Change a screen, add a route | [Feature ownership](../web/features/README.md), [shared UI](../web/shared/README.md), [layout](../web/app/%28site%29/layout.js) | `npm run test:architecture`, open the route on a wide and a narrow screen |
| Add UI text | [Translate function](../web/features/language/translate.js), [messages](../web/features/language/messages.json) | `npm run test:i18n -- --code-only` checks static strings and placeholders |
| Change progress or sign-in | [Sync flow](data-model.md), [provider](../web/features/progress/ProgressProvider.js), [engine](../web/features/progress/engine.js) | `npm run test:merge`, `npm run test:progress-shape`, `npm run test:progress-engine` |
| Change score and profile | [Score formula](../packages/shared/score.js), [profile API calls](../web/adapters/resources/customer.js), [leaderboard rules](../server/src/rules/leaderboardRules.js) | `npm run test:score`, check as a guest and while switching accounts |
| Change word lookup and saved words | [Lookup rules](../packages/shared/words.js), [word routes](../server/src/controllers/wordController.js), [word services](../server/src/services/word/lookUpWordInSentence.js), [lookup limit](../server/src/middleware/limitWordLookupsPerMinute.js), [extension keys](../server/src/controllers/apiKeyController.js), [web lookup call](../web/adapters/resources/words.js), [web key call](../web/adapters/resources/apiKeys.js), [in-app guide](../web/features/extension/ExtensionGuideScreen.js), [browser extension](../extension/README.md), [public contract](../server/openapi.public.yaml) | `node scripts/test-words.mjs`, `npm run test:server` |
| Change games or dictation | [Practice rules](../web/features/game/rules/practice.js), [dictation grading](../web/features/listening/dictation.js) | `npm run test:blocks`, `npm run test:blast-motion`, `npm run test:dictation`. `npm run test:practice` needs Day 10 data |
| Change lesson loading or Phases | [Lesson API](../web/features/lesson/state/loadLesson.js), [content API calls](../web/adapters/resources/content.js), [Phases](../web/features/lesson/rules/phases.js) | `npm run test:content-library` checks the source, `npm run test:lesson-phases` checks the built views |
| Change the exam | [Paper assembly](../web/features/exam/rules/buildExam.js), [rules](../web/features/exam/rules/parts.js) | `npm run test:exam` needs the private papers. Try one Part, submit and review |
| Change the content cache (Redis) | [Redis content cache](redis-content-cache.md), [decision 0006](decisions/0006-redis-content-cache.md), [repository](../server/src/repositories/contentRepository.js) | `npm run test:server`, `npm run test:content-cache` |
| Change the API server | [API guide](api-server.md), [public contract](../server/openapi.public.yaml), [app contract](../server/openapi.app.yaml), [app setup](../server/src/buildApp.js) | `npm run test:server` (routes, contracts, layer rules). Start it with `npm run dev:api` |
| Change site-wide events | [Theme service](../web/adapters/resources/theme.js), [event list](../web/features/event/events.js), [API route](../server/src/routes/app/themeRoutes.js) | `npm run test:dev-zone`, `npm test` in `server/` |

## Choosing a test suite

- **Code**: `npm test` runs the local checks on Node 22+. Tests shared with the data suite get the `--code-only` flag. After changing routes, imports or server/client boundaries, also run `npm run build`. If a dev server is running, give the build its own directory (`NEXT_BUILD_DIR`) so the two do not share `.next`.
- **Private data**: `npm run check:content` needs a full copy of `content/`. It rebuilds `content/<slug>/`, then runs the library, translation, game, exam and per-day tests. Media tests read the file list on Hugging Face when the cache is stale. Before publishing, also run `npm run validate` to check structure, media paths and fields that need review.
- **Docs**: `npm run test:docs` checks Markdown file link targets, npm script names and Node script paths. When you rename a file or command, update the links in the docs and agent instructions.

Both suites print the command to rerun each failing test and exit non-zero on failure.
Register a new test in the [runner](../scripts/check.mjs) according to the data it needs.
`scripts/test-day-N.mjs` files are picked up automatically. Logic tests should use small fixtures of their own.

## Tracing problems

| Symptom | How to check |
| --- | --- |
| Home page is empty | Open the browser console and network tab: the web needs `NEXT_PUBLIC_API_URL` at build time and `GET /app/v1/days` must answer 200. See the [deploy runbook](how-to/deploy.md#known-failures-and-their-causes). The local JSON files only feed the lesson scripts. |
| Two cards with the same day number | Compare `slug` and `no` in the manifests. If the library test passes, also check the published `days/{slug}` documents. Local tests only see local data. |
| JSON edits disappeared | Check that the edit was made in `content/library/` or `content/days/` before running the builder again. See the [audio steps](publishing.md) if you just generated voices. |
| Progress differs between devices | Follow one ID from the [local store](../web/features/progress/localStore.js) through the [document shape](../packages/shared/progress/shape.js) to [sync](../web/adapters/resources/progress.js). Compare UID, edit time, cursor and pending writes. |

## Documents by purpose

- The [API guide](api-server.md) describes the server, its two groups of routes and what is not switched over yet.
- The [data model](data-model.md) and [Firestore diagram](db-design.html) describe documents, access and merge rules. The diagram does not include saved words (`progress/{uid}/words`).
- [Import and publishing](publishing.md) describes the steps that change data. See also the skills for [importing a session](../.claude/skills/toeic-import/SKILL.md) and [importing an exam](../.claude/skills/toeic-exam-import/SKILL.md).
- [Study workspace](design/study-workspace.html) and [vocabulary arcade](design/vocabulary-arcade.html) are design prototypes. Compare them with the screens in `web/features/` before changing the live UI.

## Adding a document

One topic per file, named after what it holds. Product and hosting facts go in the files above;
a how-to task goes in `how-to/`; a choice between options goes in `decisions/`. Link every new file
from this page or its folder's `README.md`: `npm run test:docs` fails on a page nobody links.
Never write a secret value; name the variable and where it is set.
