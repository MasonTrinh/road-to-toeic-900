import { DesignProvider } from '@/features/appearance/DesignProvider';
import { paletteOf } from '@/features/appearance/palettes';
import { preloadFonts } from '@/features/appearance/preloadFonts';
import { PAINT_PALETTE } from './rules/landingDocument';

/**
 * The document of the landing page in a design made of tiles. Static, as the classic one.
 * @param {{design: string, children: any}} props - An id of DESIGNS, and the page.
 * @returns {JSX.Element} The document.
 */
export function TileLandingDocument({ design, children }) {
  preloadFonts(design);
  return (
    <html lang="en" data-palette={paletteOf(null)} data-design={design} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PAINT_PALETTE }} />
      </head>
      <body>
        <DesignProvider design={design}>{children}</DesignProvider>
      </body>
    </html>
  );
}
