// The main app's HTML document: palette, event, providers and navigation
// frame. Shared by the real pages (app/(site)) and the theme preview (app/(preview)),
// which differ only in where the event comes from and in the preview having no design of its own. One frame in ONE place keeps the
// preview identical to what users will see.
import { cookies } from 'next/headers';
import { DesignProvider } from '@/features/appearance/DesignProvider';
import { CLASSIC, DESIGN_COOKIE, designOf } from '@/features/appearance/designs';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { CustomerProvider } from '@/features/customer/CustomerProvider';
import { ProgressProvider } from '@/features/progress/ProgressProvider';
import { AppShell } from '@/features/navigation/AppShell';
import { EventProvider } from '@/features/event/EventProvider';
import { markDrawnBeforeReact } from '@/shared/lib/pictures';

/**
 * The document around every screen of the app.
 * @param {{event: ?string, isEventPreview?: boolean, children: React.ReactNode}} props - `isEventPreview`: always the
 *   classic design, the only one events are drawn for.
 * @returns {Promise<JSX.Element>} The document.
 */
export async function SiteDocument({ event, isEventPreview = false, children }) {
  const preferences = await cookies();
  const design = isEventPreview ? CLASSIC : designOf(preferences.get(DESIGN_COOKIE)?.value).id;
  const isClassic = design === CLASSIC;
  const shownEvent = isClassic ? event : null;
  const palette = paletteOf(preferences.get(PALETTE_COOKIE)?.value);

  return (
    <html
      lang="en"
      data-palette={palette}
      data-design={isClassic ? undefined : design}
      data-event={shownEvent || undefined}
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: `(${markDrawnBeforeReact})()` }} />
        <DesignProvider design={design}>
          <EventProvider event={shownEvent}>
            <AuthProvider>
              <ProgressProvider>
                <CustomerProvider>
                  <AppShell initialPalette={palette}>{children}</AppShell>
                </CustomerProvider>
              </ProgressProvider>
            </AuthProvider>
          </EventProvider>
        </DesignProvider>
      </body>
    </html>
  );
}
