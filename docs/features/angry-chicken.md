# Angry chicken

A rude mascot that reacts to answers, in Vietnamese ([decision 0015](../decisions/0015-angry-chicken-speaks-vietnamese.md)).

## What the learner sees

Under the answered question card: the chicken and a speech bubble. It covers no answer and holds no control; tapping the
chicken says the line again.

| Moment | Face | Line |
| --- | --- | --- |
| Wrong answer | one of 24 pictures, shaking | an insult |
| Third wrong answer in a row | grumpy | a study tip, once; the next wrong answer is insulted again |
| Right after a wrong answer on that question | smug | sarcastic praise |
| Every question of the set answered right | smug | "set done" |
| Right on the first try | none | none |
| Listening audio playing | grumpy, glaring | no text, no voice |

Both choices are in **Settings → General** only: "Angry chicken" (default 1) and "Chicken voice" (default off; a
learner who turned it on stays on). Both stay on the device (`toeic900:chicken:heat`, `toeic900:chicken:voice`). Off
leaves the screens as they were without the talking chicken; its pictures stay.

The pictures on cards, headers, errors and empty lists ([ChickScene](../../web/shared/ui/atoms/ChickScene.js)) are the app's
illustrations, not reactions. Next to some stands one written line per screen
([screens.js](../../packages/shared/angryChicken/lines/screens.js)): mild at every level, never spoken, hidden when the chicken is
Off (AppShell sets `data-chicken-off` on the page, `web/styles/chick.css` hides `.chick-line`) and, in page headers, on a phone.

**So that the pictures are not late** (measured on a slow phone, 2026-12-25: their space stayed empty for 0.7 to 1.4 s, because
each picture was asked for only when its screen appeared):

- [useScenesAhead](../../web/features/navigation/useScenesAhead.js) downloads the pictures of the likely next screens, one at a
  time, once the screen is complete and the browser idle: 163 KB on the lesson list, 148 KB more in a lesson, 62 KB on the
  landing page. Not with data saver or on 2G. Which ones: [scenesAhead.js](../../web/features/navigation/scenesAhead.js).
- Do not download them while a screen still waits for its data: the six of a lesson then made its words 0.4 s later.
- Until a picture is there, a blurred preview stands in its place ([pictures.js](../../web/shared/lib/pictures.js)). The build
  makes it (8 px, about 200 bytes) and it is in the scripts anyway.
- A page opened directly by its address has nothing downloaded ahead: there the preview is all that helps.
- The picture for "no connection" is downloaded on every page, because it cannot be fetched when it is needed.

Exercise, reading and multiple choice listening sets work as above. Elsewhere:

| Screen | What the chicken does |
| --- | --- |
| Listen & type, Hear the meaning | a wrong answer gets an insult in one row of the answer box, in place of the encouraging sentence ("again" from the second in a row); no study tip, no praise. The card keeps its height |
| Match the cards | the same, in place of the instruction above the tiles, so it shows without scrolling; it leaves at the next matched pair |
| Word audio playing in those games | glaring face only; a line answered then is spoken when the audio stops |
| Dictation | a wrong Check gets a `dictation` line (the same text checked again says nothing); praise once it is right; face only while audio plays |
| 60-second sprint, Word blast, Word blocks | nothing at all until the result screen |
| Game result | one "set done" line |
| Running exam | nothing at all |
| Exam result | one line: perfect when every answer is right, else "with mistakes" (a blank is a mistake) |

The landing page demos of the games and dictation have no chicken: the games and the dictation box take part only when
their screen passes `isStudySession`. The feature's own preview card shows two real lines of level 1, picked by ID in
[practiceScenes.js](../../web/features/landing/previews/practiceScenes.js): replace them there when dropping those lines.

## How it works

1. [PracticeSet](../../web/features/questions/PracticeSet.js) grades as before and passes each graded answer to
   [useAngryChicken](../../web/features/chicken/state/useAngryChicken.js).
2. [reactions.js](../../packages/shared/angryChicken/reactions.js) (pure) names the situation and draws a line from
   [lines.js](../../packages/shared/angryChicken/lines.js). A line returns only when every line that fits was used;
   the memory lasts until the page is reloaded.
