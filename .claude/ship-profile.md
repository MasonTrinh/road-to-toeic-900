# Ship profile — Road to TOEIC 900

The `ship-*` skills, blocks and roles point here as **profile §N**. Project facts live in `docs/`;
this file only says how the workflow uses them. Start with [docs/README.md](../docs/README.md).

## §1 Repo basics
- Repo: GitHub `MasonTrinh/road-to-toeic-900`, one owner. Base branch: `origin/main`.
- Branch naming: `feature/<slug>` / `bugfix/<slug>`, slug named after the problem (3-6 kebab-case words).
- Tasks come from the owner in chat (Vietnamese). Gate 1 reads his message and [docs/product.md](../docs/product.md); no tracker.
- Production bugs: `/ship-bugs` (single user = the owner).
- Generated, never edited by hand: `content/<slug>/` views (rebuilt by `npm run build-content`), `web/public/extension/`, `web/public/assets/` (media staging), `package-lock.json` (npm only).

## §2 Surfaces
- Web app `web/` (Next.js), API `server/` (`/app/v1` web, `/public/v1` extension), `packages/shared/` (used by web, server, scripts), Chrome extension `extension/`, content scripts `scripts/`.
- Map: [docs/architecture.md](../docs/architecture.md). Data chain: Firestore → `server/src/repositories/` → services → `/app/v1` → `web/adapters/*` → `web/features/*` screens. Progress also lives in `localStorage` and merges by item ID ([docs/data-model.md](../docs/data-model.md)).
- A shared rule changed in `packages/shared/` reaches web, server and scripts at once.

## §3 Reading real settings / data
1. The running app (local or production) in the browser, signed in as the owner when he is signed in.
2. API reads: `curl https://api.road-to-toeic-900.meanhoang.io.vn/app/v1/...` (content and board need no token).
3. Firestore read via a one-off Node script with `.cache/firebase-admin.json` (read only).
- Never write production Firestore, run `push-content` / `push-exam` / `push-assets` / `migrate-*`, or change Vercel / DNS settings without the owner's word. Secrets are named, never printed.

## §4 Test targets and browser
- Not deployed → local (`npm run dev`: web 3000, API 8080, sharing root `.env.local`). Deployed → production (no staging exists).
- Browser: Orca built-in browser first (`orca tab create --url …`, `orca eval`, `orca snapshot`, one `orca screenshot` as evidence after reading the page), then Claude in Chrome, then Playwright. No `/ship-verify` script or `feature-map.json` yet.
- Test setup: local runs may write local data and throwaway Firebase users (delete them after). Production data is read only.
- Widths: 390 (phone, the main study device) and 1280.

## §5 Dev stack
- `npm ci` once at the root (one npm workspace). `npm run dev` starts web + API; `npm run dev:web` / `npm run dev:api` start one.
- A second build while dev runs: set `NEXT_BUILD_DIR` so they do not share `.next`.
- Stop: Ctrl-C the dev process; ports 3000 and 8080.

## §6 Auth checks (K0)
| Needed for | Check |
|---|---|
| Push | `gh auth status` |
| Deploy status | `vercel whoami` (CLI logged in; never log in for the owner) |
| Browser work | `orca tab list` answers |
| Firestore read | `.cache/firebase-admin.json` exists |

## §7 Implementers and models
- `general-purpose` for every area. Default model table from `.claude/workflow/ship-core.md`; always pass `model`.
- Skills: `arch-review` (web layers), `ui-review` (measured UI checks), `toeic-import` / `toeic-exam-import` for content. Read [docs/ui-kit.md](../docs/ui-kit.md) before UI work.

## §8 Review command
`npm run test:clean-code` first (machine checks of the Clean Code rules on the lines the branch adds: JSDoc, magic
numbers, short names, empty catch, step comments, exported arrows, machine paths; also part of `npm test`). Its
findings are must-fix. Then `/code-review` on the branch diff, then `arch-review` for files in `web/`.

