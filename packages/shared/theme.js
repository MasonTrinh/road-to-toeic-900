// The site-wide event (theme): which values are allowed and what shows when nobody has chosen.
// Shared by the web (labels, colours, the Dev zone picker) and the API server (validates a change).
// The labels and colours of each event stay in web/features/event/events.js; only the ids live here.

/** `null` is "no event": the base theme. */
export const EVENT_IDS = [null, 'christmas', 'tet', 'women-day', 'ha-giang', 'mid-autumn'];

/** Used when nobody has chosen yet, or the theme cannot be read. */
export const DEFAULT_EVENT = 'christmas';

export const isEventId = (value) => EVENT_IDS.includes(value);
