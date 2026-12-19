// /app/v1/theme — see openapi.app.yaml. Reading is open to everyone (the site needs it before anyone signs in).
// TODO(owner): the change route is NOT protected yet. The Dev zone page is the only thing that asks for the password,
// so anyone who knows the API address could call PUT directly. Add a check here when it matters (decision 0009).

import { handleChangeSiteTheme, handleGetSiteTheme } from '../../controllers/themeController.js';
import { addContentCacheHeaders } from '../../middleware/addContentCacheHeaders.js';
import { changeSiteThemeSchema } from '../../schemas/themeSchema.js';

export async function registerAppThemeRoutes(app) {
  app.get('/theme', { onSend: addContentCacheHeaders }, handleGetSiteTheme);
  app.put('/theme', { schema: changeSiteThemeSchema }, handleChangeSiteTheme);
}
