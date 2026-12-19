// Changes the event for everyone. The route's schema already refuses unknown ids; this is the last check before writing.

import { isEventId } from '../../rules/theme.rules.js';
import { httpError } from '../../utils/httpError.js';

export async function setTheme({ themeRepository }, event) {
  if (!isEventId(event)) throw httpError(400, 'Unknown event.');
  await themeRepository.set(event, new Date().toISOString());
  return { event };
}
