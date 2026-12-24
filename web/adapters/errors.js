// How every call to the API fails, and what the learner is told about it.
//
// Rule for this folder: an API function either returns data or THROWS an ApiError. It never returns an
// empty list in place of an error. The caller (a hook or a provider) decides what to do with the error:
// show a screen (`errorKind` → ErrorScreen), retry, or ignore it on purpose.

export class ApiError extends Error {
  /**
   * One failed call.
   * @param {number} status - HTTP status, 0 when there was no answer
   * @param {string} message - what failed, e.g. "HTTP 503"
   * @param {string} [code] - the server's name for the limit, e.g. "chat_site_day_limit"
   * @returns {ApiError} the error to throw
   */
  constructor(status, message, code = '') {
    super(message);
    this.code = code; // which limit or rule, when the server says (e.g. "chat_site_day_limit")
    this.name = 'ApiError';
    this.status = status; // 0 = the request never got an answer (offline, API unreachable, not configured)
  }
}

/**
 * Which ErrorScreen to show for an error: '404' | 'offline' | 'server' | 'signedout' | 'slow' | 'crash'.
 * `crash` is for anything that did not come from the API (a bug while rendering).
 */
export function errorKind(error, fallback = 'crash') {
  const status = error?.status;
  if (typeof status !== 'number') return fallback;
  if (status === 0) return 'offline';
  if (status === 401 || status === 403) return 'signedout';
  if (status === 404) return '404';
  if (status === 429) return 'slow';
  return 'server';
}

/** A short text for support: what failed, with no personal data. */
export function errorDetails(error, where) {
  const lines = [];
  if (typeof error?.status === 'number') lines.push(`status: ${error.status}`);
  if (where) lines.push(`where:  ${where}`);
  if (error?.message) lines.push(`message: ${error.message}`);
  if (error?.digest) lines.push(`id:     ${error.digest}`);
  lines.push(`time:   ${new Date().toISOString()}`);
  return lines.join('\n');
}
