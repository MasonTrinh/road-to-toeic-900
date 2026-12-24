#!/usr/bin/env node
// Records the angry chicken's spoken lines (packages/shared/angryChicken/lines.js) and uploads them to the media CDN.
//
//   npm run voice-chicken                  preview: what is missing and how many requests it takes (no network)
//   npm run voice-chicken -- --record      record missing lines, cut, check by transcription  (GEMINI_API_KEY, ffmpeg)
//     --model=<name>                       another speech model for this run (default: SPEECH_MODEL below)
//     --redo=<id,id|all>                   record only these lines again, although they have a good file
//   npm run voice-chicken -- --recut       cut the good files again from the saved raw WAVs, no new speech request
//   npm run voice-chicken -- --upload      upload the good mp3 files to mascot/voice/ and check their URLs (HF_TOKEN)
//
// The speech model's free tier allows 10 requests a DAY (measured), so one request holds up to 35 lines of one heat,
// joined with <long pause>. The answer is split at every silence; each line gets the run of pieces whose length fits
// its text and that sits between the longest silences, so a short pause inside a line does not shift the lines after it.
// Every cut file is then transcribed ON ITS OWN (one request per line): with many clips in one request the model moves
// words from clip to clip (measured 2026-12-24, 46 clips and 10 clips).
// Staging is .cache/chicken-voice/ (git-ignored, never read by push-assets):
//   raw/       speech answers (WAV) and which lines each one holds
//   mp3/       good recordings, the only files that are uploaded
//   rejected/  recordings whose transcription does not match; listen, and move one to mp3/ to accept it
//   replaced/   the good files that --redo set aside
//   report.json  id, text, heard, score, seconds of every checked line

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { SPOKEN_LINES } from '../packages/shared/angryChicken/lines.js';
import { MEDIA_REPO, ROOT, mediaUrl } from './lib/media.mjs';

const STAGING_DIR = path.join(ROOT, '.cache', 'chicken-voice');
const REMOTE_FOLDER = 'mascot/voice';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/';
const SPEECH_MODEL = 'gemini-3.8-flash-lite-tts'; // own free daily quota, apart from gemini-3.8-flash-tts
const TRANSCRIBE_MODEL = 'gemini-3.1-flash-lite'; // not the word lookup's model: free quotas are counted per model
const VOICE_NAME = 'Fenrir';
const STYLE_BY_HEAT = {
  1: 'grumpy, dry and sarcastic, unimpressed',
  2: 'annoyed, snapping, loud',
  3: 'fed up, snapping angrily, sarcastic, speaking rapidly', // clean-code-ok: 3 is the heat level used as a key
};
const HEAT_ORDER = ['3', '2', '1'];
const LINE_SEPARATOR = ' <long pause> ';
// The approved cartoon chicken voice (sample 2B). Do not change without the owner.
const CHICKEN_FILTER =
  'asetrate=24000*1.22,aresample=24000,atempo=0.93,acompressor=threshold=-18dB:ratio=3,loudnorm=I=-16:TP=-1.5';
// Added after the voice filter. The files before this had 60 ms of lead and the owner heard their start missing.
// PROVISIONAL: no measurement of the owner's player or speaker.
const LEAD_IN_MS = 150;
const TAIL_SECONDS = 0.1; // PROVISIONAL, as the lead-in
const EDGE_FILTER = `adelay=${LEAD_IN_MS}:all=1,apad=pad_dur=${TAIL_SECONDS}`;
const SAMPLE_RATE = '24000';
const PCM_SAMPLE_RATE = 24_000;
const LEVEL_FRAME_SECONDS = 0.01;
const PCM_FULL_SCALE = 32_768;
const MAX_PCM_BYTES = 512 * 1024 * 1024;
// Measured on the raw answers: their silence lies at -75 to -85 dB, speech above this.
const SOUND_LEVEL_DB = -50;
const SILENCE_LEVEL_DB = -38; // the splitter's silence (SILENCE_FILTER): a clip that starts louder starts inside a sound
const KEEP_BEFORE_SECONDS = 0.03; // the quiet rise of a soft consonant
const KEEP_AFTER_SECONDS = 0.06; // the fading end of a word
const BIT_RATE = '48k';
const SILENCE_FILTER = 'silencedetect=noise=-38dB:d=0.25';
const EDGE_SILENCE_SECONDS = 0.3; // silence this close to the start or end splits nothing
const PADDING_BEFORE_SECONDS = 0.08;
const PADDING_AFTER_SECONDS = 0.12;
const MAX_LINES_PER_REQUEST = 35; // 207 lines fit in 6 requests
const MIN_MATCH_SCORE = 0.7; // PROVISIONAL: from the draft run, not measured on a full set
// English words and numbers the transcription may spell the Vietnamese way ("server" as "sơ vơ"): never required, and
// each one in a line forgives that many unexpected words.
const LOOSE_WORDS = ['server', 'var', 'aura', 'farm', 'ok', 'cabin', 'toeic', 'web', 'tab', 'check', '900'];
const MIN_SPILLED_WORDS = 2; // fewer count only when they are the neighbour's whole sentence
const EXTRA_WORDS_PER_LOOSE_WORD = 3; // PROVISIONAL: "VAR" is often spelled as three syllables
const PAUSE_WEIGHT = 1; // PROVISIONAL: score per second of silence at a line boundary, against the squared length error
const TRANSCRIBE_ATTEMPTS = 5; // PROVISIONAL
const DEFAULT_RETRY_SECONDS = 30; // used only when the API does not say how long to wait
const RETRYABLE_STATUSES = [429, 503];
const MILLISECONDS = 1000;
const SPEECH_TIMEOUT_MS = 280_000;
const TRANSCRIBE_TIMEOUT_MS = 30_000; // one clip is a few seconds long and answers in about 2 seconds
const RATE_LIMITED_STATUS = 429;
const ERROR_TEXT_LENGTH = 400;
const SCORE_DIGITS = 2;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  runVoiceChickenCommand(process.argv.slice(2)).catch((error) => {
    console.error(`✖ ${error.message}`);
    process.exitCode = 1;
  });
}

