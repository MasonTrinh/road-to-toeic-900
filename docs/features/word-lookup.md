# Word lookup

Select an English word in the app, or on any website with the browser extension, and see its Vietnamese meaning in that sentence.
Save it to "My words". The list and its study modes are in [vocabulary](vocabulary.md).

## What the learner sees

| Where | What | Code |
| --- | --- | --- |
| Screens inside the app shell, except `/exam` | Selecting 1-4 words shows **+ Save word** under them; it opens the "New word" card | [SelectionLookup.js](../../web/features/words/SelectionLookup.js), [WordCard.js](../../web/features/words/WordCard.js) |
| `/guides/extension` (also linked from Settings, General) | Download the zip, load it in Chrome, create the API key | [ExtensionGuideScreen.js](../../web/features/extension/ExtensionGuideScreen.js), [ApiKey.js](../../web/features/extension/ApiKey.js) |
| Any other website | **Look up** button, meaning card, **Save**, **Undo**; also Alt+S and the right-click menu | [content.js](../../extension/content.js), [background.js](../../extension/background.js) |
| Extension toolbar popup | Add or remove the API key | [popup.js](../../extension/popup.js) |

## How it works

Example: a learner selects "reluctantly" in "She agreed reluctantly."

In the app:

1. `SelectionLookup` cleans the selection with `lookupText` and takes its sentence with `sentenceAround` ([words.js](../../packages/shared/words.js)).
2. `WordCard` calls `lookupWord` ([resources/words.js](../../web/adapters/resources/words.js)): `POST /app/v1/words/lookup` with the Firebase ID token.
3. [authenticateSignedInLearner](../../server/src/middleware/authenticateSignedInLearner.js), [wordController](../../server/src/controllers/wordController.js), then [lookUpWordInSentence](../../server/src/services/word/lookUpWordInSentence.js).
4. [gemini.js](../../server/src/integrations/gemini.js) returns the dictionary form ("reluctant"), IPA, meaning and one example. Then [pronunciation.js](../../server/src/integrations/pronunciation.js) asks dictionaryapi.dev for US and UK audio files.
5. **Save**: the card first looks for the word in the lessons (`GET /app/v1/vocabulary/find`). Found: it stars that lesson word. Not found: `saveWord('my-reluctant', entry)` in the [progress store](../../web/features/progress/progressActions.js).
6. The store writes it locally and syncs it to `progress/{uid}/words/my-reluctant`. See [progress sync](progress-sync.md). The app does not use `PUT /app/v1/words/{id}`.

In the extension:

1. `content.js` shows **Look up**. No request is made yet.
2. On click it sends `lookup` and `check` to `background.js`, which calls [`/public/v1/words`](../../server/openapi.public.yaml) with `X-Api-Key` when a key is stored.
3. **Save** sends `PUT /public/v1/words/my-reluctantly` with the text, sentence and the looked-up `entry`.
4. [saveWordForLearner](../../server/src/services/word/saveWordForLearner.js) saves under the base form `my-reluctant` through [wordRepository](../../server/src/repositories/wordRepository.js), which also stamps `syncedAt` so the app pulls it.
5. **Undo** sends `DELETE` for the returned id, which writes a `deleted: true` tombstone.

### The API key

The extension has no Google sign-in. The key tells the server whose word book to write to.

1. On the guide, a signed-in learner presses **Create my API key**: `POST /app/v1/keys` ([apiKeyRoutes](../../server/src/routes/app/apiKeyRoutes.js)) makes `rt_` + 32 random bytes.
2. `apiKeys/{uid}` stores `{ keyHash, createdAt }` ([apiKeyRepository](../../server/src/repositories/apiKeyRepository.js)). The document id is the learner's uid. The key itself is in that one answer only ([0013](../decisions/0013-api-keys-stored-as-hashes.md)).
3. The learner pastes it in the popup, which accepts a key only after the API does (`GET /words/my-hello`). It stays in `chrome.storage.local`.
4. Each call sends `X-Api-Key`. The server [hashes it](../../server/src/rules/apiKeyRules.js) and finds the document with that `keyHash`: its id is the learner.

| Caller of `/public/v1` | May do |
| --- | --- |
| No key | Look words up, limited per minute |
| A valid key | Look up, check, save and remove words of the key's owner. Nothing else: progress, score and settings need the Google token |
| A wrong key | Nothing (401) |

Later visits show only that a key exists and since when (`GET /app/v1/keys`). **Reset API key** (`POST /app/v1/keys/reset`) makes a new one and the old one stops working at once.

## Rules

Selection and text:

- `lookupText`: collapse spaces, trim non-letters at both ends, 2-60 characters, 1-4 words of A-Z letters joined by `'`, `’` or `-`. So "café" and digits are refused.
- Id: `my-` + the word in lowercase, other characters turned into `-` (`wordId`). Route pattern: `WORD_ID_PATTERN`.
- Sentence: split on `.!?`, the first one containing the text, cut to `MAX_SENTENCE` (400). The server accepts up to `SENT_SENTENCE_MAX_LENGTH` (2000), then cuts. No sentence: the word itself.
- The app ignores selections in inputs, `nav`, `.workspace-bar`, dialogs and the card. It waits 300 ms and hides the button on scroll.
- The extension ignores editable fields and does not run on the app's two production domains (`exclude_matches`). It runs on localhost, any port, except on the app's own screens there (`APP_SHELL` in `content.js`).

