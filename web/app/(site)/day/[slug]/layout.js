'use client';

import { use } from 'react';
import { DayProvider } from '@/features/lesson/state/DayProvider';

// Load the lesson content once here and share it with every child screen.
export default function DayLayout({ params, children }) {
  const { slug } = use(params);
  return <DayProvider slug={slug}>{children}</DayProvider>;
}