/**
 * Previews, records, re-cuts or uploads, depending on the flags.
 * @param {string[]} flags - command line flags, e.g. ["--record", "--redo=exam-1-1"]
 * @returns {Promise<void>} throws when a flag is wrong or a step fails
 */
async function runVoiceChickenCommand(flags) {
  const options = readOptions(flags);
  const envFile = path.join(ROOT, '.env.local');
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  if (flags.includes('--record')) await recordMissingLines(options);
  else if (flags.includes('--recut')) await recutGoodRecordings(STAGING_DIR);
  if (flags.includes('--upload')) await uploadGoodRecordings();
  if (!flags.length) await previewWork();
  else await printProgress();
}

/**
 * The values of the flags, refused before anything is sent when a flag or a line ID is wrong.
 * @param {string[]} flags - e.g. ["--record", "--model=gemini-3.8-flash-tts", "--redo=exam-1-1,perfect-1-1"]
 * @returns {{ model: string, redoIds: string[] }} redoIds is [] without --redo; throws on a wrong flag
 */
export function readOptions(flags) {
  /**
   * The value of a `--name=value` flag.
   * @param {string} name - e.g. "--model"
   * @returns {string | undefined} the text after "=", undefined when the flag is absent
   */
  const valueOf = (name) => flags.find((flag) => flag.startsWith(`${name}=`))?.slice(name.length + 1);
  const unknown = flags.find((flag) => !/^(--record|--recut|--upload|--model=.+|--redo=.+)$/.test(flag));
  if (unknown) throw new Error(`Unknown flag ${unknown}. Use --record, --recut, --upload, --model=, --redo=.`);
  const model = valueOf('--model');
  const redo = valueOf('--redo');
  if ((model || redo) && !flags.includes('--record')) throw new Error('--model and --redo only work with --record.');
  const knownIds = listSpokenLines().map((line) => line.id);
  const redoIds = redo === 'all' ? knownIds : (redo?.split(',') ?? []);
  const missingId = redoIds.find((id) => !knownIds.includes(id));
  if (missingId !== undefined) throw new Error(`No line has the ID "${missingId}".`);
  return { model: model ?? SPEECH_MODEL, redoIds };
}

/**
 * Prints what a --record run would request. Sends nothing.
 * @returns {Promise<void>}
 */
async function previewWork() {
  const pending = await listPendingLines(STAGING_DIR);
  const unchecked = (await listSavedRecordings(STAGING_DIR)).filter((saved) => !saved.checked);
  console.log(`Preview: ${pending.length} of ${listSpokenLines().length} lines have no good recording.`);
  if (unchecked.length)
    console.log(`${unchecked.length} saved recording(s) are not checked yet; --record checks them first.`);
  printPlan(planRequests(pending));
  console.log('Nothing was sent. Add --record to record, --upload to upload.');
}

/**
 * Prints how many speech requests are planned and what each holds.
 * @param {{ heat: string, lines: { id: string }[] }[]} batches - from planRequests
 * @returns {void}
 */
function printPlan(batches) {
  console.log(`Planned speech requests: ${batches.length}`);
  for (const batch of batches)
    console.log(`  heat ${batch.heat}: ${batch.lines.length} lines, from ${batch.lines[0].id}`);
}

/**
 * Checks saved recordings first, then requests speech for the lines still missing, one request per batch. With --redo
 * only the named lines are requested, and their good files are set aside first so a failed one is never uploaded.
 * @param {{ model: string, redoIds: string[] }} options - from readOptions
 * @returns {Promise<void>} throws (and stops the run) on a failed request; everything saved so far is kept
 */
async function recordMissingLines({ model, redoIds }) {
  await verifySavedRawRecordings();
  await setAsideGoodFiles(redoIds, STAGING_DIR);
  const pending = await listPendingLines(STAGING_DIR);
  const batches = planRequests(redoIds.length ? pending.filter((line) => redoIds.includes(line.id)) : pending);
  printPlan(batches);
  for (const batch of batches) {
    const saved = await saveRecording(batch, await requestSpeech(batch, model), STAGING_DIR);
    await cutAndVerifyRawRecording(saved, STAGING_DIR);
  }
}

/**
 * Moves the good files of the named lines to replaced/, which makes those lines missing again.
 * @param {string[]} ids - line IDs
 * @param {string} stagingDir - folder that holds mp3/ and replaced/
 * @returns {Promise<void>}
 */
async function setAsideGoodFiles(ids, stagingDir) {
  for (const id of ids) {
    const file = path.join(stagingDir, 'mp3', `${id}.mp3`);
    if (!existsSync(file)) continue;
    await mkdir(path.join(stagingDir, 'replaced'), { recursive: true });
    await rename(file, path.join(stagingDir, 'replaced', `${id}.mp3`));
  }
}

/**
 * Cuts and checks the saved raw recordings that were never checked.
 * @returns {Promise<void>}
 */
