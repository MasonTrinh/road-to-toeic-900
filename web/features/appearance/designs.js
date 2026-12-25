// The designs of the app. "Whiteboard" is the default. "Classic" has no mark on the page; the others are skins over the same
// screens (styles/whiteboard*.css, styles/neo*.css, styles/pop*.css) with a menu and a landing page made of tiles.

export const DESIGN_COOKIE = 'toeic900-design';
export const WHITEBOARD = 'whiteboard';
export const CLASSIC = 'classic';
export const NEO = 'neo';
export const POP = 'pop';
/** `barColor`: the mobile address bar, the colour at the top of the page. `fonts`: what the first screen
 *  needs beside the font of the classic design (styles/<id>.css). */
export const DESIGNS = [
  {
    id: WHITEBOARD,
    label: 'Whiteboard',
    barColor: { light: '#ffffff', dark: '#17161d' },
    fonts: [
      { family: 'Source Sans 3', file: '/fonts/SourceSans3-latin.woff2' },
      { family: 'Shantell Sans', file: '/fonts/ShantellSans-latin.woff2' },
    ],
  },
  { id: CLASSIC, label: 'Classic' },
  {
    id: NEO,
    label: 'Neobrutalism',
    barColor: { light: '#ffffff', dark: '#4c4657' },
    fonts: [{ family: 'Dela Gothic One', file: '/fonts/DelaGothicOne-latin.woff2' }],
  },
  {
    id: POP,
    label: 'Playful Pop',
    barColor: { light: '#fff0cf', dark: '#1d0c31' },
    fonts: [{ family: 'Paytone One', file: '/fonts/PaytoneOne-latin.woff2' }],
  },
];

/** What a visitor sees who has never picked one. */
export const DEFAULT_DESIGN = WHITEBOARD;

const YEAR_SECONDS = 31536000;

/**
 * The design to draw for a stored value.
 * @param {?string} value - The cookie, e.g. "neo"; missing or unknown on most devices.
 * @returns {{id: string, label: string, barColor?: object, fonts?: object[]}} One of DESIGNS, the default when in doubt.
 */
export function designOf(value) {
  return DESIGNS.find(({ id }) => id === value) || DESIGNS.find(({ id }) => id === DEFAULT_DESIGN);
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
