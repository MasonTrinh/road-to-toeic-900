import { notFound } from 'next/navigation';
import { KitOverview } from '@/features/kit/KitOverview';

// Reference page for developers and agents, not available in production.
export default function KitPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <KitOverview />;
}
