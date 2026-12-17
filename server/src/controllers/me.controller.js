// /app/v1/me: the signed-in learner's profile and preferences.

import { getMe } from '../services/me/getMe.js';
import { updateMe } from '../services/me/updateMe.js';

export const readMe = async (request) => getMe(request.server.deps, request.caller.uid);
export const patchMe = async (request) => updateMe(request.server.deps, request.caller.uid, request.body);
