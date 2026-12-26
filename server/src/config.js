// Reads the environment once. Locally the server shares the web app's `.env.local` (repo root),
// so there is one place for secrets. Vercel sets the same names as real environment variables.

import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_PORT = 8080;
// The old address (before 2026-12-26) stays: guests there keep their progress in that address's storage.
const DEFAULT_APP_ORIGINS =
  'http://localhost:3000,https://toopeak.meanhoang.io.vn,https://road-to-toeic-900.meanhoang.io.vn';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const localEnv = path.join(REPO_ROOT, '.env.local');
if (existsSync(localEnv)) process.loadEnvFile(localEnv);

export const config = {
  port: Number(process.env.PORT || DEFAULT_PORT),
  projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'), // env files hold the key's line breaks as \n
  // Shared content cache (Upstash Redis REST). Both empty = no shared cache.
  upstashUrl: process.env.UPSTASH_REDIS_REST_URL || '',
  upstashToken: process.env.UPSTASH_REDIS_REST_TOKEN || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  // Origins allowed to call /app/v1 from a browser. Comma separated.
  appOrigins: (process.env.APP_ORIGINS || DEFAULT_APP_ORIGINS)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
