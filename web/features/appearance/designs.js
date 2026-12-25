// The designs of the app. "Classic" is the default and has no mark on the page. The others are skins over the same screens
// (styles/neo*.css, styles/pop*.css); they share a menu, a lesson list, a lesson page and a landing page made of tiles.

export const DESIGN_COOKIE = 'toeic900-design';
export const CLASSIC = 'classic';
export const NEO = 'neo';
export const POP = 'pop';
/** `barColor`: the mobile address bar, the colour at the top of the page. `font`: the headings (styles/<id>.css). */
export const DESIGNS = [
  { id: CLASSIC, label: 'Classic' },
  {
    id: NEO,
    label: 'Neobrutalism',
    barColor: { light: '#ffffff', dark: '#4c4657' },
    font: { family: 'Dela Gothic One', file: '/fonts/DelaGothicOne-latin.woff2' },
  },
  {
    id: POP,
    label: 'Playful Pop',
    barColor: { light: '#fff0cf', dark: '#1d0c31' },
    font: { family: 'Paytone One', file: '/fonts/PaytoneOne-latin.woff2' },
  },
];

const YEAR_SECONDS = 31536000;

/**
 * The design to draw for a stored value.
 * @param {?string} value - The cookie, e.g. "neo"; missing or unknown on most devices.
 * @returns {{id: string, label: string, barColor?: object, font?: object}} One of DESIGNS, the classic one when in doubt.
 */
export function designOf(value) {
  return DESIGNS.find(({ id }) => id === value) || DESIGNS[0];
}

/**
 * Whether a stored value names a design.
 * @param {?string} value - e.g. "neo"
 * @returns {boolean} False for a missing or unknown value.
 */
export function isDesign(value) {
  return DESIGNS.some(({ id }) => id === value);
}

/**
 * The design picked on this device. The page itself may be drawn in another one: a theme preview is always classic.
 * @returns {?string} An id of DESIGNS; null when nobody has picked one here and the page has the default.
 */
export function savedDesign() {
  const cookie = document.cookie.split('; ').find((pair) => pair.startsWith(`${DESIGN_COOKIE}=`));
  const id = cookie?.split('=')[1];
  return isDesign(id) ? id : null;
}

/**
 * Remembers the design on this device, in a cookie because the server draws the page with it.
 * @param {string} id - "neo"
 * @returns {void}
 */
export function saveDesign(id) {
  document.cookie = `${DESIGN_COOKIE}=${id};path=/;max-age=${YEAR_SECONDS};SameSite=Lax`;
}
