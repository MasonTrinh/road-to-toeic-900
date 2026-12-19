// Changes the event for everyone. The route's schema already refuses unknown ids; this is the last check before writing.

import { isEventId } from '../../rules/themeRules.js';
import { httpError } from '../../utils/httpError.js';

export async function setActiveSiteEvent({ themeRepository, now }, event) {
  if (!isEventId(event)) throw httpError(400, 'Unknown event.');
  await themeRepository.writeThemeDocument(event, now());
}
