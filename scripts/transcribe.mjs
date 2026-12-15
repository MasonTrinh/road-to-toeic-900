#!/usr/bin/env node
// Transcribes audio with whisper.cpp running fully on this machine: no API calls, no cost.
//
//   node scripts/transcribe.mjs day-1              transcribe every question that has no transcript
//   node scripts/transcribe.mjs day-1 --set hw1    one set only
//   node scripts/transcribe.mjs day-1 --force      redo questions that already have one
//
// Results are written straight into content/library/listening/<slug>.json:
//   Dictation usually stores a string. Choice questions and Part 2 may store the split
//   parts, or a raw string to review. Part 3 choice sets are skipped.
//
// NOTE: whisper WILL get rare words and fast voices wrong. Everything written carries
// source 'whisper' = a draft awaiting review, NOT an official answer.

import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { getLocalMediaFilePath } from './lib/media.mjs';

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');

// Default set inside the script: an npm script cannot set env variables as
// `VAR=x command` on Windows (cmd.exe does not understand that syntax).
const MODEL_ENV = process.env.WHISPER_MODEL || '.cache/models/ggml-small.en.bin';

/** whisper-cpp installed via brew has different binary names depending on the version. */
async function findWhisper() {
  for (const bin of ['whisper-cli', 'whisper-cpp', 'main']) {
    try {
      // Run the binary instead of asking `which`: Windows has no `which`.
      await run(bin, ['--help']);
      return bin;
    } catch (e) {
      if (e.code !== 'ENOENT') return bin; // runs, but --help exits non-zero
    }
  }
  throw new Error(
    'Không tìm thấy whisper. macOS: brew install whisper-cpp ffmpeg. ' +
      'Windows: tải whisper-bin-x64.zip của whisper.cpp rồi thêm thư mục chứa whisper-cli.exe vào PATH.',
  );
}

/** whisper.cpp only takes 16kHz mono WAV, so convert with ffmpeg first. */
async function toWav(mp3, wav) {
  await run('ffmpeg', ['-y', '-i', mp3, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav]);
}

async function transcribe(bin, wav, model) {
  const args = ['-f', wav, '-l', 'en', '-nt', '--output-txt', '-of', wav.replace(/\.wav$/, '')];
  if (model) args.push('-m', model);
  await run(bin, args, { maxBuffer: 1024 * 1024 * 32 });
  const txt = await readFile(wav.replace(/\.wav$/, '') + '.txt', 'utf8');
  return txt.replace(/\s+/g, ' ').trim();
}

/**
 * A choice question's audio reads the options in a row: "(A) … (B) … (C) … (D) …".
 * Whisper returns one long string, split here on the A/B/C/D markers.
 * Returns null when it cannot split: better empty than a wrong split showing wrong answers.
 *
 * `letters` are the set's options: A–D, or A–C for Part 2. Part 2 also reads the question
 * BEFORE option A: the text ahead of the "A" marker is kept in `Q` (without the leading
 * question number "Number 7." / "7.").
 */
function splitChoices(text, letters, withQuestion) {
  const marks = [...text.matchAll(/\(?\b([A-D])[)\].:]\s+/g)];
  if (marks.length < letters.length) return null;

  const out = {};
  if (withQuestion) {
    const q = text
      .slice(0, marks[0].index)
      .replace(/^\s*(Number|No\.?|Question)?\s*\d+[.:]?\s*/i, '')
      .trim();
    if (q) out.Q = q;
  }
  for (let i = 0; i < marks.length; i++) {
    const letter = marks[i][1];
    const start = marks[i].index + marks[i][0].length;
    const end = i + 1 < marks.length ? marks[i + 1].index : text.length;
    out[letter] = text.slice(start, end).trim();
  }
  const ok = letters.every((k) => out[k]) && (!withQuestion || out.Q);
  return ok ? out : null;
}

async function main() {
  const [slug, ...rest] = process.argv.slice(2);
  if (!slug) {
    console.error('Cách dùng: node scripts/transcribe.mjs <day-slug> [--set <code>] [--force]');
    process.exit(1);
  }
  const force = rest.includes('--force');
  const onlySet = rest.includes('--set') ? rest[rest.indexOf('--set') + 1] : null;

  const bin = await findWhisper();
  const file = path.join(ROOT, 'content', 'library', 'listening', `${slug}.json`);
  const data = JSON.parse(await readFile(file, 'utf8'));

  const tmp = await mkdtemp(path.join(tmpdir(), 'toeic-'));
  let done = 0;
  let failed = 0;
  const unsplit = [];

  try {
    for (const set of data.items) {
      if (onlySet && set.code !== onlySet) continue;
      // Part 3 question sets: options are printed in the test and the audio is the whole
      // conversation; its text belongs to the matching conversation dictation set, not here.
      if (set.part === 3 && set.mode === 'choice') continue;

      for (const q of set.questions) {
        if (q.transcript && !force) continue;

        // Staged in public/assets, or downloaded from the CDN into .cache/media.
        const mp3 = await getLocalMediaFilePath(q.audio);
        if (!mp3) {
          console.log(`  ✖ ${q.id}: không thấy file ${q.audio}`);
          failed++;
          continue;
        }

        process.stdout.write(`  ${q.id} … `);
        const wav = path.join(tmp, `${q.id}.wav`);
        try {
          await toWav(mp3, wav);
          const text = await transcribe(bin, wav, MODEL_ENV);

          // Part 2 is always a question plus three options, even when the set practices
          // by dictation: dictation still needs the question/option boundaries.
          const isPart2 = set.part === 2;
          if (set.mode === 'choice' || isPart2) {
            const letters = set.choices || ['A', 'B', 'C', 'D'];
            const split = splitChoices(text, letters, isPart2);
            if (split) {
              q.transcript = split;
              console.log(`${isPart2 ? 'câu hỏi + ' : ''}${letters.length} phương án ✓`);
            } else if (set.mode === 'dictation') {
              // Dictation grades the whole string and needs no option boundaries, and many
              // Part 2 drills never read "A, B, C". Keep the string.
              q.transcript = text.replace(/^\s*(Number|No\.?|Question)?\s*\d+[.:]?\s*/i, '');
              console.log('chuỗi liền (không đọc A/B/C) ✓');
            } else {
              // Cannot split: keep the raw text for the reviewer to split.
              q.transcript = { raw: text };
              unsplit.push(q.id);
              console.log(`⚠ không tách được ${letters.join('/')}`);
            }
          } else {
            q.transcript = text;
            console.log(`"${text.slice(0, 60)}${text.length > 60 ? '…' : ''}"`);
          }

          q.source = { ...q.source, transcript: 'whisper' };
          done++;
        } catch (e) {
          console.log(`✖ ${e.message.split('\n')[0]}`);
          failed++;
        }
      }
    }

    await writeFile(file, JSON.stringify(data, null, 2) + '\n');
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }

  console.log(`\n✓ chép được ${done} câu, lỗi ${failed}`);
  if (unsplit.length) {
    console.log(`⚠ ${unsplit.length} câu không tách được phương án, đang để ở dạng { raw }:`);
    console.log(`  ${unsplit.join(', ')}`);
  }
  console.log('⚠ Toàn bộ mang source "whisper" — là BẢN NHÁP, phải soát lại trước khi tin.');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
