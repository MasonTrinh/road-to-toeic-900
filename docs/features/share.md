# Share what the chicken said

A learner who just answered a question, finished a set or handed in a test can post what the chicken said as a story
picture, and send friends a link to the same questions. The friend answers without signing in and sees both results.

## What the learner sees

1. A small button under the chicken: "Share" for one question, "Share my result" for a finished set, a round of Practice
   by Part or a test. No chicken words, no button: a right first try is silent, and the chicken can be Off.
2. The sheet shows the picture. "Mild words, no swearing" appears when the line swears. "Show my name" is off at first.
3. "Share" opens the phone's own share sheet with the picture (hidden where the browser cannot do it), "Save image"
   downloads it, "Copy link" copies the link. The picture and the link are sent separately.
4. The friend opens `/shared?…`: the chicken's dare, the questions, then both results. "Send my result back" shares theirs.

## Rules

- The picture never shows the question or an answer: questions come from published books ([product](../product.md)).
- A link says what the sender picked wrong. It never holds the right answer. When the sender was right it says only that.
- Background by result, the same in every theme: wrong or a test with mistakes red, a finished set purple, all right green.
- A set counts questions right at the first try; a question answered right in the end is shared as right.
- The name is cut to 16 letters, digits and spaces. Everything read from a link is checked; a broken one is a 404.
- The top 250 px and bottom 340 px of the 1080 x 1920 picture stay empty: story apps put their buttons there.
- The friend's answers are saved like any practice, on the device or in the account.
- Listening does not move to the next question by itself while the sheet is open.

## How it works

1. [practiceShare.js](../../web/features/share/rules/practiceShare.js) describes what was done;
   [ShareButton](../../web/features/share/components/ShareButton.js) hides itself when that cannot become a link.
2. [useStoryPicture](../../web/features/share/state/useStoryPicture.js) draws the PNG as soon as the sheet opens. Safari
   opens the share sheet only straight from a tap, so the file has to be ready by then.
3. [shareLink.js](../../web/features/share/rules/shareLink.js) writes everything into the address. Nothing is stored
   ([decision 0017](../decisions/0017-share-links-carry-their-data.md)).
4. [SharedScreen](../../web/features/share/SharedScreen.js) reads it back. Lesson questions come from the lesson, round
   questions from each test paper they belong to, a test from its paper.

## Known gaps

- A sender can edit a link and claim another score.
- A round of 20 can come from many papers; the friend's page downloads each of them (about 90 KB before compression).
- An edited set can have another number of questions than the sender's result. The verdict compares shares of right answers.
- Chat apps show the site's general title for the link, not the chicken's line.

## Where to change what

| Change | File | Check |
| --- | --- | --- |
| What a link holds | [shareLink.js](../../web/features/share/rules/shareLink.js) | `npm run test:share` |
| Words on the picture | [storyText.js](../../web/features/share/rules/storyText.js) | `npm run test:share` |
| The dare, the verdict, the invitation | [friendLink.js](../../packages/shared/angryChicken/lines/friendLink.js) | `npm run test:share` |
| The drawing | [storyPicture.js](../../web/features/share/rules/storyPicture.js), colours `--story-*` in [tokens.css](../../web/styles/tokens.css) | open the sheet |
| A new face | the same file name in `web/public/brand/chick-stories/` (760 px wide, transparent) as in `chick-faces/` | `npm run test:share` |
