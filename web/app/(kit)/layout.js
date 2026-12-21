import '@/app/globals.css';
import { cookies } from 'next/headers';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { KitShell } from '@/features/kit/KitShell';

export const metadata = { title: 'TOEIC 900 UI kit', robots: { index: false, follow: false } };

// The UI kit's own shell: no lesson menu, no sign-in, no progress.
export default async function KitLayout({ children }) {
  const palette = paletteOf((await cookies()).get(PALETTE_COOKIE)?.value);
  return (
    <html lang="en" data-palette={palette}>
      <body>
        <KitShell initialPalette={palette}>{children}</KitShell>
      </body>
    </html>
  );
}
