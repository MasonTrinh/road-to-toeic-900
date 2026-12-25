# Redis content cache

How lesson, exam and vocabulary reads are cached, why each choice was made, and how to operate it.
The decision itself is [0006](decisions/0006-redis-content-cache.md). Settings are in [infrastructure](infrastructure.md).

## What is cached, and what is not

| Cached (same for everyone, changes only when the owner publishes) | Not cached |
| --- | --- |
| `days` (lesson list), `day/<slug>` (bundle), `exams`, `exam-summaries` (the exam room's list), `exam-forms`, `exam/<form>`, `vocabulary/after/...`, `vocabulary/ids/...`, `vocabulary/text/...` | Progress, saved words, profile, leaderboard, keys: they change with every answer and are per learner |

Two more values use the same Redis under `content:` but skip the instance memory, and a write replaces them at once:

- `theme`, the active [site event](features/site-events.md), 7 days.
- `room/<id>`, a [shared room](features/share.md), 60 seconds, so a link opened many times costs about one Firestore read a minute. Its answer is `no-store` in the browser.

The limits of the help chat and of room writes are counted in the same database, outside this cache ([services and limits](services-and-limits.md#upstash-redis-content-cache-free-database)).

Progress already syncs only what is newer than a cursor ([data model](data-model.md)); caching it would show learners stale answers.

## Three levels

```
browser (Cache-Control max-age 60 s + ETag)
  → API instance memory (60 s)
    → Upstash Redis (7 days)
      → Firestore
```

- **Code:** [readThroughCache.js](../server/src/repositories/readThroughCache.js) (memory, then shared cache, then Firestore; used by [contentRepository.js](../server/src/repositories/contentRepository.js)), [redis.js](../server/src/integrations/redis.js), key names and lifetime in [contentCache.js](../packages/shared/contentCache.js), clearing in [contentCache.mjs](../scripts/lib/contentCache.mjs).
- Redis key = `content:` + the repository's key, for example `content:day/day-31`. The server and the publish scripts share the names through `packages/shared`.
- The two 60-second levels are the existing `CONTENT_MAX_AGE_SECONDS`. They are kept on purpose: every lookup that reaches Redis costs one command of the free plan.

## Design choices

| Choice | Why | Rejected |
| --- | --- | --- |
| Redis behind the instance memory | Vercel starts many short-lived instances; each cold start read Firestore again and the free read quota ran out | Only HTTP/CDN headers (publish shows after the cache expires, nothing else can share it); IndexedDB or a service worker (saves one device only, offline is not needed) |
| Official `@upstash/redis` client | Handles JSON, retries and the REST protocol; less code of our own to keep right | Own `fetch` calls |
| Any Redis problem reads as "not cached" | Redis down, over quota, slow (2 s limit) or not configured must never break a page; the API reads Firestore as before | Failing the request |
| Empty and missing answers are not stored | A lesson published later would stay hidden until the key expires | Caching 404s |
| Values over 1,000,000 bytes are skipped, with a warning in the log | A guard against a failed write; the real Upstash limit for one value is **not checked** | No guard |
| `exam-summaries` holds what is made from the papers, not the papers | All papers together are 5.1 MB, over the guard above, so `exams` is never stored in Redis and each miss of instance memory reads 56 documents. The list is 44 KB: 56 reads once, then none until a publish or the 7 days | Summary documents in Firestore: one more thing to write and keep right, to save 56 reads per publish |
| Expiry 7 days | A safety net if a publish forgot to clear; the explicit clear is the real invalidation | No expiry |
| Publish deletes the keys **twice**, 5 seconds apart | A server that began reading Firestore before the publish can write the old content into Redis after the first delete. The second delete removes it. Costs 5 seconds per publish and no extra command while learners use the app | A generation number inside every key: closes the race fully but doubles the commands per read (2 instead of 1) on a free plan of about 16,600 commands a day. A 6-hour expiry: leaves a stale window |
| The clear runs even if the push stops half way | Some documents may already be new; leaving Redis old would hide them for 7 days | Clearing only on success |

## What learners see after a publish

Redis is cleared at the end of `push-content` (the lesson keys and every `vocabulary/*` key) or `push-exam`. The data commands in `scripts/commands/` that change lessons or vocabulary directly in Firestore (`add-listening-choices`, `remove-content-unused-fields`, `remove-vocabulary-unused-fields`) delete **every** `content:*` key after a real run (`clearCacheAfterDirectWrite` in [contentCache.mjs](../scripts/lib/contentCache.mjs)), because they do not know which keys they touched; the cache refills as learners read. A learner can still hold the old answer in the browser (60 s) and in an instance's memory (60 s), so the new content shows within about **2 minutes** at worst.

## Limits and known gaps

- Free plan: see [services and limits](services-and-limits.md#upstash-redis-content-cache-free-database). Each lookup that misses instance memory is one command. When the plan is used up the API reads Firestore directly, so Firestore's read quota comes back into play.
- Redis slow or down: a lookup that misses instance memory waits up to 2 seconds before reading Firestore, and so does the write after it. There is no circuit breaker.
- A lesson removed from the lesson list stays in Redis until it expires (7 days) or until you delete `content:day/<slug>` in the Upstash Data Browser. Publishing does not know about removed slugs.
- A second delete 5 seconds later does not help a Firestore read that takes longer than that.
- If the clear fails, the publish command prints `KHÔNG xóa được cache Redis` and exits with an error. Run it again once Redis answers.

## Operating it

| Task | How |
| --- | --- |
| Turn it on | Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` on the `server` Vercel project and in `.env.local`, redeploy the server ([deploy runbook](how-to/deploy.md)) |
| Turn it off | Remove the two variables and redeploy. Reads go to Firestore; the help chat and making or joining a room close (503), because they count their limits in Redis |
| See what is cached | Upstash console → the database → Data Browser, keys start with `content:` |
| Force fresh content | Run `npm run push-content -- <slug>` again, or delete the key in the Data Browser |
| Check the code | `npm run test:server` (Redis levels, fallbacks), `npm run test:content-cache` (what publishing clears) |
