// How the chick flies: a spring pulls it from where it is to its place. A new place in mid-air only moves the spring's
// other end, so however fast the visitor scrolls the chick never skips a part of the way.

const PULL = 8; // how fast the spring closes in, per second; by eye
const DAMPING = 0.86; // below 1 it overshoots a little, like a landing hop
const TAKE_OFF = 900; // px per second upwards from rest: the arc of a hop
const LONGEST_FRAME = 1 / 30; // seconds; a slow frame must not throw the chick
const ARRIVED = { distance: 1.5, speed: 40 }; // clean-code-ok: px and px per second, by eye

/**
 * Starts a flight from rest.
 * @param {{x: number, y: number, size: number}} place - Where the chick stands, in page pixels.
 * @returns {{x: number, y: number, size: number, speedX: number, speedY: number}} The flight.
 */
export function takeOff({ x, y, size }) {
  return { x, y, size, speedX: 0, speedY: -TAKE_OFF };
}

/**
 * Moves a flight on by one frame.
 * @param {{x: number, y: number, size: number, speedX: number, speedY: number}} flight - Where the chick is now.
 * @param {{x: number, y: number, size: number}} place - Where it is going; may differ from the last frame.
 * @param {{top: number, bottom: number}} view - Page pixels of the window's edges.
 * @param {number} elapsed - Seconds since the last frame, e.g. 0.016.
 * @returns {{x: number, y: number, size: number, speedX: number, speedY: number, hasArrived: boolean}} The next frame.
 */
export function flyOn(flight, place, view, elapsed) {
  const seconds = Math.min(elapsed, LONGEST_FRAME);
  const start = { ...flight, y: nearestToView(flight, view) };
  const horizontal = pull(start.x, start.speedX, place.x, seconds);
  const vertical = pull(start.y, start.speedY, place.y, seconds);
  const next = {
    x: horizontal.position,
    y: vertical.position,
    size: start.size + (place.size - start.size) * Math.min(1, PULL * seconds),
    speedX: horizontal.speed,
    speedY: vertical.speed,
  };
  const isClose = Math.hypot(place.x - next.x, place.y - next.y) < ARRIVED.distance;
  const isSlow = Math.hypot(next.speedX, next.speedY) < ARRIVED.speed;
  return { ...next, hasArrived: (isClose && isSlow) || areBothOutOfSight(next, place, view) };
}

/**
 * One step of a damped spring.
 * @param {number} position - Now, in px.
 * @param {number} speed - Now, in px per second.
 * @param {number} target - The spring's other end, in px.
 * @param {number} seconds - Length of the step.
 * @returns {{position: number, speed: number}} After the step.
 */
function pull(position, speed, target, seconds) {
  const force = PULL * PULL * (target - position) - 2 * DAMPING * PULL * speed;
  const nextSpeed = speed + force * seconds;
  return { position: position + nextSpeed * seconds, speed: nextSpeed };
}

/**
 * A chick left far outside the window waits just beyond its edge, so its return is short and seen. Nobody sees the move.
 * @param {{y: number, size: number}} flight - Where it is.
 * @param {{top: number, bottom: number}} view - The window's edges.
 * @returns {number} Its top, in page pixels.
 */
function nearestToView({ y, size }, view) {
  return Math.min(Math.max(y, view.top - size), view.bottom);
}

/**
 * Whether the rest of the flight would be outside the window.
 * @param {{y: number, size: number}} flight - Where it is.
 * @param {{y: number, size: number}} place - Where it is going.
 * @param {{top: number, bottom: number}} view - The window's edges.
 * @returns {boolean} True when both are above, or both below.
 */
function areBothOutOfSight(flight, place, view) {
  const areAbove = flight.y + flight.size <= view.top && place.y + place.size <= view.top;
  return areAbove || (flight.y >= view.bottom && place.y >= view.bottom);
}
