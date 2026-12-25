# Product: what the app is for

Read this before adding a feature or deciding between two designs. When this page and the
code disagree, the code is the current behaviour; fix whichever is wrong.

## Goal

Road to TOEIC 900 helps learners reach **900 on the TOEIC Listening & Reading test**.
It turns one course's class sessions (PDF + audio) into lessons that can be practised on a phone or a laptop,
plus full timed tests and a personal word list.

It is open to everyone: a [landing page](features/landing.md) introduces it, lessons need no sign-in, and learners
invite friends with a [room link](features/share.md). The lesson content still belongs to its original author
(see the note in the [README](../README.md#a-note-on-the-material)). Speed of every screen matters more than scale;
the free plans set how much use it can take ([services and limits](services-and-limits.md)).

## Who uses it

| User | How they sign in | What they keep |
| --- | --- | --- |
| Guest | Anonymous Firebase user, automatic | Progress in `localStorage` only; a result sent to a room is on the server |
| Learner | Google sign-in (links the guest UID when it can) | Progress, saved words, help chats, profile and score in Firestore, through the API |
| Owner | Same as a learner, plus the `/dev` zone (`DEV_ZONE_PASSWORD`) | Site-wide events and themes |

## What it does today

| Area | Screens | Owner folder |
| --- | --- | --- |
| Landing page | `/`, in the chosen design: samples to try and every feature explained; the lessons start at `/lessons` | `web/features/landing/`, `packages/shared/appGuide/` |
| Lessons | List of days (`/lessons`) grouped in Phases; a day has theory, vocabulary, listening, grammar, reading, exercises | `web/features/lesson/`, `theory/`, `exercises/` |
| Vocabulary | Flashcards, lookup table, games (listen and type, matching, meaning choice, blocks, blast, sprint) | `web/features/vocabulary/`, `game/` |
| Listening | Multiple-choice sets with audio, dictation | `web/features/listening/` |
| Practice by Part | Random questions of one Part (1-7), no clock, marked at once | `web/features/practice/` |
| Exam room | Full 200-question tests (Parts 1-7) or single Parts, timed, graded, reviewable | `web/features/exam/` |
| Angry chicken | Insults wrong answers in Vietnamese, with an optional voice; can be turned off | `web/features/chicken/`, `packages/shared/angryChicken/` |
| Help chat | The chicken answers questions about the website, English and the test; needs Google sign-in ([how](features/angry-chicken.md#help-chat)) | `web/features/chicken/`, `server/src/services/chicken/` |
| Play with friends | A story picture of the result and a link to a room (`/shared/<roomId>`) with the same questions and one board | `web/features/share/`, `server/src/services/room/` |
| Words | Select text in the app or on any website (browser extension) to look a word up with Gemini and save it | `web/features/words/`, `extension/` |
| Leaderboard | Score from progress, ranked | `web/features/leaderboard/`, `packages/shared/score.js` |
| Settings | Four designs (Classic, the default, Whiteboard, Neobrutalism, Playful Pop), palettes, two listening settings, the angry chicken and its voice, links to the extension guide and the landing page (the UI is English only; sign-in is in the top bar) | `web/features/settings/`, `appearance/` |

Lessons are numbered by `no` but identified by `slug` (`day-25` shows as Day 24): see the
[data model](data-model.md).

## Direction

What is decided (December 2026):

1. **One API for every client.** The web, the extension and any later client (mobile, a docs site
   under `site/`) get data only from the API server. The landing page is part of the web app and loads no data. How the API is built:
   [server guide](../server/README.md).
2. **Free hosting.** Vercel Hobby for web and API, Firebase free tier. Paid services (Cloud Run,
   billing on Google Cloud) were refused by the owner; a change that needs money is a question for the owner.
3. **Fast over clever.** Plain JavaScript, Fastify, layered folders, no GraphQL, no DDD
   (see [decisions](decisions/README.md)).
4. **More features soon.** The app is expected to grow a lot after the API migration, so new work
   follows the [architecture](architecture.md) and adds a decision record when it picks between options.

## Out of scope

- Selling course material or access to it, or publishing it as files.
- Showing a question or an answer in a shared picture.
- SEO for lesson pages.
- Features that need a paid plan without the owner's approval.

## Open questions (ask the owner, do not assume)

- Target date for the 900 score, and which study plan (days per week) the app should support.
- How much to invest in sign-up, privacy and access rules, now that anyone can use the site.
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
