# 0019 The exam room's list has no questions; a paper is read when it is opened

**Status:** Accepted, 2026-12-25

**Context.** The exam room read every paper in full to show 8 cards: 5,143,226 bytes of JSON for 56 papers, 1,350,175
compressed. That is over the 1,000,000-byte guard of the Redis cache, so it was never stored there and each miss of
instance memory read 56 Firestore documents.

**Options.** (a) Pages of 8 full papers: about 200 KB a page, and search and the year filter need every row. (b) One list
of summaries, computed by the API from the papers and cached. (c) The same list from summary documents that `push-exam`
writes to Firestore.

**Decision.** (b), as a new route, `GET /app/v1/exam-summaries`. The list is 43,834 bytes (1.9 KB compressed), so Redis
keeps it: 56 reads after a publish or 7 days, instead of on each miss. (c) saves those reads too, but adds documents to
write and keep right. The rule for counts and times moved to `packages/shared/exam`, so the server and the running test
use the same one. The browser still shows 8 tests a page.

**Consequences.** Opening a test waits for one paper (about 24 KB compressed). The API must be deployed before the web that
calls the new route. `GET /app/v1/exams` is unchanged and stays until no old tab calls it.
