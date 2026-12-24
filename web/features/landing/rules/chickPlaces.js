// Where the chick stands. Every [data-perch] is a place; attributes on it: data-say (what the chick tells the visitor),
// data-mood (page tint), data-size and data-inside (it stands in the box, not on its top edge).

const TALL = 480 / 491; // height to width of the chick picture // clean-code-ok: the picture's own size
const READING_LINE = 0.66; // share of the window height a perch must pass to become the current one
const PHONE_WIDTH = 640; // same breakpoints as styles/landing.css
const ROAD_TALK_WIDTH = 1080; // up to this width there is no empty column beside the road to talk into
const PERCH = { phone: { size: 68, margin: 22 }, wide: { size: 96, margin: 46 } }; // clean-code-ok: px, by eye
const PHONE_SHRINK = 0.8;
const FEET_OVERLAP = 3; // px the feet sink into the edge they stand on
const INSIDE_FLOOR = 18; // px between the feet and the bottom of the box
const ROAD = { size: 92, belowReadingLine: 60, gapBelowTitle: 34, bend: 0.18, end: 8 }; // clean-code-ok: px, by eye
const WALKED_OFFSET = 50; // px below the reading line where the filled road ends: under the chick's feet
const HOP = { frames: 16, low: 70, extra: 110, distancePerPx: 4 }; // clean-code-ok: hop height in px

/**
 * The perch being read now: the last one whose top has passed the reading line.
 * @param {Element} page - The landing page.
 * @returns {HTMLElement} The perch.
 */
export function currentPerch(page) {
  const perches = [...page.querySelectorAll('[data-perch]')];
  return perches.filter((perch) => perch.getBoundingClientRect().top < innerHeight * READING_LINE).at(-1) || perches[0];
}

/**
 * Where the chick stands for a perch.
 * @param {HTMLElement} perch - The current perch.
 * @param {HTMLElement} page - The landing page.
 * @returns {{perch: HTMLElement, side: 'left'|'right'|'top', size: number, x: number, y: number}} Position in the page and
 *   the side the speech bubble opens to.
 */
export function placeOf(perch, page) {
  return roadPlace(perch, page) || edgePlace(perch, page);
}

/**
 * Fills the road of every stop up to the reading line.
 * @param {Element} page - The landing page.
 * @returns {void}
 */
export function paintWalkedRoad(page) {
  page.querySelectorAll('.lp-stop').forEach((stop) => {
    const box = stop.getBoundingClientRect();
    const share = (innerHeight * READING_LINE + WALKED_OFFSET - box.top) / box.height;
    stop.style.setProperty('--walked', Math.min(1, Math.max(0, share)));
  });
}

/**
 * Keyframes of a hop between two places. A long scroll starts it at the edge of the window, so its arrival is seen.
 * @param {{x: number, y: number, size: number}} before - Last place.
 * @param {{x: number, y: number, size: number}} next - New place.
 * @param {number} scrolled - Page pixels above the window.
 * @returns {{transform: string, width: string}[]} Keyframes along an arc.
 */
export function hopFrames(before, next, scrolled) {
  const startY = Math.min(Math.max(before.y, scrolled - before.size * TALL), scrolled + innerHeight);
  const height = HOP.low + Math.min(HOP.extra, Math.abs(next.x - before.x) / HOP.distancePerPx);
  return Array.from({ length: HOP.frames + 1 }, (_, index) => {
    const share = index / HOP.frames;
    const lift = 2 * 2 * height * share * (1 - share);
    const x = before.x + (next.x - before.x) * share; // clean-code-ok: a coordinate
    const y = startY + (next.y - startY) * share - lift; // clean-code-ok: a coordinate
    return { transform: `translate(${x}px, ${y}px)`, width: `${before.size + (next.size - before.size) * share}px` };
  });
}

/**
 * On wide screens the chick walks down the road beside a stop, below its heading.
 * @param {HTMLElement} perch - The current perch.
 * @param {HTMLElement} page - The landing page.
 * @returns {object|null} The place, or null when the perch is not a stop or the window is narrow.
 */
function roadPlace(perch, page) {
  const stop = perch.closest('.lp-stop');
  const rail = stop?.querySelector('.lp-rail');
  if (!rail?.offsetWidth || innerWidth <= ROAD_TALK_WIDTH) return null;
  const box = rail.getBoundingClientRect();
  const origin = page.getBoundingClientRect();
  const title = stop.querySelector('h2');
  const highest = title.offsetTop + title.offsetHeight + ROAD.size * TALL + ROAD.gapBelowTitle;
  const reading = innerHeight * READING_LINE + ROAD.belowReadingLine - box.top;
  const down = Math.min(box.height - ROAD.end, Math.max(highest, reading));
  const direction = stop.dataset.bend === 'left' ? -1 : 1;
  const bend = Math.sin((Math.PI * down) / box.height) * box.width * ROAD.bend * direction;
  return {
    perch,
    side: 'right',
    size: ROAD.size,
    x: box.left + box.width / 2 + bend - ROAD.size / 2 - origin.left,
    y: box.top + down - origin.top - ROAD.size * TALL,
  };
}

/**
 * On the top edge of a perch, or inside it. Uses layout offsets, not getBoundingClientRect: the perch may still be
 * sliding in when the chick takes off.
 * @param {HTMLElement} perch - The current perch.
 * @param {HTMLElement} page - The landing page.
 * @returns {object} The place.
 */
function edgePlace(perch, page) {
  let left = 0;
  let top = 0;
  for (let node = perch; node && node !== page; node = node.offsetParent) {
    left += node.offsetLeft;
    top += node.offsetTop;
  }
  const isPhone = innerWidth <= PHONE_WIDTH;
  const { size: usualSize, margin } = isPhone ? PERCH.phone : PERCH.wide;
  const size = Number(perch.dataset.size || 0) * (isPhone ? PHONE_SHRINK : 1) || usualSize;
  if ('inside' in perch.dataset) {
    const floor = top + perch.offsetHeight - INSIDE_FLOOR;
    return { perch, side: 'top', size, x: left + (perch.offsetWidth - size) / 2, y: floor - size * TALL };
  }
  const right = Math.min(left + perch.offsetWidth, page.offsetWidth);
  return { perch, side: 'left', size, x: right - size - margin, y: top + FEET_OVERLAP - size * TALL };
}
