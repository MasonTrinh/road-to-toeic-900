// Server-side Dev zone session: reads the cookie and checks it against DEV_ZONE_PASSWORD.
import { cookies } from 'next/headers';
import { DEV_COOKIE, verifyToken } from './token';

export const devPassword = () => process.env.DEV_ZONE_PASSWORD || '';

/** Is this request signed in to the Dev zone? Always no when no password is configured. */
export async function isDevAuthorized() {
  const secret = devPassword();
  if (!secret) return false;
  return verifyToken(secret, (await cookies()).get(DEV_COOKIE)?.value);
}
