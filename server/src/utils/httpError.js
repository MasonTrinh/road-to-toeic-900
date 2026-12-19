// An error with an HTTP status. `publicMessage` is what the caller sees; `message` goes to the log.

/**
 * An error with an HTTP status, for errorHandler to answer with.
 * @param {number} status - the HTTP status, e.g. 404
 * @param {string} publicMessage - what the caller sees
 * @param {string} [detail] - what goes to the log (the public message by default)
 * @returns {Error & { status: number, publicMessage: string }} the error to throw
 */
export function httpError(status, publicMessage, detail = publicMessage) {
  return Object.assign(new Error(detail), { status, publicMessage });
}
