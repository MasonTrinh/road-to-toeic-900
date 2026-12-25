# Accounts

Who is studying: a guest or a Google learner, and the preferences that follow the learner.
Merging study progress is in [progress-sync](progress-sync.md); the ranking is in [leaderboard](leaderboard.md).

## What the learner sees

There is no login screen and no profile route. Everything sits in the shell of `web/app/(site)`.

- Top bar ([AccountMenu](../../web/features/auth/AccountMenu.js)): "Studying as a guest" with **Sign in with Google**, or name, avatar and **Sign out**.
- Without Firebase config it says "Saved on this device" and has no button.
- [Word lookup](../../web/features/words/WordCard.js) and the [extension key](../../web/features/extension/ApiKey.js) ask a guest to sign in.
- Settings dialog: design and palette ([AppearanceTab](../../web/features/settings/tabs/AppearanceTab.js)). See [appearance](appearance.md).
- Home: the last Phase tab is open again, and each lesson card has a percent bar.

## How it works

Example: a guest opens Phase 2, then signs in with a Google account that is new to the app.

1. [SiteDocument](../../web/features/navigation/SiteDocument.js) reads the palette and design cookies and mounts `AuthProvider` → `ProgressProvider` → `CustomerProvider`.
2. `watchUser` ([authService](../../web/features/auth/authService.js)) finds no user and calls `signInAnonymously`.
3. The Phase tab calls `setLastPhase`. A guest's value goes only to `localStorage` key `toeic900:customer` ([localCustomer](../../web/features/customer/localCustomer.js)).
4. **Sign in** calls `signInWithGoogle`. A guest session uses `linkWithPopup`, so the UID stays. `getIdToken(true)` then fetches a token that has the `email` claim.
5. Linking keeps the UID, so Firebase's `onAuthStateChanged` does not fire. The UI updates because `signIn` sets `busy` back to `null`: the re-render reads the changed user object ([AuthProvider](../../web/features/auth/AuthProvider.js)).
6. [CustomerProvider](../../web/features/customer/CustomerProvider.js) sees a signed-in learner and calls `getCustomer()`: [resources/customer](../../web/adapters/resources/customer.js) → [client](../../web/adapters/client.js) (adds `Authorization: Bearer`) → `GET /app/v1/customers/{uid}`.
7. On the server: [customerRoutes](../../server/src/routes/app/customerRoutes.js) → [token check](../../server/src/middleware/authenticateSignedInLearner.js) ([idToken](../../server/src/integrations/idToken.js)) → [own id only](../../server/src/middleware/allowOnlyOwnCustomer.js) → [customerController](../../server/src/controllers/customerController.js) → [getLearnerProfile](../../server/src/services/customer/getLearnerProfile.js) → [customerRepository](../../server/src/repositories/customerRepository.js) → `customer/{uid}`. A new learner gets `{}`.
8. [preferencesFromCloud](../../web/features/customer/cloudPreferences.js) returns `apply` (switch this device) and `seed` (write to the cloud). Here everything is seed: palette, design, Phase and lesson percents. The design goes up in a request of its own, and only when it was picked on this device: the default is not a choice.
9. `PATCH /app/v1/customers/{uid}` checks the [schema](../../server/src/schemas/customerSchema.js), then [updateLearnerPreferences](../../server/src/services/customer/updateLearnerPreferences.js) merges the fields into the document.

If the Google account already exists, `linkWithPopup` fails with `credential-already-in-use` or `email-already-in-use`. The app then signs in with the credential from that error, without a second popup, and the UID changes.

**Sign out:** tasks registered with `runBeforeSignOut()` (`web/features/auth/beforeSignOut.js`, e.g. a chat delete still in its Undo time) finish first, for at most 2 seconds. Then `clearLocal()` removes local progress, then Firebase signs out, then `watchUser` makes a new anonymous user. `CustomerProvider` then forgets the Phase and percents.

## Rules

**Identity**
- "Signed in" on the server means a valid token **with an email**. Guest tokens have none and get 401.
- The token check is RS256 against Google's public keys, issuer and audience = the Firebase project, not expired. A bad token is 401. Failure to reach the keys is a 500, not a silent sign-out.
- A linked account has empty `displayName` and `photoURL`. Read name, photo and email from `providerData` (`profileOf`).
- [googleProfile](../../web/features/auth/googleProfile.js) copies the missing name and photo to the account (after linking and on each visit), so the ID token carries them for the leaderboard.
- Closing the popup shows no error (`isCancelled`). Other codes get a readable text ([authErrors](../../web/features/auth/authErrors.js)).
- Only `features/auth` may import `firebase/*`. `npm run test:architecture` enforces it.

**Profile and preferences**
- The id in `/customers/{uid}` must be the uid of the ID token. Any other id is 403, whether or not it exists; no token is 401.
- `GET /customers/{uid}` returns only `PUBLIC_FIELDS` (`name`, `photo`, `score`, `updatedAt`) and `PREFERENCE_FIELDS` (`lastPhase`, `palette`, `design`, `dayPercent`) ([customerRules](../../server/src/rules/customerRules.js)).
- `PATCH /customers/{uid}` takes preferences only, at least one. Unknown fields, including `score` and `name`, are 400.
- `lastPhase` is 1–99. `palette` is `green`, `blue`, `violet`, `rose` or `amber` (the web default is `violet`). `design` is `whiteboard`, `classic` (the web default), `neo` or `pop`.
- `dayPercent` keys match `^day-[0-9]{1,3}$`, values are whole 0–100, at most `DAY_PERCENT_DAYS_MAX` = 99 per request (marked PROVISIONAL). Only the days sent change.
- The web and server share the Phase, slug and percent limits ([customer.js](../../packages/shared/customer.js)).

