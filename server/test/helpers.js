// Builds the app with fake outside services, so tests need no network and no Firestore.

import { buildApp } from '../src/buildApp.js';
import { fakeDependencies } from './fakes.js';

/** `dependencies` replaces some of the fakes (see fakeDependencies); pass the same objects to inspect them after a request. */
export async function testApp(dependencies = {}) {
  return buildApp({ dependencies: fakeDependencies(dependencies), logger: false });
}
