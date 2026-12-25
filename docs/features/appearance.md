# Appearance

The learner picks the design and the colour palette, and the app remembers both. The app is in English only: there is no
language setting and no translation layer ([decision 0012](../decisions/0012-english-only-ui.md)).
This covers the four designs, the palettes, the Settings dialog and the design tokens.

## What the learner sees

- A gear button in the top bar of the app opens one dialog ([SettingsDialog.js](../../web/features/settings/SettingsDialog.js)). It has no route of its own.
  The title, the close button and the tabs stay in view; only the list below them scrolls, and changing tab starts it at the top.
- **General** tab, six rows: Auto replay and Auto next question (see [listening](listening.md)), Angry chicken and Chicken voice (see [angry chicken](angry-chicken.md)), Translate on any website (opens `/guides/extension`), About this website (opens the [landing page](landing.md)).
- **Appearance** tab: the design (Whiteboard, the default, Classic, Neobrutalism or Playful Pop), then the chicken painting with the chosen colour ([PainterChick](../../web/features/settings/tabs/PainterChick.js)) and one paint bucket per palette. Five palettes: Leaf green, Ocean blue, Soft violet (default), Warm rose, Golden amber.
- Light or dark follows the operating system. There is no switch for it.
- All text is English, written directly in the components.

## How it works

Example: a signed-in learner opens Settings and picks Ocean blue.

1. [AppearanceTab.js](../../web/features/settings/tabs/AppearanceTab.js) calls `applyPalette('blue')` ([palettes.js](../../web/features/appearance/palettes.js)): it sets `<html data-palette>` and the cookie `toeic900-palette`. CSS in [appearance.css](../../web/styles/appearance.css) then swaps the colour ramps. It also calls `savePreference({ palette: 'blue' })`.
2. `savePreference` in [CustomerProvider.js](../../web/features/customer/CustomerProvider.js) calls `saveCustomer` ([customer.js](../../web/adapters/resources/customer.js)): `PATCH /app/v1/customers/{uid}`.
3. The API validates the body ([customerSchema.js](../../server/src/schemas/customerSchema.js)), then the service [updateLearnerPreferences.js](../../server/src/services/customer/updateLearnerPreferences.js) and the [repository](../../server/src/repositories/customerRepository.js) merge it into `customer/{uid}`.
4. Next visit, [SiteDocument.js](../../web/features/navigation/SiteDocument.js) reads the palette cookie on the server, so the first paint already has the right colours.
5. On another device, `CustomerProvider` reads `GET /app/v1/customers/{uid}` after sign-in. [cloudPreferences.js](../../web/features/customer/cloudPreferences.js) decides what to apply and what to send up.

## The designs

| Design | Id | Look | Font |
| --- | --- | --- | --- |
| Whiteboard (default) | `whiteboard` | white, boxes drawn by a shaky pen, pale markers, sketched chicken | Source Sans 3, handwriting in Shantell Sans |
| Classic | `classic` | the original one: side drawer, 3D blocks, site events | the system font |
| Neobrutalism | `neo` | square boxes, thick lines, solid shadows | Dela Gothic One |
| Playful Pop | `pop` | big round tiles in flat colours, no lines, no shadows | Paytone One |

Why it is built this way: [decision 0020](../decisions/0020-two-designs-side-by-side.md). Example: a learner on
`/vocabulary` with a half-typed search picks Playful Pop.

1. [DesignChoice](../../web/features/settings/tabs/DesignChoice.js) first downloads what only that design needs
   ([loadDesign](../../web/features/appearance/loadDesign.js)): menu, styles, lesson screens, heading font. If the menu or
   the screens do not arrive, it says so and nothing changes. A missing font does not stop the switch.
2. It saves the cookie `toeic900-design` ([designs.js](../../web/features/appearance/designs.js)) and calls `router.refresh()`.
   A signed-in learner's choice also goes to the account, field `design` of `customer/{uid}`, like the palette.
3. [SiteDocument](../../web/features/navigation/SiteDocument.js) draws `<html data-design="pop">`, drops the site event and
   passes the design to [DesignProvider](../../web/features/appearance/DesignProvider.js).
4. [AppShell](../../web/features/navigation/AppShell.js) swaps the drawer, the rail and the top bar for
   [PopMenu](../../web/features/navigation/PopMenu.js). The page keeps its place in the tree, so the typed search stays.
   The Settings dialog closes, because its button moved; the focus goes to the new one.

A visitor who has picked none gets `DEFAULT_DESIGN`, Whiteboard ([decision 0021](../decisions/0021-whiteboard-is-the-default-design.md)). The default is
not saved as a choice, neither in the cookie nor in the account.

