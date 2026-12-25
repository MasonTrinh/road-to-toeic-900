import '@/app/globals.css';
import { notFound } from 'next/navigation';
import { SiteDocument } from '@/features/navigation/SiteDocument';
import { eventFromKey } from '@/features/event/events';

// Dev zone preview: the real app with the event forced by the path
// (/preview/ha-giang, /preview/none…), to check each theme's background and layout
// before saving. Never reads or writes Firestore `meta/theme`.
export const metadata = { title: 'Theme preview', robots: { index: false, follow: false } };

export default async function PreviewLayout({ children, params }) {
  const found = eventFromKey((await params).event);
  if (!found) notFound();
  return <SiteDocument event={found.id} isEventPreview>{children}</SiteDocument>;
}
