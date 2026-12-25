# 0020 Two designs side by side: a skin, with a layout of its own in four places

**Status:** Accepted for the first part (2026-12-25): the switch, the menu and the lesson list. The rest waits for the owner's review.

**Context.** The owner made a second look, Neobrutalism, as a static prototype, and wants it next to the present one with a
switch both ways. The present design stays the default, must not change and must not get slower.

**Options.**

- (A) A skin only: tokens and an attribute on `<html>`. Cheapest, but the sidebar, the lesson list and the landing page
  would keep their old layout, and those carry most of the prototype's look.
- (B) A second set of screens. Closest to the prototype. Every later change of a question screen, a game or the exam is
  made and tested twice, and the two drift apart.
- (C) A skin over the whole app, and an own layout only for the menu, the landing page, the lesson list and the page of
  one lesson.

**Decision.** (C). `data-design="neo"` on `<html>`, from the cookie `toeic900-design`, drawn by the server like the palette.
A screen with two layouts has one hook for its data (`useLessonList`) and two components that only draw. Question screens,
games and the exam room keep one layout.

**Consequences.**

- Corners and solid shadows are tokens now (`--radius-*`, `--drop-*`). A raw one stays round in the new design.
- The new design's styles, menu, lesson list and heading font are separate downloads. A learner on the classic design pays
  for the switch only: on `/lessons`, compressed, 2.8 KB more JavaScript (224.7 → 227.5 KB), 0.5 KB more CSS
  (43.4 → 43.9 KB) and no font.
- Every change of a shared screen is looked at in both designs, at 390 and 1280 px.
- Site events are drawn for the classic design, so the new one shows none.
- The heading font is Dela Gothic One (SIL OFL, self-hosted, Vietnamese included): 13.8 KB for English, 18.6 KB with Vietnamese.