**Markup is shared, looks are not.** Neobrutalism and Playful Pop draw the same tile components:
[TileMenu](../../web/features/navigation/TileMenu.js), [TileLessonList](../../web/features/lesson/components/TileLessonList.js)
and [TileDayOverview](../../web/features/lesson/components/TileDayOverview.js). Whiteboard
shares the menu and has its own [BoardLessonList](../../web/features/lesson/components/BoardLessonList.js), all Phases as one path, and
[BoardDayOverview](../../web/features/lesson/components/BoardDayOverview.js), a mind map. The stylesheets:

| File | Holds |
| --- | --- |
| [neo.css](../../web/styles/neo.css), [pop.css](../../web/styles/pop.css) | font, token values, shared controls, menu, lesson list, page of a lesson |
| [neo-screens.css](../../web/styles/neo-screens.css), [pop-screens.css](../../web/styles/pop-screens.css) | the screens all designs share: questions, words, theory, games, exam, room, errors, guide, chat |
| [whiteboard.css](../../web/styles/whiteboard.css) | fonts, token values, drawn frames, shared controls, menu, chat |
| [whiteboard-lessons.css](../../web/styles/whiteboard-lessons.css), [whiteboard-work.css](../../web/styles/whiteboard-work.css), [whiteboard-rooms.css](../../web/styles/whiteboard-rooms.css) | lesson list and page; questions, words, theory, games; practice, exam, room, guide, dialogs |

- [NeoMenu](../../web/features/navigation/NeoMenu.js) `PopMenu` and `WhiteboardMenu` are `TileMenu` plus the import of their styles, so the
  styles download only with their design. The first HTML already links them: no flash.
- After a switch the styles of several designs can be on the page. Scope every rule with `[data-design='…']`.
- `useDesign()` gives the id, for a screen with a layout of its own: `AppShell`,
  [HomeScreen](../../web/features/lesson/HomeScreen.js), [DayOverviewScreen](../../web/features/lesson/DayOverviewScreen.js)
  and the tile components. All layouts of a screen draw the same data. A difference in looks goes into the stylesheet.
- The classic design has no attribute. A rule for it is an ordinary rule.
- Whiteboard boxes get their frame from `border-image:var(--wb-frame)` on a 1px border; the frame pictures are tokens, one per
  colour, light and dark. Handwriting (`--wb-hand`) is only for numbers, marked words and the chicken.
- Whiteboard shows every chicken picture as a marker sketch: components ask [useDrawnPicture](../../web/shared/lib/pictureStyle.js).
  A new or changed picture needs `node scripts/draw-sketch-pictures.mjs` and a line in [sketchPictures.js](../../web/shared/lib/sketchPictures.js).
- In Playful Pop the page takes the colour of the work (`body:has(…)` in `pop.css`): flashcards yellow, reading and
  exercises orange, listening the palette colour, games blue, a running exam pink. Text straight on the page uses `--page-ink`.
- Main links: [mainLinks.js](../../web/features/navigation/mainLinks.js), drawn by [TileLinks](../../web/features/navigation/TileLinks.js), also on the landing page. On a phone they are a bar at the bottom, hidden on work
  screens, which have a bar of their own there. The logo links to `/`.
- The chat button is the shared one; the stylesheet lays it over the room `TileMenu` keeps. With the chicken Off the room goes too.
- The palette sets one colour of each: `--neo-main` (the main block), `--pop-cap` and `--wb-accent`.
- Fonts are self-hosted, SIL OFL; headings only, except in Whiteboard. Each licence is beside its font: `web/public/fonts/OFL-*.txt`.
- **The landing page `/`** is static, one page per design with its own root layout and the canonical address `/`.
  `rewrites().beforeFiles` in [next.config.mjs](../../web/next.config.mjs) reads the design cookie and picks the page
  (`/home-neo`, `/home-pop`, the classic page for `classic`, else `/home-whiteboard`), so there is no flash. See [landing page](landing.md).
- No new design on `/kit`, `/dev`, `/preview` and in the Chrome extension: they are always classic.

### How to add a design

1. Add it to `DESIGNS` in `designs.js`: id, label, address bar colours, fonts.
2. Put the font in `web/public/fonts/` with its licence. It needs Vietnamese letters.
3. Write `web/styles/<id>.css` and `<id>-screens.css`, every rule scoped to `[data-design='<id>']`. Start from the tokens, light
   and dark, and one main colour per palette.
4. Add a menu file like `PopMenu.js` and register it in `MENU_FILES` (`loadDesign.js`) and `TILE_MENUS` (`AppShell.js`).
5. Add its words to `WORDS` in `TileLessonList.js`, and its small picture (`.design-picture.is-<id>`) to `appearance.css`.
6. Allow the id where the account's `design` is checked ([customerRules.js](../../server/src/rules/customerRules.js),
   [firestore.rules](../../firestore.rules)), and add its landing page: `web/app/(landing-<id>)/home-<id>/` and the id in the rewrite list.
