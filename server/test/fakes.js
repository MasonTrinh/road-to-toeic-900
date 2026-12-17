// In-memory stand-ins for Firestore repositories and Firebase Auth.

export const USER = { uid: 'user-1', email: 'learner@example.com' };
export const USER_TOKEN = 'good-token';

export function fakeVerifyIdToken(token) {
  return Promise.resolve(token === USER_TOKEN ? USER : null);
}

export function fakeKeyRepository(keys = new Map()) {
  return {
    keys,
    async keyOf(uid) { return keys.get(uid) || null; },
    async saveKey(uid, key) { keys.set(uid, key); },
    async uidOfKey(key) { return [...keys].find(([, value]) => value === key)?.[0] || null; },
  };
}

export const authHeader = { authorization: `Bearer ${USER_TOKEN}` };
