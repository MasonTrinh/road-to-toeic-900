'use client';

// Who is studying: one place for the whole app.
//
// A provider rather than per-screen state, because the signed-in user concerns the whole app.
// Progress sync on sign-in lives in features/progress/ProgressProvider and reacts to the user here.

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isConfigured } from '@/features/auth/firebase';
import { signInWithGoogle, signOutUser, watchUser } from '@/features/auth/authService';
import { clearLocal } from '@/features/progress/localStore';
import { forgetRooms } from '@/features/share/state/roomMemory';
import { isCancelled, messageFor } from './authErrors';
import { finishBeforeSignOut } from './beforeSignOut';

const AuthContext = createContext(null);

/**
 * Name, photo and email of the signed-in user.
 *
 * `user.displayName` alone is not enough, so fall back to `providerData`: the app signs in
 * with `linkWithPopup` on top of an anonymous session, and Firebase does not copy the
 * Google profile to the account. `user.displayName` is then null, which looks as if Google
 * sent no name, but the name is in `providerData`.
 */
function profileOf(user) {
  if (!user || user.isAnonymous) return { name: null, photo: null, email: null };
  const google = user.providerData?.find((p) => p.displayName || p.email) || {};
  return {
    name: user.displayName || google.displayName || null,
    photo: user.photoURL || google.photoURL || null,
    email: user.email || google.email || null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!isConfigured);
  const [busy, setBusy] = useState(null); // 'in' | 'out'
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isConfigured) return undefined;
    return watchUser((u) => {
      setUser(u);
      setReady(true);
    });
  }, []);

  const signIn = useCallback(async () => {
    setBusy('in');
    setError(null);
    try {
      // ProgressProvider syncs guest (local-only) progress to the account after sign-in,
      // whether the uid stays the same ('linked') or changes ('switched').
      await signInWithGoogle();
    } catch (e) {
      if (!isCancelled(e)) setError(messageFor(e));
    } finally {
      setBusy(null);
    }
  }, []);

  const signOut = useCallback(async () => {
    setBusy('out');
    setError(null);
    try {
      await finishBeforeSignOut();
      // Clear before signing out: the new anonymous session created right after
      // must not inherit the progress of the account just left.
      clearLocal();
      forgetRooms();
      await signOutUser();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(null);
    }
  }, []);

  const profile = profileOf(user);

  const value = {
    user,
    uid: user?.uid || null,
    anonymous: !user || user.isAnonymous,
    ...profile,
    ready,
    busy,
    error,
    cloud: isConfigured,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return ctx;
}
