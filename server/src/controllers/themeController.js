// /app/v1/theme: which event the site shows. Read by everyone; changed only by the owner.

import { getTheme } from '../services/theme/getTheme.js';
import { setTheme } from '../services/theme/setTheme.js';

export const theme = async (request) => ({ event: await getTheme(request.server.deps) });

export async function changeTheme(request) {
  const { event } = request.body;
  await setTheme(request.server.deps, event);
  return { event };
}