## §9 Ship
- Docs first: `npm run doc-sync`, then update or add docs as CLAUDE.md "Docs after code" says; the report names them.
- Pre-push: `npm test` (all must pass), `npm run build` for web changes, `npm run test:server` for API changes, `npm run test:docs` when docs or scripts changed.
- Commit and push the task branch automatically once an item has evidence. Merging into `main` and deploying wait for the owner's word.
- Merging into `main` deploys nothing; pushing a version tag `v*` deploys the API, then the web. Merging, tagging and deploying wait for the owner's word. Steps and checks: [docs/how-to/deploy.md](../docs/how-to/deploy.md).
- Never stage: `.env*`, `.cache/`, `content/`, `ext-key.pem`, `.playwright-cli/`, `scripts/test-day-24.mjs` (owner's file).

## §10 Auto-run: extra PARK items
Data migrations or publishes to Firestore, changes to `firestore.rules`, anything that needs a paid plan, breaking changes to `/public/v1`, deleting a lesson slug, a new Vercel project or domain.

## §11 Project Standards per role

### scout
- Read `docs/README.md` → the row for the area, then the files it links; facts come from code, not from docs alone (source: 2026-12-18 docs rewrite).

### implementer
- Plain JavaScript, no TypeScript. Names say the exact meaning; never `return undefined`; main functions first, helpers below (source: owner code-style rules).
- Web data goes through `web/adapters/client.js` and `/app/v1`; never import `firebase/firestore` in `web/` ([decision 0005](../docs/decisions/0005-web-has-no-firestore-access.md)).
- New API endpoint = route + JSON schema + controller + one service file + contract entry in `server/openapi.app.yaml` or `openapi.public.yaml` ([server/README.md](../server/README.md)).
- UI reuses components from `/kit` ([docs/ui-kit.md](../docs/ui-kit.md)); new UI text goes through `translate` with entries in `web/features/language/locale/{vi,zh,ko}.json`.
- A choice between real options adds a record in `docs/decisions/`.
- Clean Code (owner 2026-12-19, [docs/code-rules.md](../docs/code-rules.md) "Names answer why, what and how" and
  "Clean Code in the server"): every function you write or change gets a JSDoc block (what it is for, `@param {type}
  name - format` with an example value, `@returns {type}` with the error it throws); limits and stored names get a
  named constant where they are decided; whole-word names (`dependencies`, `learnerId`, `word`, never `deps`, `uid`,
  `w`); a function with steps becomes one function per step; catch only where you recover. Run
  `npm run test:clean-code` before reporting: 0 findings, or a `// clean-code-ok: <reason>` you name in the report.

### reviewer
- Check layer rules (server layers point down only; `packages/shared` pure) and that contracts match routes.
- Clean Code (owner 2026-12-19: "review chạy sẽ luôn tuân"). `npm run test:clean-code` checks what a machine can; the
  reviewer checks the rest on every changed function. A broken rule below is **must-fix** (the rule and `file:line`
  are the proof); this overrides reviewer.md's "naming = optional" for these rules:
  1. Names answer why, what and how: controller `handle<Action>`, service verb + data + for whom
     (`saveWordForLearner`), repository storage verb + document (`readSavedWordDocument`), no generic verb alone
     (`save`, `get`, `changes`).
  2. A name that reads as a question changes nothing (`isWordSavedByLearner`); one that also records says so
     (`recordLookupIfAllowed`).
  3. One function does one thing at one level: no sections, no mixed business rule and storage detail; a long
     function or an `if` that picks behaviour is split into named functions.
  4. The JSDoc is TRUE: role, every `@param` format and the `@returns` (including thrown statuses) match the code.
  5. Comments say why, warn, or mark `PROVISIONAL`/`TODO`; a comment that repeats the code, or is stale, is a finding.
  6. Errors: thrown where found (`httpError` on the server), caught only where the code recovers; no `null` to check
     for when a do-nothing object works (`NO_SHARED_CACHE`).
  7. A controller assigns what it reads from the request to named variables, then calls one service.
  8. Every `// clean-code-ok: <reason>`: is the reason real? A made-up reason is a finding.
  9. A design pattern only where the code already branches on a type or a mode; a pattern for one case is a finding.

### verifier
- UI claims need a screenshot at 390 and 1280; backend claims need raw test or `curl` output.

### product
- Personal study app for reaching TOEIC 900; speed of each screen beats extra options. No paid services without the owner's word ([docs/product.md](../docs/product.md)).

## §12 Review Focus defaults
Guest (not signed in, localStorage only) vs signed-in learner; a learner with zero items; switching accounts on one device; offline then sync; UI language not English; 390px phone width; a learner with hundreds of saved words.

## §13 Product context
- The owner's own TOEIC 900 study app; content from one course, private. Users: the owner, maybe a few others ([docs/product.md](../docs/product.md) open questions).
- Evidence: the owner's own use and his messages; no analytics.
- Alternatives: research per task with dated sources.

## §14 Design system for mockups
`web/styles/tokens.css`, and the `/kit` catalogue ([docs/ui-kit.md](../docs/ui-kit.md)). Widths 390 and 1280.

## §18 Diff guard
- `mainBranch`: `main`. `coreFiles`: `packages/shared/score.js`, `packages/shared/progress/merge.js`, `packages/shared/progress/shape.js`.

## §16 Impact map (optional)
none

## §17 Edge review (optional)
none

## §19 Test loop
- Local only (§5). No staging; production is checked read-only after a deploy the owner ordered.
- Local data and throwaway Firebase test users may be changed freely; production stays read-only.

## §20 Ship manager
- Main checkout `~/WebstormProjects/road-to-toeic-900`. One task at a time; no extra workspaces yet.
- Kit updates: `npx github:MasonTrinh/my-ship update` after a safety scan (owner rule); the kit is committed in this repo.
