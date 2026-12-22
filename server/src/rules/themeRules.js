// The site-wide event (theme). The allowed ids and the default are shared with the web.

export { DEFAULT_EVENT, EVENT_IDS, isEventId } from '../../../packages/shared/theme.js';

/** How long a theme lives in the shared cache if nothing rewrites it. A change rewrites it at once; this is the safety net. */
export const THEME_CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;
