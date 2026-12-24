// Phase 1 acceptance checks for the angry chicken: which line is said, what shows while audio plays, the banned
// words and the recording player.   node scripts/test-angry-chicken.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HEAT, SPOKEN_LINES } from '../packages/shared/angryChicken/lines.js';
import { ABSOLUTELY_BANNED_PATTERNS, SWEAR_PATTERNS } from '../packages/shared/angryChicken/bannedWords.js';
import {
  chickenAppearance,
  createLineChooser,
  createLineStore,
  upcomingGameSituations,
  upcomingSituations,
  dictationSituation,
  examSituation,
  gameSituationAfterAnswer,
  IS_CHICKEN_VOICE_ON_BY_DEFAULT,
  situationAfterAnswer,
} from '../packages/shared/angryChicken/reactions.js';
import { createVoicePlayer, voiceUrl } from '../web/features/chicken/rules/voice.js';

const HEATS = Object.values(HEAT);
const idsOf =
  (...groups) =>
  (heat) =>
    new Set(groups.flatMap((group) => Object.keys(SPOKEN_LINES[group]?.[heat] ?? {})));
const listeningOnly = idsOf('wrongListening', 'streakListening');
const readingOnly = idsOf('wrongReading', 'streakReading');
const againOnly = idsOf('wrongAgain');

/**
 * Answers one question after another with the given results and returns what the chicken does each time.
 * @param {{results: boolean[], heat: number, isListening: boolean}} run - One result per new question, e.g. [false, true].
 * @returns {{situation: ?string, line: ?object}[]} One entry per answer.
 */
function playRun({ results, heat, isListening }) {
  const chooseLine = createLineChooser();
  let wrongStreak = 0;
  return results.map((isCorrect) => {
    const next = situationAfterAnswer({
      isCorrect,
      wrongStreak,
      isListening,
      hadWrongAnswer: false,
      isSetFinished: false,
    });
    wrongStreak = next.wrongStreak;
    return { situation: next.situation, line: next.situation && chooseLine(next.situation, heat) };
  });
}

for (const heat of HEATS) {
  const wrongTen = playRun({ results: Array(10).fill(false), heat, isListening: false });
  assert.equal(new Set(wrongTen.map((step) => step.line.id)).size, 10, `10 wrong answers, 10 lines, heat ${heat}`);

  // A pool is used up completely before any of its lines comes back.
  const chooseLine = createLineChooser();
  const size = idsOf('wrongAny', 'wrongReading', 'wrongTrending')(heat).size;
  const firstRound = Array.from({ length: size }, () => chooseLine('wrongReading', heat).id);
  assert.equal(new Set(firstRound).size, size, `no repeat until the pool is empty, heat ${heat}`);
  assert.notEqual(chooseLine('wrongReading', heat).id, firstRound.at(-1), 'no line twice in a row across rounds');

  for (const isListening of [true, false]) {
    const forbidden = isListening ? readingOnly(heat) : listeningOnly(heat);
    for (let round = 0; round < 40; round += 1) {
      const steps = playRun({ results: Array(12).fill(false), heat, isListening });
      assert.ok(
        steps.every((step) => !forbidden.has(step.line.id)),
        `wrong kind of line, listening=${isListening}`,
      );
      assert.ok(!againOnly(heat).has(steps[0].line.id), '"again" never on the first wrong answer');
      assert.ok(
        idsOf(isListening ? 'streakListening' : 'streakReading')(heat).has(steps[2].line.id),
        'third is a streak line',
      );
      const streakIds = idsOf('streakListening', 'streakReading')(heat);
      assert.equal(steps.filter((step) => streakIds.has(step.line.id)).length, 1, 'exactly the third');
    }
  }
}
console.log('✓ no repeat, listening and reading lines apart, "again" from the second, streak exactly at the third');

