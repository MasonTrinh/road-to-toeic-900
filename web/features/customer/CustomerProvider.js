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
//   · percent done per lesson (`dayPercent`): `setDayPercent`, from the lesson that is open,
//     batched, only for the days whose percent changed
// Opening a lesson writes nothing unless its percent changed.
//
// `dayPercent` lets the home page draw its progress bars without loading any lesson content.
// It is always RECOMPUTED from the merged progress of the open lesson, never counted up, so two
// devices cannot add up wrongly. It is display-only: a day nobody opened keeps its old number.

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
const validDay = (slug) => /^day-\d{1,3}$/.test(slug);
const validPercent = (n) => Number.isInteger(n) && n >= 0 && n <= 100;
const percentsOf = (map) => Object.fromEntries(Object.entries(map && typeof map === 'object' ? map : {}).filter(([slug, n]) => validDay(slug) && validPercent(n)));

const SAVE_DELAY = 4000; // one write for a burst of answers

function readCache() {
  try {
    const cached = JSON.parse(window.localStorage.getItem(CACHE_KEY) || '{}');
    return { phase: validPhase(cached.lastPhase) ? cached.lastPhase : null, dayPercent: percentsOf(cached.dayPercent) };
  } catch {
    return { phase: null, dayPercent: {} };
  }
}
function writeCache(phase, dayPercent) {
  try {
    if (phase || Object.keys(dayPercent).length) window.localStorage.setItem(CACHE_KEY, JSON.stringify({ lastPhase: phase || undefined, dayPercent }));
    else window.localStorage.removeItem(CACHE_KEY);
  } catch { /* Only a cache, losing it is fine. */ }
}

export function CustomerProvider({ children }) {
  const { uid, anonymous, ready: authReady, cloud } = useAuth();
  const { locale, setLocale } = useLanguage();

  const [lastPhase, setLastPhaseState] = useState(null);
  const [dayPercent, setDayPercentState] = useState({});
  const [cacheRead, setCacheRead] = useState(false);

  // Latest values for async closures, without re-running the effect.
  const phaseRef = useRef(null);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  // The learner already picked a Phase this visit: a late cloud doc must not override it.
  const touched = useRef(false);
  const lastUid = useRef(null);
  const dayPercentRef = useRef({});
  const cloudPercentRef = useRef({}); // what the cloud is known to hold
  const editedDays = useRef(new Set()); // days computed this visit: a late cloud doc must not override them
  const pendingPercent = useRef({});
  const saveTimer = useRef(null);

  const persist = useCallback(() => writeCache(phaseRef.current, dayPercentRef.current), []);

  useEffect(() => {
    const cached = readCache();
    phaseRef.current = cached.phase;
    dayPercentRef.current = cached.dayPercent;
    setLastPhaseState(cached.phase);
    setDayPercentState(cached.dayPercent);
    setCacheRead(true);
  }, []);

  const forgetLearner = useCallback(() => {
    clearTimeout(saveTimer.current);
    pendingPercent.current = {};
    cloudPercentRef.current = {};
    editedDays.current = new Set();
    dayPercentRef.current = {};
    phaseRef.current = null;
    touched.current = false;
    setLastPhaseState(null);
    setDayPercentState({});
    persist();
  }, [persist]);

  // Load the learner's doc once we know who it is and they are really signed in. On user
  // change or sign-out, drop the previous learner's Phase and percents first.
  useEffect(() => {
    if (!cloud || !authReady || !uid) return undefined;

    if (anonymous) {
      if (lastUid.current) forgetLearner(); // just signed out
      lastUid.current = null;
      return undefined;
    }

    if (lastUid.current && lastUid.current !== uid) forgetLearner();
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
            persist();
          }
        } else if (phaseRef.current) {
          seed.lastPhase = phaseRef.current;
        }

        // Percents: the cloud wins, except for days computed on this device this visit.
        // Days only this device has (guest progress, or a learner from before this field) go up once.
        const cloudPercent = percentsOf(doc?.dayPercent);
        const merged = { ...dayPercentRef.current, ...cloudPercent };
        for (const slug of editedDays.current) merged[slug] = dayPercentRef.current[slug];
        const missing = Object.fromEntries(Object.entries(merged).filter(([slug, n]) => cloudPercent[slug] !== n));
        cloudPercentRef.current = cloudPercent;
        dayPercentRef.current = merged;
        setDayPercentState(merged);
        persist();
        if (Object.keys(missing).length) seed.dayPercent = missing;

        // New learner (or an old doc without preferences): push the local values up ONCE.
        if (Object.keys(seed).length) {
          saveCustomer(uid, seed)
            .then(() => Object.assign(cloudPercentRef.current, seed.dayPercent))
            .catch(() => {});
        }
      })
      .catch((e) => console.warn('[customer] không đọc được tuỳ chọn:', e.message));

    return () => {
      alive = false;
    };
  }, [cloud, authReady, uid, anonymous, setLocale, forgetLearner, persist]);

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
    persist();
    savePreference({ lastPhase: phase });
  }, [savePreference, persist]);

  const flushPercent = useCallback(() => {
    clearTimeout(saveTimer.current);
    const batch = pendingPercent.current;
    pendingPercent.current = {};
    if (!cloud || !uid || anonymous || !Object.keys(batch).length) return;
    saveCustomer(uid, { dayPercent: batch })
      .then(() => Object.assign(cloudPercentRef.current, batch))
      .catch((e) => console.warn('[customer] không ghi được % bài học:', e.message)); // not in cloudPercentRef, so the next change tries again
  }, [cloud, uid, anonymous]);

  /** Records the percent done of one lesson, computed by the caller from the merged progress. */
  const setDayPercent = useCallback((slug, percent) => {
    if (!validDay(slug) || !validPercent(percent)) return;
    editedDays.current.add(slug);
    if (dayPercentRef.current[slug] !== percent) {
      dayPercentRef.current = { ...dayPercentRef.current, [slug]: percent };
      setDayPercentState(dayPercentRef.current);
      persist();
    }
    if (!cloud || !uid || anonymous || cloudPercentRef.current[slug] === percent) return; // guests: this device only
    pendingPercent.current[slug] = percent;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flushPercent, SAVE_DELAY);
  }, [cloud, uid, anonymous, persist, flushPercent]);

  // Leaving the tab: write what is waiting.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flushPercent(); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [flushPercent]);

  const value = useMemo(
    () => ({ lastPhase, dayPercent, ready: cacheRead, setLastPhase, setDayPercent, savePreference }),
    [lastPhase, dayPercent, cacheRead, setLastPhase, setDayPercent, savePreference],
  );

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error('useCustomer phải nằm trong <CustomerProvider>');
  return ctx;
}
