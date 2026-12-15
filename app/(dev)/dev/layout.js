import '@/app/globals.css';
import { cookies } from 'next/headers';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { LanguageProvider } from '@/features/language/LanguageProvider';
import { LANGUAGE_COOKIE, languageOf } from '@/features/language/translate';

// The dev zone has its OWN shell: no sidebar, no top bar, no event scene. It is
// an operator tool, not a study page.
export const metadata = { title: 'Dev zone', robots: { index: false, follow: false } };

export default async function DevLayout({ children }) {
  const preferences = await cookies();
  const locale = languageOf(preferences.get(LANGUAGE_COOKIE)?.value);
  const palette = paletteOf(preferences.get(PALETTE_COOKIE)?.value);
  return (
    <html lang={locale} data-palette={palette}>
      <body>
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
