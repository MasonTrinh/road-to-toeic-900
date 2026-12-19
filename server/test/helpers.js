// Builds the app with fake outside services, so tests need no network and no Firestore.

import { buildApp } from '../src/buildApp.js';
import { fakeDeps } from './fakes.js';

/** `deps` replaces some of the fakes (see fakeDeps); pass the same objects to inspect them after a request. */
export async function testApp(deps = {}) {
  return buildApp({ deps: fakeDeps(deps), logger: false });
}
