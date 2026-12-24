# 0016 Practice rounds are drawn by the server from the exam papers

**Status:** Accepted, 2026-12-24

**Context.** Practice by Part needs random questions of one Part. Lessons have few of some Parts (48 of Part 6); the 56 exam
papers have 11,200 questions. Until now exam questions never appeared in practice. All papers in one answer are about
1.35 MB compressed.

**Options.** (a) The web downloads every paper and draws. (b) The web keeps a list of paper ids and fetches some papers.
(c) The server draws from a few cached papers.

**Decision.** (c). The answer holds only the questions of the round, a new paper is included without a web release, and
nothing is read from Firestore while the papers are cached.

**Consequences.** Exam questions can be met before the exam. The owner chose plain random questions over reserving papers.
The answer cannot be cached, so each round is one request.
