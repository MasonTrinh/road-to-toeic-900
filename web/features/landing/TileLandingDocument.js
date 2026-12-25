import { preload } from 'react-dom';
import { designOf } from '@/features/appearance/designs';
import { paletteOf } from '@/features/appearance/palettes';
import { PAINT_PALETTE } from './rules/landingDocument';

/**
 * The document of the landing page in a design made of tiles. Static, as the classic one.
 * @param {{design: string, children: any}} props - An id of DESIGNS, and the page.
 * @returns {JSX.Element} The document.
 */
export function TileLandingDocument({ design, children }) {
  preload(designOf(design).font.file, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return (
    <html lang="en" data-palette={paletteOf(null)} data-design={design} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PAINT_PALETTE }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
