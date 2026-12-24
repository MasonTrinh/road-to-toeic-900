# 0014. The landing page has the home address, the lesson list moves to /lessons

**Status:** Accepted (2026-12-24)

## Context

`/` was the lesson list. A new visitor saw lessons without knowing what the website is. A landing page needs the
address people type and search engines show, but a learner who types it wants to go on studying.

## Options

1. Landing page at `/welcome`, `/` stays the lesson list. New visitors rarely find it.
2. Both at `/`, a cookie decides which one is drawn. One address shows two pages, which is hard to link to and to cache.
3. Landing page at `/`, lesson list at `/lessons`, and a cookie sends learners from `/` to `/lessons`.

## Decision

Option 3 (the owner's choice). Each page has one address. The landing page is static, and the redirect is a rule in
`web/next.config.mjs`, so no server function runs for it.

## Consequences

- Links to the lesson list use `/lessons`. A bookmark of `/` keeps working for learners through the redirect.
- A learner on a new device sees the landing page once.
- `/?tour=1` shows the landing page to a learner.
