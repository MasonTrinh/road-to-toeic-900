#!/usr/bin/env node
// Generates the Listening audio of an exam paper from the script stored in it.
//
//   npm run voice-exam                       paper ets-full-1
//   npm run voice-exam -- ets-full-2         another paper
//   npm run voice-exam -- --force            regenerate existing files too
//
// The free ETS test has a script but no recording, so macOS built-in voices (`say`)
// read it, like voice-vocab.mjs --macos. Each speaker tag in the script (`M-Au`
// Australian man, `W-Br` British woman…) maps to a voice, so you can tell who is
// talking.
//
// The real tape's pauses (`[8 seconds]` after each Part 3-4 question, 5 seconds
// after each Part 1-2 question) are kept in the files, so the Listening clock only
// has to add up file lengths to get the real pacing.
//
// Each file's path and length (`audio`, `audioSeconds`) are written back into the
// paper's JSON.

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

// --- config -------------------------------------------------------------------
const FORM_ID = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'ets-full-1';
const FORCE = process.argv.includes('--force');
const FORM_FILE = `content/exam/${FORM_ID}.json`;
const AUDIO_DIR = `web/public/assets/exam/${FORM_ID}/audio`;
const AUDIO_URL = `/assets/exam/${FORM_ID}/audio`;
const TMP_DIR = `.cache/voice-${FORM_ID}`;

// Speaker tag in the ETS script → macOS voice.
//
// ONLY the Samantha / Daniel / Karen / Moira group. The "Eloquence" group (Reed,
// Eddy, Shelley…) sounds like old synthesis, word by word; the first version used
// it for 2/3 of the text and was called "choppy, unclear".
//
// There is only ONE usable male voice (Daniel), so all male tags share it. In
// ets-full-1 no talk has two men, but some Part 2 questions do (e.g. question 11).
//
// Download "Premium" voices in System Settings → Accessibility → Spoken Content
// and rename them here to sound much more natural; rerun with --force.
const VOICES = {
  N: 'Karen', // narrator, unlike the W-Am and W-Br voices
  'M-Am': 'Daniel',
  'M-Cn': 'Daniel',
  'M-Au': 'Daniel',
  'M-Br': 'Daniel',
  'W-Am': 'Samantha',
  'W-Cn': 'Samantha',
  'W-Br': 'Moira',
  'W-Au': 'Karen',
};
// Target speaking rate (words/minute), MEASURED on the course's real audio,
// speech only, silence excluded:
//   Part 2 (d5-ex1, 26 questions, with transcript):          155 wpm
//   Part 3 (32-34, 35-37 of day-4, transcribed by whisper):  189 and 164 wpm
// By default `say` reads Part 2 at 193 wpm, ~25% faster than the real tape.
// Part 3-4 use the slowest measured talk.
//
// Slowed with ffmpeg `atempo` (keeps pitch), NOT `say -r`: that flag moves in
// steps (`-r 164` gave a file exactly as long as the default), so Part 3-4 did
// not slow down at all.
const WORDS_PER_MINUTE = { 1: 155, 2: 155, 3: 164, 4: 164 };
const GAP_SECONDS = 0.5; // silence between two turns
const SAMPLE_RATE = 22050; // native rate of `say` output; raising it adds no detail
// Standard loudness for online speech (−16 LUFS, peak −1.5 dBTP). macOS voices
// differ in volume; without this some clips are quiet and others harsh.
const LOUDNESS = 'loudnorm=I=-16:TP=-1.5:LRA=11';
const CONCURRENCY = 4;

