#!/usr/bin/env node
// Tests which preferences a device takes from the account and which it sends up once
// (web/features/customer/cloudPreferences.js), and that every place listing the designs has the same ones.
//   npm run test:cloud-preferences

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DESIGNS as SERVER_DESIGNS } from '../server/src/rules/customerRules.js';
import { DESIGNS } from '../web/features/appearance/designs.js';
import { preferencesFromCloud } from '../web/features/customer/cloudPreferences.js';

const HERE = { palette: 'violet', design: 'neo', phase: 2, phaseTouched: false };
const CLOUD = { palette: 'blue', design: 'pop', lastPhase: 1 };

assert.deepEqual(preferencesFromCloud(CLOUD, HERE), { apply: CLOUD, seed: {} });
console.log('✓ the account wins over the device');

assert.deepEqual(preferencesFromCloud({ ...CLOUD, design: 'neo' }, HERE).apply, { palette: 'blue', lastPhase: 1 });
console.log('✓ the same design is not applied again: no redraw on every visit');

assert.deepEqual(preferencesFromCloud(null, HERE), {
  apply: {},
  seed: { palette: 'violet', design: 'neo', lastPhase: 2 },
});
assert.deepEqual(preferencesFromCloud({ palette: 'blue', lastPhase: 1 }, HERE).seed, { design: 'neo' });
assert.deepEqual(preferencesFromCloud({ ...CLOUD, design: 'retro' }, HERE).seed, { design: 'neo' });
console.log('✓ what the account lacks, or does not know, is sent up from the device');

const UNTOUCHED = { ...HERE, design: null };
assert.equal('design' in preferencesFromCloud({ palette: 'blue', lastPhase: 1 }, UNTOUCHED).seed, false);
assert.equal(preferencesFromCloud(CLOUD, UNTOUCHED).apply.design, 'pop');
console.log('✓ the default design is not sent up as if the learner had picked it');

const ids = DESIGNS.map(({ id }) => id);
assert.deepEqual(SERVER_DESIGNS, ids);
assert.ok(readFileSync('firestore.rules', 'utf8').includes(`data.design in ['${ids.join("', '")}']`));
assert.ok(
  readFileSync('server/openapi.app.yaml', 'utf8').includes(`design: {type: string, enum: [${ids.join(', ')}]}`),
);
console.log('✓ web, API, contract and Firestore rules list the same designs');
