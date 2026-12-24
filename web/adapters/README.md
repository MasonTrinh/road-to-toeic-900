# web/adapters: where the web gets its data from the API server

Every call from the browser to the API server lives here. Nothing else in `web/` uses `fetch` for data.

> **Never name this folder `api`** (or put `.js` files in any top-level `api/` folder of `web/`). The Vercel project's root is `web/`, and Vercel turns every file in a root `api/` folder into its own Serverless Function. This folder was once `web/api` with 15 files, which broke the deploy of the web project on the Hobby plan (limit 12 functions per deployment). See [decision 0010](../../docs/decisions/0010-no-api-folder-in-the-web-root.md).

Read this before adding a call.

| Folder / file | What it does | Put a new file here when… |
| --- | --- | --- |
| `../adapters/client.js` | The **one door**: `api(path, { method, body, signedIn })`. Adds the sign-in token, throws `ApiError` on any failure | never: there is one |
| `../adapters/errors.js` | `ApiError`, `errorKind(error)` (→ which `ErrorScreen`), `errorDetails(error)` (text for support) | a new kind of failure |
| `resources/` | One file per **kind of data** (`content`, `apiKeys`, `customer`, `progress`, `theme`, `vocabulary`, `words`, `chicken`). Each function is one API route and returns the data or throws | the API gets a new group of routes |
| `hooks/` | `useResource` (one request; a paged list is one request per page). It holds loading, error and retry for a screen. They know nothing about any route | the same loading logic appears in a third screen |
| `helpers/` | Small pure functions with no network and no React (`chunk`, `splitBatches`, `withQuery`, `pullPages`). Safe to test and to reuse | the same piece of code is needed by two resources |

Rules (checked by `npm run test:architecture`):

- A resource function **returns data or throws**. It never returns an empty list instead of an error. Not-found is the only answer that is not an error, and a function says so in its comment (`fetchDayFiles` returns `null`).
- `web/adapters` imports nothing from `features/` (the only exception is `features/auth/firebase`, for the ID token). Screens import from it, never the other way round.
- `shared/ui` never imports `web/adapters`. Pass data and callbacks in as props.
- A screen reads data with a hook and shows a failure with `ErrorScreen` or `InlineError` using `errorKind(error)`.

Reasons are in [decision 0008](../../docs/decisions/0008-web-api-layer-throws-and-hooks.md).
