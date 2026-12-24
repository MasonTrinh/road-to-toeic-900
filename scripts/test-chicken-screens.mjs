// Renders the screens the angry chicken stands on, the way a browser does on its first pass. The chicken's hooks run
// during render, so a screen that hands them something not declared yet crashes here instead of at the learner.
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const swc = require('next/dist/build/swc');
await swc.loadBindings();

const WEB = new URL('../web/', import.meta.url);
/** The learner's progress lives in the cloud; a screen only needs its shape to render. */
const PROGRESS_STUB = `export const useProgress = () => ({ progress: { listen: {}, dictation: {}, vocab: {}, star: {} },
  ready: true, answer() {}, setDictation() {}, setVocab() {}, setStar() {} });`;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('/progress/ProgressProvider')) return { url: 'stub:progress', shortCircuit: true };
    if (/^next\/[a-z]+$/.test(specifier)) return nextResolve(specifier + '.js', context); // Node wants the file name
    const isLocal = specifier.startsWith('@/') || specifier.startsWith('.');
    if (!isLocal || context.parentURL?.includes('/node_modules/')) return nextResolve(specifier, context);
    const base = specifier.startsWith('@/') ? new URL(specifier.slice(2), WEB) : new URL(specifier, context.parentURL);
    const found = ['', '.js', '.jsx', '/index.js'].map((end) => fileURLToPath(base) + end).find(isFile);
    return found ? { url: pathToFileURL(found).href, shortCircuit: true } : nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'stub:progress') return { format: 'module', source: PROGRESS_STUB, shortCircuit: true };
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    if (url.endsWith('.webp')) return { format: 'module', source: 'export default {}', shortCircuit: true };
    if (!url.startsWith(WEB.href)) return nextLoad(url, context);
    const source = String(nextLoad(url, { ...context, format: 'module' }).source);
    const { code } = swc.transformSync(source, {
      jsc: {
        parser: { syntax: 'ecmascript', jsx: true },
        transform: { react: { runtime: 'automatic' } },
        target: 'es2022',
      },
      module: { type: 'es6' },
    });
    return { format: 'module', source: code, shortCircuit: true };
  },
});

const { createElement } = await import('react');
const { renderToString } = await import('react-dom/server');
const { PracticeSet } = await import('../web/features/questions/PracticeSet.js');
const { DictationField } = await import('../web/features/listening/DictationField.js');
const { MatchGame } = await import('../web/features/game/match/MatchGame.js');
const { APP_GUIDE } = await import('../packages/shared/appGuide/index.js');
const { SCENES } = await import('../web/features/landing/previews/scenes.js');
const { PracticeSession } = await import('../web/features/game/practice/PracticeSession.js');

/**
 * Renders one screen; a crash names it.
 * @param {string} name - of the screen
 * @param {Function} component - the screen
 * @param {object} props - its props
 * @returns {void}
 */
function render(name, component, props) {
  assert.doesNotThrow(() => renderToString(createElement(component, props)), name);
}

const question = { id: 'q1', no: 1, text: 'A question', options: ['one', 'two', 'three', 'four'], answer: 'A' };
const sets = {
  'reading set': { id: 'day-1-ex1', part: 5, title: 'Set', questions: [question] },
  'set without answers': { id: 'day-1-ex2', part: 5, title: 'Set', questions: [{ ...question, answer: null }] },
  'listening set': { id: 'day-1-hw1', part: 2, title: 'Set', questions: [question] },
};
for (const [name, set] of Object.entries(sets))
  render(name, PracticeSet, {
    day: { no: 1, title: 'Day', exercises: [], listening: [] },
    set,
    base: '/day/day-1/exercises',
    letters: ['A', 'B', 'C', 'D'],
  });
const round = { crumbs: [], results: {}, onAnswer() {}, onFinish() {} };
render('random round', PracticeSet, {
  set: { id: 'practice-5', part: 5, title: 'Part 5', questions: [question] },
  round,
});
render('dictation', DictationField, {
  answer: 'a line',
  value: '',
  onChange() {},
  minHeight: 40,
  isStudySession: true,
});

const words = ['apple', 'bread', 'chair', 'desk'].map((word) => ({
  id: word,
  word,
  meaningVi: word + ' vi',
  voice: {},
}));
render('match game', MatchGame, { words, accent: 'us', isStudySession: true, onMiss() {}, onHome() {} });
for (const id of ['spell', 'gaps', 'meaning', 'sprint'])
  render(id + ' game', PracticeSession, {
    mode: { id, title: id, tag: id },
    words,
    accent: 'us',
    onMiss() {},
    onHome() {},
  });
for (const { id } of APP_GUIDE) assert.ok(SCENES[id], `landing preview: feature "${id}" has none, the page would crash`);
for (const { caption, mood, line } of SCENES['angry-chicken'].steps)
  assert.ok(line || mood === 'kind', `landing preview: the chicken says nothing at "${caption}"`);
console.log('✓ every screen with the chicken renders: sets (also without answers), dictation, match and typing games');

/**
 * Whether a path is a file.
 * @param {string} path - to look at
 * @returns {boolean} false for a folder or nothing
 */
function isFile(path) {
  return existsSync(path) && statSync(path).isFile();
}
