import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assemble } from '../web/features/lesson/schema.js';
import { isGradable } from '../web/features/listening/rules.js';
import { translate } from '../web/features/language/translate.js';
import { mediaChecker } from './lib/media.mjs';

const hasMedia = await mediaChecker();
const read=name=>JSON.parse(readFileSync(`content/day-18/${name}.json`,'utf8'));
const day=assemble('day-18',{day:read('day'),theory:read('theory'),vocabulary:read('vocabulary'),listening:read('listening'),exercises:read('exercises')});
assert.equal(day.no,18);assert.equal(day.phase,2);
assert.deepEqual(day.collections,['theory','vocabulary','listening','exercises']);
assert.deepEqual(day.exercises.map(s=>s.questions.length),[3,3,3,4,4,4],'Drive Part 7 Unit 4: 6 passages, 21 questions');
for(const q of day.exercises.flatMap(s=>s.questions)){assert.ok(['A','B','C','D'].includes(q.answer));assert.ok(q.passage.text&&q.vi&&q.explain);}
assert.deepEqual(day.listening.map(s=>s.questions.length),[6,6,25,25,47]);
const questions=day.listening.flatMap(s=>s.questions);
assert.equal(questions.length,109);assert.equal(new Set(questions.map(q=>q.id)).size,109);
for(const set of day.listening){
 for(const q of set.questions){
  assert.ok(hasMedia(q.audio));
  assert.ok(q.transcript && !q.transcript.raw);
  if(isGradable(set)){
   assert.ok(set.choices.includes(q.answer));
   for(const letter of set.choices)assert.ok(q.transcript[letter]);
   if(set.part===1)assert.ok(hasMedia(q.image));
   else assert.ok(q.transcript.Q);
  }
 }
}
const words=day.listening.at(-1);
assert.ok(!isGradable(words));
for(const q of words.questions){assert.equal(typeof q.transcript,'string');assert.ok(q.transcriptVi);}
assert.equal(words.questions[0].transcript,'aisle');assert.equal(words.questions[26].transcript,'mail');assert.equal(words.questions[45].transcript,'weight');
assert.equal(day.vocabulary.length,57);assert.equal(new Set(day.vocabulary.map(q=>q.word)).size,57);
assert.equal(day.vocabulary.filter(q=>q.word==='artificial').length,1,'One artificial card, no duplicate');
for(const v of day.vocabulary){for(const accent of ['uk','us'])assert.ok(hasMedia(v.voice[accent]));}
assert.ok(hasMedia('/assets/day-18/flashcard.pdf'));
assert.equal(day.theory.length,8);
for(const label of [day.subtitle,...day.theory.map(b=>b.title),...day.theory.flatMap(b=>Object.keys(b.groups||{})),...day.listening.flatMap(s=>[s.title,s.subtitle]),...day.exercises.map(s=>s.title)]){
 for(const locale of ['vi','zh','ko'])assert.notEqual(translate(locale,label),label,`Missing ${locale}: ${label}`);
}
console.log('✓ Day 18: 21 Part 7 reading questions with AI keys, 109 original audio clips, 62 AI keys, 47 reviewed dictations, 57 unique words with both voices, noun guide and UI translations');
