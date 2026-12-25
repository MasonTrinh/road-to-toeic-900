# Vocabulary games

Six short games that drill a word list by ear and by meaning. A miss sends the word to the learner's review list.

## What the learner sees

- `/day/[slug]/game` ([page](../../web/app/%28site%29/day/%5Bslug%5D/game/page.js)): the games for one lesson.
- `/vocabulary`, button "Play games": the same games for the words of the current tab, across lessons. It is a state of the screen, not a route. See [vocabulary](vocabulary.md).
- The games home has a word filter (All words, Starred, To review), an audio accent (American by default, not saved) and one card per game.
- A running game replaces the home. Blast is a full-screen dialog. The Blocks question is a dialog over the board.

| Card (mode id) | Component | Round |
| --- | --- | --- |
| Listen & type (`spell`) | [PracticeSession](../../web/features/game/practice/PracticeSession.js) | up to 10 words |
| Match the cards (`match`) | [MatchGame](../../web/features/game/match/MatchGame.js) | up to 6 pairs |
| Hear the meaning (`meaning`) | PracticeSession | up to 10 words |
| Word blocks (`blocks`) | [BlockPuzzleGame](../../web/features/game/blocks/BlockPuzzleGame.js) | until no block fits |
| Word blast (`blast`) | [WordBlast](../../web/features/game/blast/WordBlast.js) | up to 10 words |
| 60-second sprint (`sprint`) | PracticeSession | all eligible words, 60 s |

## Angry chicken

The untimed games react to wrong answers and every game has one line on its result screen; the sprint, Word blast and
Word blocks are silent while they run and hide the help chat. Details: [angry chicken](angry-chicken.md).

A result screen shows one chicken: the talking one, or the picture of the game when it is Off or silent there
([ResultPicture](../../web/features/game/components/ResultPicture.js)).

## How it works

Example: a signed-in learner misspells one word in "Listen & type" for one lesson.

1. The page wraps [GameScreen](../../web/features/game/GameScreen.js) in `DayGate`, which passes the loaded lesson (see [lessons](lessons.md)). `day.vocabulary` is the word list.
2. GameScreen reads `progress`, `setVocab` and `setStar` from `useProgress`, then applies the filter with `selectWords`.
3. Pressing a card copies the filtered list into `sessionWords` and loads that game's code. Hover, focus or press on a card preloads it (`warmGame`).
4. PracticeSession calls `makeRound(words, 'spell')` in [practice.js](../../web/features/game/rules/practice.js): keep eligible words, shuffle, take 10.
5. [ListenButton](../../web/features/game/components/ListenButton.js) plays the recording. Only after it starts (`heard`) can the answer be sent.
6. `submit` compares `normalizeAnswer(typed)` with `normalizeAnswer(word)`. It is wrong, so the screen shows `spellingDiff` and the meaning.
7. `onMiss(word, true)` calls `setVocab(id, 'unknown')` and `setStar(id, true)`.
8. [ProgressProvider](../../web/features/progress/ProgressProvider.js) writes localStorage at once. When signed in, it pushes 1.2 s later to `POST /app/v1/progress/batch`, which ends in `progress/{uid}/vocabulary/{wordId}`. See [progress sync](progress-sync.md).
9. After the last word, [PracticeResult](../../web/features/game/practice/PracticeResult.js) shows correct / total, accuracy and the missed words.

## Rules

### Words

- Eligible (`practiceWords`): letters (incl. `à-ž`), single spaces, hyphens or `'`, and a `us` or `uk` recording. So `lab = laboratory`, `word (n)` and verb tables are left out.
- "Starred" is `progress.star[id]`. "To review" is `progress.vocab[id] === 'unknown'`.
- A card is disabled below 2 eligible words for Match, Meaning, Blocks and Blast, and below 1 for Spell and Sprint.
- `makeRound` gives each word up to 3 other options with different meanings, taken from the same list. So a small list gives fewer than 4 options.
- Audio falls back from the chosen accent to `us`, then `uk`.

### What a miss changes

| Game | A miss is | Writes |
| --- | --- | --- |
| Spell, Sprint | a wrong spelling | `vocab = unknown` and `star = true` |
| Meaning | a wrong option | `vocab = unknown` |
| Match | a wrong pair | `vocab = unknown` for both words |
| Blast, Blocks | the first wrong answer to a question | `vocab = unknown` |

A correct answer writes nothing. No game marks a word `known` or removes a star.

### Listen & type, Hear the meaning, Sprint

- Spelling ignores case, accents, curly quotes, dash variants and extra spaces.
- A meaning hint is free. A correct answer is only labelled "Correct with a hint".
- A correct answer moves on after 1.1 s. A wrong one waits for the learner, except in Sprint (2.4 s). "Stay on this word" stops the auto-move.
- The card keeps one size before and after an answer. The left box shows the question, then the word, its meaning, a Correct / Almost label (and the spelling correction after a spelling miss). The right side ends in one slot: Check answer or Next word. On a phone that slot sticks to the bottom of the screen. The auto-move is a bar that fills the Next word button, with "Stay on this word" under it. A long word or meaning can still grow the box a little.
- Keys: `Alt+R` or `Space` replay, `Enter` check or continue, `1`-`4` choose a meaning.
- Sprint: the 60 s clock starts when the first recording plays. It keeps running during feedback, loading audio and "Stay on this word". Answers after the deadline are ignored. It also ends when the words run out.
- "Practice missed words" builds the next round from the missed words only.

### Match

