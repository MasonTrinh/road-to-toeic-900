#!/usr/bin/env node
// Turns the FULL ETS practice test (200 questions, 7 Parts) into one exam paper.
//
//   npm run import-exam    extracts text, images, answers, script → content/exam/ets-full-1.json
//   npm run voice-exam     generates Listening audio from the script (next step, own file)
//
// Source: "TOEIC Listening and Reading — A Complete Practice Test developed by
// ETS" (64-page PDF, © ETS 2017), a publicly reposted copy (see PDF_URL). It has
// the questions, pictures, answer key and Listening SCRIPT, but NO audio;
// `voice-exam` reads the audio from that script.
//
// One file = ONE complete paper. No questions are mixed with other papers or
// borrowed from lesson exercises: two papers never share a question.

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// --- config -------------------------------------------------------------------
const PDF_URL =
  'https://siteresources.blob.core.windows.net/siteresourcescontainer/hauportal/media/root/orfeas/ets/toeic/toeic_sample-test_a4_64pg_v30.pdf';
const PDF_PATH = '.cache/ets-full-1.pdf';
const FORM_ID = 'ets-full-1';
const PAPER_NO = 1; // "Test 1". Later papers take the next number; old ones are not renumbered.
const OUT_FILE = `content/exam/${FORM_ID}.json`;
const ASSET_DIR = `web/public/assets/exam/${FORM_ID}`;
const ASSET_URL = `/assets/exam/${FORM_ID}`;

// PDF pages of each section (1-based).
const PHOTO_PAGES = [3, 4, 5]; // Part 1 pictures
const LISTENING_PAGES = [7, 8, 9, 10, 11, 12, 13]; // Part 3-4 questions
const READING_PAGES = range(14, 41); // Part 5-7
const SCRIPT_PAGES = range(48, 63);

const PAGE_WIDTH = 595;
const PAGE_TOP = 36; // below the top margin, above the first text of a page
const COLUMN_SPLIT = 296; // fixed column boundary: for graphics, and the per-page fallback
const RENDER_DPI = 150;

// Answer key typed from the IMAGE of page 45, NOT extracted from the text layer:
// that page has two overlapping text layers and the hidden one is old (question
// 107 says B there, the printed page says C). Checked question by question against
// the text layer (they differ only where the two layers differ), and question 90
// matches the script ("January twenty-fifth" = D).
const KEY = [
  'DBCAABBCAC', 'ACBAACBACB', 'ABACBBCCBA', 'CCBDBABDBA', 'DCACABCBDD', //   1-50
  'BDDACADBCA', 'CABDDABCBC', 'BCACDBADBB', 'CDADCDABAD', 'CDACCBDADB', //  51-100
  'CBCADACCBD', 'DCADBABBDA', 'BDDCBDAAAC', 'DCBBCDABBC', 'ADACDACBBA', // 101-150
  'ABCADCDCAD', 'BCABCDCBDA', 'BADBCCADBB', 'DBACDCDACB', 'CACADDCBAD', // 151-200
].join('');

const PARTS = [
  { part: 1, from: 1, to: 6 },
  { part: 2, from: 7, to: 31 },
  { part: 3, from: 32, to: 70 },
  { part: 4, from: 71, to: 100 },
  { part: 5, from: 101, to: 130 },
  { part: 6, from: 131, to: 146 },
  { part: 7, from: 147, to: 200 },
];

async function main() {
  // Step 1: download the PDF if missing.
  await downloadPdfIfMissing();
  if (KEY.length !== 200) throw new Error(`bảng đáp án có ${KEY.length} ô, phải là 200`);
  rmSync(join(ASSET_DIR, 'images'), { recursive: true, force: true });
  mkdirSync(join(ASSET_DIR, 'images'), { recursive: true });

  // Step 2: position of every word, to crop images.
  const words = readWords();

  // Step 3: Listening script → lines of each Part 1-2 question and Part 3-4 talk.
  const script = parseScript();
  console.log(`✓ script: ${script.items.length} câu Part 1-2, ${script.talks.length} bài Part 3-4`);

  // Step 4: printed question text (Part 3-7).
  const printed = parsePrintedQuestions([...LISTENING_PAGES, ...READING_PAGES], words);
  console.log(`✓ câu hỏi in trong đề: ${Object.keys(printed).length} câu`);

  // Step 5: images: Part 1 pictures, Part 3-4 graphics, Part 6-7 passages.
  const photos = cropPhotos();
  const graphics = cropGraphics(words, script.talks);
  const passages = cropPassages(words);
  console.log(`✓ ảnh: ${photos.length} tranh, ${Object.keys(graphics).length} hình minh hoạ, ${passages.length} bộ đoạn văn`);

  // Step 6: assemble one paper and write it.
  const file = buildFile({ script, printed, photos, graphics, passages });
  writeFileSync(OUT_FILE, `${JSON.stringify(file, null, 2)}\n`);
  report(file);
}

