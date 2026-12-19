// /app/v1/theme: which event the site shows. Read by everyone; changed only by the owner.

import { getTheme } from '../services/theme/getTheme.js';
import { setTheme } from '../services/theme/setTheme.js';

export const theme = async (request) => getTheme(request.server.deps);
export const changeTheme = async (request) => setTheme(request.server.deps, request.body.event);
