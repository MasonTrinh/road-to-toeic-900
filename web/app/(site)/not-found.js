'use client';

import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';

// A wrong address, or a lesson / exam that does not exist (notFound()).
export default function NotFound() {
  return <ErrorScreen kind="404" />;
}