**Device and cloud**
- A guest writes nothing to the cloud.
- On sign-in the cloud wins. Exceptions: a Phase clicked during this visit, and lesson percents computed during this visit.
- A value the document lacks is sent up once from this device. This includes percents for lessons the cloud does not have.
- A cloud design that differs from the device's is downloaded first (`loadDesign`), then saved in the cookie, then the server draws the page again. Without a connection, or if the learner picks a design meanwhile, the device keeps its own. The same design does nothing, so a normal visit has no redraw.
- `design` is always sent alone: an API older than the field answers 400 to the whole request, and the other preferences must still be saved. Deploy the API before the web.
- A change of account forgets the previous learner's Phase and percents first.
- Writes happen on a Phase click (only if it changed), on a Settings choice, and for percents.
- Percent writes wait `SAVE_DELAY` = 4000 ms after the last change, or go at once when the tab is hidden ([useDayPercent](../../web/features/customer/useDayPercent.js)).
- The open lesson recomputes its percent from progress, never counts up. A signed-in learner reports only after progress has synced ([DayProvider](../../web/features/lesson/state/DayProvider.js)).

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Anonymous user for guests | Study starts without an account (comment in `authService.js`) | A new UID per browser | Require Google sign-in |
| Guests stay on the device | Guest documents would be junk nobody reuses (`CustomerProvider.js`, `firestore.rules`) | Nothing moves to another device before sign-in | Cloud documents for guests |
| Link the guest UID | Upgrades the session in place (`authService.js`) | `displayName` is empty; linking fires no auth-state event | Always `signInWithPopup` |
| Clear local data on sign-out | The next guest must not inherit the account's progress (`AuthProvider.js`) | Unsent changes are lost | Flush first, then clear |
| Data only through the API | Two paths meant two sets of rules ([0005](../decisions/0005-web-has-no-firestore-access.md)) | Every preference needs a route and schema | Browser Firestore SDK |
| Check tokens with `jose` | `firebase-admin/auth` crashed on Vercel ([0003](../decisions/0003-verify-firebase-tokens-with-jose.md)) | We maintain the check | Pin old versions, or bundle |
| One `customer/{uid}` doc for ranking and preferences | Not recorded. `firestore.rules` accepts that preferences are public: they are not sensitive | Anyone can read them | A private collection |
| Palette and design in cookies | The server needs them to render (`localCustomer.js`) | A separate store from Phase and percents | `localStorage` only |
| Store `dayPercent` | Home loaded every lesson bundle only to draw bars (commit `6283714`) | A lesson not opened keeps an old number | Compute from bundles |

## Limits and known gaps

- Only Google sign-in has a UI. There is no account deletion.
- The server accepts any token of this project with an email. It does not check the provider or `email_verified`.
- Preferences load once per sign-in. A failed `GET /customers/{uid}` is only logged, with no retry. Another device's change appears after a reload.
- A guest's palette or design does not override the one saved in the account on sign-in.
- Looks like: a `null` sent to `PATCH /customers/{uid}` does not delete a field, although `customerController.js` says so. Checked with `inject` and fakes: `{"palette":null}` is 400, and `{"dayPercent":{"day-1":null}}` saves `0` (Fastify type coercion). The `remove` path is unreachable through the API.
- Looks like: a guest clicks a Phase, then signs in to an account that has another one. The device keeps the click (`phaseTouched`), but nothing writes it: `seed` skips it, and clicking the same Phase again returns early.
- Looks like: changes made just before **Sign out** are lost. `signOut` calls `clearLocal()` without flushing progress (1.2 s batch), and `forget()` drops pending percents (4 s batch).
- Looks like: if the session ends without the Sign out button and the page reloads, the old learner's local data stays. `lastUid` starts empty, so nothing is forgotten.
- `firestore.rules` still lets a signed-in browser write its own `customer` doc, `score` included ([0005](../decisions/0005-web-has-no-firestore-access.md) lists closing it as the remaining step).
- `npm run test:cloud-preferences` covers `preferencesFromCloud`. No test covers the rest of the web side (`AuthProvider`, `CustomerProvider`, `useDayPercent`). [me.test.js](../../server/test/customerProfile.test.js) covers the API with a fake token check.

## Where to change what

| To change X | Files | Check to run |
| --- | --- | --- |
| Sign-in, linking, sign-out | `web/features/auth/` | `npm run test:architecture`, `npm run build`, then try both link and existing account in a browser |
| Error texts and account bar | `authErrors.js`, `AccountMenu.js` | `npm run test:ui-language` |
| Add a preference | `customerRules.js`, `customerSchema.js`, `server/openapi.app.yaml`, `cloudPreferences.js`, `CustomerProvider.js`, `firestore.rules` | `npm run test:server`, `npm run test:cloud-preferences` |
| Add a palette | `customerRules.js`, `openapi.app.yaml`, `firestore.rules`, `web/features/appearance/palettes.js` | `npm run test:server` |
| Add a design | `customerRules.js`, `openapi.app.yaml`, `firestore.rules`, `web/features/appearance/designs.js` | `npm run test:cloud-preferences` (the four lists must match) |
| Phase or percent limits | `packages/shared/customer.js`, `firestore.rules`, `openapi.app.yaml` | `npm run test:server` |
| Token check | `server/src/integrations/idToken.js`, `authenticateSignedInLearner.js` | `npm run test:server`, then the 401 check in [deploy](../how-to/deploy.md) |
