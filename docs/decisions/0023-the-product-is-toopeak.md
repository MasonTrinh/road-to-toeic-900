# 0023 The product is called TooPeak

**Status:** Accepted (2026-12-26), by the owner.

**Context.** The product was called Road to TOEIC 900. TOEIC is a trademark of ETS, whose
[guidelines](https://www.ets.org/legal/trademarks) do not allow it in a product name or a domain name, nor shortened or
combined with other names. This is ETS's rule, not legal advice.

**Options.**

- (A) Road to 900. Close to the old name, but tied to one score.
- (B) TooPeak: "too peak", as in "so good", and the top of a climb.
- (C) A brand around the chicken, such as Chickenglish.
- (D) A play on the word, such as "Toe X". Still close to the mark.

**Decision.** (B). Names, screens, shared links and the chicken's lines do not say TOEIC.

**Consequences.**

- What stays: storage keys and cookies (`toeic900…`), because renaming them loses a learner's progress and settings; the media
  dataset; the Firebase project; code names such as `TOEIC_PARTS`; content ids and file names such as `ets-full-1`. The help
  chat's AI is told to say "bài thi".
- Lesson texts do not say TOEIC or ETS either (2026-12-26). New material: leave the names out of titles, notes and transcripts,
  but keep the author's name. This is about the names only; it does not settle who owns the material.
- The address is `toopeak.meanhoang.io.vn`. The old one keeps working ([infrastructure](../infrastructure.md#domains)): a guest's
  progress is stored per domain, so it needs a way across before the old address closes or redirects.
- The recordings of the chicken's lines `wrong-3-5` and `trend-2-9` still say TOEIC while the text does not. Record them again
  with `npm run voice-chicken -- --record --redo=wrong-3-5,trend-2-9`, then `--upload`
  ([how](../how-to/publishing.md#angry-chicken-voice)).
- `toopeak.com` belongs to somebody else (checked 2026-12-26).
