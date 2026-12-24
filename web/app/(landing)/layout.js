import '@/app/globals.css';
import '@/styles/landing.css';
import '@/styles/landing-previews.css';
import '@/styles/landing-motion.css';
import { PALETTES, PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { themeColorOf } from '@/features/event/events';
import { showChickOncePictureIsReady } from '@/features/landing/rules/chickArrival';

const TITLE = 'Road to TOEIC 900: practise listening, reading and words';
const DESCRIPTION =
  'Try TOEIC practice on this page: look up a word, then meet it again in flashcards, a game, a recording and a short test. Runs in your browser, no account needed to start.';

export const metadata = {
  metadataBase: new URL('https://road-to-toeic-900.meanhoang.io.vn'),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: '/',
    type: 'website',
    images: ['/brand/chicken-icon-512.png'],
  },
};

const themeColor = themeColorOf(null);
export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: themeColor.light },
    { media: '(prefers-color-scheme: dark)', color: themeColor.dark },
  ],
};

// The page is static, so the server cannot read the palette cookie: this runs before the first paint instead.
const PALETTE_IDS = JSON.stringify(PALETTES.map((palette) => palette.id));
const PAINT_PALETTE = `(function () {
  var saved = document.cookie.match(/(?:^|; )${PALETTE_COOKIE}=([a-z]+)/);
  if (saved && ${PALETTE_IDS}.indexOf(saved[1]) > -1) document.documentElement.dataset.palette = saved[1];
})()`;
// The chick does not wait for React either.
const SHOW_CHICK = `(${showChickOncePictureIsReady})()`;

/**
 * The document of the landing page: no sign-in, no data and no navigation menu, so it loads fast.
 * @param {{children: any}} props - The page.
 * @returns {JSX.Element} The document.
 */
export default function LandingLayout({ children }) {
  return (
    <html lang="en" data-palette={paletteOf(null)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PAINT_PALETTE }} />
      </head>
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: SHOW_CHICK }} />
      </body>
    </html>
  );
}
