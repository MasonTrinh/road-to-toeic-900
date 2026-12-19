// The active event, one document: `meta/theme` { event, updatedAt }. Changed by the owner a few times a year and
// read on every page of the site, so it is served from the shared cache (Redis) and Firestore is the fallback.
// A change writes Firestore first, then REPLACES the cached value, so the next read already sees it.

import { THEME_CACHE_TTL_SECONDS } from '../rules/themeRules.js';
import { NO_SHARED_CACHE } from '../utils/noSharedCache.js';
import { THEME_DOCUMENT_PATH, documentDataOrNull } from './firestore.js';

const THEME_CACHE_KEY = 'theme';

/** `cache` is the shared cache (integrations/redis.js); without it every read goes to Firestore. */
export function themeRepository(firestoreDatabase, { cache = NO_SHARED_CACHE } = {}) {
  const themeDocumentReference = () => firestoreDatabase().doc(THEME_DOCUMENT_PATH);

  return {
    /** `{ event }` as stored (`event` may be null: "None" was chosen on purpose), or null if nobody has chosen yet. */
    async readThemeDocument() {
      const cachedTheme = await cache.get(THEME_CACHE_KEY);
      if (cachedTheme) return cachedTheme;
      const themeDocument = documentDataOrNull(await themeDocumentReference().get());
      if (!themeDocument) return null;
      const themeForCache = { event: themeDocument.event ?? null };
      await cache.set(THEME_CACHE_KEY, themeForCache, THEME_CACHE_TTL_SECONDS);
      return themeForCache;
    },

    async writeThemeDocument(event, updatedAt) {
      await themeDocumentReference().set({ event, updatedAt });
      await cache.set(THEME_CACHE_KEY, { event }, THEME_CACHE_TTL_SECONDS);
    },
  };
}
