#!/usr/bin/env node
// Redraws every chicken picture as a marker sketch for the Whiteboard design: wobbly ink lines, pale colour, slanted
// strokes on top. Run it after a picture in web/public/brand changes, then look at the result.
//   node scripts/draw-sketch-pictures.mjs

import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const BRAND = path.resolve(import.meta.dirname, '../web/public/brand');
const FOLDERS = ['chick-faces', 'chick-scenes', 'chick-big'];
const SINGLE_FILES = ['chick-hello.webp'];
const QUALITY = 84;
const CHANNELS = 4;
const WHITE = 255;
const INK = [30, 27, 60];

// The hand, all by eye. How far the outlines sway, for a picture of any size:
const WAVES = 26;
const PUSH_SHARE = 190;
const SLOWER = 2.7;
const SECOND_WAVE = 0.7;
// The slanted marker strokes:
const STROKES = 42;
const SMALLEST_GAP = 6; // px
const STROKE_SHARE = 0.34;
const STROKE_WAVE = 23;
const STROKE_SHAKE = 1.6;
const STROKE_COLOUR = 0.78;
const PALE_COLOUR = 0.42;
// What counts as an outline, on the 0 to 255 scale:
const LIGHT = { red: 0.3, green: 0.59, blue: 0.11 };
const DARK = 112;
const DARK_EDGE = 34;
const PURPLE = 15;
const CAP_INK = 0.35;

for (const folder of FOLDERS) {
  await mkdir(path.join(BRAND, 'sketch', folder), { recursive: true });
  const files = (await readdir(path.join(BRAND, folder))).filter((file) => file.endsWith('.webp'));
  await Promise.all(files.map((file) => drawSketch(`${folder}/${file}`)));
}
await Promise.all(SINGLE_FILES.map(drawSketch));

/**
 * Writes the sketch of one picture, in the same size.
 * @param {string} name - "chick-faces/smirk.webp", inside web/public/brand.
 * @returns {Promise<void>} When the file is there.
 */
async function drawSketch(name) {
  const source = sharp(path.join(BRAND, name)).ensureAlpha().raw();
  const { data, info } = await source.toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  await sharp(sketchPixels(data, width, height), { raw: { width, height, channels: CHANNELS } })
    .webp({ quality: QUALITY })
    .toFile(path.join(BRAND, 'sketch', name));
}

/**
 * The drawing itself.
 * @param {Buffer} from - RGBA pixels.
 * @param {number} width - In px.
 * @param {number} height - In px.
 * @returns {Buffer} RGBA pixels of the sketch.
 */
function sketchPixels(from, width, height) {
  const size = Math.max(width, height);
  const wave = size / WAVES;
  const push = size / PUSH_SHARE;
  const gap = Math.max(SMALLEST_GAP, size / STROKES);
  const drawn = Buffer.alloc(from.length);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      // A slow wave moves every point a little, so machine-smooth outlines look drawn by hand.
      const shift = Math.sin(row / wave) + Math.sin(row / wave / SLOWER + column / wave) * SECOND_WAVE;
      const fromColumn = clamp(Math.round(column + shift * push), width - 1);
      const fromRow = clamp(Math.round(row + Math.sin(column / wave + 1) * push), height - 1);
      const source = (fromRow * width + fromColumn) * CHANNELS;
      const [red, green, blue, alpha] = from.subarray(source, source + CHANNELS);
      const light = red * LIGHT.red + green * LIGHT.green + blue * LIGHT.blue;
      const isCap = blue > red + PURPLE; // dark purple, not an outline
      const ink = clamp((DARK - light) / DARK_EDGE, 1) * (isCap ? CAP_INK : 1);
      const slant = column + row + Math.sin((column - row) / STROKE_WAVE) * STROKE_SHAKE;
      const strength = slant % gap < gap * STROKE_SHARE ? STROKE_COLOUR : PALE_COLOUR;
      const target = (row * width + column) * CHANNELS;
      [red, green, blue].forEach((value, part) => {
        const pale = WHITE - (WHITE - value) * strength;
        drawn[target + part] = pale * (1 - ink) + INK[part] * ink;
      });
      drawn[target + CHANNELS - 1] = alpha;
    }
  }
  return drawn;
}

/**
 * Keeps a number between 0 and a limit.
 * @param {number} value - Any number.
 * @param {number} most - The limit.
 * @returns {number} The number inside it.
 */
function clamp(value, most) {
  return Math.min(most, Math.max(0, value));
}