async function verifySavedRawRecordings() {
  for (const saved of await listSavedRecordings(STAGING_DIR)) {
    if (saved.checked) continue;
    await cutAndVerifyRawRecording(saved, STAGING_DIR);
  }
}

/**
 * Splits one raw recording into its lines, then transcribes each cut file and files it as good or rejected. Each line
 * is filed as soon as it is checked, so a stopped run goes on where it was.
 * @param {{ rawPath: string, lines: { id: string, text: string }[] }} saved - a raw WAV and the lines it reads, in order
 * @param {string} stagingDir - folder that holds mp3/, rejected/ and report.json
 * @returns {Promise<object[]>} the report entries of the lines that were missing
 */
export async function cutAndVerifyRawRecording(saved, stagingDir) {
  const pendingIds = new Set((await listPendingLines(stagingDir)).map((line) => line.id));
  if (!saved.lines.some((line) => pendingIds.has(line.id))) return markChecked(saved, []);
  const workDir = await mkdtemp(path.join(tmpdir(), 'chicken-voice-'));
  try {
    const entries = [];
    for (const cut of cutLines({ saved, wantedIds: pendingIds, workDir })) {
      const entry = reportEntry(cut, await transcribeClip(cut.file));
      await fileRecording(cut.file, entry, stagingDir);
      entries.push(entry);
    }
    printCheck(saved, entries);
    return await markChecked(saved, entries);
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

/**
 * Cuts the good files again from the raw recordings, the newest one that holds a line. Nothing is transcribed unless a
 * boundary of the line was moved (startShifts in the recording's .json): then the words in it changed. A line without a
 * good file stays without one, unless its own start was moved. Sends no speech request.
 * @param {string} stagingDir - folder that holds raw/, mp3/ and report.json
 * @returns {Promise<void>}
 */
async function recutGoodRecordings(stagingDir) {
  const pendingIds = new Set((await listPendingLines(stagingDir)).map((line) => line.id));
  const earlier = new Map((await readReport(stagingDir)).map((entry) => [entry.id, entry]));
  const recordings = (await listSavedRecordings(stagingDir)).sort(
    (first, second) => recordingTime(first) - recordingTime(second),
  );
  const newestById = new Map(recordings.flatMap((saved) => saved.lines.map((line) => [line.id, saved])));
  for (const saved of recordings) {
    const shifts = saved.startShifts ?? {};
    const moved = saved.lines.filter((line, position) => line.id in shifts || saved.lines[position + 1]?.id in shifts);
    const wantedIds = new Set(
      saved.lines
        .map((line) => line.id)
        .filter((id) => newestById.get(id) === saved && (!pendingIds.has(id) || id in shifts)),
    );
    const workDir = await mkdtemp(path.join(tmpdir(), 'chicken-voice-'));
    try {
      for (const cut of cutLines({ saved, wantedIds, workDir })) {
        const entry = moved.some((line) => line.id === cut.id)
          ? reportEntry(cut, await transcribeClip(cut.file))
          : keptEntry(cut, earlier.get(cut.id));
        await fileRecording(cut.file, entry, stagingDir);
        if (!entry.good) console.log(`  ${entry.id} rejected: ${rejectionReason(entry)}`);
      }
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  }
}

/**
 * When a raw recording was saved.
 * @param {{ rawPath: string }} saved - its name ends in the time, e.g. "heat1-1798092527268.wav"
 * @returns {number} milliseconds, 0 for a name without a time
 */
function recordingTime({ rawPath }) {
  return Number(path.basename(rawPath).match(/-(\d{13})\.wav$/)?.[1] ?? 0); // clean-code-ok: 13 digits of a millisecond time
}

/**
 * The report entry of a clip whose words did not change: the earlier verdict, unless it starts inside a sound.
 * @param {{ id: string, text: string, seconds: number, startsInsideSound: boolean }} cut - the new cut
 * @param {object | undefined} earlier - its entry so far, undefined for a file that was never transcribed
 * @returns {object} the entry
 */
function keptEntry({ id, text, seconds, startsInsideSound }, earlier = { id, text }) {
  return {
    ...earlier,
    seconds: Number(seconds.toFixed(SCORE_DIGITS)),
    good: !startsInsideSound,
    startsInsideSound,
  };
}

/**
 * Why a clip was rejected, in words.
 * @param {{ startsInsideSound?: boolean, score?: number, heard?: string }} entry - a report entry
 * @returns {string} the reason
 */
function rejectionReason({ startsInsideSound, score, heard }) {
  return startsInsideSound ? 'it starts inside a word' : `score ${score}, heard: ${heard}`;
}

/**
 * The loudness of every 10 ms of an audio file.
 * @param {string} file - an audio file
 * @returns {number[]} dB below full scale, one per frame
 */
function readLevels(file) {
  const pcm = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(PCM_SAMPLE_RATE), '-f', 's16le', '-'],
    { maxBuffer: MAX_PCM_BYTES },
  );
  const frameSamples = PCM_SAMPLE_RATE * LEVEL_FRAME_SECONDS;
  const bytesPerSample = Int16Array.BYTES_PER_ELEMENT;
  const frames = Math.floor(pcm.length / bytesPerSample / frameSamples);
  return Array.from({ length: frames }, (_, frame) => {
    let squares = 0;
    for (let sample = frame * frameSamples; sample < (frame + 1) * frameSamples; sample += 1) {
      squares += (pcm.readInt16LE(sample * bytesPerSample) / PCM_FULL_SCALE) ** 2;
    }
    return 10 * Math.log10(squares / frameSamples); // clean-code-ok: 10 * log10(power) is the decibel formula
  });
}

/**
 * Narrows a span to the sound in it, keeping a little around it. It never grows, so a neighbouring line cannot get in.
 * @param {number[]} levels - from readLevels, of the whole recording
 * @param {{ start: number, end: number }} span - seconds, from the split at silences
 * @returns {{ start: number, end: number, startsInsideSound: boolean }} startsInsideSound: already loud at the start
 */
export function soundBounds(levels, { start, end }) {
  const first = Math.round(start / LEVEL_FRAME_SECONDS);
  const frames = levels.slice(first, Math.round(end / LEVEL_FRAME_SECONDS));
  const onset = frames.findIndex((level) => level > SOUND_LEVEL_DB);
  const last = frames.findLastIndex((level) => level > SOUND_LEVEL_DB);
  const soundStart = (first + Math.max(onset, 0)) * LEVEL_FRAME_SECONDS;
  const soundEnd = last < 0 ? end : (first + last + 1) * LEVEL_FRAME_SECONDS;
  const trimmedStart = Math.max(start, soundStart - KEEP_BEFORE_SECONDS);
  return {
    start: trimmedStart,
    end: Math.min(end, soundEnd + KEEP_AFTER_SECONDS),
    startsInsideSound: levels[Math.round(trimmedStart / LEVEL_FRAME_SECONDS)] > SILENCE_LEVEL_DB,
  };
}

/**
 * Moves where a line starts by whole speech pieces, for a boundary the split put at the wrong silence.
 * @param {({ start: number, end: number } | null)[]} spans - from alignSegments
 * @param {{ start: number, end: number }[]} pieces - the pieces the spans were made of
 * @param {string[]} ids - the line IDs, same order as the spans
 * @param {Object<string, number>} shifts - line ID -> pieces, e.g. { "exam-1-2": -1 } takes one from the line before
 * @returns {({ start: number, end: number } | null)[]} new spans; throws when a line would lose all its pieces
 */
export function shiftBoundaries(spans, pieces, ids, shifts) {
  const moved = spans.map((span) => span && { ...span });
  for (const [id, pieceCount] of Object.entries(shifts)) {
    const position = ids.indexOf(id);
    const first = pieces.findIndex((piece) => piece.start === spans[position]?.start) + pieceCount;
    const previous = moved[position - 1];
    if (!previous || !(pieces[first]?.start > previous.start)) throw new Error(`startShifts: cannot move ${id}.`);
    moved[position].start = pieces[first].start;
    previous.end = pieces[first - 1].end;
  }
  return moved;
}

/**
 * The stretches of speech between silences.
 * @param {{ start: number, end: number }[]} silences - in seconds, in order
 * @param {number} totalSeconds - length of the recording
 * @returns {{ start: number, end: number, pauseBefore: number }[]} pieces, padded a little on both sides
 */
export function speechSegments(silences, totalSeconds) {
  const gaps = silences.filter(
    (gap) => gap.start > EDGE_SILENCE_SECONDS && gap.end < totalSeconds - EDGE_SILENCE_SECONDS,
  );
  return [...gaps, null].map((gap, position) => {
    const previous = gaps[position - 1];
    return {
      start: previous ? Math.max(0, previous.end - PADDING_BEFORE_SECONDS) : 0,
      end: gap ? gap.start + PADDING_AFTER_SECONDS : totalSeconds,
      pauseBefore: previous ? previous.end - previous.start : 0,
    };
  });
}

/**
 * Gives every line a run of consecutive pieces: the runs whose lengths fit the text lengths and whose boundaries fall
 * on the longest silences.
 * @param {string[]} texts - the lines in the order they were read
 * @param {{ start: number, end: number, pauseBefore: number }[]} pieces - speech pieces in order
 * @returns {({ start: number, end: number } | null)[]} one span per text, null when the line got no piece
 */
export function alignSegments(texts, pieces) {
  const spoken = pieces.reduce((seconds, piece) => seconds + piece.end - piece.start, 0);
  const secondsPerCharacter = spoken / texts.join('').length;
  let totals = [0, ...pieces.map(() => -Infinity)]; // totals[n]: best score when the first n pieces are used
  const choices = texts.map((text) => {
    const next = totals.map(() => ({ total: -Infinity, from: 0 }));
    for (let from = 0; from <= pieces.length; from += 1) {
      for (let until = from; until <= pieces.length; until += 1) {
        const run = pieces.slice(from, until);
        const total = totals[from] + lineToPiecesFitScore(text.length * secondsPerCharacter, run, from > 0);
        if (total > next[until].total) next[until] = { total, from };
      }
    }
    totals = next.map((choice) => choice.total);
    return next;
  });
  const spans = [];
  let until = pieces.length;
  for (let position = texts.length - 1; position >= 0; position -= 1) {
    const { from } = choices[position][until];
    spans[position] = from < until ? { start: pieces[from].start, end: pieces[until - 1].end } : null;
    until = from;
  }
  return spans;
}

/**
 * How well one run of pieces fits one line.
 * @param {number} expectedSeconds - how long the line should take at the recording's average speed
 * @param {{ start: number, end: number, pauseBefore: number }[]} run - consecutive pieces, may be empty
 * @param {boolean} startsAtPause - true when the run does not start the recording
 * @returns {number} a bonus for the silence before the run, minus the squared relative length error
 */
function lineToPiecesFitScore(expectedSeconds, run, startsAtPause) {
  const seconds = run.length ? run.at(-1).end - run[0].start : 0;
  const lengthError = (seconds - expectedSeconds) / expectedSeconds;
  const pauseBonus = run.length && startsAtPause ? PAUSE_WEIGHT * run[0].pauseBefore : 0;
  return pauseBonus - lengthError * lengthError;
}

/**
 * The words of a sentence without accents, with Vietnamese spellings that sound alike made equal ("sổ số" = "xổ số").
 * @param {string} text - any Vietnamese sentence
 * @returns {string[]} e.g. ["so", "so"]
 */
export function foldWords(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) =>
      word
        .replace(/^x/, 's')
        .replace(/^tr/, 'ch')
        .replace(/^(gi|r)/, 'd')
        .replace(/y$/, 'i'),
    );
}

