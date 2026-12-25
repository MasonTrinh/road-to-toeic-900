'use client';

// Preferences tied to the LEARNER, not the browser: current Phase, palette, design and the percent done
// of each lesson. A signed-in learner keeps them in `customer/{uid}`, so they follow them to another machine; the
// cloud is the source of truth and wins when the doc arrives (rules: cloudPreferences.js, useDayPercent.js).
//
// NOT SIGNED IN (anonymous session): stored on this device only, the cloud is not touched. Each browser creates
// its own anonymous uid, so a doc would be junk nobody reuses. The device's values go up once after sign-in.
// The device copy (localCustomer.js) also lets the home page draw its Phase and bars before the network answers.
//
// Writes are RARE: where the learner makes a choice, plus a one-time seed when the doc lacks a value.
//   · Phase: `setLastPhase`, on a Phase tab click, only if the value changes
//   · palette and design: `savePreference`, from the Settings dialog
//   · percent done per lesson: `setDayPercent`, from the open lesson (batched by useDayPercent)

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { validPhase } from '@road-to-toeic/shared/customer.js';
import { useAuth } from '@/features/auth/AuthProvider';
import { saveDesign, savedDesign } from '@/features/appearance/designs';
import { loadDesign } from '@/features/appearance/loadDesign';
import { applyPalette, currentPalette, paletteOf } from '@/features/appearance/palettes';
import { getCustomer, saveCustomer } from '@/adapters/resources/customer';
import { preferencesFromCloud } from './cloudPreferences';
import { readLocalCustomer, writeLocalCustomer } from './localCustomer';
import { useDayPercent } from './useDayPercent';

const CustomerContext = createContext(null);

export function CustomerProvider({ children }) {
  const router = useRouter();
  const { uid, anonymous, ready: authReady, cloud } = useAuth();
  const signedIn = Boolean(cloud && uid && !anonymous); // only then does anything go to the cloud

  const [lastPhase, setLastPhaseState] = useState(null);
  const [localRead, setLocalRead] = useState(false);
  const save = useCallback((patch) => saveCustomer(uid, patch), [uid]);
  const percent = useDayPercent({ signedIn, save });
  const { dayPercent, setDayPercent, restore, forget, mergeCloud, markSaved } = percent;

  // Latest values for async closures, without re-running the effects.
  const phaseRef = useRef(null);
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

  const savePreference = useCallback(
    (patch) => {
      if (!signedIn) return; // not signed in: this device only
      save(patch).catch((error) => console.warn('[customer] không ghi được tuỳ chọn:', error.message));
    },
    [signedIn, save],
  );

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
    const designAtStart = savedDesign();
    /**
     * Switches this device to the account's design, once it is downloaded.
     * @param {string} id - "neo"
     * @returns {Promise<void>} Rejects without a connection: the page keeps its design.
     */
    async function followCloudDesign(id) {
      await loadDesign(id);
      if (!alive || savedDesign() !== designAtStart) return; // signed out, or the learner has just picked one here
      saveDesign(id);
      router.refresh();
    }

    getCustomer(uid)
      .then((doc) => {
        if (!alive) return;
        const {
          apply,
          seed: { design, ...seed },
        } = preferencesFromCloud(doc, {
          palette: paletteOf(currentPalette()),
          design: savedDesign(),
          phase: phaseRef.current,
          phaseTouched: phaseTouched.current,
        });
        if (apply.palette) applyPalette(apply.palette);
        if (apply.design) {
          followCloudDesign(apply.design).catch((error) =>
            console.warn('[customer] design not loaded:', error.message),
          );
        }
        if (apply.lastPhase) {
          phaseRef.current = apply.lastPhase;
          setLastPhaseState(apply.lastPhase);
        }

        const onlyHere = mergeCloud(doc?.dayPercent);
        if (Object.keys(onlyHere).length) seed.dayPercent = onlyHere;

        // On its own: an API that does not know the field refuses the whole request it is in.
        if (design) savePreference({ design });

        // New learner (or an old doc without preferences): push this device's values up ONCE.
        if (Object.keys(seed).length) {
          save(seed)
            .then(() => markSaved(seed.dayPercent))
            .catch(() => {});
        }
      })
      .catch((e) => console.warn('[customer] không đọc được tuỳ chọn:', e.message));

    return () => {
      alive = false;
    };
  }, [cloud, authReady, uid, anonymous, save, savePreference, router, forgetLearner, mergeCloud, markSaved]);

  const setLastPhase = useCallback(
    (phase) => {
      if (!validPhase(phase)) return;
      phaseTouched.current = true;
      if (phase === phaseRef.current) return; // unchanged, so no write
      phaseRef.current = phase;
      setLastPhaseState(phase);
      savePreference({ lastPhase: phase });
    },
    [savePreference],
  );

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
