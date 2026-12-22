'use client';

// Sign-in: the only place the app talks to Firebase Auth.

import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signInWithCredential,
  linkWithPopup,
  signOut,
  updateProfile,
  GoogleAuthProvider,
} from 'firebase/auth';
import { auth } from './firebase';
import { copyGoogleProfile } from './googleProfile';

/**
 * Refreshes the ID token right after sign-in. Firestore rules require the `email`
 * claim (guests have none) and the old anonymous token lacks it, so writing
 * progress immediately would be refused.
 */
async function refreshClaims(user) {
  try {
    await user.getIdToken(true);
  } catch (e) {
    console.warn('[auth] không làm mới được token:', e.message);
  }
}

/**
 * Watches the current user.
 *
 * With nobody signed in it signs in anonymously, so studying starts without an
 * account. An anonymous account is tied to THIS browser, so sharing progress
 * across devices needs an upgrade to Google.
 *
 * Returns the unsubscribe function. Calls `cb(null)` if Firebase is not
 * configured or anonymous sign-in fails.
 */
export function watchUser(cb) {
  const a = auth();
  if (!a) {
    cb(null);
    return () => {};
  }

  return onAuthStateChanged(a, (user) => {
    // Accounts upgraded before the copy existed get their name and photo here, on their next visit.
    if (user) return copyGoogleProfile(user, updateProfile).then(() => cb(user));
    // Nobody yet: create an anonymous session. On success onAuthStateChanged
    // fires again with the new user, so cb is not needed here.
    signInAnonymously(a).catch((e) => {
      console.warn('[firebase] đăng nhập ẩn danh lỗi:', e.message);
      cb(null);
    });
  });
}

/**
 * Google sign-in. Two paths, differing in whether the uid changes:
 *
 *   'linked'   anonymous and this Google account has NEVER used the app
 *              → the anonymous session is upgraded in place, uid KEPT.
 *
 *   'switched' signed in to an existing Google account's uid, or directly.
 *
 * ProgressProvider watches the session change and calls engine.sync to merge the
 * local guest progress with the account, entry by entry.
 */
export async function signInWithGoogle() {
  const a = auth();
  if (!a) throw new Error('Firebase is not configured');

  const provider = new GoogleAuthProvider();
  const anon = a.currentUser?.isAnonymous ? a.currentUser : null;

  if (anon) {
    try {
      const cred = await linkWithPopup(anon, provider);
      // Linking keeps the uid, so the watcher above does not fire.
      await copyGoogleProfile(cred.user, updateProfile);
      await refreshClaims(cred.user);
      return { uid: cred.user.uid, kind: 'linked' };
    } catch (e) {
      const taken = e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use';
      if (!taken) throw e;

      // The Google account already exists. Take the credential from the error and
      // sign in directly, without a second popup.
      const credential = GoogleAuthProvider.credentialFromError(e);
      if (!credential) throw e;
      const cred = await signInWithCredential(a, credential);
      await refreshClaims(cred.user);
      return { uid: cred.user.uid, kind: 'switched' };
    }
  }

  const cred = await signInWithPopup(a, provider);
  await refreshClaims(cred.user);
  return { uid: cred.user.uid, kind: 'switched' };
}

/** Sign out. watchUser then creates a new anonymous session. */
export async function signOutUser() {
  const a = auth();
  if (a) await signOut(a);
}
