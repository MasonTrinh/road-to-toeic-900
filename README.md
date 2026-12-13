# Road to TOEIC 900

A Next.js study app with lesson phases, vocabulary games, listening and dictation,
grammar and reading exercises, timed exams and a leaderboard.

## Getting started

Use Node.js 22+ (required by Firebase Admin in this project) and npm.

```bash
npm ci
cp .env.example .env.local
```

On Windows use `Copy-Item .env.example .env.local` for the first setup.
Fill in the six `NEXT_PUBLIC_FIREBASE_*` values from the Firebase web app configuration,
then run `npm run dev`. Enable Anonymous and Google sign-in in Firebase Authentication
and check the authorized domains for local development and deployment.

The browser loads published lessons and exams from Firestore. Without Firebase the UI
opens with empty lists and local progress only. To edit lesson content, restore the
private `content/` directory from a backup. Git contains the app and tooling.

## Publishing lessons

For the import and transcription scripts:

```bash
brew install poppler ffmpeg whisper-cpp
mkdir -p .cache/models
curl -L -o .cache/models/ggml-small.en.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en.bin
```

To push content to Firestore you also need a service account key. Firebase Console →
Project settings → Service accounts → Generate new private key, saved as
`.cache/firebase-admin.json`. That path is gitignored — never commit it.

| Path | Purpose |
| --- | --- |
| `content/library/<collection>/*.json` | Reusable items with stable IDs |
| `content/days/<slug>.json` | Metadata and ordered ID lists in `sections` |
| `content/days.json` | Slugs for bulk builds and publishing |
| `content/<slug>/*.json` | Generated views for tests and vocabulary indexing. Rebuilds overwrite edits here. |
| `content/exam/*.json` | Complete exam papers keyed by `form` |
| `public/assets/` | Temporary media staging |

1. For new material, `npm run import -- "<drive-url>" --slug day-31` extracts text
   and inventory to `content/day-31.raw.json` and stages media. Review the source
   and prepare items and a manifest. If you prepared a day folder with `day.json`
   and collection files, convert it with `npm run migrate-content -- day-31`.
   Register the slug in `content/days.json`.
2. Edit existing items in the library and reorder them in manifests. Keep word and
   question IDs stable when moving material. `npm run transcribe -- day-31` updates
   `content/library/listening/day-31.json`. Review generated transcripts and answers.
3. For new media, set up the `hf` CLI and `HF_TOKEN` in `.env.local` with write access
   to `mhoang0000/toeic900-assets`. Run `npm run push-assets` to upload, check the
   remote inventory, rewrite references and remove uploaded local copies.
4. Run `npm run validate` to rebuild views and check IDs, media, answer keys and
   unreviewed fields. Run `npm run test:content-library` to check references and orphaned items.
5. Preview with `npm run push-content -- day-31 --dry` and publish with
   `npm run push-content -- day-31`. The preview writes local views. Omit the slug
   to publish all indexed lessons after changing shared items or moving words across phases.

**Exams** use `npm run import-exam`, `npm run voice-exam -- <form>` and
`npm run push-assets`. Check `npm run push-exam -- --dry` before `npm run push-exam`.
Both read Firestore. The live command synchronizes **all** local forms and deletes
remote forms missing locally, plus legacy `exam-papers` documents.

**Backups** use `npm run backup` with the local service account. This copies local
content and exports Firestore to `.cache/backup-YYYY-MM-DD/`, including learner data.

### Vocabulary audio

Vocabulary uses static Microsoft Edge neural TTS recordings: Aria (US) and Sonia
(UK), generated at a slightly slower speaking rate. Set up the generator once:

```bash
python3 -m venv .cache/voice-env
.cache/voice-env/bin/pip install -r scripts/voice/requirements.txt
npm run voice-vocab -- day-10
```

Recordings are staged in `public/assets/<slug>/voice-neural/`. Generation is
cached and resumable. Use `--force` to regenerate. The `Speak` component plays
the recorded file when provided and falls back to browser speech synthesis
when a word has no audio source.

The Python generator writes references to the generated `content/<slug>/vocabulary.json`.
Copy `voice` and `source.voice` by word ID into the vocabulary library **before**
uploading assets or rebuilding. On Windows set `VOICE_PYTHON` to the virtual
environment's Python executable.

The older macOS generator remains available with `npm run voice-vocab -- --macos day-10`.
It uses Samantha (US) and Daniel (UK) and updates the vocabulary library directly.

## Project structure

```text
app/           Next.js routes, layouts, providers and /api/dev handlers
features/      screens, domain logic and state providers
services/      Firebase access, Firestore paths and progress serialization
shared/        UI components, hooks, helpers, events and TOEIC constants
styles/        tokens, base styles, feature styles and event themes
scripts/       import, build, validation, migration, publishing and tests
docs/          data model, database overview and design prototypes
```

See [feature ownership](features/README.md) and [shared modules](shared/README.md).
Run `npm run test:architecture` to check Firebase client imports and `npm run build`
to compile the app. Use `npm start` to serve the production build locally.

## Data model

Home and navigation share a cached query of `days/{slug}`, sorted by `no`.
Home also loads full lessons for the active phase. `services/contentService.js`
reads `bundles/{slug}` first and falls back to the day document and its `collections`
subcollection when the bundle is absent. `features/lesson/schema.js` checks each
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
including reading and grammar. Dictation and submitted exams have separate collections.
See the [data model](docs/data-model.md) and [database overview](docs/db-design.html).

```bash
npm run test:progress-shape
npm run test:merge
node scripts/test-progress-engine.mjs
```

## Design system

Start with `styles/tokens.css` and `app/globals.css`. Learner palettes live in
`features/appearance/`. Site-wide events use `shared/lib/event.js` and `services/themeService.js`.

## Deploying

Set the six `NEXT_PUBLIC_FIREBASE_*` variables in Vercel. The optional `/dev`
zone needs a server-only `DEV_ZONE_PASSWORD`. Theme writes use `FIREBASE_ADMIN_KEY`
(JSON or base64) or the local service account file during development.

A push does **not** deploy by default. To deploy, put `[deploy]` anywhere in the commit
message (`vercel.json` `ignoreCommand` skips every build whose message lacks it). The Git
integration must be connected on the Vercel project for this to work.

[Firestore rules](firestore.rules) allow public reads of published content and
`customer` documents, including preferences. Progress requires a matching UID and
an email claim. Publish rules separately from the web build. Lesson data changes
take effect through the content publisher. UI changes and new translations require a web build.

## A note on the material

The lesson content belongs to its original author and this app exists for personal study.
Keep the repository private, and if you deploy it, enable access protection rather than
leaving it publicly indexed.
