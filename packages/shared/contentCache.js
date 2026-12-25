// Names and lifetime of the content cache in Redis. Shared by the server (reads and fills it)
// and the publish scripts (clear it), so both sides use the same keys.
// The part after `content:` is the key the server's content repository asks for.

export const CONTENT_CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // safety net if a publish forgot to clear

export const redisKeyOf = (key) => `content:${key}`;

/**
 * Redis keys to delete after publishing lessons (`slugs`) and/or exams (`forms`). Vocabulary pages have many keys
 * (`vocabulary/after/...`, `vocabulary/ids/...`, `vocabulary/text/...`), so they are deleted by prefix instead (see scripts/lib/contentCache.mjs).
 */
export const VOCABULARY_KEY_PREFIX = 'vocabulary/';
export function redisKeysToClear({ slugs = [], forms = [] }) {
  const keys = [];
  if (slugs.length) keys.push('days', ...slugs.map((slug) => `day/${slug}`));
  if (forms.length) keys.push('exams', 'exam-summaries', 'exam-forms', ...forms.map((form) => `exam/${form}`));
  return keys.map(redisKeyOf);
}
