# 0021 Whiteboard is the default design; site events stay in the classic one

**Status:** Accepted (2026-12-25). The default was reversed the same day by [0022](0022-classic-is-the-default-again.md); the rest stands. Follows [0020](0020-two-designs-side-by-side.md).

**Context.** The owner added a fourth design, Whiteboard, and wants it to be what a visitor sees who has picked none.
Site events (Tet, Christmas…) are drawn for the classic design only, so with another default most learners no longer see them.

**Site events: options.**

- (A) Events only in the classic design.
- (B) Draw the events for Whiteboard too.

**Decision.** (A), by the owner: events belong to the old design only.

**Who gets the new default: options.**

- (A) Everybody without a saved choice, learners who already use the site included.
- (B) New visitors only. It needs a mark on every old device, and two groups to look after.

**Decision.** (A). `DEFAULT_DESIGN` in `designs.js`. A learner who picked a design, the classic one included, keeps it.

**Drawn frames: options.**

- (A) The prototype's way: a script measures each box and adds an SVG to it. React owns those boxes, and the frames come late.
- (B) `border-image` with one hand-drawn picture per colour, stretched along the edges.

**Decision.** (B). No script, and the first HTML already has the frames. All boxes share two drawings.

**Consequences.**

- The default is not a choice: it is neither saved in the cookie nor sent to the account.
- The landing page search engines read is the Whiteboard one. The classic one needs the cookie `toeic900-design=classic`.
- Every chicken picture has a second drawing in `web/public/brand/sketch/`, made by `scripts/draw-sketch-pictures.mjs`. A new
  picture needs the script and a line in `web/shared/lib/sketchPictures.js`.
- Fonts: Source Sans 3 to read and Shantell Sans for handwriting (both SIL OFL, self-hosted, Vietnamese included).
- Download of `/lessons` on a first visit, compressed: Whiteboard 304 KB of scripts, 68 KB of styles, 121 KB of fonts;
  classic 237, 44 and 220 KB. The table of sketches costs every design about 5 KB of scripts.
