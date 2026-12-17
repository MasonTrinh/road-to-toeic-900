// Copy to config.js (gitignored) and fill in. All three values are public by nature.
const CONFIG = {
  // Where the app runs. Must also be listed in manifest.json `host_permissions`.
  APP_URL: 'https://YOUR-APP-DOMAIN',
  // Google OAuth "Web application" client ID. Its authorised redirect URI must be
  // https://<extension id>.chromiumapp.org/  (the id is in README.md).
  OAUTH_CLIENT_ID: 'xxxx.apps.googleusercontent.com',
  // Same value as NEXT_PUBLIC_FIREBASE_API_KEY in .env.local.
  FIREBASE_API_KEY: 'xxxx',
};
