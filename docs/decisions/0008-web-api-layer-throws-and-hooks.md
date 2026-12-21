# 0008 `web/adapters`: calls throw ApiError, screens read them with shared hooks

**Status:** Accepted, December 2026.

**Context.** `web/services/` began as Firebase code and kept its shape after the browser moved to the API. Each
function failed in its own way (`contentService` returned `null` or `[]`, `fetchExamDocs` threw, `fetchTopScores`
returned `{ rows, error }`), every function repeated an `isApiConfigured` check, and each screen rewrote the same
`alive` flag, `loading`, `error` and retry state. The folder also held sign-in code, a server-only theme reader and a
file of Firestore paths the browser no longer used.

**Options.** (1) Only rename and tidy. (2) Add a data-fetching library (TanStack Query, SWR). (3) Rename, make every
failure the same, and write two small hooks.

**Decision.** (3). `web/adapters/` has `client.js` (the one door), `errors.js`, `resources/` (one file per kind of data: `content`, `customer`,
`progress`, `vocabulary`, `words`, `keys`), `hooks/` and `helpers/` (small pure functions); see its README. A function either returns data or throws `ApiError` (with `status`; 0 means no
answer); "there is no such lesson" is the only answer that is not an error. `errorKind(error)` turns an error into
one of six kinds and `ErrorScreen` / `InlineError` (in `shared/ui`) show it. `useResource` (one request) and
`usePagedResource` (a list with "Load more") hold the loading, error and retry state. Next's `not-found.js` and
`error.js` render the same `ErrorScreen`, at the address the learner already has. Sign-in moved to `features/auth/`,
the theme reader to `web/adapters/resources/theme.js` (it was first moved to `web/server/`, which no longer exists), and `paths.js` was deleted.

**Consequences.** A new screen that loads data writes no state by hand. The hooks have no cache: `features/lesson/api.js`
still caches lessons, and progress sync keeps its own engine. A library can replace the hooks later without changing
callers. `npm run test:architecture` checks that only `features/auth` imports Firebase, that `web/adapters` does not import
features, and that `shared/ui` does not call the API.

**Update (2026-12-21).** `usePagedResource` no longer exists (`hooks/useResource.js` is the only hook); the resource files now include `apiKeys.js` and `theme.js`.
