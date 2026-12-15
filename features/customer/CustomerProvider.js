'use client';

// Preferences tied to the LEARNER, not the browser: current Phase, language,
// palette. Signed-in learners store them in `customer/{uid}`, so they follow them
// to another machine.
//
// NOT SIGNED IN (anonymous session): stored locally only, Firestore is not touched. Each
// browser creates its own anonymous uid, so the doc would be junk nobody reuses. The local
// preferences go to the account after sign-in (see the doc-loading effect below).
//
// The local copy (localStorage / cookie) stays as a CACHE: the server needs the cookie to
// render the right language and colors on first paint, and the home page needs the Phase
// without waiting for the network. Cloud is the source of truth and wins when the doc arrives.
//
// Writes are RARE: where the learner makes a choice, plus a one-time seed when the doc
// is loaded and lacks a preference.
//   · Phase: `setLastPhase`, on a Phase tab click, only if the value changes
//   · language, palette: `savePreference`, from the Settings dialog
// Opening a lesson writes nothing.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLanguage } from '@/features/language/LanguageProvider';
import { validLanguage } from '@/features/language/translate';
import { applyPalette, currentPalette, paletteOf, PALETTES } from '@/features/appearance/palettes';
import { getCustomer, saveCustomer } from '@/services/customerService';

const CACHE_KEY = 'toeic900:customer';
const CustomerContext = createContext(null);

const validPhase = (n) => Number.isInteger(n) && n >= 1 && n <= 99;
const validPalette = (id) => PALETTES.some((p) => p.id === id);

function readCache() {
  try {
    const phase = JSON.parse(window.localStorage.getItem(CACHE_KEY) || '{}').lastPhase;
    return validPhase(phase) ? phase : null;
  } catch {
    return null;
  }
}
function writeCache(phase) {
  try {
    if (phase) window.localStorage.setItem(CACHE_KEY, JSON.stringify({ lastPhase: phase }));
    else window.localStorage.removeItem(CACHE_KEY);
  } catch { /* Only a cache, losing it is fine. */ }
}

export function CustomerProvider({ children }) {
  const { uid, anonymous, ready: authReady, cloud } = useAuth();
  const { locale, setLocale } = useLanguage();

  const [lastPhase, setLastPhaseState] = useState(null);
  const [cacheRead, setCacheRead] = useState(false);

  // Latest values for async closures, without re-running the effect.
  const phaseRef = useRef(null);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  // The learner already picked a Phase this visit: a late cloud doc must not override it.
  const touched = useRef(false);
  const lastUid = useRef(null);

  useEffect(() => {
    const cached = readCache();
    phaseRef.current = cached;
    setLastPhaseState(cached);
    setCacheRead(true);
  }, []);

  const forgetPhase = useCallback(() => {
    phaseRef.current = null;
    touched.current = false;
    setLastPhaseState(null);
    writeCache(null);
  }, []);

  // Load the learner's doc once we know who it is and they are really signed in. On user
  // change or sign-out, drop the previous learner's Phase first.
  useEffect(() => {
    if (!cloud || !authReady || !uid) return undefined;

    if (anonymous) {
      if (lastUid.current) forgetPhase(); // just signed out
      lastUid.current = null;
      return undefined;
    }

    if (lastUid.current && lastUid.current !== uid) forgetPhase();
    lastUid.current = uid;

    let alive = true;
    getCustomer(uid)
      .then((doc) => {
        if (!alive) return;
        const seed = {};

        if (doc && validLanguage(doc.locale)) {
          if (doc.locale !== localeRef.current) setLocale(doc.locale);
        } else {
          seed.locale = localeRef.current;
        }

        if (doc && validPalette(doc.palette)) applyPalette(doc.palette);
        else seed.palette = paletteOf(currentPalette());

        if (doc && validPhase(doc.lastPhase)) {
          if (!touched.current) {
            phaseRef.current = doc.lastPhase;
            setLastPhaseState(doc.lastPhase);
            writeCache(doc.lastPhase);
          }
        } else if (phaseRef.current) {
          seed.lastPhase = phaseRef.current;
        }

        // New learner (or an old doc without preferences): push the local values up ONCE.
        if (Object.keys(seed).length) saveCustomer(uid, seed).catch(() => {});
      })
      .catch((e) => console.warn('[customer] không đọc được tuỳ chọn:', e.message));

    return () => {
      alive = false;
    };
  }, [cloud, authReady, uid, anonymous, setLocale, forgetPhase]);

  const savePreference = useCallback((patch) => {
    if (!cloud || !uid || anonymous) return; // not signed in: local only
    saveCustomer(uid, patch).catch((e) => console.warn('[customer] không ghi được tuỳ chọn:', e.message));
  }, [cloud, uid, anonymous]);

  const setLastPhase = useCallback((phase) => {
    if (!validPhase(phase)) return;
    touched.current = true;
    if (phase === phaseRef.current) return; // unchanged, so no write
    phaseRef.current = phase;
    setLastPhaseState(phase);
    writeCache(phase);
    savePreference({ lastPhase: phase });
  }, [savePreference]);

  const value = useMemo(
    () => ({ lastPhase, ready: cacheRead, setLastPhase, savePreference }),
    [lastPhase, cacheRead, setLastPhase, savePreference],
  );

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error('useCustomer phải nằm trong <CustomerProvider>');
  return ctx;
}
