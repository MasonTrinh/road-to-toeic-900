'use client';

// Study progress in Firestore. Doc shapes are in packages/shared/progress/shape.js: each word / question / dictation /
// attempt is its own doc under progress/{uid}/…, keyed by item id. Merge rules are in packages/shared/progress/merge.js,
// the sync flow in features/progress/engine.js: this file only does raw reads and writes.

import { Timestamp, collection, doc, getDocs, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';
import { COLLECTIONS, docsFor, stateFromDocs } from '@road-to-toeic/shared/progress/shape.js';

const BATCH = 400; // Firestore caps a batch at 500 operations
const PATH_OF = {
  vocabulary: paths.progressVocabulary,
  words: paths.progressWords,
  answers: paths.progressAnswers,
  dictation: paths.progressDictation,
  exams: paths.progressExams,
};

// The sync cursor is stored as a "seconds.nanos" string to keep the Timestamp's precision.
const encode = (ts) => `${ts.seconds}.${String(ts.nanoseconds).padStart(9, '0')}`;
const decode = (cursor) => {
  const [seconds, nanos] = cursor.split('.');
  return new Timestamp(Number(seconds), Number(nanos));
};

/**
 * Pulls progress docs NEWER than `cursor` (server time of the write). A null cursor pulls all.
 * @returns {{ state, cursor }} partial progress store and the new cursor
 */
export async function pullProgress(uid, cursor) {
  const store = db();
  if (!store || !uid) return { state: stateFromDocs(), cursor };

  let max = cursor ? decode(cursor) : null;
  const rows = {};
  await Promise.all(
    COLLECTIONS.map(async (name) => {
      const col = collection(store, ...PATH_OF[name](uid));
      const snap = await getDocs(cursor ? query(col, where('syncedAt', '>', decode(cursor))) : col);
      rows[name] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.syncedAt;
        if (ts && (!max || ts.seconds > max.seconds || (ts.seconds === max.seconds && ts.nanoseconds > max.nanoseconds))) max = ts;
        return { id: d.id, ...data };
      });
    }),
  );
  return { state: stateFromDocs(rows), cursor: max ? encode(max) : cursor };
}

/** Writes the edited items (by "bucket/id" key) with server time, so other devices pull only what is new. */
export async function pushProgress(uid, state, keys) {
  const store = db();
  if (!store || !uid) return false;
  const writes = docsFor(state, keys);
  for (let i = 0; i < writes.length; i += BATCH) {
    const batch = writeBatch(store);
    for (const { collection: name, id, data } of writes.slice(i, i + BATCH)) {
      batch.set(doc(store, ...PATH_OF[name](uid), id), { ...data, syncedAt: serverTimestamp() }, { merge: true });
    }
    await batch.commit();
  }
  return true;
}
