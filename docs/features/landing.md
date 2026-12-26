# Landing page

The page at the home address, for everyone: samples to try, what every feature does, and a short "about".
The lessons start at `/lessons`.

## What the visitor sees

| Route | Screen |
| --- | --- |
| `/` with the cookie `whiteboard` | [BoardLanding](../../web/features/landing/BoardLanding.js), the Whiteboard page ([route](../../web/app/%28landing-whiteboard%29/home-whiteboard/page.js)): static too |
| [`/`](../../web/app/%28landing%29/page.js) with no design picked, or `classic` | [LandingScreen](../../web/features/landing/LandingScreen.js), a static page with its own [layout](../../web/app/%28landing%29/layout.js): no sign-in, no data, no menu |
| [`/sample-news`](../../web/app/%28landing%29/sample-news/route.js) | The page inside the extension demo, built once from `extension/` and hidden from search engines |
| `/` with the cookie `neo` or `pop` | [TileLanding](../../web/features/landing/TileLanding.js), the page of those two designs: static too, one address per design ([neo](../../web/app/%28landing-neo%29/home-neo/page.js), [pop](../../web/app/%28landing-pop%29/home-pop/page.js)) |

The classic page:

1. An email with tappable words, then four stops that use the saved words again: flashcards, two games, a recording, a short test.
2. The browser extension on a sample news page. It saves one word after another for as long as it is on screen.
3. The palettes, every feature with a looping preview, and "about".

A chick walks along and says what to do, so the page shows little text. The same guidance is in the page for screen readers.

## The Whiteboard page

- It opens with four words on stickers ([WordStickers](../../web/features/landing/components/WordStickers.js)): a press, or Enter, shows the
  Vietnamese meaning; dragging only moves them. Below stands the question to get wrong.
- Then the same demos as everywhere ([useDemoSteps](../../web/features/landing/state/useDemoSteps.js) holds what they share with the tile page).
- Words: [boardLandingTexts.js](../../web/features/landing/rules/boardLandingTexts.js). Looks: [whiteboard-landing.css](../../web/styles/whiteboard-landing.css).

## The page of Neobrutalism and Playful Pop

A visitor whose device has the design Neobrutalism or Playful Pop ([appearance](appearance.md)) sees another page at `/`.

- `rewrites()` in [next.config.mjs](../../web/next.config.mjs) reads the design cookie and picks the static page: no flash, and the classic
  page is not touched. The canonical address of all of them is `/`.
- The page opens with one question to get wrong ([TileDare](../../web/features/landing/components/TileDare.js)): the chicken's
  [large face](../../web/features/landing/components/BigChick.js) and its line answer it. No chick walks along here.
- After it come the same demos with the same shared words, then the extension, the features as plain lists and the palettes.
- The words are in [tileLandingTexts.js](../../web/features/landing/rules/tileLandingTexts.js). They give no counts of lessons or
  words: a static page would keep old ones.
- Layout: [tile-landing.css](../../web/styles/tile-landing.css). Looks: [neo-landing.css](../../web/styles/neo-landing.css) and
  [pop-landing.css](../../web/styles/pop-landing.css).
- Title, description and the palette script are shared by all of them: [landingDocument.js](../../web/features/landing/rules/landingDocument.js).

## How it works

- **Who sees it.** Everyone who opens `/`, learners too: nothing redirects. Learners use `/lessons`, where the logo and the menu
  lead; Settings → General → Take the tour comes back here. Why: [decision 0014](../decisions/0014-landing-page-at-the-home-address.md).
- **The demos** are the lessons' own components with [sample content](../../web/features/landing/rules/sampleContent.js). What the visitor
  does stays in the page ([useSampleLearning](../../web/features/landing/state/useSampleLearning.js)). Two choices do carry over: the palette and the best score of Word blocks.
- **The extension demo** runs the real `extension/content.js`. Only `chrome.runtime` is replaced, by [tour.js](../../web/features/landing/sampleNews/tour.js).
  [useExtensionTour](../../web/features/landing/state/useExtensionTour.js) plays it; a touch stops it, and it goes on 5 seconds later.
- **The feature texts** come from [packages/shared/appGuide](../../packages/shared/appGuide/index.js). It is the one source for this page and for the
  help chat (`guideForAssistant()`).
- **The feature cards** sit three a row (two from 980px down, a swipe row on phones). A card left alone on the last row spans it, laid out sideways
  (the last rules before the breakpoints in [landing.css](../../web/styles/landing.css)).
- **The chick** is `web/public/brand/chick-hello.webp` ([ChickArt](../../web/shared/ui/molecules/ChickArt.js)). It is in the repository, not
  in the media dataset, because Hugging Face forbids caching: every visit downloaded it again, in 0.6 to 10 seconds. Import it, do
  not link `/brand/...`: only an imported file gets an address that browsers keep for a year. (`npm run test:chick-pictures`)
- **The way into the lessons.** Once this page is idle it downloads the three pictures of `/lessons` (62 KB,
  [useScenesAhead](../../web/features/navigation/useScenesAhead.js)).
- **How the chick comes in.** The server's HTML already holds the chick and its first line, standing on the first card by CSS alone.
  [showChickOncePictureIsReady](../../web/features/landing/rules/chickArrival.js) shows both together once the picture can be drawn,
  without waiting for React. The page text never waits for it. The CSS numbers repeat `PERCH` in
  [chickPlaces](../../web/features/landing/rules/chickPlaces.js): change both, or the chick jumps when React takes over.
  [useChickGuide](../../web/features/landing/state/useChickGuide.js) moves it to the element with `data-perch` being read and says its `data-say`.
- **How it flies.** A spring ([chickFlight](../../web/features/landing/rules/chickFlight.js)) pulls it from where it is to the current
  place. Scrolling on in mid-air only changes the target, so a fast scroll never makes it skip.

## Rules

- The slogan is "You can’t do it.", in [slogan.js](../../web/shared/lib/slogan.js): under the title of every design, in the footer and in the lesson menu.
- Sample content is written for this page. Never course material, never invented user numbers, reviews or scores.
- Say "website" or "lessons", not "app": readers took "app" to mean a download. `npm run test:app-guide` rejects the word.
- Each entry has a `chatQuestionVi`: the Vietnamese question the help chat offers as a button. The entry must answer it.
- A new or changed feature: update its entry in `appGuide`, its preview in [previews](../../web/features/landing/previews/scenes.js), and its page here.
  `test:app-guide` fails when a route, a button label, a file or a number in the guide no longer matches the code.
- A preview tells its feature at rest too: the step marked `isTelling` must not be an empty box. The angry chicken's preview says
  real lines of the mildest level only, because anyone can open this page.
- "Reduce motion" stops the previews, the extension tour and the entrances; everything stays usable.

## Known gaps

- Site events (Christmas, Tet…) do not dress this page: it is static.
- The footer no longer says that the website is not endorsed by ETS (the owner's choice).

## Where to change what

| To change | Edit |
| --- | --- |
| Words, sentences, questions | `rules/sampleContent.js`; recordings are in `landing/` of the media dataset |
| Order of the sections, "about" | `LandingScreen.js`, `components/WordRoad.js` |
| Links and profiles in the footer | `components/LandingFooter.js` |
| Looks | `web/styles/landing.css`, `landing-motion.css` (chick, entrances), `landing-previews.css` |
