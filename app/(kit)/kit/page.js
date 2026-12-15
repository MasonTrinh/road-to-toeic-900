import { notFound } from 'next/navigation';
import { KitOverview } from '@/features/kit/KitOverview';

// Trang tra cứu cho người viết code và agent, chỉ có khi chạy local.
export default function KitPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <KitOverview />;
}
