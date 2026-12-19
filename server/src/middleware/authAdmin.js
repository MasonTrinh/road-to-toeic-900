// Routes only the owner may call (changing the theme). The caller sends the shared secret in `X-Admin-Key`;
// the web's Dev zone does that after checking its own password. With no ADMIN_API_KEY configured these routes are
// closed for everyone: there is no default key.

import { timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';
import { httpError } from '../utils/httpError.js';

export async function authAdmin(request) {
  if (!config.adminKey) throw httpError(403, 'Admin routes are disabled.');
  const sent = Buffer.from(String(request.headers['x-admin-key'] || ''));
  const expected = Buffer.from(config.adminKey);
  if (sent.length !== expected.length || !timingSafeEqual(sent, expected)) throw httpError(401, 'Invalid admin key.');
}
