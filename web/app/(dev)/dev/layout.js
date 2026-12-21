import '@/app/globals.css';
import { cookies } from 'next/headers';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';

// The dev zone has its OWN shell: no sidebar, no top bar, no event scene. It is
// an operator tool, not a study page.
export const metadata = { title: 'Dev zone', robots: { index: false, follow: false } };

export default async function DevLayout({ children }) {
  const preferences = await cookies();
  const palette = paletteOf(preferences.get(PALETTE_COOKIE)?.value);
  return (
    <html lang="en" data-palette={palette}>
      <body>
        {children}
      </body>
    </html>
  );
}
