'use client';

// Preferences tied to the LEARNER, not the browser: current Phase, language, palette and the percent done of
// each lesson. A signed-in learner keeps them in `customer/{uid}`, so they follow them to another machine; the
// cloud is the source of truth and wins when the doc arrives (rules: cloudPreferences.js, useDayPercent.js).
//
// NOT SIGNED IN (anonymous session): stored on this device only, the cloud is not touched. Each browser creates
// its own anonymous uid, so a doc would be junk nobody reuses. The device's values go up once after sign-in.
// The device copy (localCustomer.js) also lets the home page draw its Phase and bars before the network answers.
//
// Writes are RARE: where the learner makes a choice, plus a one-time seed when the doc lacks a value.
//   · Phase: `setLastPhase`, on a Phase tab click, only if the value changes
//   · language, palette: `savePreference`, from the Settings dialog
//   · percent done per lesson: `setDayPercent`, from the open lesson (batched by useDayPercent)

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { validPhase } from '@road-to-toeic/shared/customer.js';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLanguage } from '@/features/language/LanguageProvider';
import { applyPalette, currentPalette, paletteOf } from '@/features/appearance/palettes';
import { getCustomer, saveCustomer } from '@/adapters/resources/customer';
import { preferencesFromCloud } from './cloudPreferences';
import { readLocalCustomer, writeLocalCustomer } from './localCustomer';
import { useDayPercent } from './useDayPercent';

const CustomerContext = createContext(null);

export function CustomerProvider({ children }) {
  const { uid, anonymous, ready: authReady, cloud } = useAuth();
  const { locale, setLocale } = useLanguage();
  const signedIn = Boolean(cloud && uid && !anonymous); // only then does anything go to the cloud

  const [lastPhase, setLastPhaseState] = useState(null);
  const [localRead, setLocalRead] = useState(false);
  const percent = useDayPercent({ signedIn, save: saveCustomer });
  const { dayPercent, setDayPercent, restore, forget, mergeCloud, markSaved } = percent;

  // Latest values for async closures, without re-running the effects.
  const phaseRef = useRef(null);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const phaseTouched = useRef(false); // the learner picked a Phase this visit: a late cloud doc must not override it
  const lastUid = useRef(null);

  // Start from what this device remembers; from then on, keep it in step with the state.
  useEffect(() => {
    const local = readLocalCustomer();
    phaseRef.current = local.phase;
    setLastPhaseState(local.phase);
    restore(local.dayPercent);
    setLocalRead(true);
  }, [restore]);

  useEffect(() => {
    if (localRead) writeLocalCustomer({ phase: lastPhase, dayPercent });
  }, [localRead, lastPhase, dayPercent]);

  const forgetLearner = useCallback(() => {
    forget();
    phaseRef.current = null;
    phaseTouched.current = false;
    setLastPhaseState(null);
  }, [forget]);

  // Load the learner's doc once we know who it is and they are really signed in. On user change or sign-out,
  // drop the previous learner's Phase and percents first.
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
    getCustomer()
      .then((doc) => {
        if (!alive) return;
        const { apply, seed } = preferencesFromCloud(doc, {
          locale: localeRef.current,
          palette: paletteOf(currentPalette()),
          phase: phaseRef.current,
          phaseTouched: phaseTouched.current,
        });
        if (apply.locale) setLocale(apply.locale);
        if (apply.palette) applyPalette(apply.palette);
        if (apply.lastPhase) {
          phaseRef.current = apply.lastPhase;
          setLastPhaseState(apply.lastPhase);
        }

        const onlyHere = mergeCloud(doc?.dayPercent);
        if (Object.keys(onlyHere).length) seed.dayPercent = onlyHere;

        // New learner (or an old doc without preferences): push this device's values up ONCE.
        if (Object.keys(seed).length) {
          saveCustomer(seed)
            .then(() => markSaved(seed.dayPercent))
            .catch(() => {});
        }
      })
      .catch((e) => console.warn('[customer] không đọc được tuỳ chọn:', e.message));

    return () => {
      alive = false;
    };
  }, [cloud, authReady, uid, anonymous, setLocale, forgetLearner, mergeCloud, markSaved]);

  const savePreference = useCallback((patch) => {
    if (!signedIn) return; // not signed in: this device only
    saveCustomer(patch).catch((e) => console.warn('[customer] không ghi được tuỳ chọn:', e.message));
  }, [signedIn]);

  const setLastPhase = useCallback((phase) => {
    if (!validPhase(phase)) return;
    phaseTouched.current = true;
    if (phase === phaseRef.current) return; // unchanged, so no write
    phaseRef.current = phase;
    setLastPhaseState(phase);
    savePreference({ lastPhase: phase });
  }, [savePreference]);

  const value = useMemo(
    () => ({ lastPhase, dayPercent, ready: localRead, setLastPhase, setDayPercent, savePreference }),
    [lastPhase, dayPercent, localRead, setLastPhase, setDayPercent, savePreference],
  );

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error('useCustomer phải nằm trong <CustomerProvider>');
  return ctx;
}
