# Language and appearance

The learner picks the interface language and the colour palette, and the app remembers both.
This covers `translate()`, the `locale/` catalogues, the palettes, the Settings dialog and the design tokens.

## What the learner sees

- A gear button in the top bar of the app opens one dialog ([SettingsDialog.js](../../web/features/settings/SettingsDialog.js)). It has no route of its own.
- **General** tab: two listening settings (see [listening](listening.md)) and a link to `/guides/extension`.
- **Appearance** tab: five palettes: Leaf green, Ocean blue, Soft violet (default), Warm rose, Golden amber.
- **Language** tab: English (default), Tiếng Việt, 中文, 한국어.
- Only the interface is translated. Learning material stays as it is.
- Light or dark follows the operating system. There is no switch for it.

## How it works

Example: a signed-in learner opens Settings and picks 한국어, then Ocean blue.

1. [LanguageTab.js](../../web/features/settings/tabs/LanguageTab.js) calls `setLocale('ko')` and `savePreference({ locale: 'ko' })`.
2. [LanguageProvider.js](../../web/features/language/LanguageProvider.js) writes localStorage `toeic900:language` and the cookie `toeic900-language` (one year), re-renders, and sets `<html lang>`.
3. Every `t('…')` now goes through `translate('ko', …)` in [translate.js](../../web/features/language/translate.js), which looks the English string up in that language's file under [locale/](../../web/features/language/locale/) (`vi.json`, `zh.json`, `ko.json`: `{ "English text": "translation" }`).
4. [AppearanceTab.js](../../web/features/settings/tabs/AppearanceTab.js) calls `applyPalette('blue')` ([palettes.js](../../web/features/appearance/palettes.js)): it sets `<html data-palette>` and the cookie `toeic900-palette`. CSS in [appearance.css](../../web/styles/appearance.css) then swaps the colour ramps. It also calls `savePreference({ palette: 'blue' })`.
5. `savePreference` in [CustomerProvider.js](../../web/features/customer/CustomerProvider.js) calls `saveCustomer` ([customer.js](../../web/adapters/resources/customer.js)): `PATCH /app/v1/me`.
6. The API validates the body ([meSchema.js](../../server/src/schemas/meSchema.js)), then the service [updateLearnerPreferences.js](../../server/src/services/me/updateLearnerPreferences.js) and the [repository](../../server/src/repositories/customerRepository.js) merge it into `customer/{uid}`.
7. Next visit, [SiteDocument.js](../../web/features/navigation/SiteDocument.js) reads both cookies on the server, so the first paint already has the right language and colours.
8. On another device, `CustomerProvider` reads `GET /app/v1/me` after sign-in. [cloudPreferences.js](../../web/features/customer/cloudPreferences.js) decides what to apply and what to send up.

## Rules

Language

- Valid codes: `en`, `vi`, `zh`, `ko` (`LANGUAGES`). Anything else becomes `en` (`languageOf`).
- The English text is the key. `en` only fills `{0}`, `{1}` placeholders and has no file and never reads `locale/`.
- Other languages try, in order: exact key; split on ` · ` or ` — ` and translate each part; match a placeholder key; else return the English text.
- A placeholder key matches a ready-made string only where the values are numbers (`10 words`). The longest fixed text is tried first.
- Values passed to `t(key, values)` are not translated, so names and learning words survive. Translate a value yourself if it is UI text.
- A non-string passed to `t()` comes back unchanged. `Button` relies on this: it runs its `children` through `t()`.
- A valid cookie wins over localStorage. localStorage only restores a lost cookie.
- A language change in one tab reaches other open tabs (`storage` event). A palette change does not.

The messages check ([test-i18n.mjs](../../scripts/test-i18n.mjs))

- Every key has a non-empty `vi`, `zh` and `ko` with the same placeholders as the key.
- Every string literal passed to `t(…)` in `web/features` and `web/shared/ui` is a key.
- Without `--code-only` it also checks that lesson titles, subtitles and theory headings translate. This needs private content.

Palettes and tokens

