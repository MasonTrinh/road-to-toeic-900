// Sets up the API: middleware first, then the routes of each group.
// `dependencies` lets tests swap Firestore, Firebase Auth and Gemini for fakes; production uses the real ones.

import Fastify from 'fastify';
import compress from '@fastify/compress';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { registerHealthRoutes } from './routes/healthRoutes.js';
import { registerAppApiKeyRoutes } from './routes/app/apiKeyRoutes.js';
import { registerAppWordRoutes } from './routes/app/wordRoutes.js';
import { registerAppContentRoutes } from './routes/app/contentRoutes.js';
import { registerAppPracticeRoutes } from './routes/app/practiceRoutes.js';
import { registerAppProgressRoutes } from './routes/app/progressRoutes.js';
import { registerAppCustomerRoutes } from './routes/app/customerRoutes.js';
import { registerAppThemeRoutes } from './routes/app/themeRoutes.js';
import { registerAppChickenRoutes } from './routes/app/chickenRoutes.js';
import { registerAppRoomRoutes } from './routes/app/roomRoutes.js';
import { registerPublicWordRoutes } from './routes/public/wordRoutes.js';
import { allowWebAppOrigins } from './middleware/allowWebAppOrigins.js';
import { createRealDependencies } from './dependencies.js';

// Options of the Fastify instance. src/server.js creates the instance itself (Vercel requires the entry
// file to import fastify), tests create it through buildApp(); both use these.
const ONE_MEGABYTE = 1024 * 1024;
// Answers smaller than this are sent uncompressed (1024 is @fastify/compress's own default).
const COMPRESS_ANSWERS_ABOVE_BYTES = 1024;

export const FASTIFY_OPTIONS = {
  bodyLimit: ONE_MEGABYTE,
  trustProxy: true,
  // Refuse unknown fields with 400 instead of silently dropping them (Fastify's default).
  ajv: { customOptions: { removeAdditional: false } },
};

/**
 * A ready-to-use app for tests (production starts in server.js).
 * @param {object} [options]
 * @param {Dependencies} [options.dependencies] - the outside world; fakes in tests, the real ones by default
 * @param {boolean} [options.logger] - Fastify logging on (default) or off
 * @param {Function | null} [options.onRoute] - called for every route added; the contract test lists routes with it
 * @returns {Promise<import('fastify').FastifyInstance>} the app, routes registered, not listening
 * @typedef {import('./dependencies.js').Dependencies} Dependencies
 */
export async function buildApp({ dependencies = createRealDependencies(), logger = true, onRoute = null } = {}) {
  const app = Fastify({ ...FASTIFY_OPTIONS, logger });
  await registerMiddlewareAndRoutes(app, { dependencies, onRoute });
  return app;
}

/**
 * Adds the shared middleware, the error handlers and the routes of each group to a Fastify instance.
 * @param {import('fastify').FastifyInstance} app - a fresh instance made with FASTIFY_OPTIONS
 * @param {object} [options]
 * @param {Dependencies} [options.dependencies] - stored on the app as `app.dependencies` for the controllers
 * @param {Function | null} [options.onRoute] - an `onRoute` hook, when given
 * @returns {Promise<import('fastify').FastifyInstance>} the same app
 */
export async function registerMiddlewareAndRoutes(
  app,
  { dependencies = createRealDependencies(), onRoute = null } = {},
) {
  app.decorate('dependencies', dependencies);
  if (onRoute) app.addHook('onRoute', onRoute);

  // Step 1: middleware shared by every route.
  app.addHook('onRequest', allowWebAppOrigins);
  await app.register(compress, { threshold: COMPRESS_ANSWERS_ABOVE_BYTES });
  app.setErrorHandler(errorHandler);
  app.setNotFoundHandler(notFoundHandler);

  // Step 2: routes.
  await app.register(registerHealthRoutes);
  await app.register(registerPublicWordRoutes, { prefix: '/public/v1' });
  await app.register(registerAppApiKeyRoutes, { prefix: '/app/v1' });
  await app.register(registerAppWordRoutes, { prefix: '/app/v1' });
  await app.register(registerAppContentRoutes, { prefix: '/app/v1' });
  await app.register(registerAppPracticeRoutes, { prefix: '/app/v1' });
  await app.register(registerAppProgressRoutes, { prefix: '/app/v1' });
  await app.register(registerAppCustomerRoutes, { prefix: '/app/v1' });
  await app.register(registerAppThemeRoutes, { prefix: '/app/v1' });
  await app.register(registerAppChickenRoutes, { prefix: '/app/v1' });
  await app.register(registerAppRoomRoutes, { prefix: '/app/v1' });
  return app;
}
