// An error with an HTTP status. `publicMessage` is what the caller sees; `message` goes to the log.

export function httpError(status, publicMessage, detail = publicMessage) {
  return Object.assign(new Error(detail), { status, publicMessage });
}
