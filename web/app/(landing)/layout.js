import '@/app/globals.css';
import '@/styles/landing.css';
import '@/styles/landing-previews.css';
import '@/styles/landing-motion.css';
import { paletteOf } from '@/features/appearance/palettes';
import { themeColorOf } from '@/features/event/events';
import { LANDING_METADATA, PAINT_PALETTE } from '@/features/landing/rules/landingDocument';
import { showChickOncePictureIsReady } from '@/features/landing/rules/chickArrival';

export const metadata = LANDING_METADATA;

const themeColor = themeColorOf(null);
export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: themeColor.light },
    { media: '(prefers-color-scheme: dark)', color: themeColor.dark },
  ],
};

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
