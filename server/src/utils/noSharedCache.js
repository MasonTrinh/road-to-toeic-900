// The shared cache when none is set up (no Redis URL or token): it never holds anything, so every read goes on to
// Firestore. Callers use it like a real cache instead of checking for null (Clean Code: special case object).

export const NO_SHARED_CACHE = Object.freeze({
  /**
   * Never holds anything.
   * @returns {Promise<null>}
   */
  async get() {
    return null;
  },
  /**
   * Keeps nothing.
   * @returns {Promise<void>}
   */
  async set() {},
});
