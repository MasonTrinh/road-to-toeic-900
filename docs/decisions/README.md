# Decision records

One file per decision that chose between real options: `NNNN-what-was-decided.md`.
Write one when a change picks a library, a host, a data shape or a rule that later work must follow.
Never reuse a number. When a decision is reversed, set its status to `Superseded by NNNN` instead of deleting it.

Each record: **Status**, **Context** (the problem and constraints), **Options**, **Decision**, **Consequences**.
Keep it to one screen.

| No | Decision | Status |
| --- | --- | --- |
| [0001](0001-fastify-layered-api.md) | One API server with Fastify, layered folders, plain JavaScript | Accepted |
| [0002](0002-host-api-on-vercel.md) | Host the API on Vercel Hobby, not Cloud Run | Accepted |
| [0003](0003-verify-firebase-tokens-with-jose.md) | Check Firebase ID tokens with `jose`, not `firebase-admin/auth` | Accepted |
| [0004](0004-server-imports-shared-by-relative-path.md) | Server imports `packages/shared` by relative path | Accepted |
| [0005](0005-web-has-no-firestore-access.md) | The web app reads and writes data only through the API | Accepted |
| [0006](0006-redis-content-cache.md) | Cache lesson, exam and vocabulary reads in Upstash Redis | Accepted |
| [0007](0007-dev-zone-stays-in-the-web-app.md) | The `/dev` zone (login, theme) stays in the web app | Accepted (theme part superseded by 0009) |
| [0008](0008-web-api-layer-throws-and-hooks.md) | `web/adapters`: calls throw ApiError, screens read them with shared hooks | Accepted |
| [0009](0009-theme-served-by-the-api.md) | The theme is read and written through the API, cached in Redis | Accepted |
| [0010](0010-no-api-folder-in-the-web-root.md) | No `api/` folder in the web root: Vercel makes each file a function; API calls live in `web/adapters` | Accepted |
| [0011](0011-exam-sets-as-library-items.md) | Exam question sets are library items marked with `exam`; `exam/{form}` stays the bundle | Accepted |
| [0012](0012-english-only-ui.md) | The app is English only: no language setting, no translation layer | Accepted |
| [0013](0013-api-keys-stored-as-hashes.md) | API keys are stored as hashes and shown once | Accepted |
| [0014](0014-landing-page-at-the-home-address.md) | The landing page has `/`, the lesson list moves to `/lessons` | Accepted |
| [0015](0015-angry-chicken-speaks-vietnamese.md) | The angry chicken's lines are Vietnamese; the rest of the app stays English | Accepted |
| [0016](0016-practice-rounds-drawn-by-the-server.md) | Practice by Part: the server draws random questions from the exam papers | Accepted |
| [0017](0017-share-links-carry-their-data.md) | A share link carries its data in the address; nothing is stored | Superseded by 0018 |
| [0018](0018-shared-links-open-a-room.md) | A shared link opens a room on the server, with one board for everyone | Accepted |
| [0019](0019-exam-list-without-questions.md) | The exam room's list has no questions; a paper is read when it is opened | Accepted |
| [0020](0020-two-designs-side-by-side.md) | Two designs side by side: a skin over one app, with a layout of its own in four places; amended for a third design and the landing page | Accepted |
| [0021](0021-whiteboard-is-the-default-design.md) | Whiteboard is the default design; site events stay in the classic one | Default reversed by 0022 |
| [0022](0022-classic-is-the-default-again.md) | The classic design is the default again | Accepted |
| [0023](0023-the-product-is-toopeak.md) | The product is called TooPeak; screens do not say TOEIC | Accepted |
