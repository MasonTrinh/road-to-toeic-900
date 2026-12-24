'use client';

import { use } from 'react';
import { PracticeRoundScreen } from '@/features/practice/PracticeRoundScreen';

/**
 * The /practice/<part> page.
 * @param {{params: Promise<{part: string}>}} props - The Part in the address.
 * @returns {JSX.Element} A round of that Part.
 */
export default function Page({ params }) {
  const { part } = use(params);
  return <PracticeRoundScreen key={part} part={Number(part)} />;
}
