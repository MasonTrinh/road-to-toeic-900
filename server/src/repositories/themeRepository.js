// The active event, one document: `meta/theme` { event, updatedAt }. Changed by the owner a few times a year and
// read on every page of the site, so it is served from the shared cache (Redis) and Firestore is the fallback.
// A change writes Firestore first, then REPLACES the cached value, so the next read already sees it.

import { THEME_CACHE_TTL_SECONDS } from '../rules/themeRules.js';
import { NO_SHARED_CACHE } from '../utils/noSharedCache.js';
import { THEME_DOCUMENT_PATH, documentDataOrNull } from './firestore.js';

const THEME_CACHE_KEY = 'theme';

/**
 * Reads and writes the active event `meta/theme`, served from the shared cache with Firestore as the fallback.
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @param {object} [options]
 * @param {{ get: Function, set: Function }} [options.cache] - the shared cache; without it every read goes to Firestore
 * @returns {object} the theme read and write below
 */
export function themeRepository(firestoreDatabase, { cache = NO_SHARED_CACHE } = {}) {
  /**
   * The `meta/theme` document.
   * @returns {import('firebase-admin/firestore').DocumentReference}
   */
  const themeDocumentReference = () => firestoreDatabase().doc(THEME_DOCUMENT_PATH);

  return {
    /**
     * The stored event, from the cache when it holds it.
     * @returns {Promise<{ event: string | null } | null>} `event` null means "None" was chosen on purpose; null
     *   when nobody has chosen yet
     */
    async readThemeDocument() {
      const cachedTheme = await cache.get(THEME_CACHE_KEY);
      if (cachedTheme) return cachedTheme;
      const themeDocument = documentDataOrNull(await themeDocumentReference().get());
      if (!themeDocument) return null;
      const themeForCache = { event: themeDocument.event ?? null };
      await cache.set(THEME_CACHE_KEY, themeForCache, THEME_CACHE_TTL_SECONDS);
      return themeForCache;
    },

    /**
     * Writes the event to Firestore, then REPLACES the cached value, so the next read already sees it.
     * @param {string | null} event - an event id
     * @param {string} updatedAt - ISO-8601 time
     * @returns {Promise<void>}
     */
    async writeThemeDocument(event, updatedAt) {
      await themeDocumentReference().set({ event, updatedAt });
      await cache.set(THEME_CACHE_KEY, { event }, THEME_CACHE_TTL_SECONDS);
    },
  };
}