/**
 * The share of words two sentences have in common, counted both ways.
 * @param {string} text - what should have been said
 * @param {string} heard - what was transcribed
 * @returns {{ recall: number, precision: number }} recall: share of `text` heard; precision: share of `heard` expected
 */
function wordOverlap(text, heard) {
  const loose = new Set(foldWords(LOOSE_WORDS.join(' ')));
  const allExpected = foldWords(text);
  const expected = allExpected.filter((word) => !loose.has(word));
  const unused = foldWords(heard).filter((word) => !loose.has(word));
  const heardCount = unused.length;
  let common = 0;
  for (const word of expected) {
    const position = unused.indexOf(word);
    if (position < 0) continue;
    unused.splice(position, 1);
    common += 1;
  }
  const forgiven = (allExpected.length - expected.length) * EXTRA_WORDS_PER_LOOSE_WORD;
  const counted = common + Math.max(0, heardCount - common - forgiven);
  return { recall: expected.length ? common / expected.length : 0, precision: counted ? common / counted : 0 };
}

/**
 * The score a recording is judged by: missing words and extra words both lower it.
 * @param {string} text - what should have been said
 * @param {string} heard - what was transcribed
 * @returns {number} 0 to 1
 */
export function matchScore(text, heard) {
  const { recall, precision } = wordOverlap(text, heard);
  return Math.min(recall, precision);
}

