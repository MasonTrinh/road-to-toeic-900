# Listening practice

The learner plays a lesson's TOEIC Part 1-4 recordings and picks an answer, or types what they hear.
Lesson listening only: the full test tape is in [exam-room](exam-room.md).

## What the learner sees

- `/day/{slug}/listen` ([route](../../web/app/%28site%29/day/[slug]/listen/page.js)): one card per set, with correct / total, or a "no answer key" badge and a note.
- `/day/{slug}/listen/{setId}` ([route](../../web/app/%28site%29/day/[slug]/listen/[setId]/page.js)): audio player, Transcript button, question navigator, then answer buttons or a dictation box. A Dictation switch sits in the player row.
- Settings, General tab: "Auto replay" and "Auto next question" ([GeneralTab](../../web/features/settings/tabs/GeneralTab.js)); the same tab holds the two [angry chicken](angry-chicken.md) rows.

## How it works

Example: a learner opens `/day/day-1/listen/p11`, the set with id `d1-p11`.

1. [DayGate](../../web/features/lesson/components/DayGate.js) waits for the lesson. [loadLesson](../../web/features/lesson/state/loadLesson.js) calls [adapters/resources/content.js](../../web/adapters/resources/content.js), which requests `/days/day-1/bundle` from the [API](../../server/src/routes/app/contentRoutes.js). There is no copy of the content in the app. Storage and loading are in [lessons](lessons.md) and [data-model](../data-model.md).
2. [ListenSetScreen](../../web/features/listening/ListenSetScreen.js) finds the set whose `setPathFromId(id)` is `p11` ([setPath.js](../../packages/shared/setPath.js)). It asks [listeningRules](../../web/features/listening/listeningRules.js) for the letters and the mode.
3. [PracticeSet](../../web/features/questions/PracticeSet.js) (shared with [exercises](exercises.md)) splits the set into groups ([groups.js](../../web/features/questions/groups.js)) and shows one group, with [AudioPlayer](../../web/shared/ui/molecules/AudioPlayer.js). The browser loads the MP3 straight from the Hugging Face URL in the content.
4. The learner taps B. `pick()` compares it with `q.answer` and calls `answer()` from [progressActions](../../web/features/progress/progressActions.js). That writes `listen[questionId] = { picked, correct, tries }` to the local store, and to the cloud when signed in ([progress-sync](progress-sync.md)).
A graded answer also goes to the [angry chicken](angry-chicken.md), which reacts under the card; in dictation it reacts to a wrong **Check** under the box.

5. If every graded question of the group is now right and auto next is on, the screen moves on after the delay.
6. With the Dictation switch on, [DictationPanel](../../web/features/listening/DictationPanel.js) replaces the buttons. Each keystroke saves `dictation[questionId] = [text]`. **Check** runs `checkLine` in [dictation.js](../../web/features/listening/dictation.js) in the browser. No server grading.

## Rules

### Sets and modes

- A set lists its own letters in `choices`. The validator accepts `ABC` for Part 2, and `AB`, `ABC` or `ABCD` for other parts.
- A set is gradable only when it has questions and **every** question has an `answer`. The validator rejects a partly answered set.
- A non-gradable set is always dictation. A gradable set opens as multiple choice.
- The Dictation switch shows only for gradable sets outside Parts 3 and 4. It is not saved: each set opens as multiple choice again.
- Parts 3-4: adjacent questions with the same part and audio URL form one group. In dictation mode every question is its own group.
- The set URL is the id without `d<number>-`. Ids never change, because progress is keyed on them.

### Answering

- Taps are ignored until progress is ready, after a correct answer, and when the same letter is tapped again.
- A solved question is never overwritten. **Retry** clears the current group on screen only; a solved question stays solved in storage.
- A question with no `answer` saves the pick with `correct: null` and says it is not graded.
- Once solved, a question with no printed options shows the option texts from the transcript. Part 2 also shows the spoken question.
- Navigator: a group is "wrong" if any saved answer is wrong, "correct" if all are right. Above `INLINE_LIMIT` = 12 groups it becomes a pager and a map.
- Across devices `correct` is sticky and `tries` takes the higher value ([merge.js](../../packages/shared/progress/merge.js)).
- Only correct answers count in lesson progress and the [leaderboard](leaderboard.md). Dictation counts for nothing.

### Audio

- Speeds: 0.25 to 2 (`RATES`). The speed stays when the track changes. Back button: `REWIND_SECONDS` = 5. Slider keys: arrows 2 s, PageUp/PageDown 10 s, Home/End.
- Auto replay is on by default. It pauses while an auto-next move is pending.
- Auto next: `AUTO_NEXT_CHOICES` = 0, 2, 3, 5 seconds; default 0 (off). It counts only while audio is stopped, only after an answer just given (not on revisit), never on the last group, and needs audio. The next group then tries to autoplay.
- Both settings are stored in localStorage on the device (`toeic900:auto-next`, `toeic900:auto-replay`).

### Transcript and dictation grading

