#!/usr/bin/env node
// Tests that a signed-in account gets its Google name and photo (web/features/auth/googleProfile.js).
//   npm run test:google-profile
// The server reads both from the ID token, and an account upgraded from a guest session has neither.

import assert from 'node:assert/strict';
import { copyGoogleProfile } from '../web/features/auth/googleProfile.js';

const GOOGLE = { displayName: 'Lan Anh', photoURL: 'https://example.com/me.png', email: 'lan@example.com' };

/** A Firebase user as `linkWithPopup` leaves it, plus a record of the calls made on it. */
function fakeAccount(fields = {}) {
  const calls = [];
  const user = {
    isAnonymous: false,
    displayName: null,
    photoURL: null,
    providerData: [GOOGLE],
    getIdToken: async (force) => calls.push(['getIdToken', force]),
    ...fields,
  };
  const updateProfile = async (_user, profile) => calls.push(['updateProfile', profile]);
  return { user, updateProfile, calls };
}

// 1. Upgraded from a guest: both are copied, then the token is renewed so it carries them
{
  const { user, updateProfile, calls } = fakeAccount();
  await copyGoogleProfile(user, updateProfile);
  assert.deepEqual(calls, [
    ['updateProfile', { displayName: GOOGLE.displayName, photoURL: GOOGLE.photoURL }],
    ['getIdToken', true],
  ]);
  console.log('✓ guest account upgraded to Google gets the name and photo, then a new token');
}

// 2. Only what is missing is copied
{
  const { user, updateProfile, calls } = fakeAccount({ displayName: 'Own name' });
  await copyGoogleProfile(user, updateProfile);
  assert.deepEqual(calls[0], ['updateProfile', { photoURL: GOOGLE.photoURL }]);
  console.log('✓ an existing name is kept');
}

// 3. Nothing to do: complete profile, guest, signed out, no Google data
{
  const cases = [
    fakeAccount({ displayName: 'Own name', photoURL: 'https://example.com/own.png' }),
    fakeAccount({ isAnonymous: true, providerData: [] }),
    fakeAccount({ providerData: [] }),
  ];
  for (const { user, updateProfile, calls } of cases) {
    await copyGoogleProfile(user, updateProfile);
    assert.deepEqual(calls, []);
  }
  await copyGoogleProfile(null, async () => assert.fail('signed out: no update'));
  console.log('✓ no calls when there is nothing to copy');
}

// 4. A failed copy must not break sign-in
{
  const { user } = fakeAccount();
  const warn = console.warn;
  console.warn = () => {};
  await copyGoogleProfile(user, async () => {
    throw new Error('offline');
  });
  console.warn = warn;
  console.log('✓ a failed update does not throw');
}
