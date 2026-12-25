// When the chicken's button speaks on its own, and what it says: a greeting by time of day or an offer to help. Rare on
// purpose. No React: scripts/test-help-chat-bubble.mjs runs it.
import {
  GUEST_HELP_REMINDERS,
  HELP_REMINDERS,
  TIME_GREETINGS,
} from '../../../../packages/shared/angryChicken/lines.js';

// Every number here is PROVISIONAL: picked with the owner on a mockup, not measured.
export const WRONG_STREAK_FOR_HELP = 5;
export const MAX_GREETINGS_A_DAY = 2;
export const HOURS_BETWEEN_GREETINGS = 2;
export const DAY_START_HOUR = 5; // so the hours after midnight still belong to the evening before
/** Hour each part of the day starts at, on the device's clock. Before the first one it is still "late". */
const SLOT_STARTS = [
  ['late', 23], // clean-code-ok: this table names the hours
  ['evening', 18], // clean-code-ok: this table names the hours
  ['afternoon', 14], // clean-code-ok: this table names the hours
  ['noon', 11], // clean-code-ok: this table names the hours
  ['morning', DAY_START_HOUR],
];
const MS_PER_HOUR = 3_600_000;
const HOURS_PER_DAY = 24;

/**
 * The part of the day.
 * @param {Date} now - read in the device's time zone
 * @returns {'morning'|'noon'|'afternoon'|'evening'|'late'} a key of TIME_GREETINGS
 */
export function timeSlotOf(now) {
  return SLOT_STARTS.find(([, startHour]) => now.getHours() >= startHour)?.[0] ?? 'late';
}

/**
 * The number of the chicken's day, which starts at DAY_START_HOUR.
 * @param {Date} now - read in the device's time zone
 * @returns {number} one more each day
 */
export function chickenDayOf(now) {
  const date = new Date(now);
  if (date.getHours() < DAY_START_HOUR) date.setDate(date.getDate() - 1);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / (HOURS_PER_DAY * MS_PER_HOUR);
}

/**
 * What was said today.
 * @param {?BubbleRecord} stored - of this device, maybe of an earlier day or unreadable
 * @param {Date} now - the device's time
 * @returns {BubbleRecord} an empty record on a new day
 * @typedef {{day: number, greetedSlots: string[], lastGreetedAt: number, hasOfferedHelp: boolean, isClosed: boolean}}
 *   BubbleRecord
 */
export function recordOfToday(stored, now) {
  const day = chickenDayOf(now);
  if (stored?.day === day && Array.isArray(stored.greetedSlots)) return stored;
  return { day, greetedSlots: [], lastGreetedAt: 0, hasOfferedHelp: false, isClosed: false };
}

/**
 * What the button would say now, if the page has room for it.
 * @param {{now: Date, record: BubbleRecord, isStuck: boolean, isWorkScreen: boolean, canChat: boolean}} moment -
 *   `record` of today; `isWorkScreen`: answering or reading, no greeting there; `canChat`: signed in or able to
 * @returns {?('help'|'morning'|'noon'|'afternoon'|'evening'|'late')} null to stay quiet
 */
export function dueBubble({ now, record, isStuck, isWorkScreen, canChat }) {
  if (record.isClosed) return null;
  if (isStuck && canChat && !record.hasOfferedHelp) return 'help';
  const slot = timeSlotOf(now);
  const isTooSoon = now.getTime() - record.lastGreetedAt < HOURS_BETWEEN_GREETINGS * MS_PER_HOUR;
  const isEnough = record.greetedSlots.length >= MAX_GREETINGS_A_DAY;
  return isWorkScreen || isTooSoon || isEnough || record.greetedSlots.includes(slot) ? null : slot;
}

/**
 * The record once a bubble was shown.
 * @param {BubbleRecord} record - of today
 * @param {string} kind - from dueBubble
 * @param {Date} now - the device's time
 * @returns {BubbleRecord} a new record
 */
export function recordAfterBubble(record, kind, now) {
  if (kind === 'help') return { ...record, hasOfferedHelp: true };
  return { ...record, greetedSlots: [...record.greetedSlots, kind], lastGreetedAt: now.getTime() };
}

/**
 * The words. The day picks the line, so the same one never comes two days in a row and nothing has to be remembered.
 * @param {{kind: string, heat: number, isGuest: boolean, now: Date}} bubble - `kind` from dueBubble, `heat` 1 to 3
 * @returns {string} Vietnamese text
 */
export function bubbleText({ kind, heat, isGuest, now }) {
  const reminders = isGuest ? GUEST_HELP_REMINDERS : HELP_REMINDERS;
  const lines = (kind === 'help' ? reminders : TIME_GREETINGS[kind])[heat];
  return lines[chickenDayOf(now) % lines.length];
}
