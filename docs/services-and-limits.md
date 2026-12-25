# Services, their free limits and what each paid plan adds

Read this before adding a route, a cache, a media file type or any dependency on a hosted service, and when the
app grows. **Checked on 2026-12-19** against each vendor's own pages (linked per row). Vendors change plans often:
re-check the linked page before a decision that costs money. Where two pages disagree, or a page does not say,
this file says so instead of guessing. What runs where is in [infrastructure](infrastructure.md).

## Vercel (web project and server project, both on Hobby)

| Item | Hobby (free, now) | Pro |
| --- | --- | --- |
| Price | $0 | $20 per developer seat per month; viewer seats free; usage beyond the included credit is pay-as-you-go |
| Serverless Functions per deployment | **12 in practice** (the docs say only "framework-dependent"; the deploy error on 2026-12-19 said "No more than 12") | unlimited |
| Fast Data Transfer (bandwidth) | 100 GB / month | included in a flat-rate CDN allowance; no GB number on the pages |
| Function invocations | 1,000,000 / month | pay: $0.60 per 1M beyond the included credit |
| Function duration, memory | 300 s max, 2 GB / 1 vCPU | 300 s default, up to 800 s, up to 4 GB / 2 vCPU |
| Builds | 1 at a time, 2 vCPU / 8 GB, 45 min max | up to 500 at a time, larger machines paid per minute |
| Deployments per day | 100 | 6,000 |
| Projects, custom domains per project | 200, 50 | unlimited |
| Team members | 1 | many (seats) |
| Runtime log retention | 1 hour | 1 day |
| When a limit is passed | the feature stops until the next period (about 30 days); you cannot buy more | keeps working and bills; a default $200 on-demand budget for new teams |

