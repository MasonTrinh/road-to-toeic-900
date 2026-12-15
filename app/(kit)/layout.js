import '@/app/globals.css';
import { cookies } from 'next/headers';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { LanguageProvider } from '@/features/language/LanguageProvider';
import { KitShell } from '@/features/kit/KitShell';

export const metadata = { title: 'TOEIC 900 UI kit', robots: { index: false, follow: false } };

// Khung riêng cho bộ kit: không menu bài học, không đăng nhập, không tiến độ.
export default async function KitLayout({ children }) {
  const palette = paletteOf((await cookies()).get(PALETTE_COOKIE)?.value);
  return (
    <html lang="en" data-palette={palette}>
      <body>
        <LanguageProvider initialLocale="en">
          <KitShell initialPalette={palette}>{children}</KitShell>
        </LanguageProvider>
      </body>
    </html>
  );
}
