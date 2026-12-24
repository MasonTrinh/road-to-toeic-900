// How long one step of a preview stays on screen, in ms. By eye: long enough to read what changed.
export const PACE = { blink: 500, quick: 1000, step: 1500, read: 2100 }; // clean-code-ok: this is where they are named

/**
 * Handlers of parts that are only shown, never used: the stage is inert.
 * @returns {void}
 */
export function ignore() {}
