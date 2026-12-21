# Road to TOEIC 900

A personal study app for reaching 900 on the TOEIC Listening & Reading test. It turns one course's class sessions
into lessons you can practise on a phone or a laptop.

**Live:** https://road-to-toeic-900.meanhoang.io.vn/

## What you can do

- Study each session in phases: theory, vocabulary, listening, grammar, reading, exercises.
- Review words with flashcards, a lookup table and games.
- Practise listening with multiple choice and dictation.
- Take timed exams, full 200 questions or one Part.
- Select a word in the app, or on any website with the browser extension, to look it up and save it.
- Keep progress across devices with Google sign-in, and compare on a leaderboard.

## How it is built

| Part | What it is |
| --- | --- |
| `web/` | Next.js app |
| `server/` | Fastify API, the only thing that reads the database for the app |
| `extension/` | Chrome extension |
| `scripts/` | Content import, publishing, data commands and checks |

Hosted on Vercel, with Firebase (sign-in, Firestore), Upstash Redis, Hugging Face (audio, images) and Google Gemini.

## Quick start

Node.js 22+ and npm.

```bash
npm ci
npm test
```

The checks need no credentials or private content. To run the app: [run it locally](docs/how-to/run-locally.md).

## Documentation

Start at the [development guide](docs/README.md). How each feature works and why: [features](docs/features/README.md).

## A note on the material

The lesson content belongs to its original author and this app exists for personal study.
Keep the repository private, and if you deploy it, enable access protection rather than
leaving it publicly indexed.
