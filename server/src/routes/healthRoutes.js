// Is the server alive. Uptime checks call it.

export async function registerHealthRoutes(app) {
  app.get('/healthz', async () => ({ ok: true }));
}
