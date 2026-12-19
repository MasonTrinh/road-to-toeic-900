'use client';

// Lesson content for the UI: takes raw data from web/adapters/resources/content.js and assembles
// it into lessons. The calls to the API live in web/adapters/.
//
// Content is read from Firestore ONLY. Deliberately no bundled copy in the app or in git:
// a bundle would expose everything (answers, transcripts, tests) to anyone who downloads
// the JS. Without Firebase config or network, no lessons show up.
//
// Images and audio are NOT here: they are on the CDN (Hugging Face), the JSON only holds URLs.

import { fetchDayFiles, listDayMeta } from '@/adapters/resources/content';
import { assemble } from '../rules/schema';
import { englishMetadata } from '@/shared/lib/text/englishLabels';

const COLLECTIONS = [
  'grammar',
  'theory',
  'vocabulary',
  'listening',
  'exercises',
];

/**
 * Cache by slug. contentService prefers bundles/{slug} and only without a bundle reads
 * days/{slug} and the child documents in collections.
 */
const dayCache = new Map();
export function fetchDay(slug) {
  // Reopening a lesson in the same session does not read Firestore again (content is the same for everyone).
  if (!dayCache.has(slug)) {
    const request = fetchDayFiles(slug, COLLECTIONS)
      .then((files) => (files ? assemble(slug, files) : null))
      .then((day) => {
        if (!day) dayCache.delete(slug); // empty or failed, retry next time
        return day;
      })
      .catch((e) => {
        dayCache.delete(slug);
        throw e;
      });
    dayCache.set(slug, request);
  }
  return dayCache.get(slug);
}

/**
 * The SHORT lesson list for the drawer: slug, number, title, and which collections each
 * lesson has, enough to build the navigation tree.
 *
 * Deliberately does NOT load content: the drawer is on every page, and fetchDay pulls
 * vocabulary and listening for a lesson. That would be one full load per lesson on every
 * page just to draw a few lines of text.
 *
 * The home page (Phase tabs, counts) and the drawer need the same list, so it is fetched
 * once and shared, else every page load reads all `days` docs twice. An empty or failed
 * result is NOT cached, so the next call retries.
 */
let indexRequest = null;
export function fetchDayIndex() {
  if (!indexRequest) {
    indexRequest = loadDayIndex()
      .then((list) => {
        if (!list.length) indexRequest = null;
        return list;
      })
      .catch((e) => {
        indexRequest = null;
        throw e;
      });
  }
  return indexRequest;
}

async function loadDayIndex() {
  return (await listDayMeta())
    .map((doc) => englishMetadata(doc))
    .map(({ slug, no, title, subtitle, phase, exerciseLabel, collections, counts }) => ({
      slug, no, title, subtitle, phase, exerciseLabel, collections: collections || [], counts: counts || {},
    }))
    .sort((a, b) => (a.no || 0) - (b.no || 0));
}