3. [ChickenReaction](../../web/features/chicken/components/ChickenReaction.js) shows it with `ChickBubble` and
   [ChickFace](../../web/shared/ui/molecules/ChickFace.js) from the [UI kit](../ui-kit.md).
   At a wrong answer the face is a picture from `web/public/brand/chick-faces/`, handed out by
   [wrongAnswerFaces.js](../../web/features/chicken/rules/wrongAnswerFaces.js): none repeats until all were shown. The
   next three are downloaded while the question is on screen, and only a face that is completely ready is shown: if none
   is, the drawn angry face stands in. The other
   moments keep the drawn faces. Add a face: a transparent 240 x 235 webp in that folder and its import in that file.
4. With the voice on, [voice.js](../../web/features/chicken/rules/voice.js) plays `mascot/voice/<line id>.mp3` from
   the media CDN. A missing or blocked recording is silent.
5. So that the voice starts with the answer, the lines the next answers could need (two wrong answers, praise, the set
   result near its end) are drawn and downloaded while the question is on screen. A line is held until it is said, so
   preparing wastes none. At most 8 recordings stay in memory. If one is not ready, it plays from the CDN as soon as
   it arrives, unless the learner has moved on. Nothing is fetched with the voice off, in the exam or in timed games;
   their result line loads when the result shows.

The games go through [useGameChicken](../../web/features/game/useGameChicken.js), result screens through
[ResultChicken](../../web/features/chicken/components/ResultChicken.js), and dictation learns that audio plays from
[usePageAudioPlaying](../../web/features/listening/usePageAudioPlaying.js).

Another screen uses it like this: `const chicken = useAngryChicken()`, then `chicken.react(situation, place)` and
`<ChickenReaction {...chicken.bubbleFor(place)} />` when `bubbleFor` is not null.

## Help chat

A round button with the chicken's face floats at the bottom right. It opens a card over the page (no backdrop, the page
stays as it was and can be used): questions about the website, an English word or grammar, how to study for TOEIC and a
few facts about the test, answered in Vietnamese with a rude line. Labels are English; the name "Help chat" is never shown, it is only the screen reader label.

| Case | What happens |
| --- | --- |
| Signed in | a greeting and suggested questions while empty, a box of up to 300 characters; one question at a time |
| A reply that needs a next step | up to 3 question buttons under the last chicken message; a tap sends one. Gone while an answer is on the way; a reopened chat has none |
| Guest | a sign-in prompt instead of the box |
| Open, close | the card grows out of the face and folds back into it, a little faster; a press mid-way turns it back. A closed card takes no click or focus. Reduce motion: instant |
| Expand | the card grows taller and wider; only its frame moves, the text is laid out once |
| Minimise, or Escape inside the card | back to the face; the conversation stays until a reload |
| Signing in, out or into another account; reload | an empty chat on screen; saved ones are in the history |
| New chat | an empty chat, cursor in the box; off while the chat is empty. A late answer of the old chat is dropped |
| What is saved | the server keeps a conversation's last 50 exchanges, gentle ones too; only the distress exchange is not saved |
| Chat history | the learner's saved chats inside the card, loaded only when opened; picking one continues it |
| Delete in the history | the row goes at once with **Undo**; the server is told after 5 s (provisional), at the next delete, when the history closes or just before a sign-out. Leaving the page sooner keeps the chat. Deleting the open chat starts a new one. A delete the server refuses brings the row back and says so, also when the history is opened again |
| A gentle chat reopened | still gentle until a reload or sign-out: the distress exchange is never stored, so only the screen remembers which chats they were |
| The chat was deleted elsewhere | the answer shows, is not saved, and the next question starts a new conversation |
| Chicken Off, a running exam or a timed game | no button and no card |
| A bottom bar on the page | the face and card stand above it |
| Wider than 700px | the page keeps an 88px gutter on the right for the face, so it covers no control |
| 700px or narrower | the face slides into the right edge while a button or field is under it; a 16px sliver can be tapped |
| Phone keyboard open | the card moves above it (measured with `visualViewport`) |
| Distress message | the kind message and face, no insult for the rest of that chat, and no chicken in lessons until a reload |
| No answer | a message per failure ([chatErrors.js](../../web/features/chicken/rules/chatErrors.js)); the question goes back into the box |

The open card may cover parts of the page; minimise it to reach them.

### What the button says on its own

