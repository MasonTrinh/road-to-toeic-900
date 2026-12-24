# Publishing lessons and exams

Use the [development guide](../README.md) for local checks and the [data model](../data-model.md)
for Firestore paths. The examples use `day-31` as a placeholder. Choose the slug
and display number independently. Keep existing word and question IDs when merging.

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
| `content/days.json` | Slugs for validation and bulk publishing. The local builder discovers manifests in `content/days/`. |
| `content/<slug>/*.json` | Generated views for tests and vocabulary indexing. Rebuilds overwrite edits here. |
| `content/exam/*.json` | Complete exam papers keyed by `form` |
| `web/public/assets/` | Temporary media staging |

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
   sets answered for only some of their questions. Run `npm run test:content-library` to check references, duplicate
   display numbers and orphaned items. For a full regression pass use `npm run check:content`.
5. Preview with `npm run push-content -- day-31 --dry` and publish with
   `npm run push-content -- day-31`. The preview writes local views. Omit the slug
   to publish all indexed lessons after changing shared items or moving words across phases.
   The command then clears the lesson's keys in the Redis content cache; if it prints
   `KHÔNG xóa được cache Redis`, run it again ([decision 0006](../decisions/0006-redis-content-cache.md)).

   **Before any push, compare the library with Firestore.** A push from an older local copy
   replaces what is published with the older content (words, recordings, sets). Run it only
   when the local library is at least as new as production.

**Exams** use `npm run import-exam`, `npm run voice-exam -- <form>` and
`npm run push-assets`. To import an authorized review export instead, run
`node scripts/import-exam-thaylong.mjs <review.json> <form-id> [paper-number]`. Check `npm run push-exam -- --dry` before `npm run push-exam`.
Both read Firestore. The live command writes each changed paper as its set items, its
`examManifests/{form}` and its bundle `exam/{form}` ([decision 0011](../decisions/0011-exam-sets-as-library-items.md)),
skips unchanged papers, and deletes remote papers missing locally (with their items), plus legacy `exam-papers`
documents. It stops before passing `--max-writes` (18,000 by default; Spark allows 20,000 a day): run it again the next
day. `npm run push-exam -- <form>` pushes one paper and deletes nothing else. Name a new paper `<year>-test-<n>`.
`node scripts/commands/rename-exam-forms/index.mjs [repo-root] [--apply]` renamed the older papers (local only).

**Backups** use `npm run backup` with the local service account. This copies local
content and exports Firestore to `.cache/backup-YYYY-MM-DD/`, including learner data.

## Vocabulary audio

Vocabulary uses static Microsoft Edge neural TTS recordings: Aria (US) and Sonia
(UK), generated at a slightly slower speaking rate. Set up the generator once:

```bash
python3 -m venv .cache/voice-env
.cache/voice-env/bin/pip install -r scripts/voice/requirements.txt
npm run voice-vocab -- day-10
```

The default (neural) generator writes recordings to `public/assets/<slug>/voice-neural/` at the repo root, but
`push-assets` uploads from `web/public/assets/`: move them there first (known bug, see [vocabulary](../features/vocabulary.md)). Generation is
cached and resumable. Use `--force` to regenerate. The `Speak` component plays
the recorded file when provided and falls back to browser speech synthesis
when a word has no audio source.

The Python generator writes references to the generated `content/<slug>/vocabulary.json`.
Copy `voice` by word ID into the vocabulary library **before**
uploading assets or rebuilding. On Windows set `VOICE_PYTHON` to the virtual
environment's Python executable.

The older macOS generator remains available with `npm run voice-vocab -- --macos day-10`.
It uses Samantha (US) and Daniel (UK) and updates the vocabulary library directly.

## Angry chicken voice

The lines are in `packages/shared/angryChicken/lines.js`; the recording of a line is `mascot/voice/<line ID>.mp3` in the
media dataset. `scripts/voice-chicken.mjs` needs `ffmpeg`, the `hf` CLI, `GEMINI_API_KEY` and `HF_TOKEN` in `.env.local`.

```bash
npm run voice-chicken                # preview, sends nothing
npm run voice-chicken -- --record    # record the missing lines
npm run voice-chicken -- --upload    # upload the good ones and check their URLs
```

The speech model's free tier allows 10 requests a day (measured 2026-12-24); the full set of 170 lines takes 6 (one level per request, at most 35 lines each).
A rate limit stops the run; run the same command after the reset (expected about 15:00 Vietnam time). Raw answers,
good files and `report.json` stay in `.cache/chicken-voice/`. A line whose transcription does not match goes to
`rejected/` and is never uploaded: listen to it and move it to `mp3/` to accept it, or run `--record` again.
`--recut` cuts the good files again from the saved answers, without a new speech request. Each file is trimmed to its
sound and gets 150 ms of silence before it and 100 ms after it. A clip that starts inside a word is rejected. When the
split put a boundary at the wrong silence, add `"startShifts": { "<line ID>": -1 }` to that answer's `.wav.json` (the
line takes one speech piece from the line before) and run `--recut`; only the lines that changed are transcribed again.
A clip also fails when it holds words of the line read before or after it. `--record --redo=<id,id>` records only those
lines again (their old files move to `replaced/`); `--redo=all` redoes the set, and after a stop you go on with `--record`
alone. `--model=<name>` picks another speech model for one run. Never use `npm run push-assets` for
these files.
