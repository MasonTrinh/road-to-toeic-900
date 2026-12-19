// The main app's HTML document: language, palette, event, providers and navigation
// frame. Shared by the real pages (app/(site)) and the theme preview (app/(preview)),
// which differ only in where the event comes from. One frame in ONE place keeps the
// preview identical to what users will see.
import { cookies } from 'next/headers';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { LanguageProvider } from '@/features/language/LanguageProvider';
import { LANGUAGE_COOKIE, languageOf } from '@/features/language/translate';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { CustomerProvider } from '@/features/customer/CustomerProvider';
import { ProgressProvider } from '@/features/progress/ProgressProvider';
import { AppShell } from '@/features/navigation/AppShell';
import { EventProvider } from '@/features/event/EventProvider';

export async function SiteDocument({ event, children }) {
  const preferences = await cookies();
  const locale = languageOf(preferences.get(LANGUAGE_COOKIE)?.value);
  const palette = paletteOf(preferences.get(PALETTE_COOKIE)?.value);

  return (
    <html lang={locale} data-palette={palette} data-event={event || undefined}>
      <body>
        <EventProvider event={event}>
          <LanguageProvider initialLocale={locale}>
            <AuthProvider>
              <ProgressProvider>
                <CustomerProvider>
                  <AppShell initialPalette={palette}>{children}</AppShell>
                </CustomerProvider>
              </ProgressProvider>
            </AuthProvider>
          </LanguageProvider>
        </EventProvider>
      </body>
    </html>
  );
}
