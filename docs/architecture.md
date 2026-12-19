# Architecture

How the pieces fit and who may call whom. Folder-level detail lives next to the code:
[web features](../web/features/README.md), [web shared](../web/shared/README.md), [API guide](api-server.md).

## Pieces

| Piece | Folder | Runs on | Talks to |
| --- | --- | --- | --- |
| Web app (Next.js) | `web/` | Vercel project, Root Directory `web` | API `/app/v1`, Firebase Auth (sign-in only). Its own server side holds only the `/dev` zone (login, theme) |
| API server (Fastify) | `server/` | Vercel project `server`, Root Directory `server` (one Node function) | Firestore (Admin SDK), Gemini, Google's token keys |
| Shared rules | `packages/shared/` | inside web, server and scripts | nothing (pure functions) |
| Browser extension | `extension/` | learner's Chrome | API `/public/v1` (personal key in `X-Extension-Key`) |
| Content tooling | `scripts/`, `content/` (private) | owner's machine | Firestore (publish), Hugging Face (media) |

## One request, end to end

Example: a signed-in learner opens the home page.

1. The browser loads the page from the web project (`road-to-toiec-900.meanhoang.io.vn`).
2. `web/api/resources/content.js` calls `GET /app/v1/days` through `web/api/client.js` (the screen reads it with `useResource`),
   which adds the Firebase ID token when the learner is signed in.
3. Fastify route → controller → service → `server/src/repositories/` reads Firestore.
4. The answer carries an `ETag`; the next visit gets `304` when nothing changed.
5. Lesson media (audio, images) load straight from the Hugging Face dataset, not through the API.

## Rules that hold everywhere

1. **Only the API touches Firestore at runtime.** The web keeps `firebase/auth` for Google sign-in;
   `npm run test:architecture` fails on any `firebase/firestore` import in `web/`.
   One exception: the `/dev` zone (`web/app/api/dev/*`, `web/server/theme.js`, `web/server/dev/`) reads and writes `meta/theme` itself ([decision 0007](decisions/0007-dev-zone-stays-in-the-web-app.md)).
2. **Server layers point down only:** routes → controllers → services → repositories / rules / integrations.
   `server/test/architecture.test.js` enforces it, and only repositories and `firebaseAdmin.js` import `firebase-admin`.
3. **Contracts are the API's source of truth.** `server/openapi.public.yaml` (stable, versioned) and
   `server/openapi.app.yaml` (changes with the web). `npm run test:server` fails when routes and contracts differ.
4. **A rule used by two sides lives in `packages/shared/`.** The web imports it as `@road-to-toeic/shared/…`;
   the server imports it by relative path, because Vercel does not copy the workspace link
   ([decision 0004](decisions/0004-server-imports-shared-by-relative-path.md)).
5. **Progress merges by item ID** on both devices and the server; see the [data model](data-model.md).

## Repository layout

One npm workspace (`web`, `server`, `packages/shared`); run every command from the root.
`.env.local` sits at the root and is read by the web, the server and the scripts.
The top-level tree is in the [README](../README.md#project-structure).

A future landing or docs site goes in a new top-level folder `site/` with its own Vercel project.
