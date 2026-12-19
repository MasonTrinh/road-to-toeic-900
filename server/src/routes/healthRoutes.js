// Is the server alive. Uptime checks call it.

export async function healthRoutes(app) {
  app.get('/healthz', async () => ({ ok: true }));
}
