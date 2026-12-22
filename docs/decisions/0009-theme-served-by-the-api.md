# 0009 The theme is read and written through the API, cached in Redis

**Status:** Accepted, December 2026. Replaces the theme half of [0007](0007-dev-zone-stays-in-the-web-app.md).

**Context.** The site-wide event (theme) lived in Firestore `meta/theme`. The web server read it over Firestore REST
with the public API key, and wrote it with the Admin SDK inside the web project. That was the last place where the
web touched Firestore itself, against [0005](0005-web-has-no-firestore-access.md), and it forced the web project to
hold a service account (`FIREBASE_ADMIN_KEY`) and `meta/*` to stay world-readable. The theme changes a few times a
year and is needed on the first render of every page, before anyone signs in.

**Options.** (1) Leave it. (2) `GET/PUT /app/v1/theme` on the API server, cached in Redis. Writing could be protected
by (a) a shared secret header or (b) the owner's Google account as an admin.

**Decision.** Option 2, with the write route NOT protected for now (the owner chose to keep it simple and add
protection later).
- `GET /app/v1/theme` is open (like content), served from Redis, Firestore only on a miss; the answer has an ETag.
- `PUT /app/v1/theme` takes `{ event }`. **It has no authentication yet**: only the `/dev` page asks for the
  password, so anyone who knows the API address can call it directly. The damage is cosmetic and reversible. The write goes to Firestore first, then REPLACES the cached value, so the next read
  is already new. The cache entry also expires after 7 days as a safety net (one hour until 2026-12-22).
- The web layout still reads the theme on the server (so the first paint has the right colours) through Next's cache
  (tag `theme`, 300 seconds); a change in the Dev zone clears that tag at once.
- The Dev zone itself (password, 30-day cookie, page) stays in the web app: it is an owner-only screen with no outside
  client. Its route calls the API.

**Consequences.** The web project no longer needs `FIREBASE_ADMIN_KEY`, and no new secret is added. After this
change is deployed, `firestore.rules` can close reads on `meta/*`. **To do later:** protect `PUT /app/v1/theme`
(a shared secret header, or the owner's Google account as admin).
