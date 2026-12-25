import { TileLanding } from '@/features/landing/TileLanding';
import { POP } from '@/features/appearance/designs';

/**
 * The home address in this design.
 * @returns {JSX.Element} The landing page.
 */
export default function Page() {
  return <TileLanding design={POP} />;
}
