// Which event is running. The REAL value comes from Firestore `meta/theme`, changed
// in the Dev zone (/dev) without touching code. `DEFAULT_EVENT` is only the fallback
// when nobody has chosen or Firestore cannot be read. `null` = off, base theme.
//
// It is the operator's decision, not a learner switch: a TOEIC app need not ask users
// whether they want to see lanterns. The server reads the value and renders the whole
// page with it, and the client gets the same value from EventProvider, so there is no
// hydration mismatch and no colour flash on load.
export const DEFAULT_EVENT = 'christmas';

// The Dev zone's choices. `null` is "no event".
export const EVENTS = [
  { id: null, label: 'None' },
  { id: 'christmas', label: 'Christmas' },
  { id: 'tet', label: 'Lunar New Year (Tết)' },
  { id: 'women-day', label: 'Vietnamese Women’s Day' },
  { id: 'ha-giang', label: 'Hà Giang' },
  { id: 'mid-autumn', label: 'Mid-Autumn Festival' },
];

/** A valid event value: an id in EVENTS, or null. */
export const isEventId = (value) => EVENTS.some((event) => event.id === value);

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

// Greeting at the top of the home page. Every event has one; with no event nothing shows.
const GREETING = {
  christmas: {
    title: 'Merry Christmas · December 25',
    body: 'Wishing you a calm, bright holiday. A little studying is enough for today.',
  },
  tet: {
    title: 'Happy Lunar New Year · Year of the Goat 2027',
    body: 'Wishing you a bright start to the year. A little studying is enough for today.',
  },
  'mid-autumn': {
    title: 'Happy Mid-Autumn Festival',
    body: 'Enjoy the full moon with your family. A little studying is enough for tonight.',
  },
  'ha-giang': {
    title: 'Hello from Hà Giang',
    body: 'Mountains, buckwheat flowers and new words. A little studying is enough for today.',
  },
  'women-day': {
    title: 'Happy Vietnamese Women’s Day · October 20',
    body: 'Wishing all women a wonderful day. A little studying is enough for today.',
  },
};

/** Returns `null`, not `undefined`, when the event has no greeting. */
export function greetingOf(eventId) {
  return GREETING[eventId] || null;
}

const ORIGINAL_MASCOT = { mark: '/brand/chicken-mark.webp', avatar: '/brand/chicken-mark.webp' };

/** Mascot images of the event: `mark` (96px, drawer logo) and `avatar` (192px, greeting). */
export function mascotOf(eventId) {
  const isRunningEvent = eventId !== null && EVENTS.some((event) => event.id === eventId);
  if (!isRunningEvent) return ORIGINAL_MASCOT;
  return {
    mark: `/brand/events/${eventId}-mark.webp`,
    avatar: `/brand/events/${eventId}-192.webp`,
  };
}