/**
 * Cuts the wanted lines out of a raw recording with the chicken voice filter and an even lead-in and tail.
 * @param {object} options - { saved: { rawPath, lines: [{ id, text }], startShifts? }, wantedIds: Set of ids, workDir }
 * @returns {{ id: string, text: string, file: string, seconds: number, startsInsideSound: boolean, others: string[],
 *   neighbours: object }[]} one mp3 per wanted line that has a span
 */
function cutLines({ saved, wantedIds, workDir }) {
  const { rawPath, lines, startShifts = {} } = saved;
  const pieces = speechSegments(detectSilences(rawPath), audioSeconds(rawPath));
  const texts = lines.map((line) => line.text);
  const ids = lines.map((line) => line.id);
  const spans = shiftBoundaries(alignSegments(texts, pieces), pieces, ids, startShifts);
  const levels = readLevels(rawPath);
  return lines.flatMap((line, position) => {
    if (!wantedIds.has(line.id)) return [];
    if (!spans[position]) {
      console.log(`  ${line.id}: not found in the recording`);
      return [];
    }
    const { start, end, startsInsideSound } = soundBounds(levels, spans[position]);
    const file = path.join(workDir, `${line.id}.mp3`);
    voiceClip(rawPath, { start, end }, file);
    const others = lines.filter((other) => other.id !== line.id).map((other) => other.text);
    const neighbours = { previousText: lines[position - 1]?.text, nextText: lines[position + 1]?.text };
    const cut = { id: line.id, text: line.text, file, seconds: audioSeconds(file), startsInsideSound };
    return [{ ...cut, others, neighbours }];
  });
}

/**
 * One clip in the chicken voice. Two passes: padding in the same filter chain as loudnorm broke the mp3 timestamps.
 * @param {string} rawPath - the raw WAV
 * @param {{ start: number, end: number }} span - seconds in the raw WAV
 * @param {string} file - the mp3 to write; a .wav of the same name is left beside it
 * @returns {void}
 */
function voiceClip(rawPath, { start, end }, file) {
  const voiced = `${file}.wav`;
  runFfmpeg([
    '-ss',
    String(start),
    '-to',
    String(end),
    '-i',
    rawPath,
    '-af',
    CHICKEN_FILTER,
    '-ar',
    SAMPLE_RATE,
    voiced,
  ]);
  runFfmpeg(['-i', voiced, '-af', EDGE_FILTER, '-ar', SAMPLE_RATE, '-b:a', BIT_RATE, file]);
}

/**
 * The report entry of one cut file.
 * @param {{ id: string, text: string, seconds: number, others: string[], neighbours: object }} cut - others: the other
 *   lines of its recording; neighbours: the lines read just before and after it
 * @param {string} heard - its transcription
 * @returns {{ id: string, text: string, heard: string, score: number, seconds: number, good: boolean, shifted: boolean }}
 *   shifted: the audio says another line of the same recording, so the split moved
 */
function reportEntry(cut, heard) {
  const { score, good: saysTheLine } = judgeClip(cut.text, heard, cut.neighbours);
  const good = saysTheLine && !cut.startsInsideSound;
  const shifted = !good && cut.others.some((other) => matchScore(other, heard) >= MIN_MATCH_SCORE);
  return {
    id: cut.id,
    text: cut.text,
    heard,
    score,
    seconds: Number(cut.seconds.toFixed(SCORE_DIGITS)),
    good,
    shifted,
    startsInsideSound: cut.startsInsideSound,
  };
}

