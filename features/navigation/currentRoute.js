// Reads the current path, so the drawer knows which screen it is on without anyone
// passing it down.

/** '/day/day-1/cards' -> 'day-1'. null outside a lesson. */
export function daySlugOf(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  return parts[0] === 'day' && parts[1] ? parts[1] : null;
}
