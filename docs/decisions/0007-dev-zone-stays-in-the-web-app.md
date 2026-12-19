# 0007 The `/dev` zone (login, theme) stays in the web app

**Status:** Accepted, December 2026. The theme part is superseded by [0009](0009-theme-served-by-the-api.md): the theme now goes through the API. The Dev zone's login and page still live in the web app.

**Context.** The word lookup, saved-word and extension-key routes moved from the web app to the API server, so
the web app no longer holds Gemini or Firestore Admin code for learners. Two web routes remain:
`web/app/api/dev/login` and `web/app/api/dev/theme`. The theme is read on every page by the web's server side
(`web/adapters/resources/theme.js`, Firestore REST, cached 300 seconds) and written from the Dev zone with the Admin SDK.

**Options.** (1) Keep the Dev zone in the web app. (2) Add theme read and write endpoints and a Dev session to the API server.

**Decision.** Keep it in the web app. It is an owner-only tool with no outside client, the theme is read while the
page is rendered (one hop less than through the API), and moving it would add an owner-only auth path to the API
for about 50 lines.

**Consequences.** The web project keeps `FIREBASE_ADMIN_KEY` and `DEV_ZONE_PASSWORD`; nothing else secret.
Rule 1 in [architecture.md](../architecture.md) names this as its one exception. Revisit it if the Dev zone grows.