- A transcript is a string, or `{A,B,C,D}`, or `{Q,A,B,C}` for Part 2. The player shows the first transcript found in the group. The button is available before answering, and hidden in dictation mode.
- The dictation answer is the transcript: `Q` then `A`-`D`, joined. Option labels are not typed. A leading "Unit N." is removed from string transcripts.
- One box per question. Words are compared by position, so one missing word marks the following words wrong too.
- Ignored: case, extra spaces, punctuation at either end of a word, curly vs straight apostrophes. Punctuation inside a word counts.
- Missing or extra words make the line wrong. An empty box is "empty", not "wrong".
- Each check reveals words up to the first wrong one; the rest show as `*` of the same length.
- Enter checks, Shift+Enter adds a line. "Show full sentence" appears after a first check that was not correct, and can be switched off again.
- Highlights disappear when the text changes. A revealed answer stays.
- A question without a transcript shows a notice with the `npm run transcribe` command.

### Content and media

- [transcribe.mjs](../../scripts/transcribe.mjs) runs whisper.cpp locally and writes into `content/library/listening/{slug}.json`. It splits options on A/B/C/D markers; if it cannot, a gradable set keeps `{ raw }` for review. See [publishing](../how-to/publishing.md).
- New media is staged in `web/public/assets`; `npm run push-assets` uploads it and rewrites `/assets/` refs to CDN URLs.
- The base URL exists twice: [media.js](../../web/shared/lib/media.js) (app) and [scripts/lib/media.mjs](../../scripts/lib/media.mjs) (scripts). On Vercel, [next.config](../../web/next.config.mjs) redirects leftover `/assets/` paths to it.

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Grade word by word, reveal one word per check | A bare "wrong" teaches nothing; showing all removes the chance to hear it ([dictation.js](../../web/features/listening/dictation.js) comment) | Position-based: one skipped word cascades | Word alignment (diff) |
| One box per question | Separate boxes would tell the learner where sentences end ([DictationPanel](../../web/features/listening/DictationPanel.js) comment) | A long line for 3-4 options | One box per sentence |
| Highlight through a mirror under a transparent textarea | A textarea cannot style single words ([DictationField](../../web/features/listening/DictationField.js) comment) | Two layers must stay aligned | `contenteditable` |
| No dictation switch for Parts 3-4 | One audio covers three questions with printed options (commit `6b1436b`) | An answered talk cannot be dictated in that set | Dictation per group |
| Mode follows the answers, no `mode` field | Answered sets open as choice, others as dictation (commit `9f05820`) | A missing answer turns the whole set into dictation | A stored mode |
| Media on a Hugging Face dataset | Cloudflare Pages needed every file on disk for each deploy (commit `2d209cd`) | No speed or uptime promise ([services-and-limits](../services-and-limits.md)) | R2 or Vercel Blob |
| Transcribe with local whisper.cpp | No API calls, no cost (script header) | Rare words and fast voices need review | A paid speech API |
| Settings kept on the device only | Not recorded | They do not follow the account | Sync with progress |

## Limits and known gaps

- `set.fullAudio` shows only a caption saying a full track exists. No control in the web code plays it.
- `hasPhoto` in listeningRules is used by tests only; the screen shows whatever `image` a question has.
- No automated test covers the screens, the player or auto next. Only the pure rules are tested.
- Looks like: `transcribe.mjs` skips answered Part 3 sets but not answered Part 4 sets (`set.part === 3 && isGradable(set)`), so Part 4 talks would likely end up as `{ raw }`.
- Looks like: a `{ raw }` transcript passes `canGrade`, but `spokenText` returns `''`. The panel would ask for "all 0 answer choices", and after **Check** the typed text would vanish (the mirror gets no words and the textarea text is transparent). The validator only warns.
- Looks like: the mirror redraws words joined by single spaces, while the textarea keeps newlines and repeated spaces. After Shift+Enter the visible text and the caret would likely drift apart.
- Looks like: `push-assets.mjs` means to skip built `day-N/` views, but its regex is `/^day-d+[\/]/` (`\d` lost the backslash), so they are rewritten too.

## Where to change what

| To change X | Files | Check to run |
| --- | --- | --- |
| Grading, what counts as the same word | [dictation.js](../../web/features/listening/dictation.js) | `npm run test:dictation` |
| Dictation box and lead text | [DictationField](../../web/features/listening/DictationField.js), [DictationPanel](../../web/features/listening/DictationPanel.js), `web/styles/components.css` | `npm run build`, then a browser |
| Choice vs dictation, letters | [listeningRules](../../web/features/listening/listeningRules.js) | `npm test`, `npm run check:content` |
| Answering, auto next, navigator | [PracticeSet](../../web/features/questions/PracticeSet.js), [QuestionCards](../../web/features/questions/QuestionCards.js) (also used by exercises) | `npm test`, `npm run build` |
| Transcript display | [transcript.js](../../web/features/questions/transcript.js) | `npm run build` |
| Player | [AudioPlayer](../../web/shared/ui/molecules/AudioPlayer.js) | `npm run test:ui-kit`, `npm run build` |
| A listening setting | [listeningSettings](../../web/features/settings/listeningSettings.js), [storageKeys](../../web/shared/lib/storage/storageKeys.js), GeneralTab | `npm run build` |
| Set URL shape | [setPath.js](../../packages/shared/setPath.js) | `npm test`, `npm run validate` |
| Media host | both `MEDIA_BASE` files, URLs already stored in content | `npm run validate` |
