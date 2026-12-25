# UI kit

Read this before adding or changing UI. Live examples are at `http://localhost:3000/kit` (not available in production builds). One page per component: preview, code, props. When you add a component, add an entry to the file of its layer in `web/features/kit/entries/` (`atoms.js`, `molecules.js`, `organisms.js`, `templates.js`; `practice.js` when `molecules.js` is full); `registry.js` only joins them and lists the groups.

## Rules

1. Look in the table below first. If a variant is missing, add a prop to that component instead of copying it.
2. Colors, spacing and radii come from `web/styles/tokens.css` (`var(--brand)`, `var(--space-4)`…). No color codes in JS.
3. Text buttons use `Button`, never a hand-written `className="btn …"`. Each screen has only one `variant="primary"`.
4. Choosing one of many uses `Select`, not a plain `<select>`.
5. Sizes: controls are `md` (40px, default) or `sm` (32px) through the `size` prop of `Button`, `IconButton` (default `sm`) and `Select`. On a phone they keep a 44px tap target. Variant `ghost` is a borderless muted button; `quiet` keeps its surface. Buttons, selects, answer options and question chips keep the 3D block look (2px border, solid bottom edge of 3px for md, 2px for sm), set in `web/styles/block.css`; ghost buttons stay flat.
6. A screen that loads data needs all of: a skeleton as tall as the real content, an empty state that says the next step, an error with a retry button. Load with `useResource` (`web/adapters/hooks/`; a paged list loads one page per request, see `useVocabularyBook`) and show the error with `ErrorScreen` (whole screen) or `InlineError` (one part), using `errorKind(error)`. Never write your own `alive` / `loading` / `error` state for a request.
7. Deleting offers undo (`.undo-bar`), not a confirm dialog.
8. Text for learners is plain English written in the component; there is no `t()` or message catalogue.
9. `web/shared/ui` is presentation only: it loads no data and knows nothing about TOEIC.
10. Check at 390px and 1280px widths.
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

## What you need → what to use

| Need | Use | Folder |
| --- | --- | --- |
| Button, button-style link (`size` md/sm, `variant` ghost) | `Button`, `ButtonGroup` | `web/shared/ui/atoms` |
| Icon-only button (`size` sm/md), star | `IconButton`, `StarToggle`, `Icon` | `web/shared/ui/atoms` |
| Icon rail shown on wide screens while the drawer is closed | `NavRail` | `web/features/navigation` |
| Previous · "Q101 · n / N" · next stepper in one block | `Pager` | `web/shared/ui/atoms` |
| Input | `Input`, `Textarea`, `Select`, `Switch` | `web/shared/ui/atoms` |
| Status | `Badge`, `Progress`; `CountBadge` for done/total | `atoms`, `molecules` |
| Container, message | `Card`, `Section`, `Callout`, `Notice` | `web/shared/ui/atoms` |
| A failure: whole screen or one part | `ErrorScreen` (with `errorKind()`), `InlineError` | `templates`, `molecules` |
| Loading. A screen has its own skeleton with the real screen's classes (`LessonListSkeleton`, `ExamCatalogSkeleton`, `FlashcardsSkeleton`, `QuestionSkeleton`, `GameSkeleton`, `VocabTableSkeleton`); fixed headings are shown for real | `Skeleton`, `LoadingBlock`, `NavCardSkeleton` | `atoms`, `molecules` |
| Empty state, undo, one settings row | `.empty-state`, `.undo-bar`, `.setting-row` | `web/styles/` |
| Page header, list, step numbers, pagination | `PageHeader`, `NavCard`, `StepList`, `Pagination` | `web/shared/ui/molecules` |
| Back to the parent screen (every screen below level 1; pass `crumbs` to `PageHeader`, Day trails via `dayCrumbs`) | `Breadcrumbs` | `web/shared/ui/molecules` |
| Answer choice A–D (a picked one fills its whole cell; `selectedLook="outlined"` for a border only), 2–4 view switch, question jump bar with map | `AnswerOption`, `SegmentedControl`, `QuestionNav` | `web/shared/ui/molecules` |
| Audio | `Speak` (one word), `AudioPlayer` (listening) | `web/shared/ui/molecules` |
| The mascot with a mood, with or without a speech bubble (one small button under the bubble with `action`; the angry chicken itself is `ChickenReaction` in `web/features/chicken`, set up in Settings → General) | `ChickFace`, `ChickBubble` | `web/shared/ui/molecules` |
| A picture of the chicken with its written line for the screen (errors, empty lists; page headers through `chick` on `PageHeader`). New picture: add the webp to `web/public/brand/chick-scenes/` (240 px tall, transparent, under 30 KB) and a `pose` to `ChickScene`; new line: `packages/shared/angryChicken/lines/screens.js` A prompt such as "sign in to…" is said by the chicken too; keep the English sentence beside it as `<p className="chick-line-plain">`, which shows only when the chicken is Off (and to screen readers). | `ChickSays` | `web/shared/ui/molecules` |
| Overlay. `perch` on `Modal` stands the chicken on the top edge | `Modal`, `Drawer` | `web/shared/ui/organisms` |
| Work screen layout (fixed header and footer, two columns that scroll separately) | `ScreenLayout`, `SplitPane` | `web/shared/ui/templates` |
| Decoration, not for function | `ChickScene` (the chicken doing something, one `pose` per kind of card), `RoadArt`, `ChickArt`, `ScreenCover`, `LottiePiece`, `MidAutumnScene`, `WomenDayScene`, `HaGiangScene`, `ChristmasScene`, `TetScene` | `web/shared/ui` |

`npm run test:ui-kit` blocks: a new component missing from the kit or this file, a plain `<select>`, color codes in JS, hand-made buttons.
