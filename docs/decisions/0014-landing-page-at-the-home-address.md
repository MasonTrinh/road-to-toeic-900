# 0014. The landing page has the home address, the lesson list moves to /lessons

**Status:** Accepted (2026-12-24)

## Context

`/` was the lesson list. A new visitor saw lessons without knowing what the website is. A landing page needs the
address people type and search engines show, but a learner who types it wants to go on studying.

## Options

1. Landing page at `/welcome`, `/` stays the lesson list. New visitors rarely find it.
2. Both at `/`, a cookie decides which one is drawn. One address shows two pages, which is hard to link to and to cache.
3. Landing page at `/`, lesson list at `/lessons`, and a cookie sends learners from `/` to `/lessons`.
4. Landing page at `/` for everyone, lesson list at `/lessons`, no redirect.

## Decision

Option 4 (the owner's choice). Option 3 was live for a few hours in v1.4.0: opening `/` and landing on another page felt
like a fault. Now each address always shows the same page.

## Consequences

- Links to the lesson list use `/lessons`. The logo and the menu inside the lessons lead there.
- A learner with a bookmark of `/` presses "Start learning", or bookmarks `/lessons`.
- The landing page is static, so opening `/` runs no server function.
