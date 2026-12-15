import { notFound } from 'next/navigation';
import { KitEntry } from '@/features/kit/KitEntry';

export default async function KitEntryPage({ params }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return <KitEntry slug={(await params).slug} />;
}
