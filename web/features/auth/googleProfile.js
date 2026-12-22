// An account upgraded from a guest session (`linkWithPopup`) has no name or photo of its own, only in
// `providerData`. The ID token carries the account's own fields, and the server builds the leaderboard
// from the token, so copy them over. No firebase import: the Node check runs this file.

/**
 * Copies the Google name and photo to the account where it has none, then renews the ID token.
 * Does nothing for a guest, or when there is nothing to copy. A failure is logged, never thrown:
 * sign-in must not break over a leaderboard picture.
 * @param {import('firebase/auth').User | null} user - the current user
 * @param {typeof import('firebase/auth').updateProfile} updateProfile - Firebase's updateProfile
 * @returns {Promise<void>}
 */
export async function copyGoogleProfile(user, updateProfile) {
  if (!user || user.isAnonymous) return;
  const missing = missingProfileFields(user);
  if (!Object.keys(missing).length) return;

  try {
    await updateProfile(user, missing);
    await user.getIdToken(true);
  } catch (error) {
    console.warn('[auth] không chép được hồ sơ Google:', error.message);
  }
}

/**
 * The `displayName` / `photoURL` the account lacks and its sign-in provider has.
 * @param {import('firebase/auth').User} user - a signed-in, non-guest user
 * @returns {{ displayName?: string, photoURL?: string }} the fields to copy, `{}` when none
 */
function missingProfileFields(user) {
  const fields = {};
  for (const key of ['displayName', 'photoURL']) {
    const fromProvider = user.providerData?.find((provider) => provider[key])?.[key];
    if (!user[key] && fromProvider) fields[key] = fromProvider;
  }
  return fields;
}
