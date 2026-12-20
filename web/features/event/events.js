// Which event is running. The REAL value comes from Firestore `meta/theme`, changed
// in the Dev zone (/dev) without touching code. `DEFAULT_EVENT` is only the fallback
// when nobody has chosen or Firestore cannot be read. `null` = off, base theme.
//
// It is the operator's decision, not a learner switch: a TOEIC app need not ask users
// whether they want to see lanterns. The server reads the value and renders the whole
// page with it, and the client gets the same value from EventProvider, so there is no
// hydration mismatch and no colour flash on load.
import { EVENT_IDS } from '@road-to-toeic/shared/theme.js';
export { DEFAULT_EVENT, isEventId } from '@road-to-toeic/shared/theme.js';

// The Dev zone's choices. `null` is "no event".
const LABELS = {
  none: 'None',
  christmas: 'Christmas',
  tet: 'Lunar New Year (Tết)',
  'women-day': 'Vietnamese Women’s Day',
  'ha-giang': 'Hà Giang',
  'mid-autumn': 'Mid-Autumn Festival',
};
export const EVENTS = EVENT_IDS.map((id) => ({ id, label: LABELS[id ?? 'none'] }));

/** Name used in paths: the event id, or 'none' when there is no event. */
export const eventKey = (id) => String(id ?? 'none');

/** Reverse of eventKey: the EVENTS entry, or undefined for an unknown name. */
export const eventFromKey = (key) => EVENTS.find((event) => eventKey(event.id) === key);

// The mobile address bar colour must match --bg or it looks off against the page.
// `base` is the value from tokens.css (--slate-50 / --slate-950).
const THEME_COLOR = {
  base: { light: '#f6f8fb', dark: '#0d131d' },
  christmas: { light: '#f4f8fb', dark: '#0a1713' },
  tet: { light: '#fff6ea', dark: '#1b0c0c' },
  'mid-autumn': { light: '#fdf6ea', dark: '#150f1c' },
  'women-day': { light: '#fdf8f3', dark: '#1a1214' },
  'ha-giang': { light: '#f3f7f4', dark: '#0b1513' },
};

export function themeColorOf(eventId) {
  return THEME_COLOR[eventId] || THEME_COLOR.base;
}

const ORIGINAL_MASCOT = { mark: '/brand/chicken-mark.webp' };

/** Mascot image of the event: `mark` (96px, drawer logo). */
export function mascotOf(eventId) {
  const isRunningEvent = eventId !== null && EVENTS.some((event) => event.id === eventId);
  if (!isRunningEvent) return ORIGINAL_MASCOT;
  return {
    mark: `/brand/events/${eventId}-mark.webp`,
  };
}
