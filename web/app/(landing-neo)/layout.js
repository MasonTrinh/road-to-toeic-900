import '@/app/globals.css';
import '@/styles/landing.css';
import '@/styles/landing-previews.css';
import '@/styles/neo.css';
import '@/styles/neo-screens.css';
import '@/styles/tile-landing.css';
import '@/styles/neo-landing.css';
import { NEO, designOf } from '@/features/appearance/designs';
import { TileLandingDocument } from '@/features/landing/TileLandingDocument';
import { LANDING_METADATA } from '@/features/landing/rules/landingDocument';

export const metadata = LANDING_METADATA;

const { barColor } = designOf(NEO);
export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: barColor.light },
    { media: '(prefers-color-scheme: dark)', color: barColor.dark },
  ],
};

/**
 * The document of the landing page in this design; `/` leads here with the design cookie (next.config.mjs).
 * @param {{children: any}} props - The page.
 * @returns {JSX.Element} The document.
 */
export default function NeoLandingLayout({ children }) {
  return <TileLandingDocument design={NEO}>{children}</TileLandingDocument>;
}
