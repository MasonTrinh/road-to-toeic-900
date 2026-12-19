// /public/v1: the caller may send a personal key in `X-Extension-Key`.
// No key → request.caller = { uid: null } (may only look words up). Unknown key → 401 at once.

import { uidOfKey } from '../services/key/findLearnerIdByExtensionKey.js';
import { httpError } from '../utils/httpError.js';

export async function authKey(request) {
  const key = request.headers['x-extension-key'];
  if (!key) {
    request.caller = { uid: null, kind: 'anonymous' };
    return;
  }
  const uid = await uidOfKey(request.server.deps, key);
  if (!uid) throw httpError(401, 'Invalid key.');
  request.caller = { uid, kind: 'key' };
}
