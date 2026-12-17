'use client';

// Reads content (lessons and tests) from Firestore. Returns RAW data: assembling
// lessons and filtering valid tests is the job of features/, not of this file.
//
// Content exists ONLY in Firestore: not bundled in the app, not in git, because a bundle
// would expose answers, transcripts and tests to anyone who downloads the JS. Without
// Firebase config the functions below return empty; on read errors too, except fetchExamDocs, which throws.

import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';

/**
 * The raw documents of one lesson: `{ day, <collection>: data, … }`, or null if
 * there are none. Only collections listed in \`allowed\` are taken.
 */
// Reads `bundles/<slug>`: the whole lesson in ONE doc, one read. Without a bundle (not yet pushed
// by the new version) it falls back to the old `days/<slug>` + `collections/*`.
export async function fetchDayFiles(slug, allowed) {
  const store = db();
  if (!store) return null;
  try {
    const bundle = await getDoc(doc(store, ...paths.bundle(slug)));
    if (bundle.exists()) {
      // builtAt / sourceHash are build provenance, not a collection.
      const { builtAt, sourceHash, ...files } = bundle.data();
      return Object.fromEntries(Object.entries(files).filter(([name]) => name === 'day' || allowed.includes(name)));
    }

    const daySnap = await getDoc(doc(store, ...paths.day(slug)));
    if (!daySnap.exists()) return null;
    const files = { day: daySnap.data() };
    const colSnap = await getDocs(collection(store, ...paths.dayCollections(slug)));
    colSnap.forEach((d) => {
      if (allowed.includes(d.id)) files[d.id] = d.data();
    });
    return files;
  } catch (e) {
    console.warn(`[content] không đọc được ${slug} từ Firestore:`, e.message);
    return null;
  }
}

/** Metadata of every lesson (no content), enough to build the navigation tree. */
export async function listDayMeta() {
  const store = db();
  if (!store) return [];
  try {
    const snap = await getDocs(collection(store, ...paths.days()));
    return snap.docs.map((d) => d.data());
  } catch (e) {
    console.warn('[content] không đọc được danh sách buổi rút gọn:', e.message);
    return [];
  }
}

/** All raw test documents. Throws if the read fails, so the caller decides. */
export async function fetchExamDocs() {
  const store = db();
  if (!store) return [];
  const snap = await getDocs(collection(store, ...paths.exams()));
  return snap.docs.map((d) => d.data());
}
