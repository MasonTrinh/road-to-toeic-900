// The two designs of the app. "Classic" is the default and has no mark on the page; the other one is a skin over the same
// screens (styles/neo.css), with a menu and a lesson list of its own.

export const DESIGN_COOKIE = 'toeic900-design';
export const CLASSIC = 'classic';
export const NEO = 'neo';
export const DESIGNS = [
  { id: CLASSIC, label: 'Classic' },
  { id: NEO, label: 'Neobrutalism' },
];
/** The mobile address bar in the Neobrutalism design: --surface of styles/neo.css. */
export const NEO_BAR_COLOR = { light: '#ffffff', dark: '#4c4657' };

const YEAR_SECONDS = 31536000;

/**
 * The design to draw for a stored value.
 * @param {?string} value - The cookie, e.g. "neo"; missing or unknown on most devices.
 * @returns {string} A design id, "classic" when in doubt.
 */
export function designOf(value) {
  return value === NEO ? NEO : CLASSIC;
}

/**
 * Remembers the design on this device, in a cookie because the server draws the page with it.
 * @param {string} id - "neo"
 * @returns {void}
 */
export function saveDesign(id) {
  document.cookie = `${DESIGN_COOKIE}=${id};path=/;max-age=${YEAR_SECONDS};SameSite=Lax`;
}
