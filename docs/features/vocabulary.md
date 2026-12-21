# Vocabulary

Study the words of a lesson, and review words across all lessons: flashcards, a word table and a vocabulary book.
The learner marks words as known or starred and hears them in US and UK English.

## What the learner sees

| Route | Screen | What is on it |
| --- | --- | --- |
| `/day/<slug>/cards` | [CardsScreen](../../web/features/vocabulary/CardsScreen.js) | Flashcards of one Day: word and IPA in front; meaning, image and example behind |
| `/day/<slug>/vocab` | [VocabTableScreen](../../web/features/vocabulary/VocabTableScreen.js) | Table of the Day's words: search, filters, "copy words to learn" |
| `/vocabulary?source=starred\|all\|mine` | [VocabularyBookScreen](../../web/features/vocabulary/VocabularyBookScreen.js) | Cross-lesson book with three tabs, search and "Play games" |
| `/vocabulary/cards` | [SavedCardsScreen](../../web/features/vocabulary/SavedCardsScreen.js) | The Day flashcards over the learner's saved words |

Games are in [games](games.md). Looking a word up and saving it is in [word lookup](word-lookup.md).

## How it works

Example: a signed-in learner opens the book, goes to page 2 of ★ Starred, and unstars a lesson word `d1-v01`.

1. `web/app/(site)/vocabulary/page.js` renders `VocabularyBookScreen`. `?source=` picks the tab.
2. [useVocabularyBook](../../web/features/vocabulary/useVocabularyBook.js) waits for progress: local first, and the cloud copy too when signed in.
3. `starredList` in [savedWords.js](../../web/features/vocabulary/rules/savedWords.js) builds the list from progress: starred saved words first (whole), then starred lesson ids.
4. `pageOf` takes 6 entries (3 on a narrow screen). Only the lesson ids among them are requested.
5. [vocabulary.js](../../web/adapters/resources/vocabulary.js) calls `GET /app/v1/vocabulary/by-ids`.
6. [The route](../../server/src/routes/app/contentRoutes.js) → [controller](../../server/src/controllers/contentController.js) → [getVocabularyWordsByIds](../../server/src/services/content/getVocabularyWordsByIds.js) → [contentRepository](../../server/src/repositories/contentRepository.js).
7. The repository answers from instance memory, then Redis, then Firestore `vocabulary/{id}` ([content cache](../redis-content-cache.md)).
8. The learner clicks ★. `setStar` in [progressActions](../../web/features/progress/progressActions.js) writes localStorage at once and, when signed in, the cloud after a short batch ([progress sync](progress-sync.md)).
9. The row stays on screen with an empty star. The list is rebuilt only when the tab is picked again (or the screen reloads).

The other tabs:

- **All**: `GET /app/v1/vocabulary?limit=&after=`, in word id order. The hook remembers the `next` id of each page it has seen.
- **My words**: no request. `ownWords` reads them from progress.

A Day's cards and table make no vocabulary request. Their words come with the Day bundle ([lessons](lessons.md)).

## Rules

**Known and starred**

- They are two separate states per word id. `vocab[id]` is `'known'`, `'unknown'` or `null`; only `'known'` counts as known (`isKnown`). `star[id]` is a boolean.
- A removal writes `null`, never deletes the key, so a cloud merge cannot bring the old value back.
- Saved words use the same two states under their `my-…` id. Storage: [data model](../data-model.md).

**Flashcards**

- The deck is every word not known. "Known" removes the card. "Still learning" moves to the next one, wrapping around.
- "Review all words" sets `vocab` to `null` for every word of the deck's source. Stars are kept.
- Keys: Space flips, ← still learning, → known, S stars. Keys are ignored while focus is on a button, link or field.
- Swipe works only for touch pointers at `max-width: 767px`. It needs a drag of `min(96px, 25% of card width)`.
- The image is on the back only, so it does not give the answer away.

**Table and search**

- Day filters: All, To learn, Known, ★ Starred. A starred word can also be known.
- Search is a trimmed, case-insensitive substring of word, Vietnamese meaning, UK IPA or US IPA.
- "Copy words to learn" copies `word — meaning` for every word not known, whatever the filter or search.
- Page size is `usePageSize(6, 3)`: 3 at `max-width: 700px`. A new search or filter goes back to page 1.

**The book**

