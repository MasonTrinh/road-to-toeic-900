# 0003 Check Firebase ID tokens with `jose`, not `firebase-admin/auth`

**Status:** Accepted, December 2026.

**Context.** On Vercel, `firebase-admin/auth` crashed the API at load time: it requires `jwks-rsa`,
which requires the ESM-only `jose` through `require()`, and the runtime refuses that (`ERR_REQUIRE_ESM`).

**Options.** Pin older `jwks-rsa`/`jose`; bundle the server; check the token ourselves with `jose`.

**Decision.** `server/src/integrations/idToken.js` checks the token with `jose` against Google's public keys
(`securetoken@system.gserviceaccount.com`), issuer `https://securetoken.google.com/<projectId>`,
audience `<projectId>`, RS256. A bad token returns `null` (401); other errors throw.

**Consequences.** `server/test/architecture.test.js` fails on any `firebase-admin/auth` import in `server/src`.
`firebase-admin` is still used for Firestore.