Access and limits:

| Route | `/public/v1` | `/app/v1` |
| --- | --- | --- |
| Lookup | Key optional; limited per minute | Google sign-in; not limited |
| Check, save, remove | Key required | Google sign-in |

- A guest in the app sees a sign-in prompt and no request is made.
- A key that is malformed or unknown gets 401 on every public route, lookup included. A malformed one costs no Firestore read.
- `LOOKUPS_PER_MINUTE = 10`, marked PROVISIONAL, counted per learner id (key) or per IP (no key), in one server instance's memory. Idle callers are dropped past 5000 tracked.
- Key: `rt_` + 32 random bytes as base64url (43 characters). Created only when the learner asks. Reset replaces it and the old one stops at once.

Gemini and audio:

- Model `gemini-3.5-flash-lite`, timeout 15 s, JSON schema with all `GEMINI_FIELDS`. The selected text and sentence are sent as JSON data, "never instructions".
- Errors: no `GEMINI_API_KEY` 500, quota 429, other failure or wrong shape 502.
- Audio is optional (timeout 4 s). US falls back to the first file. With no file, the card's button uses browser speech.

Saving:

- `PUT`: the id must match the text (400). A sent `entry` goes through `cleanEntry`: needs a valid `word` and `meaningVi`, cuts lengths, keeps only `https://` audio.
- Without `entry` the server checks "already saved" first, then calls Gemini.
- If the base form is already saved, nothing is overwritten: `{ saved: false, already: true }`.
- A tombstone does not count as saved, so the word can be saved again.
- In the app, a failed lesson search is treated as "not in lessons".
- Saved words do not count toward the score. Fields are listed in [data model](../data-model.md).

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Gemini is called by the server only | The server holds the key (comment in `resources/words.js`) | Every lookup goes through the API | Call from the browser |
| One set of services for `/app/v1` and `/public/v1` | The web had a second copy of the logic (commit 389b15e) | Old extension installs stopped working | Keep Next routes |
| API key instead of Google sign-in in the extension | Not recorded (commit 4aa9cfa states the change only) | Anyone with the key can write words to the account | OAuth in the extension |
| Lookup without a key | Not recorded | Open door to the Gemini quota | Require a key |
| Look up button before any lookup | Selecting alone must not call Gemini (commit 89c6ee1) | One extra click | Look up on selection |
| Rate limit in memory | Not recorded | Each instance counts alone | Shared counter in Redis |
| `gemini-3.5-flash-lite` | "Faster saving" (commit 7df5e0d) | Free tier prompts may be used by Google ([services and limits](../services-and-limits.md)) | Paid or larger model |
| App saves through the progress store | A looked-up word is saved "like any other progress" ([data model](../data-model.md)) | Two save paths with different rules | App calls `PUT` |
| Extension copies `wordId`, the word pattern and CSS tokens | It cannot import app code (comment in `test-words.mjs`) | Copies must be kept equal | A build step |
| `config.js` committed | It holds only public URLs (commit e1a0d14) | Local API testing means editing it and not committing | Generate it |

## Limits and known gaps

- No server cache for lookups. The app calls Gemini again each time a card opens. The extension caches per page only.
- Signed-in app lookups have no per-minute limit. Neither does `PUT` without `entry`, which calls Gemini.
- Requests with a wrong but well-formed key are not rate limited, and each runs a Firestore query.
- Only the app stars an existing lesson word. The extension always saves a separate copy.
- The `/app/v1/words` check, save and remove routes have no caller in `web/`.
- Looks like: after a key reset, the extension cannot even look up until the old key is removed. `callApi` always sends the stored key and the server answers 401. A comment in `showCard` expects "look up only".
- Looks like: Alt+S or right-click save can give up silently. `waitForEntry` stops after 8 s, but the server may take 15 s for Gemini plus 4 s for audio.
- Looks like: `DELETE` on an already removed word answers 200, not 404 (`removeSavedWordForLearner` only checks that the document exists).
- Looks like: the extension's Save fails with 400 if Gemini's `word` does not pass `lookupText` (for example more than 4 words). The app would save the same entry.
- The extension's card text is English only.

## Where to change what

| To change X | Files | Check to run |
| --- | --- | --- |
| What can be selected, ids, entry cleaning | `packages/shared/words.js`, `extension/content.js`, `extension/background.js` | `npm test` |
| App button and card | `web/features/words/`, `web/styles/words.css` | `npm test`, `npm run build` |
| Prompt, model, entry fields | `server/src/integrations/gemini.js`, `server/src/rules/wordRules.js`, `packages/shared/words.js`, `openapi.public.yaml` | `npm run test:server` |
| Audio | `server/src/integrations/pronunciation.js` | `npm run test:server` |
| Routes or save rules | `server/src/routes/`, `server/src/services/word/`, both openapi files | `npm run test:server`, `npm run lint:server` |
| Rate limit | `server/src/middleware/limitWordLookupsPerMinute.js` | `npm test` |
| API key | `server/src/rules/apiKeyRules.js`, `server/src/services/apiKey/`, `web/features/extension/ApiKey.js` | `npm run test:server` |
| Extension UI or domains | `extension/` (`manifest.json` and `config.js` for domains) | `npm test` |
| Guide page | `web/features/extension/` | `npm run build` |
