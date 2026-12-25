// The logo of each event. Imported, so browsers keep it for a year; apart from events.js, which Node scripts read too.
import originalMark from '@/public/brand/chicken-mark.webp';
import christmasMark from '@/public/brand/events/christmas-mark.webp';
import haGiangMark from '@/public/brand/events/ha-giang-mark.webp';
import midAutumnMark from '@/public/brand/events/mid-autumn-mark.webp';
import tetMark from '@/public/brand/events/tet-mark.webp';
import womenDayMark from '@/public/brand/events/women-day-mark.webp';

const EVENT_MARKS = {
  christmas: christmasMark,
  tet: tetMark,
  'mid-autumn': midAutumnMark,
  'women-day': womenDayMark,
  'ha-giang': haGiangMark,
};

/**
 * The mascot's head for the drawer logo, dressed for the running event.
 * @param {?string} eventId - "christmas"; null when no event runs.
 * @returns {string} The address of the picture, 96 px wide.
 */
export function mascotMarkOf(eventId) {
  return (EVENT_MARKS[eventId] ?? originalMark).src;
}
