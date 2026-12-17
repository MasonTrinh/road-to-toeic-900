// Builds the API: middleware first, then the routes of each group.
// `deps` lets tests swap Firestore, Firebase Auth and Gemini for fakes; production uses the real ones.

import Fastify from 'fastify';
import compress from '@fastify/compress';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.routes.js';
import { realDeps } from './deps.js';

export async function buildApp({ deps = realDeps(), logger = true } = {}) {
  const app = Fastify({ logger, bodyLimit: 1024 * 1024, trustProxy: true });
  app.decorate('deps', deps);

  // Step 1: middleware shared by every route.
  await app.register(compress, { threshold: 1024 });
  app.setErrorHandler(errorHandler);
  app.setNotFoundHandler(notFoundHandler);

  // Step 2: routes.
  await app.register(healthRoutes);

  return app;
}
