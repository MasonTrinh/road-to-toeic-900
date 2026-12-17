// For routes that act on an account (save, check, remove): a caller without a uid is refused.

import { httpError } from '../utils/httpError.js';

export async function requireCaller(request) {
  if (!request.caller?.uid) throw httpError(401, 'A personal key is required.');
}
