// Builds the app with fake outside services, so tests need no network and no Firestore.

import { buildApp } from '../src/app.js';

export async function testApp(deps = {}) {
  return buildApp({ deps, logger: false });
}
