// For routes that act on an account (save, check, remove): a caller without a learnerId is refused.

import { httpError } from '../utils/httpError.js';

export async function requireIdentifiedLearner(request) {
  if (!request.caller?.learnerId) throw httpError(401, 'A personal key is required.');
}
