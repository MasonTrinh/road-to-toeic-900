# 0005 The web app reads and writes data only through the API

**Status:** Accepted, December 2026. Browser access in `firestore.rules` is not closed yet. The extension and the app's lookup and key screens use the API; the old Next word routes are removed.

**Context.** Two paths to the same data (browser SDK and API) meant two sets of rules to keep in step,
and the Firestore client library made the web bundle larger.

**Options.** Keep the browser SDK for reads; move everything to the API.

**Decision.** The web services (`contentService`, `customerService`, `progressService`,
`vocabularyService`) call `/app/v1` through `web/adapters/client.js` (now the files in `web/adapters/`, see [decision 0008](0008-web-api-layer-throws-and-hooks.md)), with the same function names
and return shapes as before. `firebase` stays only for `firebase/auth` (Google sign-in).

**Consequences.** `npm run test:architecture` fails on any `firebase/firestore` import in `web/`.
The web needs `NEXT_PUBLIC_API_URL` at build time. The extension calls `/public/v1` and the web's word lookup and
extension key call `/app/v1`; the old Next routes and their four services are gone.
Remaining step: close browser access in `firestore.rules`.
