// Builds the app with fake outside services, so tests need no network and no Firestore.

import { buildApp } from '../src/buildApp.js';

export async function testApp(deps = {}) {
  return buildApp({ deps, logger: false });
}
