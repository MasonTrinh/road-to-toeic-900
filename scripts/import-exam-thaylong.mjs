#!/usr/bin/env node
// Import an authorized review export, without storing browser credentials.
// node scripts/import-exam-thaylong.mjs <review.json> <form-id> [paper-number]
// Downloads original media locally; does not write to Firestore.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile, mkdir, access, rename } from 'node:fs/promises';
import path from 'node:path';
import { PARTS } from '../web/features/exam/rules.js';
import { isSamePaper } from './lib/exam-paper-identity.mjs';

const [input, formId, number] = process.argv.slice(2);
assert.ok(input && /^[a-z0-9-]+$/.test(formId || '') &&
  (number === undefined || (Number.isInteger(Number(number)) && Number(number) > 0)),
  'Usage: node scripts/import-exam-thaylong.mjs <review.json> <form-id> [paper-number]');
const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'content/exam', `${formId}.json`);
const source = JSON.parse(await readFile(input, 'utf8'));
const exam = source.result || source;
assert.ok(exam.id && exam.name, 'Missing source exam identity');
const examDir = path.dirname(output);
await mkdir(examDir, { recursive: true });
const existing = await Promise.all((await readdir(examDir)).filter((f) => f.endsWith('.json'))
  .map(async (file) => JSON.parse(await readFile(path.join(examDir, file), 'utf8'))));
// A paper is identified by its form id (the file name). A rerun may only overwrite a file of the same year and test number,
// and with the same questions (checked below, once the export is parsed).
const year = Number(exam.name.match(/\b20\d{2}\b/)?.[0]) || null;
const previous = existing.find((f) => f.form === formId);
assert.ok(!previous || previous.year === year, `${formId} already holds a ${previous?.year} paper, this export is ${year}`);
const paperNo = number === undefined ? previous?.no ?? Math.max(0, ...existing.map((f) => f.no)) + 1 : Number(number);
assert.ok(!previous || previous.no === paperNo, 'Preserve the existing test number on reimport');
assert.ok(!existing.some((f) => f.form !== formId && f.no === paperNo), `Test ${paperNo} already exists`);

