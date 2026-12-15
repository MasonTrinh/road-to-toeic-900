'use client';

// One doc per learner: `customer/{uid}`. It holds two things:
//
//   · the public ranking profile: name, photo, score, updatedAt
//   · preferences, also publicly readable: lastPhase (current Phase), locale, palette
//
// Both share ONE doc, so every write is a merge: overwriting the doc would erase the
// other group. Raw study progress stays in `progress/{uid}`, not here.
//
// Why the ranking score is not computed straight from `progress`:
//
//   1. The NAME is in Firebase Auth, not Firestore, and a client cannot list Auth
//      users (only the Admin SDK can). So each learner has to write their own name
//      into Firestore, which is this doc.
//   2. A client CANNOT list who has an account: `progress/<uid>` docs are only shells
//      for subcollections, so a query usually returns nothing.
//   3. Opening `progress` to cross-reads would expose raw progress, and the leaderboard
//      would have to read everyone's docs.

import { collection, deleteField, doc, getDoc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';

/** A learner's doc, or null if there is none / Firebase is not configured. */
export async function getCustomer(uid) {
  const store = db();
  if (!store || !uid) return null;
  const snap = await getDoc(doc(store, ...paths.customer(uid)));
  return snap.exists() ? snap.data() : null;
}

/**
 * Writes PART of your own doc (merge). Throws so the caller decides: if a preference
 * write fails, keep the local copy and do not disrupt studying.
 */
export async function saveCustomer(uid, patch) {
  const store = db();
  if (!store || !uid) return false;
  await setDoc(doc(store, ...paths.customer(uid)), patch, { merge: true });
  return true;
}

/**
 * Publishes your own score to the leaderboard.
 * Silently skipped without Firebase config or a real sign-in: a broken
 * leaderboard must not disrupt studying.
 */
export async function publishScore({ uid, name, photo, score }) {
  if (!uid || !name) return false;
  try {
    return await saveCustomer(uid, {
      name: name.slice(0, 60),
      photo: photo || deleteField(),
      score,
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.warn('[customer] không ghi được điểm:', e.message);
    return false;
  }
}

/**
 * The leaderboard, highest score first. Docs without `score` (preferences only) are
 * left out by the orderBy query.
 *
 * Returns `{ rows, error }`, not a bare array. Swallowing the error and returning an empty
 * array makes the screen say "nobody is on the board" when the truth is "could not read",
 * two different things, and the wrong one sends people looking in the wrong place.
 * This really happened: rules not published, Firestore returned 403, the UI showed an
 * empty board.
 */
export async function fetchTopScores(max = 20) {
  const store = db();
  if (!store) return { rows: [], error: null };

  try {
    const snap = await getDocs(query(collection(store, ...paths.customers()), orderBy('score', 'desc'), limit(max)));
    return {
      rows: snap.docs.map((d) => {
        const { name, photo, score } = d.data();
        return { uid: d.id, name, photo, score };
      }),
      error: null,
    };
  } catch (e) {
    console.warn('[customer] không đọc được bảng:', e.message);
    const denied = e.code === 'permission-denied';
    return {
      rows: [],
      error: denied
        ? 'Leaderboard access is not enabled. Publish firestore.rules in Firebase Console.'
        : 'Unable to load the leaderboard. Check your connection.',
    };
  }
}
