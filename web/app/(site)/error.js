'use client';

import { useEffect } from 'react';
import { errorDetails, errorKind } from '@/adapters/errors';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';

// A screen that crashed while rendering. Next passes the error (in production only its `digest`, an id
// that matches the server log) and `reset`, which renders the screen again without reloading the page.
export default function SiteError({ error, reset }) {
  useEffect(() => { console.error('[app] màn hình lỗi:', error); }, [error]);
  return <ErrorScreen kind={errorKind(error)} onRetry={reset} details={errorDetails(error)} />;
}
