# 0022 The classic design is the default again

**Status:** Accepted (2026-12-25). Reverses the default of [0021](0021-whiteboard-is-the-default-design.md).

**Context.** Whiteboard was the default for part of a day (v1.12.0). The owner wants the classic design back as the default.

**Options.**

- (A) The classic design as the default, Whiteboard one of the choices.
- (B) Keep Whiteboard as the default.

**Decision.** (A), by the owner. `DEFAULT_DESIGN` in `designs.js`, and the rewrites of `/` in `next.config.mjs`.

**Consequences.**

- Whoever has picked no design is back on the classic one. Whoever picked Whiteboard keeps it: the default was never saved as a choice.
- Search engines read the classic landing page again. Site events are seen by most visitors again.
