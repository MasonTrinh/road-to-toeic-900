// Saved words as a flashcard deck: the word list rule and the ?source= tab reader.
//   node scripts/test-saved-cards.mjs
import assert from 'node:assert/strict';
import { ALL, MINE, STARRED, contextSentence, ownWords, tabFromSource } from '../web/features/vocabulary/rules/savedWords.js';

const T1 = '2026-12-14T10:00:00.000Z';
const T2 = '2026-12-14T11:00:00.000Z';
const T3 = '2026-12-14T12:00:00.000Z';
const E = (createdAt) => ({ word: 'w', meaningVi: 'm', ipa: { uk: '', us: '' }, example: { en: '', vi: '' }, createdAt });

// U1 zero
assert.deepEqual(ownWords({ word: {} }), []);

// U2 one
assert.deepEqual(ownWords({ word: { 'my-a': E(T1) } }), [{ ...E(T1), id: 'my-a', no: 1, day: 'mine', image: null, own: true }]);

// U3 newest first
const many = ownWords({ word: { 'my-a': E(T1), 'my-c': E(T3), 'my-b': E(T2) } });
assert.deepEqual(many.map((w) => w.id), ['my-c', 'my-b', 'my-a']);
assert.deepEqual(many.map((w) => w.no), [1, 2, 3]);

// U4 tombstone
assert.deepEqual(ownWords({ word: { 'my-a': E(T1), 'my-b': null } }).map((w) => w.id), ['my-a']);

// U5 source mine
assert.equal(tabFromSource('mine'), MINE);
assert.equal(tabFromSource('all'), ALL);
assert.equal(tabFromSource('starred'), STARRED);

// U6 unknown or absent source falls back to Starred
for (const source of ['xyz', '', null, 'review', '2']) assert.equal(tabFromSource(source), STARRED, String(source));

// U7 context sentence
const PARA = 'A meeting refers to a gathering with a specific agenda and not just mere gathering of people casually talking to each other.[2] Meetings may occur face-to-face or virtually, as mediated by communications technology, such as a telephone conference call, a skyped conference call or a videoconference.';
const FIRST = 'A meeting refers to a gathering with a specific agenda and not just mere gathering of people casually talking to each other.';
assert.equal(contextSentence(PARA, 'agenda'), FIRST);
assert.equal(contextSentence(PARA, 'virtually'), 'Meetings may occur face-to-face or virtually, as mediated by communications technology, such as a telephone conference call, a skyped conference call or a videoconference.');
assert.equal(contextSentence(PARA, 'zebra'), FIRST);
assert.equal(contextSentence('', 'agenda'), '');
assert.equal(contextSentence('Fine.[citation needed] Other.', 'fine'), 'Fine.');

console.log('saved-cards: ok');