/**
 * Is a clip good: enough of its words are heard, and none of the lines beside it.
 * @param {string} text - what the clip should say
 * @param {string} heard - its transcription
 * @param {{ previousText?: string, nextText?: string }} neighbours - the lines read before and after it
 * @returns {{ score: number, good: boolean }} score: 0 to 1, from matchScore
 */
export function judgeClip(text, heard, { previousText = '', nextText = '' }) {
  const score = Number(matchScore(text, heard).toFixed(SCORE_DIGITS));
  const [own, said] = [foldWords(text), foldWords(heard)];
  const lastSentence =
    previousText
      .split(/[.!?…]+/)
      .filter((sentence) => sentence.trim())
      .at(-1) ?? '';
  const firstSentence = nextText.split(/[.!?…]+/)[0];
  const holdsNext = holdsSpilledWords(said, own, {
    neighbour: foldWords(nextText),
    sentenceLength: foldWords(firstSentence).length,
    takeFrom: (words, count) => words.slice(-count),
    takeFromNeighbour: (words, count) => words.slice(0, count),
  });
  const holdsPrevious = holdsSpilledWords(said, own, {
    neighbour: foldWords(previousText),
    sentenceLength: foldWords(lastSentence).length,
    takeFrom: (words, count) => words.slice(0, count),
    takeFromNeighbour: (words, count) => words.slice(-count),
  });
  return { score, good: score >= MIN_MATCH_SCORE && !holdsNext && !holdsPrevious };
}

/**
 * Does one edge of a transcription hold the words of the neighbouring line that touch it.
 * @param {string[]} said - folded words heard
 * @param {string[]} own - folded words of the line itself
 * @param {{ neighbour: string[], sentenceLength: number, takeFrom: Function, takeFromNeighbour: Function }} edge -
 *   the neighbour's words, the length of its sentence at that edge, and how to cut `count` words from each side
 * @returns {boolean} true for 2 or more such words, or the neighbour's whole edge sentence, that the line itself lacks
 */
function holdsSpilledWords(said, own, { neighbour, sentenceLength, takeFrom, takeFromNeighbour }) {
  const longest = Math.min(said.length, neighbour.length);
  return Array.from({ length: longest }, (_, position) => position + 1).some((count) => {
    if (count < MIN_SPILLED_WORDS && count !== sentenceLength) return false;
    const spilled = takeFromNeighbour(neighbour, count).join(' ');
    return takeFrom(said, count).join(' ') === spilled && takeFrom(own, count).join(' ') !== spilled;
  });
}

/**
 * Copies one cut file to mp3/ or rejected/ and merges its entry into report.json.
 * @param {string} file - the cut mp3
 * @param {{ id: string, good: boolean }} entry - its report entry
 * @param {string} stagingDir - folder that holds mp3/, rejected/ and report.json
 * @returns {Promise<void>}
 */
async function fileRecording(file, entry, stagingDir) {
  const folder = path.join(stagingDir, entry.good ? 'mp3' : 'rejected');
  await mkdir(folder, { recursive: true });
  await copyFile(file, path.join(folder, `${entry.id}.mp3`));
  if (!entry.good) await rm(path.join(stagingDir, 'mp3', `${entry.id}.mp3`), { force: true });
  const report = new Map((await readReport(stagingDir)).map((earlier) => [earlier.id, earlier]));
  report.set(entry.id, entry);
  await writeWhole(path.join(stagingDir, 'report.json'), JSON.stringify([...report.values()], null, 2));
}

/**
 * Prints the result of one recording, with every mismatch.
 * @param {{ rawPath: string }} saved - the recording
 * @param {object[]} entries - report entries of its checked lines
 * @returns {void}
 */
function printCheck(saved, entries) {
  const rejected = entries.filter((entry) => !entry.good);
  console.log(`${path.basename(saved.rawPath)}: ${entries.length - rejected.length} good, ${rejected.length} rejected`);
  for (const entry of rejected) console.log(`  ${entry.id} | ${entry.text} | ${rejectionReason(entry)}`);
  const shifted = rejected.filter((entry) => entry.shifted);
  if (shifted.length) {
    console.log(`  WARNING: the split looks shifted: ${shifted.map((entry) => entry.id).join(', ')} say another line.`);
    console.log('  Listen to the files in rejected/ before recording again.');
  }
}

/**
 * Asks the speech model to read one batch. Never retries.
 * @param {{ heat: string, lines: { text: string }[] }} batch - lines of one heat
 * @param {string} model - speech model, e.g. "gemini-3.8-flash-tts"
 * @returns {Promise<Buffer>} the WAV; throws with the time to try again on a rate limit
 */
async function requestSpeech({ heat, lines }, model) {
  console.log(`Requesting heat ${heat}, ${lines.length} lines from ${model}…`);
  const answer = await callGemini(
    'interactions',
    {
      model,
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text: lines.map((line) => line.text).join(LINE_SEPARATOR),
              annotations: [{ type: 'speech_metadata', style: STYLE_BY_HEAT[heat] }],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: VOICE_NAME }] },
    },
    SPEECH_TIMEOUT_MS,
  );
  const audio = (answer.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content)
    .filter((part) => part.type === 'audio')
    .at(-1);
  if (!audio) throw new Error(`No audio in the answer: ${JSON.stringify(answer).slice(0, ERROR_TEXT_LENGTH)}`);
  return Buffer.from(audio.data, 'base64');
}

