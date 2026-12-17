# Browser extension: save words from any page

Select 1-4 English words on any page: a **Look up** button appears (no lookup yet, so no cost). Click it to see the meaning card, then **Save**. Save writes it to
`progress/{uid}/words` through `app/api/words/save`. Shortcut: **Alt+S**, or right-click → Save "…" to Road to TOEIC.

It stays off the app's own pages (`exclude_matches`), because the app already has its own selection lookup.

Extension ID (fixed by the `key` in `manifest.json`): `aojgkbajpamkpfbcfafcakkljglgoipd`

## Set up once

1. Copy `config.example.js` to `config.js` and fill in `APP_URL` (production: `https://road-to-toiec-900.meanhoang.io.vn`), `OAUTH_CLIENT_ID`, `FIREBASE_API_KEY`.
2. `manifest.json` → `host_permissions` already lists the production domain; change it only if the domain changes.
3. Google Cloud Console → APIs & Services → Credentials → the **Web application** OAuth client:
   add `https://aojgkbajpamkpfbcfafcakkljglgoipd.chromiumapp.org/` to *Authorised redirect URIs*.
4. Chrome → `chrome://extensions` → Developer mode → **Load unpacked** → this folder.

## How it works

- `background.js`: Google sign-in (`launchWebAuthFlow`) → Firebase `signInWithIdp` → keeps the ID token fresh and
  calls the app. The token stays in `chrome.storage.local` and never reaches web pages.
- `ui.css`: tokens copied from `styles/tokens.css` plus the app's button and word-card styles (a test fails if a token drifts). Copy is English and matches `messages.json` where the app has the same text.
- `content.js`: the selection card (shadow DOM). Its word pattern must match `lookupText`; `node scripts/test-words.mjs` checks it.
- API: `/api/words/lookup` (meaning), `/api/words/save` (`checkOnly`, or save with the looked-up `entry`), `/api/words/unsave` (undo).
