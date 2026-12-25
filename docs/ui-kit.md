# UI kit

Read this before adding or changing UI. Live examples are at `http://localhost:3000/kit` (not available in production builds). One page per component: preview, code, props. When you add a component, add an entry to the file of its layer in `web/features/kit/entries/` (`atoms.js`, `molecules.js`, `organisms.js`, `templates.js`; `practice.js` when `molecules.js` is full); `registry.js` only joins them and lists the groups.

## Rules

1. Look in the table below first. If a variant is missing, add a prop to that component instead of copying it.
2. Colors, spacing, radii and solid shadows come from `web/styles/tokens.css` (`var(--brand)`, `var(--space-4)`, `var(--radius-md)`,
   `box-shadow: var(--drop-4) var(--border)`…): the other designs change them there. No color codes in JS.
3. Text buttons use `Button`, never a hand-written `className="btn …"`. Each screen has only one `variant="primary"`.
4. Choosing one of many uses `Select`, not a plain `<select>`.
5. Sizes: controls are `md` (40px, default) or `sm` (32px) through the `size` prop of `Button`, `IconButton` (default `sm`) and `Select`. On a phone they keep a 44px tap target. Variant `ghost` is a borderless muted button; `quiet` keeps its surface. Buttons, selects, answer options and question chips keep the 3D block look (2px border, solid bottom edge of 3px for md, 2px for sm), set in `web/styles/block.css`; ghost buttons stay flat.
6. A screen that loads data needs all of: a skeleton as tall as the real content, an empty state that says the next step, an error with a retry button. Load with `useResource` (`web/adapters/hooks/`; a paged list loads one page per request, see `useVocabularyBook`) and show the error with `ErrorScreen` (whole screen) or `InlineError` (one part), using `errorKind(error)`. Never write your own `alive` / `loading` / `error` state for a request.
7. Deleting offers undo (`.undo-bar`), not a confirm dialog.
8. Text for learners is plain English written in the component; there is no `t()` or message catalogue.
9. `web/shared/ui` is presentation only: it loads no data and knows nothing about TOEIC.
10. Check at 390px and 1280px widths, in all three designs ([appearance](features/appearance.md#the-designs)): Settings → Appearance switches. `/kit` shows the classic one only.
    A rule for one design goes into its own stylesheet, scoped with `[data-design='…']`.
11. Entrance, exit and slide motion lives in `web/styles/motion.css` (cards in `.lesson-grid` / `.activity-grid` rise in by themselves).
    A highlight that slides between tabs uses `useSlidingHighlight`, content that slides in on change uses `useSlideIn`.
    Changing screens is handled by `ScreenTransition` in the app shell: do not add a page entrance of your own. How much a change shows depends on its
    level, set in one table, `LEVEL_OF_SCREEN_CHANGE` in `web/features/navigation/screenChangeLevel.js`:
    - `chick` (the brand colour and the running chick, `web/styles/chick.css`): entering a listening or reading set, whose layout is
      completely different from the card pages. It holds a ready screen for about 1.3 s, so keep it for such a change;
    - `fade` (210 ms, no waiting): every other link, the next set included;
    - `none`: the browser's Back and Forward.

    "Reduce motion" shows neither. The new screen still needs its skeleton, which shows at once, or as soon as the chick's cover lifts. The landing page has
    its own chick cover for the way into the lessons; it adds no waiting, because it only shows while the browser loads the next page.
    Never animate `transform` on a wrapper that holds a `position: fixed` bar.

## Character illustration

The look of the app is character illustration: one character, the chicken in the purple graduation cap, acts out what a screen is about. It takes the
place of icons, abstract shapes and stock pictures. It is what people remember the app by, so it must stay worth looking at.

**When to draw it**

1. The chicken *does* the thing: it wears headphones for listening, reads a letter for reading, paints for colours. A chicken that only stands there
   explains nothing: leave it out.
2. One star per screen. One large chicken, at the place the learner should look first (the next lesson, the page header, the empty list). In a list, only
   the item to do next has it; the others show a number or their title, as in the lesson list.
3. Never the same picture twice on one screen. Cards of the same kind (sets of one Part) do not each get a chicken: the header has it for all of them.
   Cards of different kinds (the activities of a lesson, the games) may each have one, because the pose tells them apart; then the header has none.
4. The logo and the chat button already show the chicken on every page. Count them before adding another.
5. None where the learner works: a question, a flashcard, a running test, a timed game, a form, a table, Settings → General. There only a reaction to an
   answer may appear ([angry chicken](features/angry-chicken.md)).
6. Under about 40 px it cannot be read as a character: use an `Icon` or no picture.

**What it says**

7. At most one bubble per screen, one short line in Vietnamese in the chicken's voice. It may carry a prompt ("sign in to…") instead of a notice box; it
   never carries an error's details, an instruction needed to finish the task, or a button's label.
8. The screen must work without it: with the chicken Off the pictures stay silent, and the picture is decoration for screen readers.

**How it is composed**

9. It touches something: it stands on an edge (`perch` on `Modal`), pushes the number, holds the cup. Two objects side by side that ignore each other look
   pasted in.
10. One format per list: same picture size, same place, same background. Colour may change from card to card, the layout may not.
11. The logo is fixed: never redraw it or change its pose.

**How it is drawn**

12. Always the same character: round golden-yellow body, big cream belly, small red comb *under* the front of the cap, purple cap tilted right with a gold
    tassel, short orange beak, pink cheeks, stubby wings used as hands. Even dark-brown outline, flat cel shading, at most one or two large props. No
    text, scenery, ground shadow or frame; transparent background.
13. It is an original character: do not imitate a known mascot or brand.
14. The mood fits the moment: cheeky by default, kind at a distress message, never mocking on an error that is the app's fault.
15. Check it at the size it is shown, at 390 px and 1280 px, in a light and a dark theme, before keeping it.

## What you need → what to use

| Need | Use | Folder |
| --- | --- | --- |
| Button, button-style link (`size` md/sm, `variant` ghost) | `Button`, `ButtonGroup` | `web/shared/ui/atoms` |
| Icon-only button (`size` sm/md), star | `IconButton`, `StarToggle`, `Icon` | `web/shared/ui/atoms` |
| Icon rail shown on wide screens while the drawer is closed | `NavRail` | `web/features/navigation` |
| Menu of Neobrutalism and Playful Pop (top bar; links at the bottom of a phone) | `TileMenu`, through `NeoMenu` and `PopMenu`, which add the styles | `web/features/navigation` |
| Previous · "Q101 · n / N" · next stepper in one block | `Pager` | `web/shared/ui/atoms` |
| Input | `Input`, `Textarea`, `Select`, `Switch` | `web/shared/ui/atoms` |
| Status | `Badge`, `Progress`; `CountBadge` for done/total | `atoms`, `molecules` |
| Container, message | `Card`, `Section`, `Callout`, `Notice` | `web/shared/ui/atoms` |
| A failure: whole screen or one part | `ErrorScreen` (with `errorKind()`), `InlineError` | `templates`, `molecules` |
| Loading. A screen has its own skeleton with the real screen's classes (`LessonListSkeleton`, `ExamPickerSkeleton`, `FlashcardsSkeleton`, `QuestionSkeleton`, `GameSkeleton`, `VocabTableSkeleton`); fixed headings are shown for real | `Skeleton`, `LoadingBlock`, `NavCardSkeleton` | `atoms`, `molecules` |
| Empty state, undo, one settings row | `.empty-state`, `.undo-bar`, `.setting-row` | `web/styles/` |
| Page header, list, step numbers, pagination | `PageHeader`, `NavCard`, `StepList`, `Pagination` | `web/shared/ui/molecules` |
| Back to the parent screen (every screen below level 1; pass `crumbs` to `PageHeader`, Day trails via `dayCrumbs`) | `Breadcrumbs` | `web/shared/ui/molecules` |
| Answer choice A–D (a picked one fills its whole cell; `selectedLook="outlined"` for a border only), 2–4 view switch, question jump bar with map | `AnswerOption`, `SegmentedControl`, `QuestionNav` | `web/shared/ui/molecules` |
| Audio | `Speak` (one word), `AudioPlayer` (listening) | `web/shared/ui/molecules` |
| The mascot with a mood, with or without a speech bubble (one small button under the bubble with `action`; the angry chicken itself is `ChickenReaction` in `web/features/chicken`, set up in Settings → General) | `ChickFace`, `ChickBubble` | `web/shared/ui/molecules` |
| A picture of the chicken with its written line for the screen (errors, empty lists; page headers through `chick` on `PageHeader`). New picture: add the webp to `web/public/brand/chick-scenes/` (240 px tall, transparent, under 30 KB), a `pose` to `ChickScene` and the pose to `web/features/navigation/scenesAhead.js`, so that it is downloaded before its screen opens; new line: `packages/shared/angryChicken/lines/screens.js` A prompt such as "sign in to…" is said by the chicken too; keep the English sentence beside it as `<p className="chick-line-plain">`, which shows only when the chicken is Off (and to screen readers). | `ChickSays` | `web/shared/ui/molecules` |
| Overlay. `perch` on `Modal` stands the chicken on the top edge | `Modal`, `Drawer` | `web/shared/ui/organisms` |
| Work screen layout (fixed header and footer, two columns that scroll separately) | `ScreenLayout`, `SplitPane` | `web/shared/ui/templates` |
| Decoration, not for function | `ChickScene` (the chicken doing something, one `pose` per kind of card), `RoadArt`, `ChickArt`, `ScreenCover`, `LottiePiece`, `MidAutumnScene`, `WomenDayScene`, `HaGiangScene`, `ChristmasScene`, `TetScene` | `web/shared/ui` |

`npm run test:ui-kit` blocks: a new component missing from the kit or this file, a plain `<select>`, color codes in JS, hand-made buttons.