const firstTimeRight = situationAfterAnswer({ isCorrect: true, wrongStreak: 0, hadWrongAnswer: false });
assert.deepEqual(firstTimeRight, { situation: null, wrongStreak: 0 });
assert.equal(situationAfterAnswer({ isCorrect: true, wrongStreak: 2, hadWrongAnswer: true }).situation, 'right');
assert.equal(situationAfterAnswer({ isCorrect: true, wrongStreak: 2, hadWrongAnswer: true }).wrongStreak, 0);
assert.equal(situationAfterAnswer({ isCorrect: true, wrongStreak: 0, isSetFinished: true }).situation, 'setDone');
for (const heat of HEATS) {
  const chooseLine = createLineChooser();
  assert.ok(idsOf('right')(heat).has(chooseLine('right', heat).id));
  assert.ok(idsOf('setDone')(heat).has(chooseLine('setDone', heat).id));
}
assert.equal(createLineChooser()('wrongReading', 0), null, 'Off: no line at all');
console.log('✓ right first time: nothing; right after wrong: praise; set finished; Off: no line');

const line = { id: 'wrong-1-2', text: 'x' };
assert.deepEqual(chickenAppearance({ situation: 'wrongListening', line, isAudioPlaying: true }), {
  mood: 'grumpy',
  text: null,
});
assert.deepEqual(chickenAppearance({ situation: 'wrongListening', line, isAudioPlaying: false }), {
  mood: 'angry',
  text: 'x',
});
console.log('✓ audio playing: only the glaring face, no text');

const ids = Object.values(SPOKEN_LINES).flatMap((heats) => Object.values(heats).flatMap((set) => Object.keys(set)));
assert.equal(new Set(ids).size, ids.length, 'line IDs are unique');
for (const heats of Object.values(SPOKEN_LINES)) {
  for (const [heat, set] of Object.entries(heats)) {
    for (const [id, text] of Object.entries(set)) {
      const patterns = heat === '1' ? [...ABSOLUTELY_BANNED_PATTERNS, ...SWEAR_PATTERNS] : ABSOLUTELY_BANNED_PATTERNS;
      const hit = patterns.find((pattern) => pattern.test(text.normalize('NFC')));
      assert.equal(hit, undefined, `${id} has a banned word: ${text}`);
    }
  }
}
for (const bad of ['Mẹ mày', 'đồ mù', 'Đồ ngu pê đê', 'đi chết đi', 'địt']) {
  assert.ok(
    ABSOLUTELY_BANNED_PATTERNS.some((pattern) => pattern.test(bad)),
    `"${bad}" must be banned`,
  );
}
assert.ok(SWEAR_PATTERNS.some((pattern) => pattern.test('Đéo biết!')));
console.log('✓ no banned word in the bank, no swear word at heat 1, IDs unique');

const played = [];
const player = createVoicePlayer(() => ({
  play() {
    played.push(this.src);
    return Promise.reject(new Error('404'));
  },
  pause() {},
}));
assert.ok(voiceUrl('wrong-1-2').endsWith('/mascot/voice/wrong-1-2.mp3'));
player.stop(); // nothing loaded yet: nothing to do
player.play('wrong-1-2');
await new Promise((resolve) => setImmediate(resolve)); // an unhandled rejection would end the process here
assert.deepEqual(played, [voiceUrl('wrong-1-2')]);
console.log('✓ the line’s recording is played; a missing one fails silently');

// Ready before the answer: what could be said next, the line held for it and its recording already in memory.
assert.deepEqual(upcomingSituations({ wrongStreak: 0, isListening: false, isNearEnd: false }), [
  'wrongReading',
  'wrongReadingAgain',
  'right',
]);
assert.deepEqual(upcomingSituations({ wrongStreak: 1, isListening: true, isNearEnd: true }), [
  'wrongListeningAgain',
  'streakListening',
  'right',
  'setDone',
]);
assert.deepEqual(upcomingGameSituations({ wrongStreak: 0, isNearEnd: false }), ['wrongWord', 'wrongWordAgain']);
assert.deepEqual(upcomingGameSituations({ wrongStreak: 2, isNearEnd: true }), ['wrongWordAgain', 'setDone']);