// --- assemble the paper -------------------------------------------------------

function buildFile({ script, printed, photos, graphics, passages }) {
  const sets = [];
  const q = (no, extra) => ({ id: `${FORM_ID}-q${no}`, no, part: partOf(no), answer: KEY[no - 1], ...extra });

  // Part 1: nothing is printed, only the picture and audio.
  sets.push({
    id: `${FORM_ID}-p1`,
    part: 1,
    questions: script.items
      .filter((it) => partOf(it.no) === 1)
      .map((it) => q(it.no, { image: photos[it.no - 1], audio: null, script: it.lines })),
  });

  // Part 2: nothing is printed, audio only. Three choices A-C.
  sets.push({
    id: `${FORM_ID}-p2`,
    part: 2,
    choices: ['A', 'B', 'C'],
    questions: script.items
      .filter((it) => partOf(it.no) === 2)
      .map((it) => q(it.no, { audio: null, script: it.lines })),
  });

  // Part 3-4: each talk is one set with ONE audio file for its three questions,
  // like the real tape: the talk, then each question read with a pause.
  for (const talk of script.talks) {
    sets.push({
      id: `${FORM_ID}-p${partOf(talk.from)}-${talk.from}`,
      part: partOf(talk.from),
      title: talk.intro,
      audio: null,
      graphic: graphics[talk.from] || null,
      script: talk.lines,
      questions: range(talk.from, talk.to).map((no) => q(no, printed[no])),
    });
  }

  // Part 5: standalone questions.
  sets.push({
    id: `${FORM_ID}-p5`,
    part: 5,
    questions: range(101, 130).map((no) => q(no, printed[no])),
  });

  // Part 6-7: each passage (or passage group) is one set. The passage is an IMAGE
  // cut from the PDF: letters, forms, price lists, messages. Retyping would lose
  // the layout, and the layout is what questions ask about ("in the table…").
  for (const p of passages) {
    sets.push({
      id: `${FORM_ID}-p${partOf(p.from)}-${p.from}`,
      part: partOf(p.from),
      title: p.intro,
      passage: { kind: p.kind, text: null, images: p.images },
      questions: range(p.from, p.to).map((no) => q(no, printed[no])),
    });
  }

  return {
    collection: 'exam',
    form: FORM_ID,
    no: PAPER_NO,
    title: `Đề số ${PAPER_NO}`,
    source: 'ETS — TOEIC Listening and Reading: A Complete Practice Test (© ETS 2017)',
    note:
      'Câu hỏi, tranh, đáp án và lời thoại lấy nguyên từ đề ETS. Audio phần Nghe do máy ' +
      'đọc lại từ script của đề (giọng macOS), không phải băng gốc. Chỉ dùng để tự ôn.',
    schemaVersion: 2,
    sets,
  };
}

// --- Listening script ---------------------------------------------------------

/**
 * Script at the end of the file: each turn starts with a speaker tag, `(N)` the
 * narrator, `(M-Au)` Australian man, `(W-Br)` British woman… A line without a tag
 * continues the previous turn. `[5 seconds]` is a pause on the tape.
 *
 * Returns:
 *   items: Part 1-2, one per question { no, lines }
 *   talks: Part 3-4, one per talk { from, to, intro, lines }
 * `lines` = [{ voice, text, pause }], exactly what `voice-exam` reads.
 */
