// Reads the current path, so the drawer knows which screen it is on without anyone
// passing it down.

/** '/day/day-1/cards' -> 'day-1'. null outside a lesson. */
export function daySlugOf(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  return parts[0] === 'day' && parts[1] ? parts[1] : null;
}

/**
 * True on lesson work screens: '/day/<slug>/listen/*' and '/day/<slug>/exercises/*'.
 * @param {string} pathname - Current path.
 * @returns {boolean} Whether the path is a work screen.
 */
export function isWorkPath(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  return parts[0] === 'day' && (parts[2] === 'listen' || parts[2] === 'exercises');
}
