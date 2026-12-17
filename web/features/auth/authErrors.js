// Turns Firebase Auth error codes into readable messages that say what to do.
// Separate because it is pure data, no React.

export function messageFor(e) {
  switch (e.code) {
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled. Enable it in Firebase Console → Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized. Add it in Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the popup. Allow popups for this site and try again.';
    case 'auth/network-request-failed':
      return 'You are offline. Your progress is still saved on this device. Try signing in again later.';
    default:
      return e.message || 'Sign-in failed.';
  }
}

/** The user closing the popup is not an error: show nothing. */
export const isCancelled = (e) =>
  e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request';
