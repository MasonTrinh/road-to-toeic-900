# 0011. Exam question sets are library items marked with `exam`; `exam/{form}` stays the bundle

**Status:** Accepted (2026-12-20)

## Context

Each exam paper was one Firestore document `exam/{form}` holding all 200 questions. The owner wants the papers split
like the lessons (independent items + a manifest + a bundle) so they are easier to manage and so questions can later be
queried, for example a notebook of wrong answers by Part. Constraints: the app must still read one document per paper;
an exam question must never show up in lesson practice (an exam and the exercises never share a question); Spark allows
20,000 writes a day; `push-exam` deleted every exam document without a local file, and must not now delete lesson
items. 56 papers hold 5,710 question sets and 11,200 questions. Paper ids also named the course ("thaylong-2023-3");
the owner wants only the year (or series) and the test number.

## Options

1. Item = one question (11,200 documents) or one question set (5,710). Sets match the lesson items (a listening or
   exercise item is a set with its questions) and need half the writes; a question can still be found inside its set.
2. Source of truth: keep `content/exam/<form>.json` and split at push time, or move the papers into
   `content/library/` and generate the files. Moving needs changes to both importers, `voice-exam` and `push-assets`.
3. Marking exam items: a `source: 'exam'` flag, or `exam: '<form>'` in place of a day. The form id says both that it
   is an exam item and which paper.
4. Exam manifests in `manifests/{slug}` beside the lessons, or in their own collection.

## Decision

- One item per **question set**: `listening/{setId}` for Parts 1-4 and `exercises/{setId}` for Parts 5-7, each with
  `exam: <form>` and no day. Set ids are `<form>-p<part>-<first question>`, checked on every push.
- `examManifests/{form}` lists the set ids in paper order with a hash of the paper; `exam/{form}` is the whole paper,
  unchanged in shape, so the app and the API did not change.
- `content/exam/<form>.json` stays the source; `push-exam` builds the items (`scripts/lib/examItems.mjs`).
- `push-exam` writes the manifest last and skips a paper whose hash is unchanged, so a run stopped by the quota is run
  again; it stops before a paper that would pass `--max-writes` (18,000 by default). It deletes only ids listed in that
  paper's own previous manifest that start with `<form>-p`, and never queries the item collections.
- Paper ids are `<year>-test-<n>`, `actual-test-<n>`, `allnew-test-<n>`; `ets-full-1` keeps its id. The fields
  `source`, `note`, `sourceUrl`, `sourceExamId`, `sourceId`, `explanation` were dropped
  (`scripts/commands/rename-exam-forms/`).

## Consequences

- A first full push writes about 5,800 documents; later pushes write only changed papers.
- Lessons read only their manifest and bundle, so exam items never reach practice. `buildDayFiles` refuses a lesson
  that lists an item with `exam` (build, validate and push-content stop).
- A future query for exam questions uses `where('exam', '>', '')` (or `== '<form>'`) with `part`. "Lesson items only"
  cannot be a Firestore query (a missing field matches nothing): filter in code.
- Attempts saved under the old production ids (`thaylong-2023-test-3`, `thaylong-2026-test-3`, `thaylong-2026-test-8`)
  are moved by `node scripts/commands/migrate-exam-attempts/index.mjs [--apply]`. On 2026-12-20 Firestore held no saved
  attempt, so nothing was moved; an attempt still only in a browser keeps the old ids until the command runs again.
