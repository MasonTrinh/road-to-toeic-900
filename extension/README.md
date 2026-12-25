# Browser extension: save words from any page

Select 1-4 English words on any page: a **Look up** button appears (no lookup yet, so no cost). Click it to see the meaning card, then **Save**. Save writes it to
`progress/{uid}/words` through the public API (`PUT /public/v1/words/{id}`). Shortcut: **Alt+S**, or right-click → Save "…" to Road to TOEIC.

It runs on every website, localhost and 127.0.0.1 on any port included. It stays off the app's own pages, because the app already has its own selection lookup:
the two production domains are in `exclude_matches`, and a local copy of the app is recognised by its top bar (`APP_SHELL` in `content.js`).

Extension ID (fixed by the `key` in `manifest.json`): `aojgkbajpamkpfbcfafcakkljglgoipd`

## Set up once

The easy way is the in-app guide (Settings → General → Translate on any website → See the guide, `/guides/extension`; guides live under `/guides/<name>`). It
offers the zip of this folder, built by `npm run dev` / `npm run build` (`scripts/build-extension-zip.mjs`).

By hand:
1. `config.js` (committed) points at production: `APP_URL` `https://road-to-toeic-900.meanhoang.io.vn`, `API_URL` `https://api.road-to-toeic-900.meanhoang.io.vn`. To try a local API, change `API_URL` to `http://localhost:8080` and do not commit that change.
2. `manifest.json` → `host_permissions` already lists both production domains and localhost; change it only if a domain changes.
3. Chrome → `chrome://extensions` → Developer mode → **Load unpacked** → this folder.
4. In the app: Settings → the guide → **Create my API key** (shown once), copy it, paste it in the extension popup, **Save API key**.

Without a key you can still look words up (limited per minute); the Save button appears once a key is added.

## How it works

- No Google sign-in. The learner's API key (`rt_…`, random, from `POST /app/v1/keys`) is kept in `chrome.storage.local`
  and sent as `X-Api-Key`. The API server maps it to the learner by its hash (`apiKeys/{uid}.keyHash`) and writes with the Admin SDK.
- `background.js`: keeps the key and calls the public API. `popup.js`: add or remove the key (the app must accept it first).
- `ui.css`: tokens copied from `web/styles/tokens.css` plus the app's button and word-card styles (a test fails if a token drifts). Copy is English and matches the app's text where the app has the same words.
- `content.js`: the selection card (shadow DOM). Its word pattern must match `lookupText`; `node scripts/test-words.mjs` checks it.
- API (`/public/v1`, contract in [openapi.public.yaml](../server/openapi.public.yaml)): `POST /words/lookup` (meaning), `GET /words/{id}` (is it saved), `PUT /words/{id}` (save, with the looked-up `entry`), `DELETE /words/{id}` (undo). `{id}` is `my-` plus the word (`wordId` in `background.js`).
- People who installed an earlier version must install this one: the old version calls routes that no longer exist.
