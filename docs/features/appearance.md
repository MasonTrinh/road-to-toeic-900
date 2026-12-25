# Appearance

The learner picks the colour palette, and the app remembers it. The app is in English only: there is no
language setting and no translation layer ([decision 0012](../decisions/0012-english-only-ui.md)).
This covers the palettes, the Settings dialog and the design tokens.

## What the learner sees

- A gear button in the top bar of the app opens one dialog ([SettingsDialog.js](../../web/features/settings/SettingsDialog.js)). It has no route of its own.
  The title, the close button and the tabs stay in view; only the list below them scrolls, and changing tab starts it at the top.
- **General** tab: the chicken at the chosen heat on the top edge of the dialog ([HeatChick](../../web/features/settings/tabs/HeatChick.js)), then six rows: Auto replay and Auto next question (see [listening](listening.md)), Angry chicken and Chicken voice (see [angry chicken](angry-chicken.md)), Translate on any website (opens `/guides/extension`), About this website (opens the [landing page](landing.md)).
- **Appearance** tab: the chicken on the top edge paints with the chosen colour ([PainterChick](../../web/features/settings/tabs/PainterChick.js)) and one paint bucket per palette. Five palettes: Leaf green, Ocean blue, Soft violet (default), Warm rose, Golden amber.
- Light or dark follows the operating system. There is no switch for it.
- All text is English, written directly in the components.

## How it works

Example: a signed-in learner opens Settings and picks Ocean blue.

1. [AppearanceTab.js](../../web/features/settings/tabs/AppearanceTab.js) calls `applyPalette('blue')` ([palettes.js](../../web/features/appearance/palettes.js)): it sets `<html data-palette>` and the cookie `toeic900-palette`. CSS in [appearance.css](../../web/styles/appearance.css) then swaps the colour ramps. It also calls `savePreference({ palette: 'blue' })`.
2. `savePreference` in [CustomerProvider.js](../../web/features/customer/CustomerProvider.js) calls `saveCustomer` ([customer.js](../../web/adapters/resources/customer.js)): `PATCH /app/v1/customers/{uid}`.
3. The API validates the body ([customerSchema.js](../../server/src/schemas/customerSchema.js)), then the service [updateLearnerPreferences.js](../../server/src/services/customer/updateLearnerPreferences.js) and the [repository](../../server/src/repositories/customerRepository.js) merge it into `customer/{uid}`.
4. Next visit, [SiteDocument.js](../../web/features/navigation/SiteDocument.js) reads the palette cookie on the server, so the first paint already has the right colours.
5. On another device, `CustomerProvider` reads `GET /app/v1/customers/{uid}` after sign-in. [cloudPreferences.js](../../web/features/customer/cloudPreferences.js) decides what to apply and what to send up.

## Rules

Palettes and tokens

- Unknown or missing palette means `violet` (`paletteOf`). Green is the base in `tokens.css`, so it has no override block.
- A palette changes `--brand-*` and some `--slate-*` steps. Brand surface, border, focus ring and `--control-edge` are mixed from `--brand`.
- A site event keeps the learner's brand colour and changes backgrounds, surfaces and scenery ([site-events](site-events.md)).
- [tokens.css](../../web/styles/tokens.css) has two tiers: raw values, then meaningful aliases (`--bg`, `--text`, `--brand`). Its comment says components use only the second.
- Dark values apply under `prefers-color-scheme: dark`. A `[data-theme]` attribute would override it, but no code sets one.
- [test:ui-kit](../../scripts/test-ui-kit.mjs) rejects hex colour strings in `web/features` and `web/app` JS, with a short allow list that includes `palettes.js`.

Saving

- Guests keep the choice on the device only. Signed-in learners also write to the cloud.
- After sign-in the cloud value wins. A value the cloud doc lacks is sent up once from this device.
- The API accepts only the listed palette ids (`PALETTES` in [customerRules.js](../../server/src/rules/customerRules.js)). A failed save is only logged.
- `PATCH /app/v1/customers/{uid}` refuses any field it does not list, so a request that still sends `locale` gets 400.
- Preferences in `customer/{uid}` are publicly readable ([data model](../data-model.md)). Old documents may still hold a `locale` field; nothing reads it.

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Cookie for the palette | The server renders the saved choice (comments in `palettes.js`) | These layouts read cookies on the server; the palette is stored twice | localStorage only |
| No cloud doc for guests | Each anonymous uid is per browser, so the doc would be junk (comment in `CustomerProvider.js`) | A guest's choices stay on one device | Write for anonymous users |
| Cloud wins over the device | So preferences follow the learner to another machine (same file) | Can override a fresh local choice (see below) | Newest write wins |
| Events keep the palette colour | Not recorded (commit `1ef26f4` states the behaviour only) | Each scene needs its own colours | Events set the brand colour |
| One Settings dialog | It replaces two top-bar controls (comment in `SettingsDialog.js`) | Settings are one tab deeper | Separate buttons |

## Limits and known gaps

- The palette ids are written in several places (web, `customerRules.js`, [firestore.rules](../../firestore.rules)). `packages/shared/customer.js` does not hold them.
- The Appearance tab says changes are saved on this device. For a signed-in learner they are also saved to the account.
- Looks like: a palette picked right after page load can be undone by a late cloud doc. `preferencesFromCloud` guards only the Phase (`phaseTouched`). The device would show the old value while the cloud gets the new one.

## Where to change what

| To change X | Files | Check to run |
| --- | --- | --- |
| Add or edit UI text | the component (plain English, no translation step) | `npm run build` |
| Add a palette | `palettes.js`, `web/styles/appearance.css`, `customerRules.js`, `firestore.rules` | `npm test`, view `/kit` |
| Change a colour, spacing or radius | `web/styles/tokens.css` (both dark blocks); palette ramps in `appearance.css` | `npm run test:ui-kit`, view `/kit` in light and dark |
| Change the Settings dialog | `web/features/settings/`, styles in `appearance.css` and `components.css` | `npm test`, check at 390px and 1280px |
| Change how preferences sync | `CustomerProvider.js`, `cloudPreferences.js`, `customerSchema.js` | `npm run test:server` |
| English labels for old lesson metadata | [englishLabels.js](../../web/shared/lib/text/englishLabels.js) | `npm run test:ui-language` (needs private content) |
