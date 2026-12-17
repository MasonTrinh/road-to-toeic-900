// Saves one word into the caller's own `progress/{uid}/words/{id}`. Server ONLY.
// Writes through Firestore REST with the CALLER'S ID token, so the security rules decide
// (owner signed in with Google). With `idToken = null` (the caller came with an extension key, not a
// sign-in) it writes through the Admin SDK instead, for that uid only. No static imports: node tests can load it.

export class SaveError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const base = () =>
  `https://firestore.googleapis.com/v1/projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents`;

/** True when the learner already has this word saved (a `deleted` tombstone does not count). */
export async function hasSavedWord(idToken, uid, id) {
  if (!idToken) {
    const found = await (await wordRef(uid, id)).get();
    return found.exists && found.data().deleted !== true;
  }
  const res = await fetch(`${base()}/progress/${uid}/words/${id}`, {
    headers: { Authorization: `Bearer ${idToken}` },
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404) return false;
  if (!res.ok) throw new SaveError(502, `firestore read ${res.status}`);
  return (await res.json()).fields?.deleted?.booleanValue !== true;
}

/** Writes the word the way the app's own sync does: `updatedAt` = device time, `syncedAt` = server time. */
export async function writeSavedWord(idToken, uid, id, entry, context) {
  const now = new Date().toISOString();
  const savedWord = { ...entry, context, createdAt: now, deleted: false, updatedAt: now };
  if (!idToken) {
    const { FieldValue } = await import('firebase-admin/firestore');
    await (await wordRef(uid, id)).set({ ...savedWord, syncedAt: FieldValue.serverTimestamp() });
    return savedWord;
  }
  const res = await fetch(`${base()}:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [{
        update: { name: `projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents/progress/${uid}/words/${id}`, fields: toFields(savedWord) },
        updateTransforms: [{ fieldPath: 'syncedAt', setToServerValue: 'REQUEST_TIME' }],
      }],
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 403) throw new SaveError(403, 'Firestore từ chối ghi (rules)');
  if (!res.ok) throw new SaveError(502, `firestore write ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return savedWord;
}

/** "Undo": the same tombstone the app writes when a word is removed (`deleted: true`). The doc must exist. */
export async function removeSavedWord(idToken, uid, id) {
  const now = new Date().toISOString();
  if (!idToken) {
    const { FieldValue } = await import('firebase-admin/firestore');
    const ref = await wordRef(uid, id);
    if (!(await ref.get()).exists) throw new SaveError(404, 'Từ này chưa được lưu');
    await ref.update({ deleted: true, updatedAt: now, syncedAt: FieldValue.serverTimestamp() });
    return;
  }
  const res = await fetch(`${base()}:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [{
        update: { name: `projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents/progress/${uid}/words/${id}`, fields: toFields({ deleted: true, updatedAt: now }) },
        updateMask: { fieldPaths: ['deleted', 'updatedAt'] },
        currentDocument: { exists: true },
        updateTransforms: [{ fieldPath: 'syncedAt', setToServerValue: 'REQUEST_TIME' }],
      }],
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404 || res.status === 400) throw new SaveError(404, 'Từ này chưa được lưu');
  if (res.status === 403) throw new SaveError(403, 'Firestore từ chối ghi (rules)');
  if (!res.ok) throw new SaveError(502, `firestore remove ${res.status}`);
}

/** Plain object → Firestore REST `fields`. Only the types a word uses. */
export function toFields(object) {
  return Object.fromEntries(Object.entries(object).map(([key, value]) => [key, toValue(value)]));
}

function toValue(value) {
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'string') return { stringValue: value };
  if (value && typeof value === 'object') return { mapValue: { fields: toFields(value) } };
  return { nullValue: null };
}

async function wordRef(uid, id) {
  const { adminDb } = await import('./extensionKeyService.js');
  return (await adminDb()).collection('progress').doc(uid).collection('words').doc(id);
}