Sources: [limits](https://vercel.com/docs/limits), [Hobby plan](https://vercel.com/docs/plans/hobby), [pricing](https://vercel.com/pricing).
Not stated on those pages: whether Hobby is limited to personal, non-commercial use. Vercel's terms of service say so as
far as we know, but nobody has re-read them for this file: read them before the app earns money.

**How this bit us.** Next.js routes are grouped by Vercel (24 routes became 4 functions), but every `.js` file in a
top-level `api/` folder of the project root is one function. `web/api` had 15 files and the deploy failed. Rule and
reason: [decision 0010](decisions/0010-no-api-folder-in-the-web-root.md), [code rules](code-rules.md).
The [landing pages, one per design](features/appearance.md#the-designs), are static so that they need no function to answer; keep them so. The
function count of a deployment with them has not been checked yet.

## Firebase (project `road-to-toiec-900`, Spark = free plan, no billing account)

| Item | Spark (now) | Blaze (pay as you go) |
| --- | --- | --- |
| Firestore stored data | 1 GiB | 1 GiB free, then billed per GiB |
| Firestore document reads | 50,000 / day | 50,000 / day free, then billed per 100,000 |
| Firestore writes, deletes | 20,000 / day each | 20,000 / day free each, then billed |
| Firestore outbound traffic | 10 GiB / month | 10 GiB free, then billed |
| Free databases | 1 per project | 1 free, others billed |
| Authentication (email, Google, anonymous) | 50,000 monthly active users | the same free 50,000, then Google Cloud pricing |
| Phone sign-in (SMS) | billed per SMS even on paid; the pages disagree about a free part | billed per SMS |
| Cloud Functions, other Google Cloud products | not available | available |
| When the free quota is passed | that product is **shut off** for the rest of the month (the plans page) or until the daily reset (the Firestore page): the pages do not agree | keeps working and bills; budget alerts do not cap spend |

Sources: [Firestore pricing](https://firebase.google.com/docs/firestore/pricing), [plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [pricing](https://firebase.google.com/pricing).
Per-read and per-write prices are not on those pages (they link to Google Cloud pricing); a typical figure seen in search
results is $0.03 per 100,000 reads and $0.09 per 100,000 writes, unverified here.

**Why it matters here.** The 50,000 reads a day is the tightest number in the project. The Redis cache
([redis-content-cache.md](redis-content-cache.md)) exists so lessons, exams and vocabulary are read from Firestore
once, not once per visitor. A user's progress sync reads and writes Firestore on every sync. Spark cutting Firestore off would take the whole app down, so watch the daily reads in the Firebase console after
a push or any change to sync.

## Upstash Redis (content cache, free database)

| Item | Free (now) | Pay as you go | Fixed plans |
| --- | --- | --- | --- |
| Price | $0 | $0.20 per 100,000 commands; storage $0.25 per GB per month; bandwidth free to 200 GB then $0.03 per GB | $10 (250 MB), $20 (1 GB), $100 (5 GB), up to $1,500 (500 GB) per month; no per-command billing |
| Commands | 500,000 / month | pay per command | unlimited |
| Data size | 250 MB (one table says 256 MB) | up to 100 GB | per plan |
| Bandwidth | 10 GB / month | 200 GB free | 50 GB to 20 TB by plan |
| Databases | 1 | first 10 free of charge | per plan |
| Largest request | 10 MB | 10 MB | 10 MB |
| When the limit is passed | **not stated for the free plan** | no hard limit; set a budget cap | n/a |

Sources: [pricing and limits](https://upstash.com/docs/redis/overall/pricing), [pricing page](https://upstash.com/pricing/redis).

**Why it matters here.** Every cached read is at least one command; a miss is a read plus a write. At 500,000 a month
that is about 16,000 a day. If the free commands run out and Redis answers with errors, the API falls back to Firestore
(`UPSTASH_*` empty or failing = no cache), which then spends the Firestore free reads above. A big rise in visitors hits
Redis first, then Firestore.

The help chat also counts its limits here: up to 6 commands a question (`INCR` and `EXPIRE` for the learner's minute,
the site's minute and the site's day). Unlike the content cache, the chat closes (503) when Redis cannot count.

Saved chat conversations cost Firestore: a first question is 1 write; a later one 1 read and 1 write (a
transaction, repeated if two writes collide); the history list at most 20 reads (only when history is opened);
opening one conversation 1 read; deleting 1 read and 1 delete. A distress question, one a limit refused, or one
answered by code (greeting, thanks, "what can you do", gibberish) is not saved and costs nothing.
A follow-up question also costs 1 read, for the context the AI gets.
With the chat's daily cap of 200 questions that is at most 200 writes and 400 reads a day from asking (200 of them
for context).

[Rooms](data-model.md) cost: creating one is 1 write; joining is 1 write and 1 read inside the transaction (plus 1 read
when the room is not cached); a repeated send or a full or missing room at most 1 read. Opening a room is served from
Redis for 60 seconds (replaced on create and join), so one link reloaded in a loop costs about 1 Firestore read a
minute. **Remaining gap:** a missing room is not cached and opening is not rate-limited, so requests for unknown ids
still cost 1 read each against the 50,000 a day, and every open costs a Redis command.

Creates and joins are capped at 2,000 a day for the site (10% of the 20,000 free writes) and 200 a day per learner,
else per IP (`PROVISIONAL`; a class behind one Wi-Fi shares it). Each create or join is up to 6 Redis commands for the
limits (`INCR` and `EXPIRE` for the caller's minute, the caller's day and the site's day) and 1 to 2 for the cached
room. A room holds at most 50 results, a few KB.

Tokens of one chat call: the site guide measured 4,538 (2026-12-24, before the answers on price and account deletion and
the audio speeds were added; the rules and TOEIC facts sent with it were not measured). The context of a follow-up adds
about 162 typically; 473 measured for three full-length exchanges of one sample text.

## Hugging Face dataset (audio and images served to browsers)

| Item | Free | PRO ($9 per month) |
| --- | --- | --- |
| Public storage | best-effort, no fixed number on the page; large uploads should be useful to the community | up to 10 TB |
| Private storage | 100 GB | 1 TB plus pay as you go |
| Single file | 500 GB hard cap | the same |
| Download bandwidth | **not stated** | not stated |

Source: [storage limits](https://huggingface.co/docs/hub/storage-limits), [pricing](https://huggingface.co/pricing).

With "Chicken voice" on, the [angry chicken](features/angry-chicken.md) downloads lines before they are needed: up to
four when a screen opens, then about one or two per answer, some never played (about 20 KB each).
Its answers are marked `no-store` (checked 2026-12-24), so browsers download a file again on every visit. A picture on the
first screen does not belong there: the mascot is in `web/public/brand/` for that reason.
Using a dataset as a media CDN is not what the service is for; there is no promise about speed or uptime for it.
If audio becomes slow or is blocked, move the files to Cloudflare R2 or Vercel Blob and change `MEDIA_BASE`
(`web/shared/lib/media.js`) plus the URLs already stored in content (`push-assets` only rewrites local `/assets/...` references, not existing CDN URLs).

## Google Gemini API (word lookup and help chat, model `gemini-3.5-flash-lite`)

| Item | Free tier | Paid tier |
| --- | --- | --- |
| Price (Flash-Lite, per 1M tokens) | no charge | input about $0.30, output about $2.50 (one page; another page lists older, lower prices) |
| Requests per minute and per day | **15 a minute** per project and model for `gemini-3.5-flash-lite` (read from a 429 body on 2026-12-24, not from a page); the daily figure is not known | tiers by spend |
| Data use | free-tier prompts may be used to improve Google's products | not used |

Sources: [pricing](https://ai.google.dev/gemini-api/docs/pricing), [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits).
The lookup route without an API key is limited to 10 calls a minute per IP (`server/src/middleware/limitWordLookupsPerMinute.js`), so one visitor cannot
burn the quota alone. Users' selected words and help-chat questions are sent to Google on the free
tier: say so in the privacy text if the app is opened to the public.

## Limits that shape the code

| Limit | Source | Effect in code |
| --- | --- | --- |
| Request and response body 4.5 MB | Vercel Functions | `REQUEST_LIMIT_BYTES` 4,500,000 for progress batch; the web splits batches; `GET /app/v1/exams` is over it (5.1 MB, still answered) and the web no longer calls it ([server guide](../server/README.md#vercel-constraints)) |
| Free Gemini quota | Google | `LOOKUPS_PER_MINUTE` in `server/src/middleware/limitWordLookupsPerMinute.js`; the help chat shares the quota and has `CHAT_QUESTIONS_PER_MINUTE`, `CHAT_SITE_QUESTIONS_PER_MINUTE` (half of the measured 15) and `CHAT_QUESTIONS_PER_DAY` in `server/src/rules/chickenRules.js` (the others are not measured) |
| No paid Google Cloud | owner's decision | no Cloud Run, no Cloud Functions; [decision 0002](decisions/0002-host-api-on-vercel.md) |

## Others

| Service | Cost and limit | Note |
| --- | --- | --- |
| GitHub (repository, pull requests) | free for a private or public repo | a version tag deploys ([runbook](how-to/deploy.md)) |
| Mắt Bão (domain and DNS of `meanhoang.io.vn`) | paid yearly by the owner | DNS changes are made there |

## What this says about the stack (assessment, 2026-12-19)

The app fits all the free plans today. In order of what runs out first as users grow:

1. **Firestore reads (50,000 a day) and the Spark shut-off.** A single bad query or a missing cache can use a day's
   quota in minutes. Mitigations in place: Redis, paged sync. Next step when growing: turn on Blaze with a budget alert
   (Blaze bills per 100,000 reads; see the figure above), not Pro anywhere else.
2. **Upstash free commands (500,000 a month).** Moving to pay as you go costs $0.20 per 100,000: cheap, and no hard limit.
3. **Vercel Hobby.** Fine for a hobby site. Pro ($20 a month per seat) removes the 12-function, 1-build-at-a-time and
   100-deploys-a-day limits and is needed if the site becomes commercial.
4. **Hugging Face as a CDN** has no written guarantee. It is the weakest part of the free stack; a bucket on Cloudflare R2 or
   Vercel Blob is the replacement (check their current prices first).
5. **Gemini free tier** can change rules or quotas without notice and uses prompts for training. Keep the lookup behind its
   rate limit, and be ready to switch the model or pay.

The tools themselves are fine for this size. Next.js 15 on Vercel and a Fastify API in a separate Vercel project work,
but the API needed workarounds for Vercel's function launcher ([deploy runbook](how-to/deploy.md), known failures). If
the API grows or needs a long-lived process (websockets, jobs), a small container host (Fly.io, Railway, Render) is the
alternative; there is no reason to move today.