function parseScript() {
  const text = SCRIPT_PAGES.map((p) => stripFooter(pdfText(p))).join('\n');

  // Drop everything before question 1 (opening directions and sample).
  const start = text.search(/^1\.\s+\(N\)/m);
  const body = text.slice(start);

  // Split into turns. An unnumbered turn belongs to the last numbered question
  // (Part 1-2: the reader of the choices), unless a Part 3-4 talk has started
  // ("Questions … refer to…"), in which case it is part of the talk.
  const turns = [];
  let no = null;
  for (const raw of body.split('\n')) {
    let text = raw.trim();
    if (!text) continue;
    const num = text.match(/^(\d{1,3})\.\s+/);
    if (num) {
      no = Number(num[1]);
      text = text.slice(num[0].length);
    }
    const tag = text.match(/^\((N|[MW]-[A-Za-z]+)\)\s*/);
    if (tag) {
      const say = text.slice(tag[0].length);
      if (/^Questions \d+ through/.test(say)) no = null;
      turns.push({ no, voice: tag[1], text: say });
    } else if (turns.length) {
      turns[turns.length - 1].text += ` ${text}`;
    }
  }

  const items = [];
  const talks = [];
  let talk = null;

  for (const t of turns) {
    const say = tidy(t.text);

    // Part directions, "Go on to the next page", "This is the end…": on the real
    // tape, but the exam room shows the rules on screen, so they are not read.
    if (t.voice === 'N' && /^(PART \w+|Go on to|Now let us begin|Now Part|This is the end)/.test(say)) continue;

    const header = say.match(/^Questions (\d+) through (\d+) refer to (.*)$/);
    if (header) {
      talk = { from: Number(header[1]), to: Number(header[2]), intro: say, lines: [line('N', say)] };
      talks.push(talk);
      continue;
    }

    if (t.no && partOf(t.no) <= 2) {
      let item = items.find((x) => x.no === t.no);
      if (!item) {
        item = { no: t.no, lines: [line('N', `Number ${t.no}.`)] };
        items.push(item);
      }
      // Narrator turns ("Look at the picture marked number 1…") are skipped: the
      // picture is already on screen. "Number 1." above is enough of a marker.
      if (t.voice !== 'N') item.lines.push(...splitOptions(t.voice, say));
    } else if (!talk) {
      throw new Error(`lượt nói "${say.slice(0, 40)}" không thuộc câu nào`);
    } else if (t.no) {
        // The narrator reads the question, then the pause given in the script.
      talk.lines.push(line('N', `Number ${t.no}. ${dropPause(say)}`, pauseOf(say)));
    } else {
      talk.lines.push(line(t.voice, dropPause(say), pauseOf(say)));
    }
  }

  // The last turn of each Part 1-2 question gets a pause of at least 5 s.
  for (const it of items) {
    const last = it.lines[it.lines.length - 1];
    last.pause = Math.max(last.pause, 5);
  }
  return { items, talks };
}

/**
 * "(A) He's writing… (B) He's reading…" in one turn → one line per choice, so the
 * voice pauses between choices like the real tape. What precedes (A) (the Part 2
 * question) stays the asker's own line.
 */
function splitOptions(voice, say) {
  const parts = say.split(/\s*\(([A-D])\)\s*/);
  const out = [];
  if (parts[0].trim()) out.push(line(voice, dropPause(parts[0])));
  for (let i = 1; i < parts.length; i += 2) {
    out.push(line(voice, `${parts[i]}. ${dropPause(parts[i + 1])}`, pauseOf(parts[i + 1])));
  }
  return out;
}

const line = (voice, text, pause = 0) => ({ voice, text, pause });

const pauseOf = (s) => Number((s.match(/[[(](\d+) seconds[\])]/) || [])[1] || 0);
const dropPause = (s) => s.replace(/\s*[[(]\d+ seconds[\])]/g, '').trim();

/**
 * Cleans script text for speech:
 *   `//…//`  ETS stress marks → marks removed, words kept
 *   `89.5 [eighty-nine point five]` → keep the SPOKEN form in brackets
 */