- Unknown or missing palette means `violet` (`paletteOf`). Green is the base in `tokens.css`, so it has no override block.
- A palette changes `--brand-*` and some `--slate-*` steps. Brand surface, border, focus ring and `--control-edge` are mixed from `--brand`.
- A site event keeps the learner's brand colour and changes backgrounds, surfaces and scenery ([site-events](site-events.md)).
- [tokens.css](../../web/styles/tokens.css) has two tiers: raw values, then meaningful aliases (`--bg`, `--text`, `--brand`). Its comment says components use only the second.
- Dark values apply under `prefers-color-scheme: dark`. A `[data-theme]` attribute would override it, but no code sets one.
- [test:ui-kit](../../scripts/test-ui-kit.mjs) rejects hex colour strings in `web/features` and `web/app` JS, with a short allow list that includes `palettes.js`.

Saving

- Guests keep both choices on the device only. Signed-in learners also write to the cloud.
- After sign-in the cloud value wins. A value the cloud doc lacks is sent up once from this device.
- The API accepts only the listed codes and palette ids (`LOCALES`, `PALETTES` in [customerRules.js](../../server/src/rules/customerRules.js)). A failed save is only logged.
- Preferences in `customer/{uid}` are publicly readable ([data model](../data-model.md)).

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Cookie for language and palette | The server renders the saved choice (comments in `LanguageProvider.js`, `palettes.js`) | These layouts read cookies on the server; language is stored twice | localStorage only |
| English text is the message key | Not recorded | Editing English copy means renaming the key | Id keys |
| One file per language in `locale/`, all imported statically | Easier to edit and review one language at a time | Every language still ships to every learner | Load a language on demand |
| Parse ready-made labels in `translate()` | Labels from saved results and lesson metadata arrive as complete strings (comment in `translate.js`) | Regex matching; only numeric values | Store key and values |
| No cloud doc for guests | Each anonymous uid is per browser, so the doc would be junk (comment in `CustomerProvider.js`) | A guest's choices stay on one device | Write for anonymous users |
| Cloud wins over the device | So preferences follow the learner to another machine (same file) | Can override a fresh local choice (see below) | Newest write wins |
| Events keep the palette colour | Not recorded (commit `1ef26f4` states the behaviour only) | Each scene needs its own colours | Events set the brand colour |
| One Settings dialog | It replaces two top-bar controls (comment in `SettingsDialog.js`) | Language is one tab deeper | Separate buttons |

## Limits and known gaps

- The check sees only literals. `t(item.label)`, `t(palette.label)` and text given to `Button` are not checked, so a missing key shows in English.
- `web/app` is not scanned by the check.
- The palette ids and language codes are written in several places (web, `customerRules.js`, [firestore.rules](../../firestore.rules)). `packages/shared/customer.js` does not hold them.
- The Appearance tab says changes are saved on this device. For a signed-in learner they are also saved to the account.
- Looks like: a language or palette picked right after page load can be undone by a late cloud doc. `preferencesFromCloud` guards only the Phase (`phaseTouched`). The device would show the old value while the cloud gets the new one.
- Looks like: opening `/kit` (local only) resets the saved language to English. Its [layout](../../web/app/%28kit%29/layout.js) passes `initialLocale="en"`, and `LanguageProvider` persists that value when the cookie is valid.

## Where to change what

| To change X | Files | Check to run |
| --- | --- | --- |
| Add or edit UI text | the component, the same key in every `web/features/language/locale/*.json` | `npm run test:i18n` (`-- --code-only` without content) |
| Add a language | `translate.js`, a new `locale/<code>.json`, `LanguageTab.js` (`FLAGS`), `customerRules.js`, `firestore.rules`, `test-i18n.mjs` | `npm run test:i18n`, `npm run test:server` |
| Add a palette | `palettes.js`, `web/styles/appearance.css`, `customerRules.js`, `firestore.rules`, `locale/*.json` (label) | `npm test`, view `/kit` |
| Change a colour, spacing or radius | `web/styles/tokens.css` (both dark blocks); palette ramps in `appearance.css` | `npm run test:ui-kit`, view `/kit` in light and dark |
| Change the Settings dialog | `web/features/settings/`, styles in `appearance.css` and `components.css` (`.language-option`) | `npm test`, check at 390px and 1280px |
| Change how preferences sync | `CustomerProvider.js`, `cloudPreferences.js`, the `/me` schema | `npm run test:server` |
| English labels for old lesson metadata | [englishLabels.js](../../web/shared/lib/text/englishLabels.js) | `npm run test:ui-language` (needs private content) |
