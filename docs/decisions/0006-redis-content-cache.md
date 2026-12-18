# 0006 Cache lesson, exam and vocabulary reads in Upstash Redis

**Status:** Accepted, December 2026.

**Context.** The API read Firestore for every cold server instance and every 60 seconds after that
(`content.repository.js` kept answers only in one instance's memory). Vercel starts many short-lived
instances, so the free Firestore read quota ran out and the API answered 500. Content (lessons, exams,
vocabulary) is the same for everyone and changes only when the owner publishes.

**Options.**
1. Cache HTTP headers plus a content version in the URL, so Vercel's CDN keeps each version. No new service, but a publish
   shows up only after the version endpoint's cache expires, and nothing else could share the cache.
2. Cache in the browser (IndexedDB or a service worker). Saves only that one device's reads.
3. Redis (Upstash, free plan) as a second level behind the instance memory.

**Decision.** Option 3. `contentRepository` asks memory, then Redis, then Firestore; a Firestore read is
written to Redis for 7 days. `push-content` and `push-exam` delete the keys they changed, twice with a 5-second pause, and also when the push stops half way. Design details and operation: [Redis content cache](../redis-content-cache.md). Without
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or when Redis fails or takes over 2 seconds, the API reads
Firestore exactly as before. Missing or empty answers are not cached. Progress is not cached: it changes with
every answer and already syncs only what is newer than a cursor.

**Consequences.** One more service and two secrets (see [infrastructure](../infrastructure.md)). After a
publish, learners see new content within about 2 minutes (60 seconds in the browser plus 60 seconds in an instance's memory, `CONTENT_MAX_AGE_SECONDS` each). The free plan allows
about 16,000 commands a day; each content read that misses memory costs one. A value over 1,000,000 bytes is skipped with a log line
(the real Upstash limit for one value is not checked). A generation number in the keys would close the publish race fully but doubles the commands per read, so the double delete was chosen. If a publish cannot clear Redis, the script exits with an error and
the old content can stay for up to 7 days until the publish is run again.
