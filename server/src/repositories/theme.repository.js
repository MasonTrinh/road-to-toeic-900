// The active event, one document: `meta/theme` { event, updatedAt }. Changed by the owner a few times a year and
// read on every page of the site, so it is served from the shared cache (Redis) and Firestore is the fallback.
// A change writes Firestore first, then REPLACES the cached value, so the next read already sees it.

import { THEME_CACHE_TTL_SECONDS } from '../rules/theme.rules.js';
import { dataOrNull } from './firestore.js';

const CACHE_KEY = 'theme';

/** `cache` is optional (see integrations/redis.js): without it every read goes to Firestore. */
export function themeRepository(db, { cache = null } = {}) {
  return {
    /** `{ event }` as stored (`event` may be null: "None" was chosen on purpose), or null if nobody has chosen yet. */
    async get() {
      const cached = await cache?.get(CACHE_KEY);
      if (cached) return cached;
      const saved = dataOrNull(await db().doc('meta/theme').get());
      if (!saved) return null;
      const stored = { event: saved.event ?? null };
      await cache?.set(CACHE_KEY, stored, THEME_CACHE_TTL_SECONDS);
      return stored;
    },

    async set(event, updatedAt) {
      await db().doc('meta/theme').set({ event, updatedAt });
      await cache?.set(CACHE_KEY, { event }, THEME_CACHE_TTL_SECONDS);
    },
  };
}
