// The active event (theme), changed in the Dev zone and served by the API server (`/app/v1/theme`,
// kept in Redis there). Runs on the web's SERVER only (layout, route handler); the client gets the
// result through EventProvider and never calls this.
//
// READ: through Next's cache (tag `theme`), so most page renders do not call the API at all. On error
// or a slow answer use DEFAULT_EVENT: a broken theme must not take the app down.
//
// WRITE: only the Dev zone's route calls it, after checking the Dev zone session. It proves itself to
// the API with ADMIN_API_KEY (the same secret the API server holds), then clears Next's cache.

import { revalidateTag } from 'next/cache';
import { DEFAULT_EVENT, isEventId } from '@/shared/lib/event';

const TAG = 'theme';
// Refetched when stale; a Dev zone change clears the cache at once, without waiting.
const REVALIDATE_SECONDS = 300;

const apiUrl = () => (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

/** The active event: an id from EVENTS, or null (none). */
export async function getActiveEvent() {
  if (!apiUrl()) return DEFAULT_EVENT;

  try {
    const res = await fetch(`${apiUrl()}/app/v1/theme`, { next: { tags: [TAG], revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(2500) });
    if (!res.ok) return DEFAULT_EVENT;
    const { event } = await res.json();
    return isEventId(event) ? event : DEFAULT_EVENT;
  } catch (e) {
    console.warn('[theme] không đọc được theme từ API:', e.message);
    return DEFAULT_EVENT;
  }
}

/** Change the active event for ALL users. `event` must pass isEventId. */
export async function setActiveEvent(event) {
  if (!isEventId(event)) throw new Error('Sự kiện không hợp lệ');
  const key = process.env.ADMIN_API_KEY;
  if (!apiUrl() || !key) throw new Error('Thiếu NEXT_PUBLIC_API_URL hoặc ADMIN_API_KEY để ghi theme.');

  const res = await fetch(`${apiUrl()}/app/v1/theme`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Key': key },
    body: JSON.stringify({ event }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `API trả về ${res.status}`);
  revalidateTag(TAG);
}
