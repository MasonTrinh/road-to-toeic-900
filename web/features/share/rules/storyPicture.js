// Draws the story picture on a canvas. Drawn by hand, not from HTML: Safari on iPhone does not reliably turn HTML into
// an image. All sizes are px of the 1080 x 1920 picture. The story apps cover the top 250 and the bottom 340 with their
// own buttons, so only the colour goes there.

import { balancedLines, drawFittedText, drawMark, fillRounded, growBox, setFont } from './canvasShapes.js';

export const STORY_SIZE = { width: 1080, height: 1920 };

const CENTER = STORY_SIZE.width / 2;
const PAGE = { left: 54, width: 972, shadow: 14 };
const WHO = { center: CENTER, middle: 284, size: 40, weight: 500, maxWidth: 940 };
const BUBBLE = { top: 326, minHeight: 250, padding: 32, radius: 60, textWidth: 880, textHeight: 320 };
const LINE = { largest: 88, smallest: 44, step: 2, weight: 700, leading: 1.2 };
const TAIL = { left: 510, width: 62, tip: 518, height: 54 };
const CHICK = { left: 220, bottom: 1290, width: 640 };
const CARD = { bottom: 1400, radius: 36, padding: 34, shadow: 12, labelSize: 32, labelHeight: 64 };
const HINT = { text: 'Đề nằm trong link. Có gan thì mở.', size: 42, height: 74 };
const BADGE = { right: 34, width: 190, height: 82, border: 6, size: 48, tilt: 0.07, mark: 30 };
const SCORE = { size: 120, height: 130, captionSize: 34, captionLeading: 42, gap: 24 };
const SQUARES = { perRow: 10, perShortRow: 5, gap: 10, largest: 84, most: 40, markShare: 0.42 };
const BAR = { height: 24, row: 50, labelWidth: 190, countWidth: 150, size: 33 };
const INVITATION = { center: CENTER, middle: 1456, size: 56, weight: 700, maxWidth: 1000 };
const SITE = { top: 1502, height: 68, size: 38, padding: 34 };

/**
 * Draws one story over the whole canvas.
 * @param {CanvasRenderingContext2D} context - of a canvas of STORY_SIZE
 * @param {object} story - from storyOf
 * @param {{chick: CanvasImageSource, colors: object, site: string}} assets - the large face; the `--story-*` colours by
 *   short name; the web address to print
 * @returns {void}
 */
export function drawStory(context, story, { chick, colors, site }) {
  context.fillStyle = story.isGood ? colors.good : story.kind === 'set' ? colors.set : colors.bad;
  context.fillRect(0, 0, STORY_SIZE.width, STORY_SIZE.height);
  context.textBaseline = 'middle';
  drawFittedText(context, story.who, WHO, colors.paper);
  const chickHeight = (CHICK.width * chick.height) / chick.width;
  drawBubble(context, story.line, colors);
  context.drawImage(chick, CHICK.left, CHICK.bottom - chickHeight, CHICK.width, chickHeight);
  drawCard(context, story, colors);
  drawFittedText(context, story.invitation, INVITATION, colors.paper);
  drawSite(context, site, colors);
}

/**
 * The speech bubble with the chicken's line as large as fits.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {string} line - what the chicken says
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawBubble(context, line, colors) {
  /**
   * Measures a text.
   * @param {string} text - to measure in the current font
   * @returns {number} its width in px
   */
  const widthOf = (text) => context.measureText(text).width;
  let size = LINE.largest;
  let lines;
  do {
    setFont(context, LINE.weight, size);
    lines = balancedLines(widthOf, line, BUBBLE.textWidth);
    size -= LINE.step;
  } while (size >= LINE.smallest && !fitsBubble(lines, size + LINE.step, widthOf));
  const leading = (size + LINE.step) * LINE.leading;
  const height = Math.max(BUBBLE.minHeight, lines.length * leading + 2 * BUBBLE.padding);
  drawRaisedBox(context, { top: BUBBLE.top, height, radius: BUBBLE.radius, shadow: PAGE.shadow }, colors);
  drawTail(context, BUBBLE.top + height, colors);
  context.textAlign = 'center';
  context.fillStyle = colors.ink;
  const firstMiddle = BUBBLE.top + height / 2 - ((lines.length - 1) * leading) / 2;
  lines.forEach((text, index) => context.fillText(text, CENTER, firstMiddle + index * leading));
}

/**
 * Whether the wrapped line fits the bubble at a font size.
 * @param {string[]} lines - the wrapped line
 * @param {number} size - of the font
 * @param {(text: string) => number} widthOf - width of a text in px
 * @returns {boolean} false when it is too tall, or one word is too wide
 */
function fitsBubble(lines, size, widthOf) {
  const isLowEnough = lines.length * size * LINE.leading <= BUBBLE.textHeight;
  return isLowEnough && lines.every((line) => widthOf(line) <= BUBBLE.textWidth);
}

