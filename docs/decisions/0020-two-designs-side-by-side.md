# 0020 Two designs side by side: a skin, with a layout of its own in four places

**Status:** Accepted (2026-12-25). Amended the same day for a third design, Playful Pop, and the landing page: see [the amendment](#amendment-2026-12-25-three-designs).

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

## Amendment (2026-12-25): three designs

The owner added a third design, Playful Pop (`data-design="pop"`). Both new designs now cover every screen of the app. How it
works: [appearance](../features/appearance.md#the-designs).

**The menu, the lesson list and the lesson page: options.**

- (A) One set of components per design. Free layouts, but each change of data or behaviour is made once per design.
- (B) One set of tile components for both new designs, and stylesheets per design. The layouts must stay close.

**Decision.** (B). `TileMenu`, `TileLessonList` and `TileDayOverview` hold the markup. The few real differences, such as a
chicken in place of a preview, are a `useDesign()` check inside them.

**The landing page in the chosen design: options.** It is static and the design is in a cookie.

- (A) Read the cookie on the server. The page becomes dynamic for everybody, the classic design included.
- (B) A script before the first paint, as for the palette. The layouts differ, not only the colours: either the classic page
  flashes first, or every visitor downloads the markup of all designs.
- (C) One static page per design; a rewrite in `next.config.mjs` picks it by the cookie.

**Decision.** (C). No flash, and the classic landing page and its caching are untouched.

**Consequences.**

- Each landing page has its own root layout. All name `/` as the canonical address.
- The styles of both new designs can be loaded at once after a switch, so every rule is scoped to its design.
- Every change of a shared screen is looked at in three designs.
- The design is saved in the account like the palette. A guest's choice stays on the device.
- Playful Pop's heading font is Paytone One (SIL OFL, self-hosted, Vietnamese included): 15.9 KB for English, 20.2 KB with Vietnamese.
- The download sizes above were measured with two designs and not again with three.