/**
 * Writes down what one audio clip says. A rate limit, a busy model or a lost connection is waited
 * out, as the answer says.
 * @param {string} file - mp3 file
 * @returns {Promise<string>} the transcription; throws after 5 attempts or on any other error
 */
async function transcribeClip(file) {
  const audio = (await readFile(file)).toString('base64');
  const body = {
    contents: [
      {
        parts: [
          { inlineData: { mimeType: 'audio/mp3', data: audio } },
          { text: 'Chép lại nguyên văn đoạn tiếng Việt này, giữ nguyên từ chửi. Chỉ trả về lời nghe được.' },
        ],
      },
    ],
  };
  for (let attempt = 1; ; attempt += 1) {
    try {
      const answer = await callGemini(`models/${TRANSCRIBE_MODEL}:generateContent`, body, TRANSCRIBE_TIMEOUT_MS);
      return answer.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    } catch (error) {
      const gotNoAnswer = !error.status; // a timeout or a dropped connection
      const isRetryable = gotNoAnswer || RETRYABLE_STATUSES.includes(error.status);
      if (!isRetryable || attempt === TRANSCRIBE_ATTEMPTS) throw error;
      const seconds = error.retrySeconds ?? DEFAULT_RETRY_SECONDS;
      console.log(
        `  transcription ${gotNoAnswer ? 'got no answer' : `answered ${error.status}`}, waiting ${seconds}s (attempt ${attempt})`,
      );
      await sleep(seconds * MILLISECONDS);
    }
  }
}

/**
 * One POST to the Gemini API.
 * @param {string} route - e.g. "interactions"
 * @param {object} body - the request body
 * @param {number} timeoutMs - how long to wait
 * @returns {Promise<object>} the parsed answer; throws on a network error, a timeout or an error status
 */