/**
 * The point of the bubble towards the chicken.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {number} top - the bottom edge of the bubble
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawTail(context, top, colors) {
  context.fillStyle = colors.paper;
  context.beginPath();
  context.moveTo(TAIL.left, top - 1);
  context.lineTo(TAIL.left + TAIL.width, top - 1);
  context.lineTo(TAIL.tip, top + TAIL.height);
  context.fill();
}

/**
 * A white box as wide as the page with a solid shadow under it.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {{top: number, height: number, radius: number, shadow: number}} box - its place
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawRaisedBox(context, { top, height, radius, shadow }, colors) {
  fillRounded(context, { left: PAGE.left, top: top + shadow, width: PAGE.width, height, radius }, colors.shadow);
  fillRounded(context, { left: PAGE.left, top, width: PAGE.width, height, radius }, colors.paper);
}

/**
 * The white card with what was done; it grows upwards over the chicken.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {object} story - from storyOf
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawCard(context, story, colors) {
  const contentHeight =
    story.kind === 'question'
      ? HINT.height
      : story.kind === 'set'
        ? Math.max(SCORE.height, squaresOf(context, story.results).height)
        : SCORE.height + BAR.row * barsOf(story.sections).length;
  const height = CARD.labelHeight + contentHeight + CARD.padding;
  const top = CARD.bottom - height;
  drawRaisedBox(context, { top, height, radius: CARD.radius, shadow: CARD.shadow }, colors);
  const left = PAGE.left + CARD.padding;
  context.textAlign = 'left';
  context.fillStyle = colors.muted;
  setFont(context, 600, CARD.labelSize); // clean-code-ok: a font weight
  context.fillText(story.label, left, top + CARD.labelHeight / 2 + CARD.shadow);
  const contentTop = top + CARD.labelHeight;
  if (story.kind === 'question') drawQuestion(context, story, { left, top: contentTop, cardTop: top }, colors);
  if (story.kind === 'set') drawSet(context, story, { left, top: contentTop, height: contentHeight }, colors);
  if (story.kind === 'exam') drawExam(context, story, { left, top: contentTop }, colors);
}

/**
 * A question: where to find it, and right or wrong.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {object} story - from storyOf
 * @param {{left: number, top: number, cardTop: number}} place - of the text, and the top of the card
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawQuestion(context, { isGood }, { left, top, cardTop }, colors) {
  setFont(context, 600, HINT.size); // clean-code-ok: a font weight
  context.fillStyle = colors.ink;
  context.fillText(HINT.text, left, top + HINT.height / 2);
  context.save();
  context.translate(PAGE.left + PAGE.width - BADGE.right - BADGE.width / 2, cardTop);
  context.rotate(BADGE.tilt);
  const box = { left: -BADGE.width / 2, top: -BADGE.height / 2, width: BADGE.width, height: BADGE.height };
  fillRounded(context, { ...growBox(box, BADGE.border), radius: BADGE.height }, colors.paper);
  fillRounded(context, { ...box, radius: BADGE.height }, isGood ? colors.good : colors.bad);
  setFont(context, 700, BADGE.size); // clean-code-ok: a font weight
  context.fillStyle = colors.paper;
  const word = isGood ? 'Đúng' : 'Sai';
  const wordWidth = context.measureText(word).width;
  const start = -(wordWidth + 2 * BADGE.mark) / 2;
  context.fillText(word, start, 0);
  drawMark(context, isGood, { x: start + wordWidth + (BADGE.mark * 3) / 2, y: 2, size: BADGE.mark }, colors.paper); // clean-code-ok: half a mark after a gap of one
  context.restore();
}

/**
 * A set: how many were right first time, then one square per question.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {object} story - from storyOf
 * @param {{left: number, top: number, height: number}} place - of the content
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawSet(context, { results, isGood }, { left, top, height }, colors) {
  const score = scoreOfSet(results);
  const middle = top + height / 2;
  drawScore(context, score, ['đúng ngay', 'lần đầu'], { left, middle }, isGood ? colors.good : colors.bad, colors);
  const squares = squaresOf(context, results);
  results.slice(0, SQUARES.most).forEach((isRight, index) => {
    const square = {
      left: squares.left + (index % squares.perRow) * (squares.size + SQUARES.gap),
      top: middle - squares.height / 2 + Math.floor(index / squares.perRow) * (squares.size + SQUARES.gap),
    };
    const box = { ...square, width: squares.size, height: squares.size, radius: squares.size / 5 }; // clean-code-ok: round corners
    fillRounded(context, box, isRight ? colors.good : colors.bad);
    const centre = { x: square.left + squares.size / 2, y: square.top + squares.size / 2 };
    drawMark(context, isRight, { ...centre, size: squares.size * SQUARES.markShare }, colors.paper);
  });
}

/**
 * The score of a set in words.
 * @param {boolean[]} results - right first time or not
 * @returns {string} "3/5"
 */
