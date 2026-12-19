# Road to TOEIC 900

A Next.js study app with lesson phases, vocabulary games, listening and dictation,
grammar and reading exercises, timed exams and a leaderboard.

Start with the [development guide](docs/README.md) to find the code, tests and
data dependencies for a change. The [publishing guide](docs/publishing.md)
covers private lesson files, audio, exams and backups.

## Getting started

Use Node.js 22+ (required by Firebase Admin in this project) and npm.

```bash
npm ci
npm test
```

The default checks run without credentials, network access or private content.
To use published lessons, copy `.env.example` to `.env.local` on first setup.
Fill in the six `NEXT_PUBLIC_FIREBASE_*` values from the Firebase web app configuration,
`NEXT_PUBLIC_API_URL=http://localhost:8080` and the API server's variables
(see [infrastructure](docs/infrastructure.md#environment-variables)), then run `npm run dev`
(web on 3000, API on 8080). Enable Anonymous and Google sign-in in Firebase Authentication
and check the authorized domains for local development and deployment.

The browser loads published lessons and exams through the API server, which reads Firestore.
Without the API the UI opens with empty lists and local progress only. To edit lesson content, restore the
private `content/` directory from a backup. Git contains the app and tooling.

## Project structure

```text
web/               the Next.js app (own package.json; Vercel Root Directory = web)
  app/             routes, layouts, providers, error pages and the /dev handlers
  api/             every call to the API server: client.js, resources/ (one file per kind of data), hooks/, helpers/ (see its README)
  features/        screens, domain logic and state providers (features/auth holds Google sign-in)
  server/          code that runs only on the Next server (the site theme)
  shared/          UI components, hooks, helpers, events and TOEIC constants
  styles/          tokens, base styles, feature styles and event themes
  public/          static files; public/assets is local media staging (gitignored)
server/            the API server, see the API guide (docs/api-server.md)
packages/shared/   pure rules used by web, server and scripts (@road-to-toeic/shared)
extension/         the Chrome extension
scripts/           import, build, validation, migration, publishing and tests
docs/              guides, data model, database overview and design prototypes
```

The repo is one npm workspace: run `npm ci` and every command from the root. `.env.local`
also stays at the root; the web app, the API server and the scripts all read it.

See [feature ownership](web/features/README.md) and [shared modules](web/shared/README.md).
Run `npm run test:architecture` to check Firebase client imports and `npm run build`
to compile the app. Use `npm start -w web` to serve the production build locally.

## Data model

Home and navigation share a cached query of `days/{slug}`, sorted by `no`.
Home also loads full lessons for the active phase. `web/adapters/resources/content.js`
reads `bundles/{slug}` first and falls back to the day document and its `collections`
subcollection when the bundle is absent. `web/features/lesson/rules/schema.js` checks each
collection's schema version and slug.

**A slug identifies a lesson independently of its display number.** For example,
`day-25` displays as Day 24. Removing a slug from the local index changes future
bulk publishes. An existing Firestore `days/{slug}` still appears in the catalog.
When consolidating lessons, check the remote catalog for stale entries and duplicate
display numbers. Refresh the page to clear the in-memory lesson cache.

Guests use localStorage for progress. Linking a new Google account keeps the
anonymous UID. Signing into an existing account uses that account's UID.
In both cases `ProgressProvider` merges guest progress with cloud data by item ID.
Local `vocab` and `star` share a cloud document per word. `listen` maps to answers,
including reading and grammar. Saved words, dictation and submitted exams have separate collections.
See the [data model](docs/data-model.md) and [database overview](docs/db-design.html).

```bash
npm run test:progress-shape
npm run test:merge
npm run test:progress-engine
```

## Design system

Start with `web/styles/tokens.css` and `web/app/globals.css`. Learner palettes live in
`web/features/appearance/`. Site-wide events use `web/features/event/events.js` and `web/adapters/resources/theme.js`.

## Deploying

Two Vercel projects build from this repo: the web app (Root Directory `web`) and the API
server (Root Directory `server`). Merging into `main` deploys nothing: pushing a version tag (`v1.4.0`) runs the
GitHub Actions workflow that tests, then deploys the API and the web. Projects, domains, environment variables and
limits are in [infrastructure](docs/infrastructure.md); steps and known failures in the
[deploy runbook](docs/how-to/deploy.md).

[Firestore rules](firestore.rules) allow public reads of published content and
`customer` documents, including preferences. Progress requires a matching UID and
an email claim. Publish rules separately from the web build. Lesson data changes
take effect through the content publisher. UI changes and new translations require a web build.

## A note on the material

The lesson content belongs to its original author and this app exists for personal study.
Keep the repository private, and if you deploy it, enable access protection rather than
leaving it publicly indexed.
