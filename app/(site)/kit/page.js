import { notFound } from 'next/navigation';
import { KitScreen } from '@/features/kit/KitScreen';

export const metadata = { title: 'UI kit', robots: { index: false, follow: false } };

// Trang tra cứu cho người viết code và agent, không phải trang học.
export default function KitPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <KitScreen />;
}