for (let round = 0; round < 200; round += 1) {
  const store = createLineStore(createLineChooser());
  let said = null;
  for (let turn = 0; turn < 40; turn += 1) {
    const [first, second] = ['wrongReading', 'wrongReadingAgain'].map((situation) => store.peek(situation, HEATS.at(-1)));
    assert.notEqual(first.id, second.id, 'two lines held at once differ');
    assert.notEqual(first.id, said, 'a held line is not the one just said');
    const situation = turn % 2 ? 'wrongReading' : 'wrongReadingAgain';
    const held = store.peek(situation, HEATS.at(-1));
    const taken = store.take(situation, HEATS.at(-1));
    assert.equal(taken.id, held.id, 'the bubble shows the line that was prepared');
    said = taken.id;
  }
}
assert.equal(createLineStore(createLineChooser()).peek('right', 0), null);
console.log('✓ upcoming lines are held until said, never twice in a row');

const loads = [];
const released = [];
const sources = [];
const preparedPlayer = createVoicePlayer(
  () => ({
    src: '',
    play() {
      sources.push(this.src);
      return Promise.resolve();
    },
    pause() {},
  }),
  {
    load: (url) => {
      loads.push(url);
      return url.includes('broken') ? Promise.reject(new Error('CORS')) : Promise.resolve('blob:' + url);
    },
    release: (url) => released.push(url),
  },
);
preparedPlayer.prepare('wrong-1-1');
preparedPlayer.prepare('wrong-1-1');
preparedPlayer.prepare('broken');
assert.deepEqual(loads, [voiceUrl('wrong-1-1'), voiceUrl('broken')], 'each recording is fetched once');
preparedPlayer.play('wrong-1-2'); // not prepared: today's way
await new Promise((resolve) => setImmediate(resolve));
preparedPlayer.play('wrong-1-1');
preparedPlayer.play('broken');
assert.deepEqual(sources, [voiceUrl('wrong-1-2'), 'blob:' + voiceUrl('wrong-1-1'), voiceUrl('broken')]);
for (let index = 0; index < 20; index += 1) preparedPlayer.prepare('line-' + index);
await new Promise((resolve) => setImmediate(resolve));
assert.ok(released.includes('blob:' + voiceUrl('wrong-1-1')), 'old recordings are released');
assert.ok(loads.length - released.length <= 10, 'memory stays small');
preparedPlayer.forget();
assert.equal(released.length, loads.length - 1, 'forget releases all that was loaded (one fetch failed)');
console.log('✓ a prepared recording plays from memory; a failed or missing one falls back to the CDN');

assert.equal(IS_CHICKEN_VOICE_ON_BY_DEFAULT, false, 'no sound, so no mp3 request, until the learner switches it on');
createVoicePlayer(() => assert.fail('no audio element, so no request, before a line is played')).stop();
for (const file of ['web/features/chicken/components/ChickenReaction.js', 'web/shared/ui/molecules/ChickBubble.js']) {
  const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  assert.doesNotMatch(source, /Switch|SegmentedControl|<input|<select|children/, `${file}: no control in the reaction`);
}
console.log('✓ voice off by default; the reaction holds no control, both settings live in Settings → General');

// Every situation has lines at every heat, and a whole pool is used before a line returns, round after round.
for (const [group, heats] of Object.entries(SPOKEN_LINES)) {
  for (const heat of Object.values(HEAT)) assert.ok(Object.keys(heats[heat] || {}).length, `${group} at heat ${heat}`);
}
const ROUNDS = 200;
for (const situation of ['wrongReading', 'wrongListeningAgain', 'right', 'streakListening', 'setDone']) {
  const chooseAcrossHeats = createLineChooser(); // its own: other situations would use up shared lines first
  const sizes = new Map();
  const recent = new Map();
  for (let draw = 0; draw < ROUNDS; draw += 1) {
    const heat = HEATS[Math.floor(draw / 7) % HEATS.length]; // the learner changes the level midway
    const id = chooseAcrossHeats(situation, heat).id;
    const seen = recent.get(heat) || [];
    if (!sizes.has(heat)) sizes.set(heat, poolSize(situation, heat));
    assert.notEqual(id, seen.at(-1), `${situation}: the same line twice in a row`);
    if (seen.length % sizes.get(heat)) {
      const thisRound = seen.slice(seen.length - (seen.length % sizes.get(heat)));
      assert.ok(!thisRound.includes(id), `${situation} heat ${heat}: repeated before the pool was empty`);
    }
    recent.set(heat, [...seen, id]);
  }
}
console.log('✓ every group has all heats; 200 draws per situation, level changes included, never repeat early');

