// /app/v1/theme — see openapi.app.yaml. Reading is open to everyone (the site needs it before anyone signs in).

import { changeTheme, theme } from '../../controllers/theme.controller.js';
import { authAdmin } from '../../middleware/authAdmin.js';
import { cacheHeaders } from '../../middleware/cacheHeaders.js';
import { changeThemeSchema } from '../../schemas/theme.schema.js';

export async function appThemeRoutes(app) {
  app.get('/theme', { onSend: cacheHeaders }, theme);
  app.put('/theme', { preHandler: authAdmin, schema: changeThemeSchema }, changeTheme);
}
