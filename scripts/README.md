# Scripts

Run from the repo root. Checks (`test-*.mjs`) run through `npm test` and `npm run check:content`
([development guide](../docs/README.md#choosing-a-test-suite)). **Read this before running anything that writes:**
several commands change production data.

Commands that write to Firestore need the service account key `.cache/firebase-admin.json`.

**`npm run push-exam` with no paper id also deletes every published paper that has no file in `content/exam/`.**
Run `npm run push-exam -- --dry` first and read the delete list; an old or partial `content/` would remove papers.

## Content: import and publish

The order and the warnings are in [publishing](../docs/how-to/publishing.md).

| Command | What it does | Writes | Preview |
| --- | --- | --- | --- |
| `npm run import` | Import one lesson from Google Drive | local | |
| `npm run transcribe` | Transcribe audio with whisper.cpp | local | |
| `npm run voice-vocab` | Vocabulary audio | local | |
| `npm run migrate-content` | Move a prepared lesson folder into the library | local | `--dry` |
| `npm run doc-sync` | List the docs that mention code this branch changed (`scripts/doc-sync.mjs`) | nothing | |
| `npm run build-content` | Rebuild `content/<slug>/` views | local | |
| `npm run validate` | Check lessons | local | |
| `npm run import-exam` | Build the ETS full test from its source | local | |
| `node scripts/import-exam-thaylong.mjs` | Import a review export as a paper | local | |
| `npm run voice-exam` | Listening audio for a paper | local | |
| `npm run voice-chicken -- --record` | The angry chicken's lines, recorded, cut and checked (10 speech requests a day, one transcription request a line) | local (`.cache/chicken-voice/`) | no flag |
| `npm run voice-chicken -- --upload` | Upload only the good chicken recordings to `mascot/voice/` | **remote** | no flag |
| `npm run push-assets` | Upload media to Hugging Face and rewrite references | **remote** | |
| `npm run push-content` | Publish lessons | **remote** | `--dry` |
| `npm run push-exam` | Publish exam papers, delete those with no local file | **remote** | `--dry` |
| `npm run backup` | Export Firestore and `content/` to `.cache/` | local (contains learner data) | |

**After adding lines to the angry chicken** run `npm run voice-chicken -- --record`, then
`npm run voice-chicken -- --upload`. Only the new IDs (and lines whose text changed) are recorded; `npm run voice-chicken`
alone previews them. This holds on the machine that has `.cache/chicken-voice/`: without that folder every line counts as new.

## One-off migrations (write by default, preview with `--dry`)

| Command | What it does |
| --- | --- |
| `node scripts/migrate-progress.mjs` | Old per-lesson progress to the per-item layout |
| `node scripts/migrate-customer.mjs` | Copy `leaderboard` to `customer` |
| `npm run migrate-api-keys` | Copy `extensionKeys` to `apiKeys` |

`--delete-old` on these removes the old documents.

## One-off data commands (`scripts/commands/`, preview by default)

The first five start with `DRY_RUN = true` at the top of `index.mjs`; change it to write.

| Command folder | What it does |
| --- | --- |
| `add-listening-choices` | Add `choices` to listening sets that lack it |
| `delete-meta-vocabulary-docs` | Delete `meta/*` documents the app no longer reads |
| `remove-content-unused-fields` | Remove unused content fields, local and Firestore |
| `remove-vocabulary-source` | Remove `source` from vocabulary words |
| `remove-vocabulary-unused-fields` | Remove `no`, `sourceUrls`, `group` from words |
| `migrate-exam-attempts` | Move saved attempts to renamed paper ids (`--apply` to write) |
| `rename-exam-forms` | Rename papers in `content/exam/`, local only (`--apply` to write) |

## Tooling

| Command | What it does |
| --- | --- |
| `npm run dev` | Web and API together |
| `npm run move` | Move files and fix imports and doc links (`--apply` to write) |
| `node scripts/build-extension-zip.mjs` | Zip `extension/`; runs before `dev` and `build` |
| `node scripts/prep-lottie.mjs` | Prepare event animation files |
