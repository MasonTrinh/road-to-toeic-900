---
name: arch-review
description: Review a diff against this repo's two-axis architecture — Atomic Design for web/shared/ui, feature modules for domain logic — as set out in commit "Split the two component barrels into atomic UI and feature modules". Use before committing, when reviewing a branch or PR, or whenever a new component, hook or data-access file is added and you need to decide which layer it belongs to.
---

# Architecture review

## The design being enforced

Two axes. They are not the same axis, and mixing them is the failure this skill exists to catch.

| Axis | Where | Rule |
|---|---|---|
| **UI composition** — Atomic Design | `web/shared/ui/{atoms,molecules,organisms,templates}` | Presentation only. Knows nothing about TOEIC. Never fetches. |
| **Application logic** — feature modules | `web/features/*` | Owns state, data access, screens, and the components tied to them. |

Routes, layouts and API handlers live in `web/app/`. Screens and domain state live in
`web/features/`. Reusable UI, event context, helper functions and TOEIC constants live
in `web/shared/`. Firebase sign-in belongs in `web/features/auth/` and API calls in `web/adapters/`. The private
`content/` tree supplies the publishing scripts.

Source of truth for the layout: the **Repository layout** section of `docs/architecture.md`, plus
`web/shared/README.md` and `web/features/README.md`. If a rule here contradicts those, those files win —
say so in the report instead of silently following this file.

## Scope

Review only what the diff touches. Default target is the working tree against `main`:

```bash
git diff --stat main...HEAD
git diff main...HEAD -- web server packages scripts docs
```

Given a commit range, branch or PR number, use that instead. Pre-existing violations in files the
diff does not touch are **not** findings — mention them at most as one closing line.

---

## Step 1 — Mechanical checks

Run the repository checks and inspect the changed imports.

```bash
npm test            # includes test:architecture, test:ui-kit and the server tests
npm run build
```

`test:architecture` already fails on: `shared/` importing a feature (except `language`), `firebase/*` outside
`features/auth`, `web/adapters` importing features, direct `localStorage`, lines over 220 characters, files over 400 lines,
and paths in comments that no longer exist. `server/test/architecture.test.js` fails on layer violations and on a
repository reading the clock or naming a use case. Do not repeat these by hand; spend the review on Step 2.

The architecture check covers Firebase client imports. Review shared UI dependencies
separately. Translation hooks are used throughout shared UI, and EventProvider uses
React in web/shared/lib. Check page components for feature-specific logic while allowing
layouts to compose providers and API handlers to call server services.

---

## Step 2 — Judgement: does each new file sit in the right layer?

Mechanical checks cannot answer this. For every **added or moved** component in the diff, ask in order:

1. **Does it read learner state?** Keep `useAuth`, `useProgress` and `useDay` in features.
   Direct Firebase access belongs in `features/auth` (sign-in) and nowhere else in the browser; data goes through `web/adapters`.
2. **Does it know the shape of our data?** Touching `word` / `meaningVi` / `questions` / `tokens` /
   `transcript` / `slug` counts as domain knowledge → **feature**.
   *Precedent: `AccountMenu` and `CopyUnknown` look like organisms and are not — they live in
   `web/features/auth` and `web/features/vocabulary` for exactly this reason.*
3. **Otherwise it is presentation.** Pick the atomic level by what it composes, not by how big it is:

   | Level | Composed of | Test |
   |---|---|---|
   | atom | basic controls or visual elements | can it be explained without naming another component? |
   | molecule | atoms | is it one small job made of a few atoms? |
   | organism | atoms + molecules | does it stand alone as a region of a page? |
   | template | layout slots | does it only arrange content passed in? |

4. **Does it live in `shared/` but know the product?** This applies to `shared/lib` and `shared/constants` too, not only
   `shared/ui`: an event list, lesson labels or a key for one feature are feature knowledge, even if they import nothing.
5. **Is it in the right folder of its feature?** From about eight files a feature splits into `components/` (its UI),
   `state/` (hooks, providers, loaders) and `rules/` (pure, no React). A `rules/` file that has `'use client'` or imports React is
   in the wrong folder.
6. **Server: is each function in the layer that decides it?** A repository only reads and writes what it is given. A
   function named after the product (`topScores`, `isSaved`), one that returns a page cursor, takes a sort decision, or
   handles `null` as "delete" is a rule that belongs in a service or `rules/`. `/public/v1` is for the extension only.
7. **Is the file doing two jobs?** That is what the refactor undid — `days.js` was schema plus
   bundled data plus counters. A new file mixing data access with a hook, or a hook with a
   presentation component, should be split along the same line.

Then check the smaller conventions (the full list, with reasons, is [docs/code-rules.md](../../../docs/code-rules.md)):

- Prefer direct component imports. The shared TOEIC constants expose an index module.
- **Strings that exist in one language only** (a `labelVi`, a `tips`) and fields nothing reads: not added, delete them.
- **A repository fake** (`server/test/fakes.js`) only stores and returns data; if it copies an algorithm the test checks the fake.
- **`'use client'` only where earned** — a file using hooks, browser APIs or `next/navigation`.
  Pure atoms stay directive-free so a server component can still render them.
- **A header comment saying WHY**, in English. A file that only
  restates its own code in a comment is worse than no comment.
- **No import cycles between files.** The allowed direction across auth and progress is
  `progress/ProgressProvider` → `auth/AuthProvider` → `progress/localStore`. Adding an edge back from
  `localStore` or `merge` closes the loop — reject it.
- **`merge.js` imports nothing.** `scripts/test-merge.mjs` runs it under bare `node`. Keep this module runnable under Node.

---

## Step 3 — Report

Group findings by severity, most severe first, each as `path/to/file.js:12` plus **the layer it
should move to**. A finding that cannot name a destination is not a finding.

```
BLOCKING   shared/ui/molecules/WordCard.js:8 — imports useProgress.
           Move to features/vocabulary/WordCard.js. web/shared/ui may not read domain state.

WORTH FIXING  web/features/lesson/state/loadLesson.js:41 — also formats the day title for display.
           Formatting belongs to the screen or to stats.js; api.js should only fetch.

NIT        shared/ui/atoms/Chip.js:1 — 'use client' with no hook or browser API. Drop it.
```

If the diff is clean, say so in one sentence and name what you checked. Do not pad a clean review
with speculative advice.

## What is out of scope

Content rules (`schemaVersion`, id stability, answer keys) belong to **`toeic-import`**,
not here. General bug hunting belongs to `/code-review`. This skill answers exactly one question:
**is the diff still honest about the two axes?**