- A missing or unknown `?source=` opens ★ Starred. Tab changes use `router.replace`, so Back does not step through tabs.
- Starred and All load one screen page per click. A search or "Play games" loads **every** word of the tab, then filters in the browser.
- The All count is the sum of `counts.vocabulary` in the lesson list. No word is read to count.
- Saved words appear in My words and Starred, not in All. Only they can be removed, with one level of Undo.
- API limits ([contentRules.js](../../server/src/rules/contentRules.js)): `VOCABULARY_PAGE_SIZE` 50, `VOCABULARY_PAGE_SIZE_MAX` 100, `VOCABULARY_IDS_MAX` 50. The code marks them PROVISIONAL (not measured).
- The content routes need no sign-in and send `ETag` and `max-age=60`.

**Word numbers**

- The `#` column is the word's position in the Day's list, set by `numberByPosition` ([vocabularyNumbers.js](../../packages/shared/vocabularyNumbers.js)). It is not stored.
- The book shows no `#`.

**Pronunciation**

- [Speak](../../web/shared/ui/molecules/Speak.js) plays the MP3 in `voice.us` / `voice.uk`. With no file, or if `play()` fails, it uses the browser's speech (rate 0.9, device voices first).
- If browser speech has not started after 1500 ms, the button shows a "stuck" error.
- A card has a UK and a US button, each shown only when that IPA exists. A table row has one US button.
- Lesson files are generated by `npm run voice-vocab` ([publishing](../how-to/publishing.md#vocabulary-audio)).

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Starred and All read one page per click | Starred used to read every starred word: 454 words, 10 requests, 454 Firestore reads (commit `1e66254`) | All has only previous/next; page N needs the id from page N-1 | Load more (the old screen, same commit) |
| Search and games read the whole tab | They need every word (header of `useVocabularyBook.js`) | The first search on All reads the whole collection, 100 per request | Server search: not built |
| The Starred list does not follow star clicks | Unstarring keeps the word on screen (comment in the hook) | Stars synced from another device show only after picking the tab again | Live list |
| Star is separate from known | A known word may still need spelling review (`progressActions.js`) | Two states to filter and sync | One status field |
| MP3 first, browser speech as fallback | Chrome speech can hang with no event at all (comment in `Speak.js`) | Audio files to generate and host | Browser speech only |
| One US button in tables | Two buttons only add a choice (`VocabRow.js`) | No UK audio in the table | Two buttons |
| `#` computed from position | Not recorded | Numbers move when words are reordered | A stored `no` |
| Words come from the API, not Firestore | [Decision 0005](../decisions/0005-web-has-no-firestore-access.md) | A server route per read shape | Client Firestore |

## Limits and known gaps

- Looks like: removing a starred saved word leaves its star. `remove` calls only `saveWord(id, null)`, and `starredList` then lists the `my-…` id as a lesson id (checked with Node). After re-opening Starred, the count is one too high and that page is one row short.
- The same count problem happens for any starred lesson id that no longer exists.
- Looks like: the default voice generator writes MP3s to `public/assets/` at the repo root ([voice-neural.py](../../scripts/voice-neural.py)), but `push-assets` uploads from `web/public/assets/` ([media.mjs](../../scripts/lib/media.mjs)).
- The default generator writes `voice` into the generated `content/<slug>/vocabulary.json`. Copy it into the library by hand, or a rebuild drops it.
- The All count comes from lesson counts, not from the collection. If the two differ, the last pages are wrong.
- A Day's known progress counts `known / total`. A Day with no words would divide by zero on the cards screen.
- `scripts/test-saved-cards.mjs` and `test-vocabulary-numbers.mjs` cover the pure rules only. No automated check found for the screens.

## Where to change what

| To change | Files | Check to run |
| --- | --- | --- |
| Tabs, saved words, Starred order, counts | `web/features/vocabulary/rules/savedWords.js`, `useVocabularyBook.js`, `VocabularyBookScreen.js` | `npm test`, `npm run build` |
| Flashcards, swipe, shortcuts | `web/features/vocabulary/CardsScreen.js`, `components/Flashcard.js`, `components/SwipeFlashcard.js` | `npm run build` |
| Table, filters, search | `VocabTableScreen.js`, `components/VocabRow.js`, `rules/filters.js` | `npm run build` |
| Word API, fields sent, limits | `server/src/{routes/app/contentRoutes.js,controllers/contentController.js,services/content,schemas/contentSchema.js,rules/contentRules.js}`, `web/adapters/resources/vocabulary.js` | `npm run test:server`, `npm run lint:server` |
| Cache keys for words | `server/src/repositories/contentRepository.js`, `packages/shared/contentCache.js` | `npm run test:content-cache` |
| Audio playback | `web/shared/ui/molecules/Speak.js` | `npm run test:ui-kit`, `npm run build` |
| Audio generation | `scripts/voice-vocab.mjs`, `scripts/voice-neural.py` | `npm run check:content` |
