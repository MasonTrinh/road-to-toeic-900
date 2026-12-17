// Is the server alive. Cloud Run and uptime checks call it.

export async function healthRoutes(app) {
  app.get('/healthz', async () => ({ ok: true }));
}