function scoreOfSet(results) {
  return `${results.filter(Boolean).length}/${results.length}`;
}

/**
 * Where the squares of a set go: right of the score, in rows. A set longer than `SQUARES.most` shows its first.
 * @param {CanvasRenderingContext2D} context - to measure the score with
 * @param {boolean[]} results - one per question
 * @returns {{left: number, size: number, perRow: number, height: number}} px
 */
function squaresOf(context, results) {
  setFont(context, 700, SCORE.size); // clean-code-ok: a font weight
  const scoreWidth = context.measureText(scoreOfSet(results)).width;
  setFont(context, 600, SCORE.captionSize); // clean-code-ok: a font weight
  const captionWidth = context.measureText('đúng ngay').width;
  const left = PAGE.left + CARD.padding + scoreWidth + captionWidth + 2 * SCORE.gap;
  const right = PAGE.left + PAGE.width - CARD.padding;
  const shown = Math.min(results.length, SQUARES.most);
  const perRow = shown > SQUARES.perRow ? SQUARES.perRow : SQUARES.perShortRow; // up to ten: two rows of larger ones
  const columns = Math.min(shown, perRow);
  const rows = Math.ceil(shown / perRow);
  const size = Math.min(SQUARES.largest, (right - left - (columns - 1) * SQUARES.gap) / columns);
  return { left, size, perRow, height: rows * size + (rows - 1) * SQUARES.gap };
}

/**
 * A large score with a short caption after it.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {string} score - "128/200"
 * @param {string[]} caption - one or two short lines
 * @param {{left: number, middle: number}} place - of the score
 * @param {string} color - of the score
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawScore(context, score, caption, { left, middle }, color, colors) {
  context.textAlign = 'left';
  setFont(context, 700, SCORE.size); // clean-code-ok: a font weight
  context.fillStyle = color;
  context.fillText(score, left, middle);
  const captionLeft = left + context.measureText(score).width + SCORE.gap;
  setFont(context, 600, SCORE.captionSize); // clean-code-ok: a font weight
  context.fillStyle = colors.ink;
  const firstMiddle = middle - ((caption.length - 1) * SCORE.captionLeading) / 2;
  caption.forEach((text, index) => context.fillText(text, captionLeft, firstMiddle + index * SCORE.captionLeading));
}

/**
 * An exam: right answers in all, then a bar per section.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {object} story - from storyOf
 * @param {{left: number, top: number}} place - of the content
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawExam(context, { sections, isGood }, { left, top }, colors) {
  const correct = sections.reduce((sum, section) => sum + section.correct, 0);
  const count = sections.reduce((sum, section) => sum + section.count, 0);
  const place = { left, middle: top + SCORE.height / 2 };
  drawScore(context, `${correct}/${count}`, ['câu đúng'], place, isGood ? colors.good : colors.bad, colors);
  const right = PAGE.left + PAGE.width - CARD.padding;
  const barLeft = left + BAR.labelWidth;
  const barWidth = right - BAR.countWidth - barLeft;
  barsOf(sections).forEach((section, index) => {
    const middle = top + SCORE.height + BAR.row * index + BAR.row / 2;
    const bar = { left: barLeft, top: middle - BAR.height / 2, height: BAR.height, radius: BAR.height };
    setFont(context, 600, BAR.size); // clean-code-ok: a font weight
    context.fillStyle = colors.ink;
    context.textAlign = 'left';
    context.fillText(section.label, left, middle);
    context.textAlign = 'right';
    context.fillText(`${section.correct}/${section.count}`, right, middle);
    fillRounded(context, { ...bar, width: barWidth }, colors.track);
    if (section.correct)
      fillRounded(context, { ...bar, width: (barWidth * section.correct) / section.count }, colors.good);
  });
}

/**
 * The sections that get a bar: with only one, the score already says it all.
 * @param {object[]} sections - of the exam
 * @returns {object[]} all of them, or none
 */
function barsOf(sections) {
  return sections.length > 1 ? sections : [];
}

/**
 * The web address on a pill.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {string} site - "road-to-toeic-900.meanhoang.io.vn"
 * @param {object} colors - the story colours
 * @returns {void}
 */
function drawSite(context, site, colors) {
  setFont(context, 700, SITE.size); // clean-code-ok: a font weight
  const width = context.measureText(site).width + 2 * SITE.padding;
  fillRounded(
    context,
    { left: CENTER - width / 2, top: SITE.top, width, height: SITE.height, radius: SITE.height },
    colors.pill,
  );
  context.textAlign = 'center';
  context.fillStyle = colors.pillInk;
  context.fillText(site, CENTER, SITE.top + SITE.height / 2);
}
