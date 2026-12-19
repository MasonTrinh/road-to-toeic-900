'use client';

// The percent done of each lesson (`dayPercent`), which lets the home page draw its bars without loading any lesson.
//
// A day's percent is always RECOMPUTED by the open lesson from the merged progress, never counted up, so two devices
// cannot add up wrongly. It is display-only: a day nobody opened keeps its old number.
//
// Writes to the cloud are batched: a burst of answers makes one request SAVE_DELAY after the last change, or at once
// when the tab is hidden. Only days whose percent differs from what the cloud holds are sent.

import { useCallback, useEffect, useRef, useState } from 'react';
import { cleanDayPercent, validLessonSlug, validPercent } from '@road-to-toeic/shared/customer.js';

const SAVE_DELAY = 4000;

/**
 * @param {boolean} signedIn only a signed-in learner writes to the cloud; a guest keeps percents on this device
 * @param {(patch: object) => Promise} save writes a patch to the learner's doc (api/resources/customer.js)
 */
export function useDayPercent({ signedIn, save }) {
  const [dayPercent, setState] = useState({});
  const valueRef = useRef({}); // the latest value, for async closures
  const cloudRef = useRef({}); // what the cloud is known to hold
  const editedRef = useRef(new Set()); // days computed this visit: a late cloud doc must not override them
  const pendingRef = useRef({}); // changed days waiting to be written
  const timerRef = useRef(null);

  const replace = useCallback((next) => {
    valueRef.current = next;
    setState(next);
  }, []);

  const flush = useCallback(() => {
    clearTimeout(timerRef.current);
    const batch = pendingRef.current;
    pendingRef.current = {};
    if (!signedIn || !Object.keys(batch).length) return;
    save({ dayPercent: batch })
      .then(() => Object.assign(cloudRef.current, batch))
      .catch((e) => console.warn('[customer] không ghi được % bài học:', e.message)); // not in cloudRef, so the next change tries again
  }, [signedIn, save]);

  /** Records the percent done of one lesson, computed by the caller from the merged progress. */
  const setDayPercent = useCallback((slug, percent) => {
    if (!validLessonSlug(slug) || !validPercent(percent)) return;
    editedRef.current.add(slug);
    if (valueRef.current[slug] !== percent) replace({ ...valueRef.current, [slug]: percent });
    if (!signedIn || cloudRef.current[slug] === percent) return;
    pendingRef.current[slug] = percent;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, SAVE_DELAY);
  }, [signedIn, replace, flush]);

  /** Starts from the percents this device remembers (see localCustomer.js). */
  const restore = replace;

  /** Another learner is signing in: drop everything of the previous one. */
  const forget = useCallback(() => {
    clearTimeout(timerRef.current);
    pendingRef.current = {};
    cloudRef.current = {};
    editedRef.current = new Set();
    replace({});
  }, [replace]);

  /**
   * Takes the cloud's percents: the cloud wins, except for days computed on this device this visit.
   * @returns {object} the days only this device has (guest progress, or a learner from before this field): send them up once
   */
  const mergeCloud = useCallback((cloudMap) => {
    const cloud = cleanDayPercent(cloudMap);
    const merged = { ...valueRef.current, ...cloud };
    for (const slug of editedRef.current) merged[slug] = valueRef.current[slug];
    const onlyHere = Object.fromEntries(Object.entries(merged).filter(([slug, n]) => cloud[slug] !== n));
    cloudRef.current = cloud;
    replace(merged);
    return onlyHere;
  }, [replace]);

  /** Notes that the cloud now holds these days. */
  const markSaved = useCallback((saved) => Object.assign(cloudRef.current, saved), []);

  // Leaving the tab: write what is waiting.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [flush]);

  return { dayPercent, setDayPercent, restore, forget, mergeCloud, markSaved };
}
