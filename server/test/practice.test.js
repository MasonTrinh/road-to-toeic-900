import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { fakeContentRepository } from './fakes.js';
import { PAPERS_PER_ROUND, drawPracticeSets } from '../src/rules/practiceRules.js';
import { contentRepository } from '../src/repositories/contentRepository.js';

const PART_SIZES = { 1: [6], 2: [25], 3: [3, 3, 3], 4: [3, 3, 3], 5: [30], 6: [4, 4, 4, 4], 7: [2, 3, 4, 5, 5] };

/** A small paper: `PART_SIZES` gives the number of questions in each set of a Part. */
function samplePaper(form) {
  let no = 0;
  const sets = Object.entries(PART_SIZES).flatMap(([part, sizes]) =>
    sizes.map((size, index) => ({
      id: `${form}-p${part}-${index}`,
      part: Number(part),
      questions: Array.from({ length: size }, () => {
        no += 1;
        return { id: `${form}-q${no}`, no, answer: 'A' };
      }),
    })),
  );
  return { form, sets };
}

/** Content with ten papers; `forms` lists which ones were read. */
function tenPapers() {
  const forms = [];
  return {
    ...fakeContentRepository(),
    forms,
    async listExamForms() {
      return Array.from({ length: 10 }, (_, index) => `test-${index}`);
    },
    async readExamDocument(form) {
      forms.push(form);
      return samplePaper(form);
    },
  };
}

const questionIds = (sets) => sets.flatMap((set) => set.questions.map((question) => question.id));

test('every Part gives at least the asked number, whole sets, no question twice', async () => {
  const app = await testApp({ contentRepository: tenPapers() });
  for (const part of [1, 2, 3, 4, 5, 6, 7]) {
    for (const count of [10, 20]) {
      const response = await app.inject(`/app/v1/practice-questions?part=${part}&count=${count}`);
      assert.equal(response.statusCode, 200);
      const { sets } = response.json();
      const ids = questionIds(sets);
      assert.ok(ids.length >= count, `part ${part}: ${ids.length} < ${count}`);
      assert.ok(ids.length - sets.at(-1).questions.length < count, 'stops as soon as there are enough');
      assert.equal(new Set(ids).size, ids.length);
      assert.ok(sets.every((set) => set.part === part));
      if ([1, 2, 5].includes(part)) assert.ok(sets.every((set) => set.questions.length === 1));
      else assert.ok(sets.every((set) => PART_SIZES[part].includes(set.questions.length)));
    }
  }
});

test('a round reads a few papers only, and is never cached', async () => {
  const content = tenPapers();
  const response = await (
    await testApp({ contentRepository: content })
  ).inject('/app/v1/practice-questions?part=5&count=10');
  assert.equal(content.forms.length, PAPERS_PER_ROUND);
  assert.equal(response.headers['cache-control'], 'no-store');
});

test('a wrong Part or number is 400', async () => {
  const app = await testApp();
  for (const query of [
    '',
    'part=5',
    'part=0&count=10',
    'part=8&count=10',
    'part=5&count=21',
    'part=5&count=0',
    'part=x&count=10',
  ])
    assert.equal((await app.inject(`/app/v1/practice-questions?${query}`)).statusCode, 400, query);
});

test('a question without an answer is never drawn', () => {
  const paper = { sets: [{ id: 's', part: 5, questions: [{ id: 'a', answer: 'A' }, { id: 'b' }] }] };
  assert.deepEqual(questionIds(drawPracticeSets([paper], { part: 5, count: 10, random: Math.random })), ['a']);
});

test('the form ids are read without the papers', async () => {
  const query = { get: async () => ({ docs: [{ id: 'test-1' }, { id: 'test-2' }] }) };
  const database = () => ({ collection: () => ({ select: (...fields) => (assert.equal(fields.length, 0), query) }) });
  assert.deepEqual(await contentRepository(database).listExamForms(), ['test-1', 'test-2']);
});
