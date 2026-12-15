// Which event is running. The REAL value comes from Firestore `meta/theme`, changed
// in the Dev zone (/dev) without touching code. `DEFAULT_EVENT` is only the fallback
// when nobody has chosen or Firestore cannot be read. `null` = off, base theme.
//
// It is the operator's decision, not a learner switch: a TOEIC app need not ask users
// whether they want to see lanterns. The server reads the value and renders the whole
// page with it, and the client gets the same value from EventProvider, so there is no
// hydration mismatch and no colour flash on load.
export const DEFAULT_EVENT = 'ha-giang';

// The Dev zone's choices. `null` is "no event".
export const EVENTS = [
  { id: null, label: 'None' },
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
  'mid-autumn': { light: '#fdf6ea', dark: '#150f1c' },
  'women-day': { light: '#fdf8f3', dark: '#1a1214' },
  'ha-giang': { light: '#f3f7f4', dark: '#0b1513' },
};

export function themeColorOf(eventId) {
  return THEME_COLOR[eventId] || THEME_COLOR.base;
}

// Greeting at the top of the home page. Events without one show nothing;
// Mid-Autumn deliberately has none, only colours and a scene.
const GREETING = {
  'women-day': {
    title: 'Happy Vietnamese Women’s Day · October 20',
    body: 'Wishing all women a wonderful day. A little studying is enough for today.',
  },
};

/** Returns `null`, not `undefined`, when the event has no greeting. */
export function greetingOf(eventId) {
  return GREETING[eventId] || null;
}