- `makeMatchBoard` picks up to 6 words with no repeated word or meaning, as 12 shuffled cards.
- Tapping a second card of the same side moves the selection. Tapping the selected card clears it. Neither is a mistake.
- English cards speak when tapped. The timer starts on the first tap and stops at the last pair. The result shows time, pairs and mismatches.

### Word blast

- The prompt is the English word (shown and spoken). The targets are meanings. Keys `1`-`4` also fire.
- A hit scores `10 + min(combo, 5) * 5`, where combo counts hits before this one. So 10 to 35.
- A miss resets the combo and disables that bubble. The same question stays until it is hit. No points are lost.
- "Level" is `1 + floor(index / 5)`. It is a label only.
- Bubble motion ([blastMotion.js](../../web/features/game/rules/blastMotion.js)): bubbles bounce off walls and each other. They stop during a shot and while the tab is hidden. A hovered or keyboard-focused bubble freezes. With `prefers-reduced-motion` they do not move. One frame step is capped at 0.035 s.

### Word blocks

- Board 8×8 (`BOARD_SIZE`), 12 shapes (`BLOCK_SHAPES`), a tray of 3. Blocks do not rotate. A new tray comes when all 3 are used, drawn from shapes that fit if any do.
- A full row or column clears. Score per placement: `cells*10 + lines*100 + max(0, lines-1)*50`.
- Each placement that clears opens one meaning question (after 420 ms), whatever the number of lines. It cannot be dismissed with `Escape` and has no exit button: answer it (a wrong answer shows the meaning and costs nothing), and "Keep building" fills for 0.7 s and returns to the board.
- A question gets one try. A wrong answer shows the correct meaning for 1.8 s and locks two empty cells (grey, never a cell that would complete a line); a full line clears them like any block. A right answer adds no score, only "Words unlocked".
- The game ends when no tray block fits ([blockRules.js](../../web/features/game/rules/blockRules.js), `hasMove`).
- Best score is kept in localStorage under `toeic900:blocks:best`. It is per device and not synced.
- On a wide screen the board and the tray share one width that grows with the window height, from 400 to 560 px, so the tray stays on screen. On a phone it fills the width.
- Input: drag (on touch the block is lifted 1.6 cells above the finger), tap block then square, or arrow keys on the board.

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Only clean words with recordings | "Labels containing alternatives, grammar notation or verb tables aren't a single unambiguous listening prompt" (comment in `practice.js`) | Some words never appear in games | Clean the labels; browser speech |
| No two equal meanings as options or pairs | "Don't show two identical meanings as different answers" (comment in `makeRound`) | Sometimes fewer options or pairs | Accept either answer |
| A spelling miss also stars the word | Star means "know the meaning but keep forgetting the spelling", kept apart from known/unknown (comment in `progressActions.js`) | Stars grow without the learner asking | Only mark unknown |
| Rules in plain modules under `rules/` | "independent of React, input devices and vocabulary quizzes" (comment in `blockRules.js`) | UI keeps its own state machine | Rules inside components |
| Bubbles move by direct style writes | "React never needs to render on animation frames" (comment in `blastMotion.js`) | Imperative refs in `useBlastMotion` | Animate through state |
| Reuse one audio element | Mobile Safari unlocks audio per element (comment in `ListenButton.js`) | Two audio helpers exist: `ListenButton` and [useGameAudio](../../web/features/game/useGameAudio.js) | A new `Audio` per word |
| Load each game on demand | "instead of downloading every game upfront" (comment in `GameScreen.js`) | A skeleton on first open | One bundle |
| Correct answers never clear "To review" | Not recorded | The review list only shrinks from other screens | Mark known after a correct answer |
| Scores are not synced; only Blocks keeps a best | Not recorded | Sprint has no record to beat | A progress bucket |

## Limits and known gaps

- Modes `gaps` and `phrases` are not in `MODES`. Their code (`makeMask`, `fillMask`, the phrase filter, UI branches) is still there and still tested, but no screen reaches it.
- Looks like: "Practice missed words" in Hear the meaning can show too few options. `restart(missed)` passes only the missed words to `makeRound`, so one missed word gives one option.
- Looks like: the 60-second sprint card says "Beat your own score", but no sprint score is stored.
- Looks like: the result screen prints "These words are saved to your review list." twice (`PracticeResult.js`).
- Spell, Meaning and Sprint cannot continue past a recording that fails to play: submit needs `heard` and there is no skip.
- Leaving a game drops the round. Nothing resumes.
- A card can be enabled with 2 eligible words that share a meaning; Match then has one pair.

## Where to change what

| To change | Files | Check to run |
| --- | --- | --- |
| Word eligibility, round size, spelling grading, match board | `web/features/game/rules/practice.js` | `npm run test:practice` (needs private Day 10 data) |
| Block shapes, scoring, game over | `rules/blockRules.js`, `blocks/BlockPuzzleGame.js`, `blocks/BlockQuiz.js` | `npm run test:blocks` |
| Bubble motion | `rules/blastMotion.js`, `blast/useBlastMotion.js` | `npm run test:blast-motion` |
| Blast score and combo | `blast/WordBlast.js` | `npm test`, `npm run build` |
| Card list, filters, what a miss writes | `GameScreen.js` | `npm test`, `npm run build` |
| Timers, auto-move, results | `practice/PracticeSession.js`, `practice/PracticeResult.js` | `npm test`, `npm run build` |
| Progress fields a miss writes | [data model](../data-model.md), `web/features/progress/progressActions.js` | `npm run test:merge`, `npm run test:progress-shape` |

Short paths above are under `web/features/game/`.
