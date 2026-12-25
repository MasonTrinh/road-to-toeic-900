// What the document of the landing page needs in every design.
import { PALETTES, PALETTE_COOKIE } from '@/features/appearance/palettes';

const TITLE = 'Road to TOEIC 900: practise listening, reading and words';
const DESCRIPTION =
  'Try TOEIC practice on this page: look up a word, then meet it again in flashcards, a game, a recording and a short test. Runs in your browser, no account needed to start.';

export const LANDING_METADATA = {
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

// The page is static, so the server cannot read the palette cookie: this runs before the first paint instead.
const PALETTE_IDS = JSON.stringify(PALETTES.map((palette) => palette.id));
export const PAINT_PALETTE = `(function () {
  var saved = document.cookie.match(/(?:^|; )${PALETTE_COOKIE}=([a-z]+)/);
  if (saved && ${PALETTE_IDS}.indexOf(saved[1]) > -1) document.documentElement.dataset.palette = saved[1];
})()`;
