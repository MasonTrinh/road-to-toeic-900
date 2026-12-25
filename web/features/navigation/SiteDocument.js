// The main app's HTML document: palette, event, providers and navigation
// frame. Shared by the real pages (app/(site)) and the theme preview (app/(preview)),
// which differ only in where the event comes from. One frame in ONE place keeps the
// preview identical to what users will see.
import { cookies } from 'next/headers';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { CustomerProvider } from '@/features/customer/CustomerProvider';
import { ProgressProvider } from '@/features/progress/ProgressProvider';
import { AppShell } from '@/features/navigation/AppShell';
import { EventProvider } from '@/features/event/EventProvider';
import { markDrawnBeforeReact } from '@/shared/lib/pictures';

export async function SiteDocument({ event, children }) {
  const preferences = await cookies();
  const palette = paletteOf(preferences.get(PALETTE_COOKIE)?.value);

  return (
    <html lang="en" data-palette={palette} data-event={event || undefined}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: `(${markDrawnBeforeReact})()` }} />
        <EventProvider event={event}>
          <AuthProvider>
            <ProgressProvider>
              <CustomerProvider>
                <AppShell initialPalette={palette}>{children}</AppShell>
              </CustomerProvider>
            </ProgressProvider>
          </AuthProvider>
        </EventProvider>
      </body>
    </html>
  );
}
