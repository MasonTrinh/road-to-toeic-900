// /app/v1/theme: which event the site shows. Read by everyone; changed only by the owner.

import { getTheme } from '../services/theme/getActiveSiteEvent.js';
import { setTheme } from '../services/theme/setActiveSiteEvent.js';

export async function theme(request) {
  const event = await getTheme(request.server.deps);
  return { event };
}

export async function changeTheme(request) {
  const { event } = request.body;
  await setTheme(request.server.deps, event);
  return { event };
}
