// Starts the API. Vercel picks this file as the entry point because it imports fastify and calls
// listen() (both must be in this file). Locally PORT sets the port.
//
// listen() is NOT awaited: on Vercel the launcher swaps listen() for a stub that never calls back,
// so `await app.listen()` would hang the module load and every request would fail.

import Fastify from 'fastify';
import { FASTIFY_OPTIONS, registerMiddlewareAndRoutes } from './buildApp.js';
import { config } from './config.js';

const app = Fastify({ ...FASTIFY_OPTIONS, logger: true });
await registerMiddlewareAndRoutes(app);
await app.ready(); // plugins loaded now, so listen() reaches the HTTP server at once
app.listen({ port: config.port, host: '0.0.0.0' }).catch((error) => {
  app.log.error(error, 'server failed to start');
  process.exit(1);
});
