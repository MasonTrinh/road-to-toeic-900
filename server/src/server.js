// Starts the API. Vercel finds this file (src/server.js) because it calls listen(); locally PORT sets the port.

import { buildApp } from './buildApp.js';
import { config } from './config.js';

const app = await buildApp();
await app.listen({ port: config.port, host: '0.0.0.0' });
