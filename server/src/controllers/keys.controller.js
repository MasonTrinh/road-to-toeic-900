// /app/v1/keys: the signed-in learner's personal key for the extension.

import { getKey } from '../services/keys/getKey.js';
import { resetKey } from '../services/keys/resetKey.js';

export async function getMyKey(request) {
  return { key: await getKey(request.server.deps, request.caller.uid) };
}

export async function resetMyKey(request) {
  return { key: await resetKey(request.server.deps, request.caller.uid) };
}
