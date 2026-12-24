// The rules of a Practice by Part round: numbering, transcripts, scoring and what comes back.
//   npm run test:practice-round
import assert from 'node:assert/strict';
import { firstOutcome, roundQuestions, setsToRepeat, withAnswer } from '../web/features/practice/rules/round.js';

const script = (...texts) => texts.map((text) => ({ voice: 'source', text, pause: 0 }));
const talk = {
  id: 'talk', part: 4, audio: 'talk.mp3', script: script('M-Au: [71, 72] Hello.', 'Bye.'),
  questions: [71, 72].map((no) => ({ id: `t-q${no}`, no, part: 4, answer: 'A', stem: 'Who?', options: { A: 'x', B: 'y' } })),
};
const response = {
  id: 'response', part: 2, choices: ['A', 'B', 'C'],
  questions: [{ id: 'r-q8', no: 8, part: 2, answer: 'B', audio: 'r.mp3',
    script: script('Number 8:', 'Where is it?', 'W-Br', '(A) At noon.', 'B. Upstairs.', 'C) Yes.') }],
};
const passage = {
  id: 'passage', part: 6, passage: { images: ['p.png'] },
  questions: [131, 132].map((no) => ({ id: `p-q${no}`, no, part: 6, answer: 'C', options: { A: 'a', C: 'c' } })),
};

const questions = roundQuestions([talk, response, passage]);
assert.deepEqual(questions.map((question) => question.no), [1, 2, 3, 4, 5]);
assert.equal(questions[0].transcript, 'M-Au: Hello.\nBye.');
assert.deepEqual(questions[2].transcript, { Q: 'Where is it?', A: 'At noon.', B: 'Upstairs.', C: 'Yes.' });
assert.deepEqual(questions.slice(3).map((question) => question.stem), ['Blank 131', 'Blank 132']);
assert.equal(questions[3].transcript, null);

// Some scripts carry stray lines: Part 1 has no spoken question, and nothing after the choices belongs to one.
const photo = { id: 'photo', part: 1, questions: [{ id: 'f-q6', no: 6, part: 1, answer: 'A', script: script('Number 6:', 'stray', 'A. A man.', 'stray') }] };
assert.deepEqual(roundQuestions([photo])[0].transcript, { A: 'A man.' });
const noisy = { ...response, questions: [{ ...response.questions[0], script: script('Where is it?', 'A. At noon.', 'stray') }] };
assert.deepEqual(roundQuestions([noisy])[0].transcript, { Q: 'Where is it?', A: 'At noon.' });

let results = withAnswer({}, questions[0], 'B');
results = withAnswer(results, questions[0], 'A');
results = withAnswer(results, questions[2], 'B');
assert.deepEqual(results['t-q71'], { firstPicked: 'B', picked: 'A', correct: true, tries: 2 });
assert.deepEqual(questions.map((question) => firstOutcome(question, results)), ['wrong', 'blank', 'right', 'blank', 'blank']);
assert.deepEqual(setsToRepeat([talk, response, passage], results), [talk]);
console.log('✓ practice round: numbering, transcripts, first answers, whole groups come back');