Now and then a speech bubble stands beside the face, never with sound. A tap on it opens the chat; a guest then sees the
sign-in prompt. Every number is provisional, picked with the owner on a mockup (2026-12-25), and is a constant in
[helpChatBubble.js](../../web/features/chicken/rules/helpChatBubble.js) or beside its use.

| | Greeting by time of day | Offer to help |
| --- | --- | --- |
| Shows | on the first list screen opened in a part of the day (morning from 5, noon from 11, afternoon from 14, evening from 18, late from 23) | after 5 wrong answers in a row in one question set, once the chicken's own reaction is gone: at the next question or back on a list. A right answer cancels it |
| At most | 2 a day, 2 hours apart | 1 a day |
| Guest | the same | a line that says to sign in first; none where sign-in is unavailable |

- The page must have been open for 2 s. The bubble leaves after 8 s, but not while pointed at or focused.
- Close keeps both kinds away until 5 the next morning. A day starts at 5, on the device's clock.
- Not while audio plays, something is typed, the chicken reacts, a dialog, the drawer or the chat is open, the tab is
  hidden, or the chat is gentle; it leaves at once when one of these starts. No button (Off, exam, timed game), no bubble.
- While answering, reading or playing there is no greeting, and the offer shows only where it covers no question, answer,
  control or bar; without room it waits. On a list screen of a phone it may cover part of a card for its 8 s.
- There is no setting of its own: "Angry chicken" Off covers it (owner's choice, 2026-12-25).
- What was said today stays on the device (`toeic900:chicken:bubble`).

[useHelpChatBubble](../../web/features/chicken/state/useHelpChatBubble.js) looks at the page,
[HelpChatBubble](../../web/features/chicken/components/HelpChatBubble.js) draws it, and
[wrongStreak.js](../../web/features/chicken/state/wrongStreak.js) carries the streak from the set to the app shell. Word
games and dictation do not count towards the 5. Checks: `npm run test:help-chat-bubble` (part of `npm test`).

### What it replies

No reply is a dead end. Every line of ours has the three heats and a gentle form (no insult, "mình/bạn"), in
[helpChat.js](../../packages/shared/angryChicken/lines/helpChat.js).

| The message | Reply |
| --- | --- |
| Only a greeting, thanks, "what can you do" or "help", or gibberish (no letter or digit, or a run of neighbouring keys such as `asdfgh`) | a line of ours, without the AI ([chatCodeReplyRules.js](../../server/src/rules/chatCodeReplyRules.js)); not saved. Thanks has no buttons |
| About the website, a word or grammar, how to study, a fact of the test | a rude opener and the AI's answer. A website or study answer must name a guide entry, a test answer a fact of [toeicFacts.js](../../packages/shared/toeicFacts.js) (each read on an ETS page) |
| Too vague | a rude line and one question back |
| "Why is this answer wrong?" without the question typed | asks for the question, the choices and the picked answer |
| Something is broken, or a complaint | steps to try, or where to turn the chicken down. The contact sentence appears only when `OWNER_CONTACT_EMAIL` in [contact.js](../../packages/shared/contact.js) is filled; it is empty now |
| Fees, test dates and other details of sitting the test | says it does not know and names IIG Việt Nam's site |
| Off topic, a try at changing its rules, not in the guide | says so, with question buttons |

The buttons under a reply are picked by the server, never written by the AI: the guide's own questions (`chatQuestionVi`
of each [appGuide](../../packages/shared/appGuide/index.js) entry) and, among the starters, one fixed word question
(`"reluctant" nghĩa là gì?`) that is not from the guide. The starter questions of an empty chat are written in the web
([chatConversation.js](../../web/features/chicken/rules/chatConversation.js)). To follow up ("and one more example"), the AI reads the last 3
exchanges of the saved chat, cut to 300 characters each, as data.

[HelpChat](../../web/features/chicken/components/HelpChat.js) is mounted by
[AppShell](../../web/features/navigation/AppShell.js);
[useHelpChat](../../web/features/chicken/state/useHelpChat.js) holds the conversation,
[ChatHistory](../../web/features/chicken/components/ChatHistory.js) lists the saved ones with
[useChatHistory](../../web/features/chicken/state/useChatHistory.js),
[chatConversation.js](../../web/features/chicken/rules/chatConversation.js) and
[overlap.js](../../web/features/chicken/rules/overlap.js) are its pure parts,
[useIsOverControl](../../web/features/chicken/state/useIsOverControl.js) makes the face step aside, and
[chicken.js](../../web/adapters/resources/chicken.js) calls `POST /app/v1/chicken/questions`. The server side:
[server/README.md](../../server/README.md). Text from the server is rendered as text, never as HTML. Checks:
`npm run test:help-chat` (part of `npm test`).