async function main() {
  // Step 1: read the paper, collect every clip (Part 1-2 questions, Part 3-4 talks).
  const form = JSON.parse(readFileSync(FORM_FILE, 'utf8'));
  const units = audioUnits(form);
  const missing = Object.keys(Object.fromEntries(units.flatMap((u) => u.owner.script.map((l) => [l.voice])))).filter(
    (v) => !VOICES[v],
  );
  if (missing.length) throw new Error(`chưa gán giọng cho nhãn: ${missing.join(', ')}`);

  mkdirSync(AUDIO_DIR, { recursive: true });
  mkdirSync(TMP_DIR, { recursive: true });

  // Step 2: voice each clip to mp3 (skip existing files unless --force).
  let made = 0;
  await pool(units, CONCURRENCY, async (u) => {
    if (FORCE || !existsSync(u.file)) {
      await speak(u.owner.script, u.file, u.name, WORDS_PER_MINUTE[u.part]);
      made++;
    }
    u.owner.audio = `${AUDIO_URL}/${u.name}.mp3`;
    u.owner.audioSeconds = await duration(u.file);
  });

  // Step 3: write path + length into the paper.
  writeFileSync(FORM_FILE, `${JSON.stringify(form, null, 2)}\n`);
  rmSync(TMP_DIR, { recursive: true, force: true });

  const total = units.reduce((n, u) => n + u.owner.audioSeconds, 0);
  console.log(`✓ ${units.length} file (${made} file mới) → ${AUDIO_DIR}`);
  console.log(`  tổng phần Nghe: ${Math.floor(total / 60)} phút ${Math.round(total % 60)} giây`);
}

/** One file per Part 1-2 question; one per Part 3-4 talk for all three questions. */
function audioUnits(form) {
  const units = [];
  for (const set of form.sets) {
    if (set.script) units.push({ owner: set, part: set.part, name: `p${set.part}-${set.questions[0].no}` });
    for (const q of set.questions) if (q.script) units.push({ owner: q, part: q.part, name: `q${q.no}` });
  }
  return units.map((u) => ({ ...u, file: join(AUDIO_DIR, `${u.name}.mp3`) }));
}

/**
 * Voices each turn to PCM, joins them with silences, then encodes one mp3.
 * Joined as raw PCM rather than ffmpeg's concat filter: a silence is just a run
 * of zero bytes, exact to the sample, with no drift.
 */
async function speak(lines, file, name, rate) {
  // Voice at native speed, measure the words/minute, then stretch only the speech
  // down to `rate`. The script's pauses are not stretched.
  const aiffs = [];
  let spoken = 0;
  for (const [i, l] of lines.entries()) {
    const aiff = join(TMP_DIR, `${name}-${i}.aiff`);
    await run('say', ['-v', VOICES[l.voice], '-o', aiff, l.text]);
    aiffs.push(aiff);
    spoken += await duration(aiff);
  }
  const words = lines.reduce((n, l) => n + (l.text.match(/[A-Za-z0-9’'-]+/g) || []).length, 0);
  // Only ever SLOW down, never speed up a clip already slower than the target.
  const tempo = Math.min(1, rate / ((words / spoken) * 60));

  const chunks = [];
  for (const [i, l] of lines.entries()) {
    const { stdout } = await run(
      'ffmpeg',
      ['-loglevel', 'error', '-i', aiffs[i], '-af', `atempo=${tempo.toFixed(4)}`,
        '-f', 's16le', '-ac', '1', '-ar', String(SAMPLE_RATE), '-'],
      { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 },
    );
    chunks.push(stdout, silence(GAP_SECONDS + (l.pause || 0)));
  }
  const pcm = join(TMP_DIR, `${name}.pcm`);
  writeFileSync(pcm, Buffer.concat(chunks));
  await run('ffmpeg', [
    '-loglevel', 'error', '-y',
    '-f', 's16le', '-ac', '1', '-ar', String(SAMPLE_RATE), '-i', pcm,
    '-af', LOUDNESS, '-ar', String(SAMPLE_RATE),
    '-codec:a', 'libmp3lame', '-b:a', '64k', file,
  ]);
}

async function duration(file) {
  const { stdout } = await run('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file,
  ]);
  return Math.round(Number(stdout) * 10) / 10;
}

const silence = (seconds) => Buffer.alloc(Math.round(seconds * SAMPLE_RATE) * 2);

/** Runs `fn` over all items, at most `n` at once. */
async function pool(items, n, fn) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await fn(items[next++]);
  };
  await Promise.all(Array.from({ length: n }, worker));
}

main().catch((e) => {
  console.error(`✗ ${e.message}`);
  process.exit(1);
});
