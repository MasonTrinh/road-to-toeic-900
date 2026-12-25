import '@/app/globals.css';
import '@/styles/landing.css';
import '@/styles/landing-previews.css';
import '@/styles/whiteboard.css';
import '@/styles/whiteboard-work.css';
import '@/styles/tile-landing.css';
import '@/styles/whiteboard-landing.css';
import { WHITEBOARD, designOf } from '@/features/appearance/designs';
import { TileLandingDocument } from '@/features/landing/TileLandingDocument';
import { LANDING_METADATA } from '@/features/landing/rules/landingDocument';

export const metadata = LANDING_METADATA;

const { barColor } = designOf(WHITEBOARD);
export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: barColor.light },
    { media: '(prefers-color-scheme: dark)', color: barColor.dark },
  ],
};

/**
 * The document of the landing page in this design; `/` leads here unless another one was picked
 * (next.config.mjs).
 * @param {{children: any}} props - The page.
 * @returns {JSX.Element} The document.
 */
export default function WhiteboardLandingLayout({ children }) {
  return <TileLandingDocument design={WHITEBOARD}>{children}</TileLandingDocument>;
}