### Saved conversations (server)

The API saves every exchange of a signed-in learner in `chat/{chatId}`, except one answered as distress
([data model](../data-model.md)). The learner can list the 20 latest, open and delete them. A conversation deleted
while its answer is on the way stays deleted.

Replies by code are not saved. The AI's own words follow the lines' rules: no banned word at any level, no swear word at level 1 or in a gentle chat;
otherwise the "unknown" line replaces the answer.

## Lines: which file is used when

All in `packages/shared/angryChicken/lines/`, joined by [lines.js](../../packages/shared/angryChicken/lines.js).

| File | Used when | Wired |
| --- | --- | --- |
| `wrongAny.js` | any wrong answer | yes |
| `wrongReading.js` | wrong answer in a question that is read; joins `wrongAny` | yes |
| `wrongListening.js` | wrong answer in a question that is heard; joins `wrongAny` | yes |
| `wrongTrending.js` | trend jokes, joins both of the above; may be emptied or removed | yes |
| `wrongAgain.js` | from the second wrong answer in a row, joins the wrong lines | yes |
| `right.js` | right after a wrong answer on that question | yes |
| `streakReading.js`, `streakListening.js` | the third wrong answer in a row | yes |
| `setDone.js` | the last right answer of a set (instead of a `right` line); a game result | yes |
| `dictation.js` | wrong dictation answer | yes |
| `examWithMistakes.js`, `examPerfect.js` | exam result | yes |
| `helpChat.js` | the help chat, text only, never recorded | chat |
| `helpChatBubble.js` | the bubble beside the chat button, text only, never recorded; at most 50 letters | chat |
| `heat.js` | the three heat numbers | |

**Add a line:** open the file of its situation and add `'<new ID>': '<text>'` under `HEAT.GRUMPY`, `HEAT.SNAPPY` or
`HEAT.SWEARING`. Then record it with [voice-chicken.mjs](../../scripts/voice-chicken.mjs). The ID is the name of the
recording: never reuse one, and a changed text gets a new ID. Run `npm run test:angry-chicken`.

**Add a situation:** a new file in `lines/` with the three heats, joined in `lines.js`; then name its pool in
`LINE_GROUPS` (and its face in `CALM_MOODS` when it is not angry) in
[reactions.js](../../packages/shared/angryChicken/reactions.js), and call `chicken.react('<pool>', place)` where it
happens.

## Rules

- The files of `lines/` are data only; `bannedWords.js` and `reactions.js` in `packages/shared/angryChicken/` are the rules.
- [bannedWords.js](../../packages/shared/angryChicken/bannedWords.js): `ABSOLUTELY_BANNED_PATTERNS` for every heat,
  `SWEAR_PATTERNS` for heat 1. Family and disability words are matched as insults, not on their own.
- A group that is missing from `lines.js` counts as empty.
- A line answered while listening audio played is spoken once, when the audio stops. Auto next question and Retry may cut
  the voice; Retry also starts the streak again.
- `silenceUntilReload()` of the hook ([chickenSilence.js](../../web/features/chicken/state/chickenSilence.js)) keeps the
  chicken quiet everywhere until a reload; for the help chat after a distress message.
- Never in a running exam or a timed game.
- The button under the bubble that posts the line as a picture is [share](share.md). Each face has a large copy of the same name in `web/public/brand/chick-stories/`.
- [ChickBubble](../../web/shared/ui/molecules/ChickBubble.js) sizes for games and results are in `web/styles/arcade.css`.

## Limits and known gaps

- "Third wrong in a row" counts within one set; the number is provisional.
- The streak and the line memory are not saved.

## Checks

`npm run test:angry-chicken` for the rules and the player, `npm run test:chicken-screens` to render the screens the
chicken stands on, `npm run test:chick-pictures` for pictures that would show late (all part of `npm test`).
