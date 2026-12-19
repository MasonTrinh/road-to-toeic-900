// The event running for everyone. A stored value that is not a known event (an event removed from the code) reads
// as "nobody has chosen", so a bad document never breaks the site.

import { DEFAULT_EVENT, isEventId } from '../../rules/themeRules.js';

/**
 * The event running for everyone. A stored value that is not a known event reads as "nobody has chosen", so a
 * bad document never breaks the site.
 * @param {Dependencies} dependencies - uses themeRepository
 * @returns {Promise<string | null>} the event id, or DEFAULT_EVENT when nothing valid is stored
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getActiveSiteEvent({ themeRepository }) {
  const themeDocument = await themeRepository.readThemeDocument();
  return themeDocument && isEventId(themeDocument.event) ? themeDocument.event : DEFAULT_EVENT;
}
