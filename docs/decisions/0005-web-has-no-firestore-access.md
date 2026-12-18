# 0005 The web app reads and writes data only through the API

**Status:** Accepted, December 2026. Browser access in `firestore.rules` is not closed yet.

**Context.** Two paths to the same data (browser SDK and API) meant two sets of rules to keep in step,
and the Firestore client library made the web bundle larger.

**Options.** Keep the browser SDK for reads; move everything to the API.

**Decision.** The web services (`contentService`, `customerService`, `progressService`,
`vocabularyIndexService`) call `/app/v1` through `web/services/apiClient.js`, with the same function names
and return shapes as before. `firebase` stays only for `firebase/auth` (Google sign-in).

**Consequences.** `npm run test:architecture` fails on any `firebase/firestore` import in `web/`.
The web needs `NEXT_PUBLIC_API_URL` at build time. Remaining steps: point the extension at `/public/v1`,
close browser access in `firestore.rules`, remove the old Next routes.
