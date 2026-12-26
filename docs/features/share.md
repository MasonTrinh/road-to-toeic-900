# Play with friends

A learner who just answered a question, finished a set or handed in a test can post what the chicken said as a story
picture, and send friends a link to a room with the same questions. Friends play whenever they like and everyone's result
is on one board.

## What the learner sees

1. A small button under the chicken: "Share" for one question, "Share my result" for a finished set, a round of Practice
   by Part or a test. No chicken words, no button: a right first try is silent, and the chicken can be Off.
2. The sheet shows the picture, one line about the room and "Mild words" when the line swears. It fits the screen without
   scrolling: the picture shrinks with the screen's height. The sender is never asked for a name.
3. "Copy link" copies the room's link, "Share" opens the phone's own share sheet with the picture (hidden where the browser
   cannot do it), the save icon downloads it, "Open the board" goes to the room. The room is made when the sheet opens.
4. A friend opens `/shared/<roomId>`: who played, a name or "Sign in with Google", then the questions, then the board.
   "See the scores first" shows names and scores only. Someone who already played on this device sees the board at once.
5. The board fits the screen: only the list of players scrolls, opened at the reader's own row.
6. On the board: "Invite more friends", "Share my result", and after a test just taken "Review my mistakes".

## Rules

- The picture never shows the question or an answer: questions come from published books ([product](../product.md)).
- A room never holds the right answer. Marks per question and wrong letters are hidden until the reader has played.
- First answers count, also for one lesson question: right at the second try is shared as wrong, with the first letter. A test keeps its clock. The same score shares a rank and the next score takes the next number (1, 1, 2). The board never closes; 50 players a room.
- The sender is on the board under the account name, or "Room owner" as a guest.
- Pressing Share again for the same questions with the same result reopens the same room (remembered on the device);
  another result makes another room. Signing out forgets the rooms of the device.
- While playing a room, sharing all of it reuses that room. One question out of a set makes its own room, without
  "Open the board", so the unfinished result stays on screen.
- Only questions answered by letter are shared, so the sender's count equals the friends'. A sentence to rewrite has no button.
- Background of the picture by result, the same in every theme: wrong or a test with mistakes red, a finished set purple,
  all right green. The top 250 px and bottom 340 px of the 1080 x 1920 picture stay empty: story apps put buttons there.
- A friend's answers are saved like any practice, on the device or in the account.
- A result that could not be sent stays on screen with "Try again". A room that filled up meanwhile says so.
- Listening does not move to the next question by itself while the sheet is open.

## Link preview

A pasted room link shows a title, a description and a picture in Messenger, Zalo and Facebook.

- The title says only the result of who sent the link, in Vietnamese: no player count, question or answer. Copied links
  end in `?from=<playerId>`; without it, or when it is unknown, the preview is the creator's (also for a friend who shares
  before their result was sent). A guest who made the room has no name in it.
- `og:url` keeps `?from=`, or Facebook would merge every sender into the creator's preview.
- Three ready pictures (1200 x 630) with the name TooPeak, not the address: red for a mistake, purple for a finished set, green for all right. What matters is in
  the middle square, because some apps crop to it.
- The web server keeps a room for one hour. A sender who joined after that copy costs one more read, past it. It gives
  up after 2.5 s in all. A missing room or a slow API gives the
  general preview; the page still opens.
- `htmlLimitedBots` in [next.config.mjs](../../web/next.config.mjs) keeps the tags in `<head>` for every visitor.
- Chat apps cache a preview for a long time. For Facebook and Messenger, paste the link into the
  [Sharing Debugger](https://developers.facebook.com/tools/debug/) and press "Scrape Again".

## How it works

1. [practiceShare.js](../../web/features/share/rules/practiceShare.js) describes what was done;
   [shareLink.js](../../web/features/share/rules/shareLink.js) turns it into the room's content and result, and
   [ShareButton](../../web/features/share/components/ShareButton.js) hides itself when that is not possible.
2. [useShareRoom](../../web/features/share/state/useShareRoom.js) makes the room, one request per result;
   [roomMemory](../../web/features/share/state/roomMemory.js) keeps the guest key, the name and the rooms in the browser.
3. [useStoryPicture](../../web/features/share/state/useStoryPicture.js) draws the PNG as soon as the sheet opens. Safari
   opens the share sheet only straight from a tap, so the file does not wait for the room.
4. [SharedScreen](../../web/features/share/SharedScreen.js) runs the room: join, play, send, board. Lesson questions come
   from the lesson, round questions from their test papers, a test from its paper. The board of a test loads no paper.
5. Rooms live on the server, see [data model](../data-model.md) and
   [decision 0018](../decisions/0018-shared-links-open-a-room.md).

## Known gaps

- A sender or friend can send a made-up result through the API; nothing is won with it.
- A round of 20 can come from many papers; the friend's page downloads each of them (about 90 KB before compression).
- A lesson set edited after the room was made can have other questions than the sender had; the board keeps the old count.
- A lesson keeps only the latest pick: a question answered before the screen was opened is shared as that pick.
- A signed-in player on a second device is offered the join screen again; the first result stays.

## Where to change what

| Change | File | Check |
| --- | --- | --- |
| The room screens: join, board, sending a result | [SharedScreen](../../web/features/share/SharedScreen.js), [JoinRoom](../../web/features/share/components/JoinRoom.js), [RoomBoard](../../web/features/share/components/RoomBoard.js), [SubmitResult](../../web/features/share/components/SubmitResult.js), [RoomChicken](../../web/features/share/components/RoomChicken.js) | open a room |
| Playing in a room | [SharedPractice](../../web/features/share/components/SharedPractice.js), [SharedExam](../../web/features/share/components/SharedExam.js), [loadSharedQuestions](../../web/features/share/state/loadSharedQuestions.js), [roomResult.js](../../web/features/share/rules/roomResult.js), section scores in [sectionScores.js](../../web/features/exam/rules/sectionScores.js) | `npm run test:share` |
| The sheet | [ShareDialog](../../web/features/share/components/ShareDialog.js), [share.css](../../web/styles/share.css) | open the sheet at 360 x 640 |
| Calls to the API | [rooms.js](../../web/adapters/resources/rooms.js), for the preview [roomPreview.js](../../web/adapters/resources/roomPreview.js) used by the page `web/app/(site)/shared/[roomId]/page.js` | `npm run build` |
| What a room holds | [shareLink.js](../../web/features/share/rules/shareLink.js), [shareRoom.js](../../packages/shared/shareRoom.js) | `npm run test:share` |
| Ranking, headings, the chicken's choice | [roomBoard.js](../../web/features/share/rules/roomBoard.js) | `npm run test:share` |
| Words on the picture | [storyText.js](../../web/features/share/rules/storyText.js) | `npm run test:share` |
| The dare, the board's lines, the invitation | [friendLink.js](../../packages/shared/angryChicken/lines/friendLink.js) | `npm run test:share` |
| The preview's words | [linkPreview.js](../../web/features/share/rules/linkPreview.js) | `npm run test:share` |
| The preview's pictures | [make-share-link-pictures.mjs](../../scripts/make-share-link-pictures.mjs) | run it, look at the three files |
| The drawing | [storyPicture.js](../../web/features/share/rules/storyPicture.js) with [canvasShapes.js](../../web/features/share/rules/canvasShapes.js), colours `--story-*` in [tokens.css](../../web/styles/tokens.css) | open the sheet |
| A new face | the same file name in `web/public/brand/chick-stories/` (760 px wide, transparent) as in `chick-faces/` | `npm run test:share` |
