// Names and lifetime of the content cache in Redis. Shared by the server (reads and fills it)
// and the publish scripts (clear it), so both sides use the same keys.
// The part after `content:` is the key the server's content repository asks for.

export const CONTENT_CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // safety net if a publish forgot to clear

export const redisKeyOf = (key) => `content:${key}`;

/** Redis keys to delete after publishing lessons (`slugs`, `phases` of the vocabulary index) and/or exams (`forms`). */
export function redisKeysToClear({ slugs = [], phases = [], forms = [] }) {
  const keys = [];
  if (slugs.length) keys.push('days', 'phases', ...slugs.map((slug) => `day/${slug}`));
  keys.push(...phases.map((phase) => `index/${phase}`));
  if (forms.length) keys.push('exams', ...forms.map((form) => `exam/${form}`));
  return keys.map(redisKeyOf);
}
