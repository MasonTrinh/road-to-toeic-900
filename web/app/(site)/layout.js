import '@/app/globals.css';
import { cookies } from 'next/headers';
import { DESIGN_COOKIE, designOf } from '@/features/appearance/designs';
import { SiteDocument } from '@/features/navigation/SiteDocument';
import { themeColorOf } from '@/features/event/events';
import { getActiveEvent } from '@/adapters/resources/theme';

export const metadata = {
  title: 'Road to TOEIC 900',
  description: 'TOEIC listening and reading practice — theory, vocabulary, and listening drills',
};

// The address bar colour must follow the design's bar or the active event's --bg, or it clashes with
// the page on phones.
export async function generateViewport() {
  const { barColor } = designOf((await cookies()).get(DESIGN_COOKIE)?.value);
  const themeColor = barColor || themeColorOf(await getActiveEvent());
  return {
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: themeColor.light },
      { media: '(prefers-color-scheme: dark)', color: themeColor.dark },
    ],
  };
}

export default async function SiteLayout({ children }) {
  return <SiteDocument event={await getActiveEvent()}>{children}</SiteDocument>;
}