function tidy(s) {
  return s
    .replace(/\/\//g, '')
    .replace(/\S+\s+\[(?!\d+ seconds)([^\]]+)\]/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// --- printed questions --------------------------------------------------------

/**
 * Question text and four choices, Part 3-7. Each page is read by COLUMN (left,
 * then right) because it has two: reading across would join questions 32 and 38.
 * Loops over numbers 32-200; report() warns about missing choices.
 */
function parsePrintedQuestions(pages, words) {
  const text = pages.map((p) => `${columnText(p, 0, words)}\n${columnText(p, 1, words)}`).join('\n');
  const out = {};
  for (let no = 32; no <= 200; no++) {
    const block = questionBlock(text, no);
    if (!block) continue;
    const options = {};
    for (const [, letter, body] of block.body.matchAll(/\(([A-D])\)\s([\s\S]*?)(?=\n\s*\([A-D]\)|$)/g)) {
      // A choice ends at the first blank line. After the last (D) of a page come
      // the next Part's directions or the next column's passage, which would all
      // stick to (D) without that cut.
      // Keep only the FIRST of each letter. A page's last question block can run
      // onto the next page, where "(A), (B), (C), or (D) on your answer sheet"
      // would overwrite question 130's real (D).
      if (!options[letter]) options[letter] = clean(cutPageJunk(body.split(/\n[ \t]*\n/)[0]));
    }
    out[no] = { stem: clean(block.stem) || null, options };
  }
  return out;
}

/**
 * The block of ONE question: from `NN.` to the end of choice (D). A number can
 * appear several times (Part 6 blank markers, page numbers), so only a match
 * followed by its own (A) counts.
 */
function questionBlock(text, no) {
  const re = new RegExp(`^[ \\t]*${no}\\.(?=[ \\t])`, 'gm');
  for (const m of text.matchAll(re)) {
    const after = text.slice(m.index, m.index + 1600);
    const firstOption = after.search(/\(A\)\s/);
    if (firstOption < 0) continue;
    const stem = after.slice(after.indexOf('.') + 1, firstOption);
    if (/^\s*\d{2,3}\.\s/m.test(stem)) continue; // this (A) belongs to a later question
    const rest = after.slice(firstOption);
    const stop = rest.search(/\n\s*\d{2,3}\.\s/);
    return { stem, body: stop > 0 ? rest.slice(0, stop) : rest };
  }
  return null;
}

// --- images -------------------------------------------------------------------

/**
 * Part 1 pictures: the ORIGINAL embedded images, not page crops, which would
 * include white space and the "GO ON TO THE NEXT PAGE" arrow.
 *
 * `pdftohtml -xml` gives each image's position; question N's picture is the one
 * right below the "N." label. File order is not reliable: on page 3 picture 2 is
 * stored BEFORE picture 1.
 */
function cropPhotos() {
  const tmp = '.cache/ets-full-1-photos';
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const out = [];

  for (const page of PHOTO_PAGES) {
    execFileSync('pdftohtml', ['-xml', '-q', '-f', String(page), '-l', String(page), PDF_PATH, join(tmp, `p${page}`)]);
    const xml = readFileSync(join(tmp, `p${page}.xml`), 'utf8');
    const images = [...xml.matchAll(/<image top="(\d+)" left="\d+" width="\d+" height="\d+" src="([^"]+)"/g)].map(
      (m) => ({ top: Number(m[1]), src: m[2] }),
    );
    for (const m of xml.matchAll(/<text top="(\d+)"[^>]*>(?:<b>)?([1-6])\.(?:<\/b>)?<\/text>/g)) {
      const top = Number(m[1]);
      const below = images.filter((i) => i.top >= top - 10).sort((a, b) => a.top - b.top)[0];
      if (!below) throw new Error(`trang ${page}: không thấy tranh dưới nhãn ${m[2]}.`);
      const name = `p1-q${m[2]}.jpg`;
      copyFileSync(below.src, join(ASSET_DIR, 'images', name));
      out[Number(m[2]) - 1] = `${ASSET_URL}/images/${name}`;
    }
  }
  if (out.filter(Boolean).length !== 6) throw new Error(`Part 1 cần 6 tranh, lấy được ${out.filter(Boolean).length}`);
  return out;
}

/**
 * Part 3-4 graphics (price lists, schedules, maps…). The line "Questions … refer
 * to the following conversation AND MAP" says a talk has one. It is cropped from
 * the top of the column down to the talk's first question.
 */
function cropGraphics(words, talks) {
  const out = {};
  for (const t of talks) {
    if (!/ and [a-z ]+\.?$/i.test(t.intro)) continue;
    const head = words.find(
      (w) => LISTENING_PAGES.includes(w.page) && w.t === `${t.from}.` && isQuestionStart(words, w),
    );
    if (!head) throw new Error(`không thấy câu ${t.from} để cắt hình minh hoạ`);
    const left = head.x < COLUMN_SPLIT;
    const x = left ? 40 : COLUMN_SPLIT;
    out[t.from] = crop(
      head.page,
      { x, y: PAGE_TOP, w: left ? COLUMN_SPLIT - 40 : PAGE_WIDTH - 36 - COLUMN_SPLIT, h: head.y - 6 - PAGE_TOP },
      `p${partOf(t.from)}-${t.from}-graphic`,
    );
  }
  return out;
}

/**
 * Part 6-7 passages, cropped as images. Walks the pages top to bottom, like a
 * reader:
 *   - a "Questions N-M refer to…" line opens a set; the passage starts below it
 *   - the set's first question closes the passage
 *   - page end without a question → the passage continues on the next page
 * A passage that spans pages therefore yields several images.
 */
function cropPassages(words) {
  const sets = [];
  let open = null; // set whose passage is being read, no question yet

  for (const page of READING_PAGES) {
    const events = [];
    for (const w of words.filter((x) => x.page === page)) {
      if (w.t === 'Questions' && /^\d{3}-\d{3}$/.test(nextWord(words, w)?.t || '')) {
        events.push({ kind: 'header', y: w.y, w });
      } else if (/^\d{3}\.$/.test(w.t) && isQuestionStart(words, w)) {
        events.push({ kind: 'question', y: w.y, no: Number(w.t.slice(0, -1)) });
      }
    }
    events.sort((a, b) => a.y - b.y);

    let top = PAGE_TOP;
    const close = (bottom) => {
      if (open && bottom - top > 30) {
        const n = open.images.length + 1;
        open.images.push(crop(page, { x: 36, y: top, w: PAGE_WIDTH - 72, h: bottom - top }, `p${partOf(open.from)}-${open.from}-${n}`));
      }
    };

    for (const e of events) {
      if (e.kind === 'header') {
        close(e.y - 4);
        const [from, to] = nextWord(words, e.w).t.split('-').map(Number);
        const intro = lineText(words, e.w);
        open = { from, to, intro, kind: intro.replace(/^.*refer to the following\s*/, '').replace(/\.$/, ''), images: [] };
        sets.push(open);
        top = lineBottom(words, e.w) + 4;
      } else if (open && e.no >= open.from && e.no <= open.to) {
        close(e.y - 6);
        open = null;
      }
    }
    close(footerY(words, page));
  }

  // Part 5 has no passage; every set found must have at least one image.
  for (const s of sets) if (!s.images.length) throw new Error(`bộ ${s.from}-${s.to} không cắt được đoạn văn`);
  return sets;
}

/**
 * A number STARTS a real question when both hold:
 *   - text follows it on the same line (the stem, or "(A)" in Part 6)
 *   - "(A)" appears just below, in the same column
 * A Part 6 blank number ("140." under a blank) stands alone, failing the first.
 * Checking only the second cut passage 139-142 at "140.", because question 139's
 * (A) is right below.
 */
function isQuestionStart(words, w) {
  const followed = words.some(
    (o) => o.page === w.page && Math.abs(o.y - w.y) < 2 && o.x > w.x && o.x - w.xMax < 15,
  );
  return followed && words.some(
    (o) =>
      o.page === w.page &&
      o.t === '(A)' &&
      o.y >= w.y - 2 &&
      o.y - w.y < 70 &&
      o.x > w.x - 4 &&
      o.x - w.x < 200,
  );
}

const nextWord = (words, w) => words[words.indexOf(w) + 1];

/** Text of the line, starting at word `w`. */
function lineText(words, w) {
  return words
    .filter((o) => o.page === w.page && Math.abs(o.y - w.y) < 2 && o.x >= w.x)
    .sort((a, b) => a.x - b.x)
    .map((o) => o.t)
    .join(' ');
}

const lineBottom = (words, w) =>
  Math.max(...words.filter((o) => o.page === w.page && Math.abs(o.y - w.y) < 2).map((o) => o.yMax));

/** Footer: the "TOEIC … Practice Test" line, "Stop!" or the "GO ON TO THE NEXT PAGE" arrow. */
function footerY(words, page) {
  const marks = words.filter(
    (w) => w.page === page && w.y > 700 && (w.t === 'TOEIC' || w.t === 'GO' || w.t === 'Stop!'),
  );
  return (marks.length ? Math.min(...marks.map((w) => w.y)) : 800) - 6;
}

/** Crops a page area (pt) to a grayscale PNG. Returns the path used by the app. */
function crop(page, box, name) {
  const s = RENDER_DPI / 72;
  const prefix = join(ASSET_DIR, 'images', name);
  execFileSync('pdftoppm', [
    '-f', String(page), '-l', String(page), '-r', String(RENDER_DPI), '-gray', '-png', '-singlefile',
    '-x', String(Math.round(box.x * s)), '-y', String(Math.round(box.y * s)),
    '-W', String(Math.round(box.w * s)), '-H', String(Math.round(box.h * s)),
    PDF_PATH, prefix,
  ]);
  return `${ASSET_URL}/images/${name}.png`;
}

// --- read the PDF -------------------------------------------------------------

/** Every word of the file with page and position (pt). */
function readWords() {
  const html = execFileSync('pdftotext', ['-bbox', PDF_PATH, '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const words = [];
  html.split('<page').slice(1).forEach((chunk, i) => {
    for (const m of chunk.matchAll(/xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</g)) {
      words.push({ page: i + 1, x: +m[1], y: +m[2], xMax: +m[3], yMax: +m[4], t: decode(m[5]) });
    }
  });
  return words;
}

function pdfText(page, x, w) {
  const args = ['-layout', '-f', String(page), '-l', String(page)];
  if (x !== undefined) args.push('-x', String(x), '-y', '0', '-W', String(w), '-H', '842');
  args.push(PDF_PATH, '-');
  return execFileSync('pdftotext', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

/**
 * One column of a page. The column boundary is computed PER PAGE (right-column
 * numbers start at x=294 on page 20, x=319 on page 13; a fixed split would cut
 * "146." in half).
 *
 * Also drops one or two stray characters at the start of right-column lines: the
 * end of a left-column line that crosses the boundary ("e   118. Kohler Gas…",
 * "o (C) At a printing shop").
 */
function columnText(page, col, words) {
  const split = columnSplit(words, page);
  if (col === 0) return pdfText(page, 0, split);
  return pdfText(page, split, PAGE_WIDTH - split).replace(/^[ \t]{0,2}\S{1,2}(?=[ \t]{2,})/gm, '');
}

function columnSplit(words, page) {
  const right = words.filter((w) => w.page === page && /^\d{2,3}\.$/.test(w.t) && w.x > 250 && isQuestionStart(words, w));
  return right.length ? Math.floor(Math.min(...right.map((w) => w.x))) - 2 : COLUMN_SPLIT;
}

async function downloadPdfIfMissing() {
  if (existsSync(PDF_PATH)) return console.log(`• dùng lại ${PDF_PATH}`);
  mkdirSync('.cache', { recursive: true });
  console.log('• tải đề ETS …');
  const res = await fetch(PDF_URL, { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`tải PDF hỏng: HTTP ${res.status}`);
  writeFileSync(PDF_PATH, Buffer.from(await res.arrayBuffer()));
}

// --- report -------------------------------------------------------------------

function report(file) {
  console.log(`\n→ ${OUT_FILE}`);
  const all = file.sets.flatMap((s) => s.questions);
  for (const p of PARTS) {
    const have = all.filter((q) => q.part === p.part).length;
    console.log(`   Part ${p.part}: ${have}/${p.to - p.from + 1} câu`);
  }
  // Printed questions (Part 3-7) must have all 4 choices.
  const broken = all.filter((q) => q.part >= 3 && Object.keys(q.options || {}).length !== 4);
  if (broken.length) console.log(`   ⚠ thiếu phương án: ${broken.map((q) => q.no).join(', ')}`);
  const long = all.filter((q) => Object.values(q.options || {}).some((v) => v.length > 150));
  if (long.length) console.log(`   ⚠ phương án dài bất thường: ${long.map((q) => q.no).join(', ')}`);
  if (all.length !== 200) throw new Error(`đề có ${all.length} câu, phải là 200`);
}

// --- small helpers ------------------------------------------------------------

function partOf(no) {
  return PARTS.find((p) => no >= p.from && no <= p.to).part;
}

function range(from, to) {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

const stripFooter = (t) => t.replace(/^.*TOEIC ® Listening and Reading Practice Test.*$/gm, '');

const PAGE_JUNK = /Unauthorized copying|GO ON TO THE NEXT PAGE|Stop! This is the end|TOEIC ® Listening|Questions\s+\d{2,3}/i;

/** A choice can run into the page footer: cut that junk. */
function cutPageJunk(body) {
  const m = body.match(PAGE_JUNK);
  if (!m) return body;
  const lineStart = body.lastIndexOf('\n', m.index);
  return body.slice(0, lineStart > 0 ? lineStart : m.index);
}

const clean = (s) => s.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();

const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

main().catch((e) => {
  console.error(`✗ ${e.message}`);
  process.exit(1);
});
