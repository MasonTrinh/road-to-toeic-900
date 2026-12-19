// The event running for everyone. A stored value that is not a known event (an event removed from the code) reads
// as "nobody has chosen", so a bad document never breaks the site.

import { DEFAULT_EVENT, isEventId } from '../../rules/theme.rules.js';

export async function getTheme({ themeRepository }) {
  const stored = await themeRepository.get();
  return { event: stored && isEventId(stored.event) ? stored.event : DEFAULT_EVENT };
}
