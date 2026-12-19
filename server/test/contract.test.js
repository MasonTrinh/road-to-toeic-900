// Every route the server serves is in one of the two contracts, and every contract path is served.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildApp } from '../src/buildApp.js';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

test('the served routes and the two contracts match exactly', async () => {
  const contract = [...contractRoutes('openapi.public.yaml'), ...contractRoutes('openapi.app.yaml')].sort();
  assert.deepEqual(await servedRoutes(), contract);
});

async function servedRoutes() {
  const routes = [];
  const app = await buildApp({ dependencies: {}, logger: false, onRoute: (route) => routes.push(route) });
  await app.ready();
  return routes
    .flatMap((route) => [].concat(route.method).map((method) => `${method} ${route.url.replace(/:(\w+)/g, '{$1}')}`))
    .filter((route) => METHODS.includes(route.split(' ')[0]))
    .sort();
}

// The contracts are YAML; their path and method lines are plain enough to read without a YAML library.
function contractRoutes(file) {
  const routes = [];
  let path = null;
  for (const line of readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split('\n')) {
    if (/^\S/.test(line)) path = null;
    const pathLine = line.match(/^ {2}(\/\S*):\s*$/);
    if (pathLine) path = pathLine[1];
    const methodLine = line.match(/^ {4}([a-z]+):/);
    if (path && methodLine && METHODS.includes(methodLine[1].toUpperCase()))
      routes.push(`${methodLine[1].toUpperCase()} ${path}`);
  }
  return routes;
}
