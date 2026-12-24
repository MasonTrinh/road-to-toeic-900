# 0017 A share link carries its data in the address

**Status:** Superseded by [0018](0018-shared-links-open-a-room.md), 2026-12-24 (never released)

**Context.** A learner shares a question, a set or a test result, and a friend sees both results without signing in.
Something has to remember which questions and how the sender did. Firestore allows 50,000 reads a day on the free plan.

**Options.** (a) Store each share on the server and send a short link. (b) Put the ids and the result in the address.

**Decision.** (b). No route, no writes open to guests, nothing to clean up, and a popular link costs no more than opening
the lesson. The web page checks every part of the address.

**Consequences.** Links are longer, up to about 550 characters for a round of 24 questions. A sender can edit their score;
nothing is won with it. Shares cannot be counted or taken back. The format is public: old links must keep working, so
add new keys instead of changing what the present ones mean.