async function callGemini(route, body, timeoutMs) {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is missing (.env.local or the environment).');
  const response = await fetch(GEMINI_URL + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const answerText = await response.text();
  if (response.ok) return JSON.parse(answerText);
  const retrySeconds = answerText.match(/retry(?:Delay"?:\s*"| in )([\d.]+)s/i)?.[1];
  const hint =
    response.status === RATE_LIMITED_STATUS
      ? `${retrySeconds ? `The API says retry in ${retrySeconds}s. ` : ''}The daily speech quota is expected to reset about 15:00 Vietnam time. `
      : '';
  const failure = new Error(
    `${route} failed: ${response.status}. ${hint}Saved work is kept; run the same command again later.\n` +
      answerText.slice(0, ERROR_TEXT_LENGTH),
  );
  failure.status = response.status;
  if (retrySeconds) failure.retrySeconds = Math.ceil(Number(retrySeconds));
  throw failure;
}

/**
 * Saves a speech answer before anything else can fail, with the lines it reads.
 * @param {{ heat: string, lines: object[] }} batch - what was requested
 * @param {Buffer} audio - the WAV
 * @param {string} stagingDir - folder that holds raw/
 * @returns {Promise<{ rawPath: string, heat: string, lines: object[], checked: boolean }>} the saved recording
 */
export async function saveRecording(batch, audio, stagingDir) {
  const folder = path.join(stagingDir, 'raw');
  await mkdir(folder, { recursive: true });
  const rawPath = path.join(folder, `heat${batch.heat}-${Date.now()}.wav`);
  await writeWhole(rawPath, audio);
  await writeWhole(
    `${rawPath}.json`,
    JSON.stringify({ heat: batch.heat, lines: batch.lines, checked: false }, null, 2),
  );
  return { rawPath, heat: batch.heat, lines: batch.lines, checked: false };
}

/**
 * Records that a saved recording went through the check.
 * @param {{ rawPath: string, heat: string, lines: object[], startShifts?: object }} saved - the recording
 * @param {object[]} entries - report entries to hand back
 * @returns {Promise<object[]>} the entries
 */
async function markChecked({ rawPath, ...recording }, entries) {
  await writeWhole(`${rawPath}.json`, JSON.stringify({ ...recording, checked: true }, null, 2));
  return entries;
}

/**
 * The saved raw recordings, oldest first within a heat.
 * @param {string} stagingDir - folder that holds raw/
 * @returns {Promise<{ rawPath: string, heat: string, lines: object[], checked: boolean, startShifts?: object }[]>}
 */
async function listSavedRecordings(stagingDir) {
  const folder = path.join(stagingDir, 'raw');
  if (!existsSync(folder)) return [];
  const names = (await readdir(folder)).filter((name) => name.endsWith('.wav.json')).sort();
  return Promise.all(
    names.map(async (name) => {
      const saved = JSON.parse(await readFile(path.join(folder, name), 'utf8'));
      return { ...saved, rawPath: path.join(folder, name.replace(/\.json$/, '')) };
    }),
  );
}

/**
 * Splits the missing lines into speech requests: one heat per request, at most 35 lines, parts of equal size.
 * @param {{ id: string, heat: string, text: string }[]} pending - missing lines
 * @returns {{ heat: string, lines: object[] }[]} requests, angriest heat first
 */
export function planRequests(pending) {
  return HEAT_ORDER.flatMap((heat) => {
    const lines = pending.filter((line) => line.heat === heat);
    const count = Math.ceil(lines.length / MAX_LINES_PER_REQUEST);
    const size = Math.ceil(lines.length / count);
    return Array.from({ length: count }, (_, part) => ({ heat, lines: lines.slice(part * size, (part + 1) * size) }));
  });
}

/**
 * The lines without a good recording: no file in mp3/, or the text changed since it was checked.
 * @param {string} stagingDir - folder that holds mp3/ and report.json
 * @returns {Promise<{ id: string, heat: string, text: string }[]>}
 */
async function listPendingLines(stagingDir) {
  const checkedText = new Map(
    (await readReport(stagingDir)).filter((entry) => entry.good).map((entry) => [entry.id, entry.text]),
  );
  return listSpokenLines().filter(
    (line) =>
      !existsSync(path.join(stagingDir, 'mp3', `${line.id}.mp3`)) ||
      (checkedText.has(line.id) && checkedText.get(line.id) !== line.text),
  );
}

/**
 * Every spoken line as a flat list.
 * @returns {{ id: string, heat: string, text: string }[]} e.g. { id: "wrong-1-2", heat: "1", text: "…" }
 */
function listSpokenLines() {
  return Object.values(SPOKEN_LINES).flatMap((byHeat) =>
    Object.entries(byHeat).flatMap(([heat, textById]) =>
      Object.entries(textById).map(([id, text]) => ({ id, heat, text })),
    ),
  );
}

/**
 * The report of earlier checks.
 * @param {string} stagingDir - folder that holds report.json
 * @returns {Promise<object[]>} [] before the first check
 */
async function readReport(stagingDir) {
  const file = path.join(stagingDir, 'report.json');
  return existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : [];
}

/**
 * Uploads the good recordings, and nothing else, then checks every public URL.
 * @returns {Promise<void>} throws when the upload fails or a URL does not answer 200
 */
async function uploadGoodRecordings() {
  if (!process.env.HF_TOKEN) throw new Error('HF_TOKEN is missing (.env.local or the environment).');
  const pendingIds = new Set((await listPendingLines(STAGING_DIR)).map((line) => line.id));
  const names = listSpokenLines()
    .filter((line) => !pendingIds.has(line.id))
    .map((line) => `${line.id}.mp3`);
  if (!names.length) throw new Error('No good recording to upload.');
  const folder = await mkdtemp(path.join(tmpdir(), 'chicken-upload-'));
  try {
    for (const name of names) await copyFile(path.join(STAGING_DIR, 'mp3', name), path.join(folder, name));
    const upload = spawnSync(
      'hf',
      [
        'upload',
        MEDIA_REPO,
        folder,
        REMOTE_FOLDER,
        '--repo-type',
        'dataset',
        '--commit-message',
        'Upload angry chicken voice',
      ],
      { stdio: 'inherit' },
    );
    if (upload.status !== 0)
      throw new Error(`hf upload failed (exit ${upload.status}). Run --upload again; on 401 refresh HF_TOKEN.`);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
  await assertUploadedUrlsAnswer200(names);
}

/**
 * Asks the CDN for every uploaded file.
 * @param {string[]} names - e.g. ["wrong-1-2.mp3"]
 * @returns {Promise<void>} throws with the files that do not answer 200
 */
async function assertUploadedUrlsAnswer200(names) {
  const failed = [];
  for (const name of names) {
    const response = await fetch(mediaUrl(`${REMOTE_FOLDER}/${name}`), { method: 'HEAD' });
    if (!response.ok) failed.push(`${name} (${response.status})`);
  }
  if (failed.length)
    throw new Error(`${failed.length} of ${names.length} URLs do not answer 200: ${failed.join(', ')}`);
  console.log(`${names.length} files uploaded, every URL answers 200.`);
}

/**
 * Prints how far the set is.
 * @returns {Promise<void>}
 */
async function printProgress() {
  const total = listSpokenLines().length;
  const missing = (await listPendingLines(STAGING_DIR)).length;
  console.log(`${total - missing} of ${total} lines have a good recording (${path.relative(ROOT, STAGING_DIR)}/).`);
}

/**
 * The silences of a recording.
 * @param {string} file - an audio file
 * @returns {{ start: number, end: number }[]} in seconds; a silence that runs to the end gets the file's length
 */
function detectSilences(file) {
  const log = runFfmpeg(['-i', file, '-af', SILENCE_FILTER, '-f', 'null', '-'], 'info');
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((match) => Number(match[1]));
  const total = audioSeconds(file);
  return [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((match, position) => ({
    start: Number(match[1]),
    end: ends[position] ?? total,
  }));
}

/**
 * The length of an audio file.
 * @param {string} file - an audio file
 * @returns {number} seconds
 */
function audioSeconds(file) {
  return Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {
      encoding: 'utf8',
    }),
  );
}

/**
 * Runs ffmpeg.
 * @param {string[]} ffmpegArguments - input, filter and output
 * @param {string} logLevel - "error", or "info" when the log is the result
 * @returns {string} the log; throws when ffmpeg fails
 */
function runFfmpeg(ffmpegArguments, logLevel = 'error') {
  const ffmpegProcess = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', logLevel, '-y', ...ffmpegArguments], {
    encoding: 'utf8',
  });
  if (ffmpegProcess.status !== 0) {
    throw new Error(`ffmpeg failed: ${ffmpegProcess.error?.message ?? ffmpegProcess.stderr.slice(-ERROR_TEXT_LENGTH)}`);
  }
  return ffmpegProcess.stderr;
}

/**
 * Writes a file so that a crash never leaves half of it.
 * @param {string} file - destination
 * @param {string | Buffer} content - the whole content
 * @returns {Promise<void>}
 */
async function writeWhole(file, content) {
  await writeFile(`${file}.part`, content);
  await rename(`${file}.part`, file);
}
