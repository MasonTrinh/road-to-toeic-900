// /app/v1/theme — see openapi.app.yaml. Reading is open to everyone (the site needs it before anyone signs in).
// TODO(owner): the change route is NOT protected yet. The Dev zone page is the only thing that asks for the password,
// so anyone who knows the API address could call PUT directly. Add a check here when it matters (decision 0009).

import { changeTheme, theme } from '../../controllers/theme.controller.js';
import { cacheHeaders } from '../../middleware/cacheHeaders.js';
import { changeThemeSchema } from '../../schemas/theme.schema.js';

export async function appThemeRoutes(app) {
  app.get('/theme', { onSend: cacheHeaders }, theme);
  app.put('/theme', { schema: changeThemeSchema }, changeTheme);
}
