// Drawing helpers of the story picture. They know nothing about what is drawn.

const FONT = '"Be Vietnam Pro", sans-serif';

/**
 * One centred line, made smaller when it is too wide.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {string} text - to write
 * @param {{center: number, middle: number, size: number, weight: number, maxWidth: number}} place - where and how large
 * @param {string} color - of the text
 * @returns {void}
 */
export function drawFittedText(context, text, { center, middle, size, weight, maxWidth }, color) {
  setFont(context, weight, size);
  const width = context.measureText(text).width;
  if (width > maxWidth) setFont(context, weight, (size * maxWidth) / width);
  context.textAlign = 'center';
  context.fillStyle = color;
  context.fillText(text, center, middle);
}

/**
 * Breaks a text into the fewest lines that fit, all about as long as each other.
 * @param {(text: string) => number} widthOf - width of a text in px
 * @param {string} text - words separated by spaces
 * @param {number} maxWidth - of a line
 * @returns {string[]} the lines
 */
export function balancedLines(widthOf, text, maxWidth) {
  const lineCount = wrap(widthOf, text, maxWidth).length;
  let tooNarrow = 0;
  let wideEnough = maxWidth;
  while (wideEnough - tooNarrow > 2) {
    const middle = (tooNarrow + wideEnough) / 2;
    const lines = wrap(widthOf, text, middle);
    if (lines.length <= lineCount && lines.every((line) => widthOf(line) <= middle)) wideEnough = middle;
    else tooNarrow = middle;
  }
  return wrap(widthOf, text, wideEnough);
}

/**
 * A filled box with round corners. Drawn with arcs: `roundRect` is missing in Safari before 16.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {{left: number, top: number, width: number, height: number, radius: number}} box - its place
 * @param {string} color - of the box
 * @returns {void}
 */
export function fillRounded(context, { left, top, width, height, radius }, color) {
  const right = left + width;
  const bottom = top + height;
  const corner = Math.min(radius, width / 2, height / 2);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(left + corner, top);
  context.arcTo(right, top, right, bottom, corner);
  context.arcTo(right, bottom, left, bottom, corner);
  context.arcTo(left, bottom, left, top, corner);
  context.arcTo(left, top, right, top, corner);
  context.fill();
}

/**
 * A tick or a cross, drawn: the font has neither.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {boolean} isRight - tick or cross
 * @param {{x: number, y: number, size: number}} place - its centre and width
 * @param {string} color - of the strokes
 * @returns {void}
 */
export function drawMark(context, isRight, { x, y, size }, color) {
  const half = size / 2;
  context.strokeStyle = color;
  context.lineWidth = size / 4; // clean-code-ok: a stroke a quarter as thick as the mark
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  if (isRight) {
    context.moveTo(x - half, y);
    context.lineTo(x - half / 4, y + half * 0.7); // clean-code-ok: the corner of the tick
    context.lineTo(x + half, y - half * 0.7); // clean-code-ok: the end of the tick
  } else {
    context.moveTo(x - half * 0.7, y - half * 0.7); // clean-code-ok: a cross as heavy as the tick
    context.lineTo(x + half * 0.7, y + half * 0.7); // clean-code-ok: as above
    context.moveTo(x + half * 0.7, y - half * 0.7); // clean-code-ok: as above
    context.lineTo(x - half * 0.7, y + half * 0.7); // clean-code-ok: as above
  }
  context.stroke();
}

/**
 * Sets the font of the next texts.
 * @param {CanvasRenderingContext2D} context - to draw on
 * @param {number} weight - 500 to 700
 * @param {number} size - in px
 * @returns {void}
 */
export function setFont(context, weight, size) {
  context.font = `${weight} ${size}px ${FONT}`;
}

/**
 * The same box, larger on every side.
 * @param {{left: number, top: number, width: number, height: number}} box - to grow
 * @param {number} by - px on each side
 * @returns {object} the larger box
 */
export function growBox({ left, top, width, height }, by) {
  return { left: left - by, top: top - by, width: width + 2 * by, height: height + 2 * by };
}

/**
 * Breaks a text at spaces; a word longer than a line stays whole.
 * @param {(text: string) => number} widthOf - width of a text in px
 * @param {string} text - words separated by spaces
 * @param {number} maxWidth - of a line
 * @returns {string[]} the lines
 */
function wrap(widthOf, text, maxWidth) {
  const lines = [];
  for (const word of text.split(' ')) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && widthOf(longer) <= maxWidth) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}
