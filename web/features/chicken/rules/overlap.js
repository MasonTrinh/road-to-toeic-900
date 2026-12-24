// Whether something floating sits on a control. No React: scripts/test-help-chat.mjs runs it.

/**
 * True when the box lies on any of the others.
 * @param {{left: number, top: number, right: number, bottom: number}} box - the floating thing, in viewport px
 * @param {{left: number, top: number, right: number, bottom: number, width: number}[]} controls - their rectangles;
 *   one without width is not on screen
 * @returns {boolean} Whether they touch.
 */
export function overlapsAny(box, controls) {
  return controls.some(
    (control) =>
      control.width > 0 &&
      control.right > box.left &&
      control.left < box.right &&
      control.bottom > box.top &&
      control.top < box.bottom,
  );
}
