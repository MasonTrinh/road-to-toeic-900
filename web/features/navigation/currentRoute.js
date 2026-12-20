// Reads the current path, so the drawer knows which screen it is on without anyone
// passing it down.

/** '/day/day-1/cards' -> 'day-1'. null outside a lesson. */
export function daySlugOf(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  return parts[0] === 'day' && parts[1] ? parts[1] : null;
}

/**
 * True on a lesson activity ('/day/<slug>/<activity>...': theory, listening, reading,
 * flashcards, games), not on the day overview '/day/<slug>'.
 * @param {string} pathname - Current path.
 * @returns {boolean} Whether the path is a work screen.
 */
export function isWorkPath(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  return parts[0] === 'day' && Boolean(parts[2]);
}
