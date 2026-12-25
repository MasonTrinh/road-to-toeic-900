// Acceptance checks for what the chicken's button says on its own: when, how often and the lines themselves.
//   node scripts/test-help-chat-bubble.mjs
import assert from 'node:assert/strict';
import { ABSOLUTELY_BANNED_PATTERNS, SWEAR_PATTERNS } from '../packages/shared/angryChicken/bannedWords.js';
import { GUEST_HELP_REMINDERS, HEAT, HELP_REMINDERS, TIME_GREETINGS } from '../packages/shared/angryChicken/lines.js';
import {
  bubbleText,
  chickenDayOf,
  dueBubble,
  recordAfterBubble,
  recordOfToday,
  timeSlotOf,
  WRONG_STREAK_FOR_HELP,
} from '../web/features/chicken/rules/helpChatBubble.js';
import { forgetWrongStreak, isLearnerStuck, noteWrongStreak } from '../web/features/chicken/state/wrongStreak.js';

const LONGEST_LINE = 50; // letters: two lines in the bubble of a 390px phone, measured on the mockup

const slots = {
  0: 'late',
  4: 'late',
  5: 'morning',
  10: 'morning',
  11: 'noon',
  14: 'afternoon',
  18: 'evening',
  23: 'late',
};
for (const [hour, slot] of Object.entries(slots)) assert.equal(timeSlotOf(at(1, Number(hour))), slot, `${hour}h`);
assert.equal(chickenDayOf(at(1, 23)), chickenDayOf(at(2, 4)), 'after midnight it is still the evening before');
assert.equal(chickenDayOf(at(2, 5)), chickenDayOf(at(1, 5)) + 1);
console.log('✓ the parts of the day; a new day starts at 5');

let record = recordOfToday(null, at(1, 8));
assert.equal(due(at(1, 8), record), 'morning');
record = recordAfterBubble(record, 'morning', at(1, 8));
assert.equal(due(at(1, 10), record), null, 'once in a part of the day');
assert.equal(due(at(1, 11), recordAfterBubble(recordOfToday(null, at(1, 10)), 'morning', at(1, 10))), null, 'too soon');
assert.equal(due(at(1, 12), record), 'noon');
record = recordAfterBubble(record, 'noon', at(1, 12));
assert.equal(due(at(1, 20), record), null, 'two greetings a day');
assert.equal(due(at(2, 6), recordOfToday(record, at(2, 6))), 'morning', 'again the next day');
assert.equal(due(at(1, 8), recordOfToday(null, at(1, 8)), { isWorkScreen: true }), null, 'no greeting while answering');
const lateAt = recordAfterBubble(recordOfToday(null, at(1, 23)), 'late', at(1, 23));
assert.equal(due(at(2, 3), recordOfToday(lateAt, at(2, 3))), null, 'one late greeting a night');
console.log('✓ a greeting: once in a part of the day, two a day, two hours apart, never while answering');

const stuck = { isStuck: true, isWorkScreen: true };
assert.equal(due(at(1, 20), record, stuck), 'help', 'also after the two greetings and while answering');
assert.equal(due(at(1, 20), recordAfterBubble(record, 'help', at(1, 20)), stuck), null, 'once a day');
assert.equal(due(at(1, 20), record, { ...stuck, canChat: false }), null, 'no offer where nobody can sign in');
const closed = { ...recordOfToday(null, at(1, 8)), isClosed: true };
assert.equal(due(at(1, 20), recordOfToday(closed, at(1, 20)), stuck), null, 'closed: quiet for the day');
assert.equal(due(at(2, 5), recordOfToday(closed, at(2, 5))), 'morning');
assert.equal(recordOfToday({ day: chickenDayOf(at(1, 8)) }, at(1, 8)).isClosed, false, 'a broken record is replaced');
console.log('✓ the offer to help: once a day; closing silences both until 5 the next morning');

noteWrongStreak(WRONG_STREAK_FOR_HELP - 1);
assert.equal(isLearnerStuck(), false);
noteWrongStreak(WRONG_STREAK_FOR_HELP);
noteWrongStreak(1); // another set starts counting from one
assert.equal(isLearnerStuck(), true);
noteWrongStreak(0);
assert.equal(isLearnerStuck(), false, 'a right answer ends it');
noteWrongStreak(WRONG_STREAK_FOR_HELP);
forgetWrongStreak();
assert.equal(isLearnerStuck(), false);
console.log('✓ stuck: five wrong answers in a row, until a right one');

const pools = [...Object.values(TIME_GREETINGS), HELP_REMINDERS, GUEST_HELP_REMINDERS];
const texts = pools.flatMap((pool) => Object.values(pool).flat());
assert.equal(new Set(texts).size, texts.length, 'no line twice');
for (const pool of pools)
  for (const heat of Object.values(HEAT)) {
    assert.ok(pool[heat].length > 1);
    const banned =
      heat === HEAT.GRUMPY ? [...ABSOLUTELY_BANNED_PATTERNS, ...SWEAR_PATTERNS] : ABSOLUTELY_BANNED_PATTERNS;
    for (const text of pool[heat]) {
      assert.ok(!banned.some((pattern) => pattern.test(text.normalize('NFC'))), `banned word in: ${text}`);
      assert.ok(text.length <= LONGEST_LINE, `too long: ${text}`);
    }
  }
for (const pool of [HELP_REMINDERS, GUEST_HELP_REMINDERS])
  for (const text of Object.values(pool).flat()) assert.match(text, /bấm/i, 'says that a tap opens the chat');
const said = { kind: 'late', heat: HEAT.GRUMPY, isGuest: false };
assert.notEqual(bubbleText({ ...said, now: at(1, 23) }), bubbleText({ ...said, now: at(2, 23) }));
assert.ok(GUEST_HELP_REMINDERS[1].includes(bubbleText({ kind: 'help', heat: 1, isGuest: true, now: at(1, 9) })));
console.log('✓ lines: no banned word, no swear word at heat 1, two lines on a phone, another one each day');

/**
 * A moment on the device's clock.
 * @param {number} day - of March 2026
 * @param {number} hour - 0 to 23
 * @returns {Date} that hour sharp
 */
function at(day, hour) {
  return new Date(2026, 2, day, hour);
}

/**
 * dueBubble on a list screen for a learner who can chat, unless told otherwise.
 * @param {Date} now - the moment
 * @param {object} today - a BubbleRecord
 * @param {object} [changes] - other fields of the moment
 * @returns {?string} the kind of bubble
 */
function due(now, today, changes = {}) {
  return dueBubble({ now, record: today, isStuck: false, isWorkScreen: false, canChat: true, ...changes });
}