function plain(html) {
  return (html || '').replace(/<br\s*\/?\s*>/gi, '\n').replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([a-f0-9]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(nbsp|amp|lt|gt|quot|apos|rsquo|lsquo|rdquo|ldquo|ndash|mdash);/g,
      (_, entity) => ({ nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
        rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—' })[entity])
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n').trim();
}
const images = (q) => [...new Set([
  q?.imageUrl,
  ...Array.from((q?.text || '').matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi), (m) => m[1]),
].filter(Boolean))];
const files = new Map();
function media(url) {
  if (!url) return null;
  const parsed = new URL(url);
  assert.equal(parsed.protocol, 'https:');
  assert.equal(parsed.hostname, 'dlg7kexx3pnug.cloudfront.net');
  assert.ok(parsed.pathname.startsWith(`/${exam.id}/`), 'Media belongs to another exam');
  const local = `/assets/exam/${formId}/${parsed.pathname.slice(exam.id.length + 2)}`;
  assert.ok(!local.includes('..'));
  files.set(url, local);
  return local;
}
const sets = [];
for (const spec of PARTS) {
  const part = spec.part;
  const cards = exam[`part${part}`];
  assert.ok(Array.isArray(cards), `Missing Part ${part}`);
  assert.equal(cards.flatMap((c) => c.hasChild ? c.childCards : [c]).length, spec.questions);
  for (const card of cards) {
    const set = { id: `${formId}-p${part}-${card.index}`, part };
    if (card.hasChild) set.title = card.name;
    if (part === 2) set.choices = ['A', 'B', 'C'];
    if (part === 3 || part === 4) {
      set.audio = media(card.question.soundUrl);
      const graphics = images(card.question);
      assert.ok(graphics.length <= 1, 'Multiple listening graphics require review');
      if (graphics.length) set.graphic = media(graphics[0]);
    }
    if (part >= 6) {
      set.passage = { text: plain(card.question.text) || null, images: images(card.question).map(media) };
      assert.ok(set.passage.text || set.passage.images.length, `Missing passage ${card.index}`);
    }
    if (card.hasChild && card.answer?.hint) set.explanation = plain(card.answer.hint);
    if ((part === 3 || part === 4) && set.explanation) {
      set.script = set.explanation.split('\n').filter((s) => s !== 'TRANSCRIPT:')
        .map((text) => ({ voice: 'source', text, pause: 0 }));
    }
    set.questions = (card.hasChild ? card.childCards : [card]).map((c) => {
      const correct = c.choices.filter((choice) => choice.isCorrect);
      assert.equal(correct.length, 1, `Question ${c.index}: missing or ambiguous answer`);
      const letter = (choice) => plain(choice.content).match(/^\(([A-D])\)/)?.[1];
      assert.ok(letter(correct[0]), `Invalid answer at ${c.index}`);
      const q = { id: `${formId}-q${c.index}`, no: c.index, part, answer: letter(correct[0]) };
      if (part <= 2) {
        q.audio = media(c.question.soundUrl);
        if (part === 1) q.image = media(c.question.imageUrl);
        assert.ok(q.audio && (part !== 1 || q.image), `Missing media at ${c.index}`);
      }
      if (part >= 3) {
        q.stem = plain(c.question.text).replace(/-{3,}/g, '_______') || null;
        q.options = Object.fromEntries(c.choices.map((choice) => [letter(choice), plain(choice.content).replace(/^\([A-D]\)\s*/, '')]));
        assert.deepEqual(Object.keys(q.options), ['A', 'B', 'C', 'D']);
      }
      if (c.answer?.hint) q.explanation = plain(c.answer.hint);
      if (part <= 2 && q.explanation) q.script = q.explanation.split('\n')
        .map((text) => ({ voice: 'source', text: text.replace(/^\(([A-D])\)\s*/, '$1. '), pause: 0 }));
      return q;
    });
    sets.push(set);
  }
}
const questions = sets.flatMap((s) => s.questions);
assert.deepEqual(questions.map((q) => q.no), Array.from({ length: 200 }, (_, i) => i + 1));
// Same year is not same paper: a form file is only rewritten by an export with the same questions and answers,
// and an export that already lives under another form id is refused.
assert.ok(!previous || isSamePaper(previous, { sets }),
  `${formId} holds a different paper (questions or answers differ from this export). Delete the file first if you mean to replace it`);
const duplicate = existing.find((f) => f.form !== formId && isSamePaper(f, { sets }));
assert.ok(!duplicate, `This export is already imported as ${duplicate?.form}`);

const pending = [...files];
async function download() {
  for (;;) {
    const item = pending.shift();
    if (!item) return;
    const [url, local] = item;
    const target = path.join(root, 'web', 'public', local);
    try { await access(target); continue; } catch {}
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    assert.ok(response.ok, `Media HTTP ${response.status}: ${url}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.ok(bytes.length > 0, `Empty media: ${url}`);
    await mkdir(path.dirname(target), { recursive: true });
    const temporary = `${target}.partial`;
    await writeFile(temporary, bytes);
    await rename(temporary, target);
  }
}
await Promise.all(Array.from({ length: 4 }, download));
for (const entity of [...sets, ...questions]) {
  if (!entity.audio) continue;
  entity.audioSeconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', path.join(root, 'web', 'public', entity.audio)], { encoding: 'utf8' }).trim());
  assert.ok(entity.audioSeconds > 0, 'Invalid audio duration');
}
const form = { collection: 'exam', form: formId, no: paperNo, title: `Test ${paperNo}`,
  year, schemaVersion: 2, sets };
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(form, null, 2)}\n`);
console.log(`${path.relative(root, output)}: ${questions.length} questions, ${files.size} media files, ${Buffer.byteLength(JSON.stringify(form))} JSON bytes`);