7. Run `npm test` and `npm run build`. Look at every screen at 390px and 1280px, light and dark, and switch between all designs without
   reloading: that shows a rule that leaks.

## Rules

Palettes and tokens

- Unknown or missing palette means `violet` (`paletteOf`). Green is the base in `tokens.css`, so it has no override block.
- A palette changes `--brand-*` and some `--slate-*` steps. Brand surface, border, focus ring and `--control-edge` are mixed from `--brand`.
- A site event (classic design only) keeps the learner's brand colour and changes backgrounds, surfaces and scenery ([site-events](site-events.md)).
- [tokens.css](../../web/styles/tokens.css) has two tiers: raw values, then meaningful aliases (`--bg`, `--text`, `--brand`). Its comment says components use only the second.
- Dark values apply under `prefers-color-scheme: dark`. A `[data-theme]` attribute would override it, but no code sets one.
- [test:ui-kit](../../scripts/test-ui-kit.mjs) rejects hex colour strings in `web/features` and `web/app` JS, with a short allow list that includes `palettes.js`.

Saving

- Guests keep the choice on the device only. Signed-in learners also write to the cloud.
- After sign-in the cloud value wins. A value the cloud doc lacks is sent up once from this device.
- A design from the account is downloaded first, then the page is drawn again. A design picked on the device meanwhile is kept, and without a connection the page keeps its own ([CustomerProvider.js](../../web/features/customer/CustomerProvider.js)).
- The API accepts only the listed palette and design ids (`PALETTES` and `DESIGNS` in [customerRules.js](../../server/src/rules/customerRules.js)). A failed save is only logged.
- `PATCH /app/v1/customers/{uid}` refuses any field it does not list, so a request that still sends `locale` gets 400.
- Preferences in `customer/{uid}` are publicly readable ([data model](../data-model.md)). Old documents may still hold a `locale` field; nothing reads it.

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Cookie for the palette | The server renders the saved choice (comments in `palettes.js`) | These layouts read cookies on the server; the palette is stored twice | localStorage only |
| No cloud doc for guests | Each anonymous uid is per browser, so the doc would be junk (comment in `CustomerProvider.js`) | A guest's choices stay on one device | Write for anonymous users |
| Cloud wins over the device | So preferences follow the learner to another machine (same file) | Can override a fresh local choice (see below) | Newest write wins |
| Events keep the palette colour | Not recorded (commit `1ef26f4` states the behaviour only) | Each scene needs its own colours | Events set the brand colour |
| One Settings dialog | It replaces two top-bar controls (comment in `SettingsDialog.js`) | Settings are one tab deeper | Separate buttons |

## Limits and known gaps

- The palette and design ids are written in several places (web, `customerRules.js`, [firestore.rules](../../firestore.rules)). `packages/shared/customer.js` does not hold them.
- The Appearance tab says changes are saved on this device. For a signed-in learner they are also saved to the account.
- Looks like: a palette picked right after page load can be undone by a late cloud doc. `preferencesFromCloud` guards only the Phase (`phaseTouched`). The device would show the old value while the cloud gets the new one.

## Where to change what

| To change X | Files | Check to run |
| --- | --- | --- |
| Add or edit UI text | the component (plain English, no translation step) | `npm run build` |
| Change the look of a new design | `web/styles/whiteboard*.css`, `neo*.css` or `pop*.css`; the colours are in the first block of `whiteboard.css`, `neo.css` and `pop.css`, light and dark | view `/lessons` and the screen in all designs at 390px and 1280px |
| Change the menu, lesson list or lesson page of the new designs | `TileMenu.js`, `TileLessonList.js`, `TileDayOverview.js` | view both new designs at 390px and 1280px |
| Add a design | [the steps above](#how-to-add-a-design) | `npm test`, `npm run build` |
| Add a palette | `palettes.js`, `web/styles/appearance.css`, `--neo-main` in `neo.css`, `--pop-cap` in `pop.css`, `--wb-accent` in `whiteboard.css`, `customerRules.js`, `firestore.rules` | `npm test`, view `/kit` |
| Change a colour, spacing or radius | `web/styles/tokens.css` (both dark blocks); palette ramps in `appearance.css` | `npm run test:ui-kit`, view `/kit` in light and dark |
| Change the Settings dialog | `web/features/settings/`, styles in `appearance.css` and `components.css` | `npm test`, check at 390px and 1280px |
| Change how preferences sync | `CustomerProvider.js`, `cloudPreferences.js`, `customerSchema.js` | `npm run test:cloud-preferences`, `npm run test:server` |
| English labels for old lesson metadata | [englishLabels.js](../../web/shared/lib/text/englishLabels.js) | `npm run test:ui-language` (needs private content) |
