// Sets up the API: middleware first, then the routes of each group.
// `deps` lets tests swap Firestore, Firebase Auth and Gemini for fakes; production uses the real ones.

import Fastify from 'fastify';
import compress from '@fastify/compress';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/healthRoutes.js';
import { appKeyRoutes } from './routes/app/keyRoutes.js';
import { appWordRoutes } from './routes/app/wordRoutes.js';
import { appContentRoutes } from './routes/app/contentRoutes.js';
import { appMeRoutes } from './routes/app/meRoutes.js';
import { appProgressRoutes } from './routes/app/progressRoutes.js';
import { appCustomerRoutes } from './routes/app/customerRoutes.js';
import { appThemeRoutes } from './routes/app/themeRoutes.js';
import { publicWordRoutes } from './routes/public/wordRoutes.js';
import { cors } from './middleware/allowWebAppOrigins.js';
import { realDeps } from './dependencies.js';

// Options of the Fastify instance. src/server.js creates the instance itself (Vercel requires the entry
// file to import fastify), tests create it through buildApp(); both use these.
export const FASTIFY_OPTIONS = {
  bodyLimit: 1024 * 1024,
  trustProxy: true,
  // Refuse unknown fields with 400 instead of silently dropping them (Fastify's default).
  ajv: { customOptions: { removeAdditional: false } },
};

/** A ready-to-use app for tests. `onRoute` lets the contract test list every route the server serves. */
export async function buildApp({ deps = realDeps(), logger = true, onRoute = null } = {}) {
  const app = Fastify({ ...FASTIFY_OPTIONS, logger });
  await setupApp(app, { deps, onRoute });
  return app;
}

/** Adds the middleware and the routes of each group to a Fastify instance. */
export async function setupApp(app, { deps = realDeps(), onRoute = null } = {}) {
  app.decorate('deps', deps);
  if (onRoute) app.addHook('onRoute', onRoute);

  // Step 1: middleware shared by every route.
  app.addHook('onRequest', cors);
  await app.register(compress, { threshold: 1024 });
  app.setErrorHandler(errorHandler);
  app.setNotFoundHandler(notFoundHandler);

  // Step 2: routes.
  await app.register(healthRoutes);
  await app.register(publicWordRoutes, { prefix: '/public/v1' });
  await app.register(appKeyRoutes, { prefix: '/app/v1' });
  await app.register(appWordRoutes, { prefix: '/app/v1' });
  await app.register(appContentRoutes, { prefix: '/app/v1' });
  await app.register(appMeRoutes, { prefix: '/app/v1' });
  await app.register(appProgressRoutes, { prefix: '/app/v1' });
  await app.register(appCustomerRoutes, { prefix: '/app/v1' });
  await app.register(appThemeRoutes, { prefix: '/app/v1' });
  return app;
}
