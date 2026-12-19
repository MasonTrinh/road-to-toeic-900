// /app/v1/theme: which event the site shows. Read by everyone; changed only by the owner.

import { getActiveSiteEvent } from '../services/theme/getActiveSiteEvent.js';
import { setActiveSiteEvent } from '../services/theme/setActiveSiteEvent.js';

/**
 * GET /app/v1/theme: the event the whole site shows.
 * @param {import('fastify').FastifyRequest} request - needs nothing from the request
 * @returns {Promise<{ event: string | null }>} the event id, or null for none
 */
export async function handleGetSiteTheme(request) {
  const dependencies = request.server.dependencies;

  const event = await getActiveSiteEvent(dependencies);
  return { event };
}

/**
 * PUT /app/v1/theme: changes the event for everyone (not protected yet, see the route file).
 * @param {import('fastify').FastifyRequest} request - `body.event` is a known event id
 * @returns {Promise<{ event: string }>} the event now set
 */
export async function handleChangeSiteTheme(request) {
  const dependencies = request.server.dependencies;
  const event = request.body.event;

  await setActiveSiteEvent(dependencies, event);
  return { event };
}
