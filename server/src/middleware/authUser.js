// /app/v1: the caller must be a learner signed in with Google (Firebase ID token in `Authorization: Bearer`).
// Sets request.caller = { uid, email, kind: 'user' }.

import { httpError } from '../utils/httpError.js';

export async function authUser(request) {
  const idToken = (request.headers.authorization || '').replace(/^Bearer /, '');
  const user = idToken ? await request.server.deps.verifyIdToken(idToken) : null;
  if (!user) throw httpError(401, 'Not signed in.');
  request.caller = { ...user, kind: 'user' };
}
