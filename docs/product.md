# Product: what the app is for

Read this before adding a feature or deciding between two designs. When this page and the
code disagree, the code is the current behaviour; fix whichever is wrong.

## Goal

Road to TOEIC 900 is the owner's own study app for reaching **900 on the TOEIC Listening & Reading test**.
It turns one course's class sessions (PDF + audio, private material) into lessons that can be
practised on a phone or a laptop, plus full timed tests and a personal word list.

The app is personal: content belongs to its author and is never published openly
(see the note in the [README](../README.md#a-note-on-the-material)). Few people use it; speed
of every screen matters more than scale.

## Who uses it

| User | How they sign in | What they keep |
| --- | --- | --- |
| Guest | Anonymous Firebase user, automatic | Progress in `localStorage` only |
| Learner | Google sign-in (links the guest UID when it can) | Progress, saved words, profile and score in Firestore, through the API |
| Owner | Same as a learner, plus the `/dev` zone (`DEV_ZONE_PASSWORD`) | Site-wide events and themes |

## What it does today

| Area | Screens | Owner folder |
| --- | --- | --- |
| Landing page | `/`: samples to try and every feature explained; the lessons start at `/lessons` | `web/features/landing/`, `packages/shared/appGuide/` |
| Lessons | List of days (`/lessons`) grouped in Phases; a day has theory, vocabulary, listening, grammar, reading, exercises | `web/features/lesson/`, `theory/`, `exercises/` |
| Vocabulary | Flashcards, lookup table, games (listen and type, matching, meaning choice, blocks, blast, sprint) | `web/features/vocabulary/`, `game/` |
| Listening | Multiple-choice sets with audio, dictation | `web/features/listening/` |
| Practice by Part | Random questions of one Part (1-7), no clock, marked at once | `web/features/practice/` |
| Exam room | Full 200-question tests (Parts 1-7) or single Parts, timed, graded, reviewable | `web/features/exam/` |
| Words | Select text in the app or on any website (browser extension) to look a word up with Gemini and save it | `web/features/words/`, `extension/` |
| Leaderboard | Score from progress, ranked | `web/features/leaderboard/`, `packages/shared/score.js` |
| Settings | Palettes and two listening settings (the UI is English only; sign-in is in the top bar) | `web/features/settings/`, `appearance/` |

Lessons are numbered by `no` but identified by `slug` (`day-25` shows as Day 24): see the
[data model](data-model.md).

## Direction

What is decided (December 2026):

1. **One API for every client.** The web, the extension and any later app (mobile, a landing/docs
   site under `site/`) get data only from the API server. How it is built: [server guide](../server/README.md).
2. **Free hosting.** Vercel Hobby for web and API, Firebase free tier. Paid services (Cloud Run,
   billing on Google Cloud) were refused by the owner; a change that needs money is a question for the owner.
3. **Fast over clever.** Plain JavaScript, Fastify, layered folders, no GraphQL, no DDD
   (see [decisions](decisions/README.md)).
4. **More features soon.** The app is expected to grow a lot after the API migration, so new work
   follows the [architecture](architecture.md) and adds a decision record when it picks between options.

## Out of scope

- Publishing course material openly, selling access, or SEO for lesson pages.
- Features that need a paid plan without the owner's approval.

## Open questions (ask the owner, do not assume)

- Target date for the 900 score, and which study plan (days per week) the app should support.
- Whether people other than the owner should be invited, which decides how much to invest in
  sign-up, privacy and access rules.
- What the next large feature is after the migration.

## Glossary

| Term | Meaning |
| --- | --- |
| Day / lesson | One class session; `days/{slug}` in Firestore |
| Phase | A group of 10 lessons by number (1-10 is Phase 1), see `web/features/lesson/rules/phases.js` |
| Paper / form | One full test in the exam room; `exam/{form}` |
| Part 1-7 | The seven TOEIC sections; 1-4 Listening, 5-7 Reading |
| API key | `rt_…` key the extension sends instead of a Google sign-in |
| Tombstone | A deleted progress item kept as a marker so devices merge the delete |
