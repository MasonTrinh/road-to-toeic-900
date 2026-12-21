# CLAUDE.md

## Repository workflow

Use the [development guide](docs/README.md) to select the feature entry point and
the smallest check that reproduces the issue. Read [the product page](docs/product.md)
before adding a feature, [infrastructure](docs/infrastructure.md) before touching hosting,
domains or env variables, and [the deploy runbook](docs/how-to/deploy.md) before deploying.
Record a choice between real options in [docs/decisions](docs/decisions/README.md). Read [the data model](docs/data-model.md)
before changing persistent IDs, progress or cloud paths.

- Before any UI work, read [the UI kit](docs/ui-kit.md): reuse its components and
  patterns, and add new shared components to `/kit` and that file.
- Read [services and limits](docs/services-and-limits.md) before adding a route, a cache, a media type or a hosted dependency
  (Vercel allows 12 functions per deployment on Hobby, Firestore 50,000 reads a day on Spark).
- Read [code rules](docs/code-rules.md) before adding a file or a function: where things go (web folders, the server's
  layers, API groups) and which check enforces each rule. Format with `npm run format -- <files>`.
- Run `npm test` and `npm run build` for code changes, before saying a change is done. Use the failing command printed by
  the runner to isolate a regression. Report checks that require unavailable data separately, and say what you did not
  run (Firestore, a browser) instead of implying it. A new git worktree needs `npm ci` first.
- Moving or renaming files: use `npm run move -- moves.json --apply` (it fixes imports and doc links), commit the move
  alone, then edit.
- For private content changes, edit the library and manifests. Read
  [publishing](docs/how-to/publishing.md) before rebuilding generated views.
  `npm run check:content` rebuilds local views and checks the private dataset.
  Publishing and migrations are separate operations with remote effects.
- When changing entry points, scripts or ownership, update the linked guide and
  run `npm run test:docs`. Keep task-specific instructions in the guides.
- Docs after code: before saying a change is done, run `npm run doc-sync` (also printed by `npm test`). For each page it
  lists, and for any behaviour, rule or limit you changed: update the page, or write a new one (a new feature gets
  `docs/features/<name>.md` and a row in its index). Docs go in the same branch. The final report has one line:
  which docs changed, or why none needed to.

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

## 5. Browser Access Fallback

- When web fetching or Playwright is blocked (403, CAPTCHA, or a verification page), try Orca's built-in browser before reporting that the source is inaccessible or finishing with partial results.
- Load the version-matched `orca-cli` skill and its `references/browser.md` guide before using Orca browser commands. Use the CLI selected by that skill.
- Open the source in an Orca tab, take a snapshot, and extract the full content if accessible. Keep subsequent commands scoped to that tab's `browserPageId`.
- If Orca also requires human verification, report that specific limitation and ask the user to complete it; do not bypass the challenge.
- This fallback worked for Quizlet on 2026-10-21: web/Playwright were blocked, while Orca could read all 27 cards.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.
