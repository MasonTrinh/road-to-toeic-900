// Starts the API. Vercel picks this file as the entry point because it imports fastify and calls
// listen() (both must be in this file). Locally PORT sets the port.

import Fastify from 'fastify';
import { FASTIFY_OPTIONS, setupApp } from './buildApp.js';
import { config } from './config.js';

const app = Fastify({ ...FASTIFY_OPTIONS, logger: true });
await setupApp(app);
await app.listen({ port: config.port, host: '0.0.0.0' });
