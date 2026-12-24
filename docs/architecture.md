# Architecture

How the pieces fit and who may call whom. Folder-level detail lives next to the code:
[web features](../web/features/README.md), [web shared](../web/shared/README.md), [API guide](../server/README.md).

## Pieces

| Piece | Folder | Runs on | Talks to |
| --- | --- | --- | --- |
| Web app (Next.js) | `web/` | Vercel project, Root Directory `web` | API `/app/v1`, Firebase Auth (sign-in only), Hugging Face (media). Its own server side never touches the database: it holds the `/dev` zone (login and page), and reads two things from the API, the active event for every page of the `(site)` layout (`/app/v1/theme`) and the room for the [link preview](features/share.md#link-preview) of `/shared/<roomId>`. The landing page and its `/sample-news` are built once, with no function |
| API server (Fastify) | `server/` | Vercel project `server`, Root Directory `server` (one Node function) | Firestore (Admin SDK), Upstash Redis ([cache](redis-content-cache.md) and limit counters), Gemini, dictionaryapi.dev (pronunciation), Google's token keys |
| Shared rules | `packages/shared/` | inside web, server and scripts | nothing (pure functions) |
| Browser extension | `extension/` | learner's Chrome | API `/public/v1` (API key in `X-Api-Key`) |
| Content tooling | `scripts/`, `content/` (private) | owner's machine | Firestore (publish), Hugging Face (media) |

## One request, end to end

Example: a signed-in learner opens the lesson list, `/lessons` (`/` is the static [landing page](features/landing.md) and calls no API).

1. The browser loads the page from the web project (`road-to-toeic-900.meanhoang.io.vn`).
2. `web/adapters/resources/content.js` calls `GET /app/v1/days` through `web/adapters/client.js` (the screen reads it with `useResource`),
   Content is open, so no ID token is sent (calls made with `signedIn: true` add it).
3. Fastify route → controller → service → `server/src/repositories/` reads memory, then Redis, then Firestore.
4. The answer carries an `ETag`; the next visit gets `304` when nothing changed.
5. Lesson media (audio, images) load straight from the Hugging Face dataset, not through the API.

## Rules that hold everywhere

1. **Only the API touches Firestore at runtime.** The web keeps `firebase/auth` for Google sign-in;
   `npm run test:architecture` fails on any `firebase/firestore` import in `web/`.
   No exceptions: the theme goes through `/app/v1/theme` too ([decision 0009](decisions/0009-theme-served-by-the-api.md)).
2. **Server layers point down only:** routes → controllers → services → repositories / rules / integrations.
   `server/test/architecture.test.js` enforces it, and only repositories and `firebaseAdmin.js` import `firebase-admin`.
3. **Contracts are the API's source of truth.** `server/openapi.public.yaml` (stable, versioned) and
   `server/openapi.app.yaml` (changes with the web). `npm run test:server` fails when routes and contracts differ.
4. **A rule used by two sides lives in `packages/shared/`.** The web imports it as `@road-to-toeic/shared/…`;
   the server imports it by relative path, because Vercel does not copy the workspace link
   ([decision 0004](decisions/0004-server-imports-shared-by-relative-path.md)).
5. **Progress merges by item ID** on the device; the server merges fields per document without comparing edit times. See [progress and sync](features/progress-sync.md).

## Repository layout

```text
web/               Next.js app (Vercel Root Directory = web)
  app/             routes, layouts, error pages, /dev handlers
  adapters/        every call to the API server
  features/        screens, domain logic, state providers
  shared/          UI components, helpers, TOEIC constants
  styles/          tokens, feature styles, event themes
  public/          static files; public/assets is local media staging (gitignored)
server/            API server (Fastify)
packages/shared/   pure rules used by web, server and scripts
extension/         Chrome extension
scripts/           import, build, publishing, migrations, checks
docs/              product, architecture, data, features, how-to, decisions
```

One npm workspace (`web`, `server`, `packages/shared`); run every command from the root.
`.env.local` sits at the root and is read by the web, the server and the scripts.
The landing page is part of `web/` (`web/app/(landing)/`, [decision 0014](decisions/0014-landing-page-at-the-home-address.md)).
A future docs site goes in a new top-level folder `site/` with its own Vercel project.

## Known access gaps

- `firestore.rules` still allow signed-in browsers to write their own progress and profile, although the web now goes through the API.
- `PUT /app/v1/theme` has no authentication ([decision 0009](decisions/0009-theme-served-by-the-api.md)).
