// /app/v1/theme: which event the site shows. Read by everyone; changed only by the owner.

import { getActiveSiteEvent } from '../services/theme/getActiveSiteEvent.js';
import { setActiveSiteEvent } from '../services/theme/setActiveSiteEvent.js';

export async function handleGetSiteTheme(request) {
  const dependencies = request.server.dependencies;

  const event = await getActiveSiteEvent(dependencies);
  return { event };
}

export async function handleChangeSiteTheme(request) {
  const dependencies = request.server.dependencies;
  const event = request.body.event;

  await setActiveSiteEvent(dependencies, event);
  return { event };
}
