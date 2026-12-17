# Browser extension: save words from any page

Select 1-4 English words on any page: a **Look up** button appears (no lookup yet, so no cost). Click it to see the meaning card, then **Save**. Save writes it to
`progress/{uid}/words` through `web/app/api/words/save`. Shortcut: **Alt+S**, or right-click → Save "…" to Road to TOEIC.

It stays off the app's own pages (`exclude_matches`), because the app already has its own selection lookup.

Extension ID (fixed by the `key` in `manifest.json`): `aojgkbajpamkpfbcfafcakkljglgoipd`

## Set up once

The easy way is the in-app guide (Settings → General → Translate on any website → See the guide, `/guides/extension`; guides live under `/guides/<name>`). It
offers the zip of this folder, built by `npm run dev` / `npm run build` (`scripts/build-extension-zip.mjs`).

By hand:
1. Copy `config.example.js` to `config.js` and set `APP_URL` (production: `https://road-to-toiec-900.meanhoang.io.vn`).
2. `manifest.json` → `host_permissions` already lists the production domain; change it only if the domain changes.
3. Chrome → `chrome://extensions` → Developer mode → **Load unpacked** → this folder.
4. In the app: Settings → the guide → **Show my key**, copy it, paste it in the extension popup, **Save key**.

Without a key you can still look words up (limited per minute); the Save button appears once a key is added.

## How it works

- No Google sign-in. The learner's personal key (`rt_…`, random, from `/api/extension-key`) is kept in `chrome.storage.local`
  and sent as `X-Extension-Key`. The server maps it to the learner (`extensionKeys/{uid}`) and writes with the Admin SDK.
- `background.js`: keeps the key and calls the app. `popup.js`: add or remove the key (the app must accept it first).
- `ui.css`: tokens copied from `web/styles/tokens.css` plus the app's button and word-card styles (a test fails if a token drifts). Copy is English and matches `messages.json` where the app has the same text.
- `content.js`: the selection card (shadow DOM). Its word pattern must match `lookupText`; `node scripts/test-words.mjs` checks it.
- API: `/api/words/lookup` (meaning), `/api/words/save` (`checkOnly`, or save with the looked-up `entry`), `/api/words/unsave` (undo).
