---
name: toeic-import
description: Import one TOEIC class session from a Google Drive folder link into the Road to TOEIC 900 app — download the PDFs and audio, extract images and text, then build the content/<day>/*.json files against the schema. Use when the user hands over a Drive link for a new session, or wants to fill in data still missing from an existing one (transcripts, answer-key images, wiring images to listening questions).
---

# Import a TOEIC session from Google Drive

## Why this needs a skill and not just a script

A script handles the mechanical part: crawl Drive, download files, extract images, pull text out of PDFs.

What is left is **judgement**, which a script cannot do:

- Splitting raw text into grammar / vocabulary — every session is laid out differently
- Writing the Vietnamese meanings (the source material **deliberately leaves** the Meaning column blank for students to fill in during class)
- Looking at an image to read an answer key, matching prompt images to the right listening question

So: the script does the mechanical work, this skill does the judgement, and a validator keeps you from fooling yourself.

## Non-negotiable rules

**Answers.** If the material has an answer key, use it. If it has none, solve every multiple-choice question yourself so each choice set is fully answered (dictation sets are graded from the transcript and carry no answers). Record neither: a question carries no field saying where its answer or transcript came from. Import questions without an explanation or a translation of the question: no `explain`, `vi` or `explanation` field (the app shows none; `transcriptVi` of listening and the vocabulary and grammar translations stay). Do not invent other content: if you are not sure, leave the field `null` and tell the user.

**Do not commit source material.** PDFs and loose images (answer keys) are already in `.gitignore`. Leave them there.

**Media is not in git.** Audio, images and PDFs live on the Hugging Face dataset `mhoang0000/toeic900-assets` (`scripts/lib/media.mjs`). Scripts write new media to `web/public/assets/` (gitignored staging) with `/assets/...` refs; `npm run push-assets` uploads only those files, rewrites the refs in `content/` to CDN URLs and deletes the local copies. Publish the validated lesson with `npm run push-content -- <slug>`. `validate-content` fails with "chưa đẩy lên CDN" while any ref still points at a local-only file. Upload auth is `HF_TOKEN` in `.env.local` (fine-grained, write to this dataset only). push-assets loads it. On 401, ask the owner to refresh the token at huggingface.co/settings/tokens and put the new value in `.env.local`.

**Never store Drive links or author names in any file.** Take the content only.

---

## Process

### Step 1 — Run the import script

```bash
node scripts/import-day.mjs "<drive-folder-link>" [--slug day-2]
```

The script will:
- Crawl the Drive folder recursively (no API key needed — it parses the folder page's HTML)
- Download PDFs into `.cache/<slug>/` (not committed)
- Download audio into `web/public/assets/<slug>/audio/`
- Download **loose images** into `web/public/assets/<slug>/extra/` and **print a warning telling you to look at them** — on DAY 1 these turned out to be the answer key, and it was nearly missed the first time
- Extract images embedded in the PDFs to `web/public/assets/<slug>/images/<pdf-name>/pNN-i.jpg`
- Write per-page text into `content/<slug>.raw.json`

### Step 2 — Read the raw file and look at the loose images

Read `content/<slug>.raw.json` to understand how the session is laid out.

**You must look at every image in `web/public/assets/<slug>/extra/`** with the Read tool. Images that look like junk are often the answer key.

### Step 3 — Build each collection file

Create `content/<slug>/` and write the files in the day-folder shape below. When they are done, run `node scripts/migrate-content.mjs <slug>`: it moves the items into the library (`content/library/<collection>/<slug>.json`) and writes the day's ordered list (`content/days/<slug>.json`), after proving the rebuilt day equals what you wrote. From then on edit the LIBRARY and the day list, never `content/<slug>/` (that folder is rebuilt by `npm run build-content`). See `docs/publishing.md`. Each collection file shares this shape. The separate `day.json` holds lesson metadata and collection names.

```json
{ "collection": "<name>", "day": "<slug>", "title": "…", "schemaVersion": 1, "items": [] }
```

`id` conventions — **fixed, never change them later**, because the user's study progress is anchored to them:

| Kind | Pattern | Example |
|---|---|---|
| Vocabulary | `d<n>-v<2 digits>` | `d1-v06` |
| Grammar | `d<n>-g<number>` | `d1-g1` |
| Theory block | `d<n>-t-<name>` | `d1-t-prep` |
| Listening set | `d<n>-<code>` | `d1-hw1` |
| Listening question | `d<n>-<code>-<2 digits>` | `d1-hw1-03` |

Use `content/day-1/*.json` as the reference. Field-by-field detail lives in `English/Road to TOEIC 900/02 - Thiết kế dữ liệu.md` in the user's vault (where it and the code disagree, the code wins).

Easy things to get wrong:

- `listening` has **two levels**: `items` are the sets, and each set contains `questions`.
- A set is fully answered or has no answers at all. Answered: it opens as multiple choice (a switch offers dictation). No answers: dictation only. Sets carry no `kind`, `type`, `mode` or `relatedPart`.
- A listening set has `part` 1-4 and `choices` (Part 2: `["A","B","C"]`, other Parts `["A","B","C","D"]`, or a shorter run from A); an exercise set has `part` 5-7 or none. An exercise whose questions have no `options` is a rewrite drill, otherwise the learner chooses.
- A listening or exercise set's id is `d<number>-<short path>` (`d1-hw1`); the URL is the id without the `d<number>-` prefix (`/listen/hw1`), so keep that part short, free of diacritics and unique within the Day. There is no separate `code` field.
- `theory`: the content is not uniform, so each block carries a `type`. Check `web/features/theory/TheoryBlock.js` for supported types and add renderers there.
- `day.json` lists the `collections` this session **actually has**. Drop anything missing from the array and the app hides that activity by itself.

### Step 4 — Wire up the images (you have to look at them)

Two jobs, both of which require opening the images with Read:

1. **Prompt image → listening question.** Images live in `web/public/assets/<slug>/images/<pdf-name>/pNN-i.jpg`, named by page number. Match the page number against the text in `.raw.json` to work out which image belongs to which question, then fill in `question.image`.
2. **Images for the back of vocabulary cards.** Where a word has a matching image, put it in `vocabulary[].image`.

For abstract words (`relax`, `adjust`, `sort out`), **leave it `null`** — an image adds nothing, and you must not download images from the internet and commit them to the repo.

### Step 5 — Register the new session with the app

Add the slug once in `content/days.json`. Check the display number in
`content/days/<slug>.json` against other lessons. The app queries Firestore
`days` directly. A stale remote day can still appear after a local merge.

### Step 6 — Verify and publish

Complete transcription and review (Step 7) before publishing. For new media,
upload first so validation sees the CDN references.

```bash
npm run push-assets
npm run validate -- <slug>
npm run test:content-library
npm run push-content -- <slug> --dry
npm run push-content -- <slug>
```

The validator checks: schemaVersion, `day` matching the folder, duplicate `id`s, asset paths that actually exist, answers and options that do not match the set's choices, and sets answered for only some of their questions.

**Every error must be fixed.** Warnings are not blocking, but **you must tell the user what is still missing**.

The final report must state:
- What was imported (word count, listening question count, image count)
- What is still `null` and why

---

## Step 7 — Transcribe the audio for a cross-check

```bash
npm run transcribe <slug>              # transcribe every question without a transcript
npm run transcribe <slug> -- --set hw1 # one set only
npm run transcribe <slug> -- --force   # re-transcribe questions that already have one
```

This runs `whisper.cpp` entirely locally — no API calls, no cost. One-time setup:

```bash
brew install whisper-cpp ffmpeg
curl -L -o .cache/models/ggml-small.en.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en.bin
```

The script updates `content/library/listening/<slug>.json`. It skips Part 3
multiple-choice sets. Review transcript strings, structured choices and any
unsplit `raw` output before publishing.

**You have to finish what the script cannot do on its own:**

1. **Questions it could not split into A/B/C/D** — in multiple-choice sets the script leaves those as `{ raw: "…" }` (dictation sets keep one string) and prints a list at the end of the run. Read the `raw` text and split it by hand. Two causes seen on DAY 1:
   - The set only has **two options**, A and B, not four (Practice 2.2 questions 3 and 4). Check the blanks in the PDF to see how many options a set actually has.
   - The mp3 includes the **spoken test instructions** at the start (Homework 1 question 1). The four real options are at the end of the clip.

2. **Cross-check against the PDF before trusting it.** The blanks in the PDF usually reveal a few words, which you can use to check the transcript. For example Homework 1 question 1 has `B. She's ______ a farm.` → transcript B must end with "a farm". If it matches, you are fine; if not, the split came out in the wrong order.

3. **Cross-check against the answer key.** The official key says which option is correct, and the transcript says what that option contains — the two must be consistent. A mismatch means one of them is wrong.

**Whisper does not know which answer is correct.** It can transcribe all four options, but which one describes the picture correctly is in the **image**, not the audio. The answer must come from the answer key in Drive, or from looking at the picture.

Review the machine's words against the original material before publishing; transcripts carry no marker saying they were machine-written.