// Untimed games: ordinary insults from the first wrong answer, "again" from the second, never a line about a question.
const firstMiss = gameSituationAfterAnswer({ isCorrect: false, wrongStreak: 0 });
assert.deepEqual(firstMiss, { situation: 'wrongWord', wrongStreak: 1 });
for (const wrongStreak of [1, 2, 5]) {
  const next = gameSituationAfterAnswer({ isCorrect: false, wrongStreak });
  assert.deepEqual(next, { situation: 'wrongWordAgain', wrongStreak: wrongStreak + 1 });
}
assert.deepEqual(gameSituationAfterAnswer({ isCorrect: true, wrongStreak: 4 }), { situation: null, wrongStreak: 0 });
for (const heat of HEATS) {
  const plain = idsOf('wrongAny', 'wrongTrending')(heat);
  for (const [situation, allowed] of [
    ['wrongWord', plain],
    ['wrongWordAgain', idsOf('wrongAny', 'wrongTrending', 'wrongAgain')(heat)],
  ]) {
    const chooseLine = createLineChooser();
    for (let draw = 0; draw < allowed.size; draw += 1) assert.ok(allowed.has(chooseLine(situation, heat).id));
  }
}
console.log('✓ games: wrongAny and trends, "again" from the second wrong in a row, nothing when right');

// Exam result: perfect only when every answer is right; a blank is a mistake.
const right = { picked: 'A', answer: 'A' };
assert.equal(examSituation([right, right]), 'examPerfect');
assert.equal(examSituation([right, { picked: 'B', answer: 'A' }]), 'examWithMistakes');
assert.equal(examSituation([right, { picked: null, answer: 'A' }]), 'examWithMistakes');
assert.equal(examSituation([{ picked: null, answer: null }]), 'examWithMistakes');
console.log('✓ exam: all right is perfect, one wrong or blank is not');

assert.equal(dictationSituation({ status: 'wrong', hadWrongAnswer: false }), 'dictation');
assert.equal(dictationSituation({ status: 'correct', hadWrongAnswer: true }), 'right');
assert.equal(dictationSituation({ status: 'correct', hadWrongAnswer: false }), null);
assert.equal(dictationSituation({ status: 'empty', hadWrongAnswer: true }), null);
console.log('✓ dictation: a wrong check, then praise once it is right');

// Match the cards: the line stands above the tiles, where it shows without scrolling.
const matchGame = readFileSync(new URL('../web/features/game/match/MatchGame.js', import.meta.url), 'utf8');
assert.ok(matchGame.indexOf('"arcade-match-chick"') < matchGame.indexOf('"arcade-match-board"'), 'chicken above the board');
console.log('✓ match: the chicken stands between the header and the tiles');

// A new round keeps the line said last away from its first pick only: it is still said before any line twice.
for (const random of [() => 0, () => 0.999, Math.random]) {
  const store = createLineStore(createLineChooser(random));
  const size = poolSize('dictation', HEATS[0]);
  const said = Array.from({ length: size * 5 }, () => {
    store.peek('wrongReading', HEATS[0]); // another screen holds a line meanwhile
    const held = store.peek('dictation', HEATS[0]);
    const line = store.take('dictation', HEATS[0]);
    assert.equal(line.id, held.id);
    return line.id;
  });
  for (let start = 0; start < said.length; start += size)
    assert.equal(new Set(said.slice(start, start + size)).size, size, `every line before a repeat: ${said.join(' ')}`);
  said.slice(1).forEach((id, index) => assert.notEqual(id, said[index]));
}
console.log('✓ a new round: every line once before any repeat');

/**
 * How many lines a situation can draw from: one round of a fresh chooser ends when an ID comes back.
 * @param {string} situation - e.g. "right"
 * @param {number} heat - 1 to 3
 * @returns {number} The size of the pool.
 */
function poolSize(situation, heat) {
  const chooseLine = createLineChooser();
  const ids = new Set();
  for (let draw = 0; draw < ROUNDS; draw += 1) ids.add(chooseLine(situation, heat).id);
  return ids.size;
}
