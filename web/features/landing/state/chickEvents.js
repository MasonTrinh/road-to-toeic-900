// How the demos talk to the chick without knowing it: a window event, and a word that flies across the page.

export const CHICK_EVENT = 'landing-chick';

const FLIGHT = { duration: 760, easing: 'cubic-bezier(.45,.05,.4,1)' }; // clean-code-ok: animation timing
const FLIGHT_ARC = 90; // px the word rises above the straight line

/**
 * Tells the chick how to react.
 * @param {'cheer'|'oops'|'carry'} mood - Right answer, wrong answer, or "hold this word until the flashcards".
 * @param {{say?: string, word?: string}} [detail] - A short remark, and the word to carry.
 * @returns {void}
 */
export function tellChick(mood, detail) {
  window.dispatchEvent(new CustomEvent(CHICK_EVENT, { detail: { mood, ...detail } }));
}

/**
 * Whether the visitor asked for less motion.
 * @returns {boolean} True when animations must not run.
 */
export function wantsLessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * A word flies from where it was saved to a target on the page.
 * @param {string} text - The word shown.
 * @param {{x: number, y: number}} from - Start, in window pixels.
 * @param {Element} target - Where it lands.
 * @param {() => void} onLand - Called on landing (at once when motion is reduced).
 * @returns {Promise<void>} Resolves after landing.
 */
export async function flyWord(text, from, target, onLand) {
  if (!wantsLessMotion()) {
    const box = target.getBoundingClientRect();
    const x = box.left + box.width / 2 - from.x; // clean-code-ok: a coordinate
    const y = box.top + box.height / 2 - from.y; // clean-code-ok: a coordinate
    const chip = document.createElement('span');
    chip.className = 'lp-flyer';
    chip.textContent = text;
    chip.style.left = `${from.x}px`;
    chip.style.top = `${from.y}px`;
    document.querySelector('.lp').append(chip);
    const flight = chip.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.6)' },
        { transform: `translate(-50%,-50%) translate(${x / 2}px,${y / 2 - FLIGHT_ARC}px) scale(1.25) rotate(-6deg)` },
        { transform: `translate(-50%,-50%) translate(${x}px,${y}px) scale(.35)` },
      ],
      FLIGHT,
    );
    await flight.finished;
    chip.remove();
  }
  onLand();
}
