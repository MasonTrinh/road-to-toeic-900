// Prepares downloaded Lottie files for the event overlay.
//
//   node scripts/prep-lottie.mjs <event> [source-dir]   (default: ~/Downloads)
//
// Three jobs, run ONCE when importing files, not while the app runs:
//   1. Unzip .lottie (really a zip file) to get the JSON inside.
//   2. Remove unused layers, such as a shadow on the ground.
//   3. Recolor to the event's palette.
//
// Why recolor here instead of with a runtime CSS filter: Lottie stores colors as
// [r,g,b,a] numbers from 0 to 1, so each detail can be changed, while a filter tints
// the whole picture. Doing it up front also costs the learner's device nothing.
//
// Output goes to public/assets/event/<event>/ (gitignored); `npm run push-assets`
// publishes it to the CDN. The sources in Downloads need not be kept.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import { homedir } from 'node:os';

/** Lenient name matching: drop the extension, turn runs of other characters into '-', ignore
 *  case. So "Red Lantern.lottie" and "red-lantern.json" both match 'red-lantern'. */
const slug = (s) =>
  s
    .replace(/\.(lottie|json)$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * One recipe table per event, keyed by the event id (web/features/event/events.js), which is
 * also the CSS file name, so the name tells you where to look.
 *
 * Each entry: source file (matched by name, no extension needed), output name, layers
 * to drop, and a hex → hex color map.
 */
const EVENTS = {};

EVENTS['mid-autumn'] = [
  {
    from: 'Clouds',
    to: 'cloud',
    // Original clouds are sky blue. Use PALE ivory, not deep orange: a deep warm color
    // faded over the purple night background turns muddy brown. Pale ivory at low opacity
    // gives thin wisps and still suits the daytime paper background.
    colors: { ceeffa: 'f4e7d8', '9ee2f8': 'e0cdb6' },
  },
  {
    from: 'Red-Lantern',
    to: 'lantern',
    // The red body stays; only the navy cap clashes, so make it brass gold.
    colors: { '063d65': 'd4a017' },
  },
  {
    from: 'lunar-lamp',
    to: 'lantern-small',
    // Pure red is too harsh; the black outline vanishes on the night background, so warm brown.
    colors: { ff0000: 'e0472e', ff6763: 'ff9a6a', '000000': '4a1f12' },
  },
  {
    from: 'Eid-Crescent-Moon-Girl',
    to: 'moon-girl',
    // "Shadow Outlines" is the ground shadow, which looks very wrong floating in the sky.
    // "Body Shadow Outlines" is the shading on the body, so keep it.
    dropLayers: ['Shadow Outlines'],
    // Brighter moon, olive dress → plum red to suit the festival.
    colors: {
      d1aa0b: 'e8b83a',
      fcecc0: 'fff4d6',
      647549: 'b8324a',
      '53632b': '8a2338',
    },
  },
  {
    from: 'rabbit',
    to: 'rabbit',
    // Jade rabbit. The original fur is mint green, changed to warm ivory. It must be DARK
    // ENOUGH: too pale and it disappears on the daytime paper, while still bright enough
    // at night. Brown nose and eyes stay.
    colors: { c7e1d8: 'e9d3b2', cee5dd: 'd8bd97', dcece7: 'f4e6cf' },
  },
  {
    from: 'Remix of Rabbit Hi Without Statemachine',
    to: 'rabbit-wave',
    // Waving rabbit, originally navy and sea blue. Both clash with the warm palette, so
    // pull them to earth brown and beige. This file's colors are in a precomp, not in
    // `layers`: see the note at the recolor call.
    colors: { '003049': '5c3a2a', '669bbc': 'e0bd93', '780000': '8a2338' },
  },
  {
    from: 'Rabbit Kick Scooter',
    to: 'rabbit-scooter',
    // No recolor: already cream yellow and earth brown, matching the palette.
  },
];

// October 20, VIETNAMESE WOMEN'S DAY. Source: lottiefiles.com, free versions.
//   cherry-blossom   /free-animation/cherry-blossom-dZ3c1KjOBv
//   flowers-bouquet  /free-animation/flowers-bouquet-animation-bniOKamcLr
//   simple-rose      /free-animation/a-simple-rose-GqwmcL3eSl
//   referral-gift    /free-animation/referral-gift-wrnR6uNcE4
EVENTS['women-day'] = [
  {
    from: 'cherry-blossom',
    to: 'petal',
    // The original sakura pink is too sweet and too pale: small petals falling on a cream
    // page vanish. Pull all three shades to the pink-red family of --brand, keeping the
    // same light/dark steps so the petals keep their shape.
    colors: { e85a7a: 'c2304f', ff91a9: 'e2798d', ffb7c5: 'f4bcc6' },
  },
  {
    from: 'flowers-bouquet',
    to: 'bouquet',
    // Coral flowers → rose red. The teal wrapping is the only color outside the warm
    // palette → olive gold, in the --accent family.
    colors: {
      f27875: 'c23a52',
      ff938d: 'e07186',
      '82d0d8': 'a99a63',
      '98deea': 'c4b684',
      f9b995: 'e8c9a4',
      ffd3b6: 'f3dcc3',
    },
  },
  {
    from: 'simple-rose',
    to: 'rose',
    // The leaves are sky blue, wrong for both plants and palette → olive green.
    // Stem and sepals #580a2d are already plum brown, so keep them.
    colors: { fe4242: 'b91c3c', fa918a: 'e28096', b2d6fe: '9aa865' },
  },
  {
    from: 'referral-gift',
    to: 'gift',
    // Gift box. Already pink, so just pull it to the palette's shades: the box takes
    // --brand, the bow and highlights get lighter, the darkest shadow is plum.
    colors: {
      ff0f57: 'b91c3c',
      ff8bae: 'e8849c',
      ff8fb1: 'e07186',
      ffb9ce: 'f4bcc6',
      e07091: 'c2546f',
      ba0800: '7d2342',
    },
  },
];

// Hà Giang: a travel-themed look, not tied to a holiday.
EVENTS['ha-giang'] = [
  {
    from: 'girl-on-a-scooter',
    to: 'scooter',
    // The teal scooter already suits the rocky mountains and the red helmet is the accent: keep.
    colors: {},
  },
  {
    from: 'clouds',
    to: 'cloud',
    // Jade-grey mountain mist, one step darker than the background: white clouds vanish
    // on #f3f7f4 and sky blue clouds clash.
    colors: { ceeffa: 'dde9e3', '9ee2f8': 'c8dbd1' },
  },
  {
    from: 'birds',
    to: 'birds',
    // Pure black stands out too much on a pale sky; dark jade grey still reads as birds.
    colors: { '10031a': '3a5a52' },
  },
];

// --- read .lottie: a zip, each entry with a local file header ---------------
// Uses Node's built-in zlib instead of adding a dependency just to open one zip.
function jsonFromDotLottie(buf) {
  const files = {};
  let p = 0;
  while (p + 4 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const method = buf.readUInt16LE(p + 8);
    const compSize = buf.readUInt32LE(p + 18);
    const nameLen = buf.readUInt16LE(p + 26);
    const extraLen = buf.readUInt16LE(p + 28);
    const name = buf.toString('utf8', p + 30, p + 30 + nameLen);
    const dataAt = p + 30 + nameLen + extraLen;
    const raw = buf.subarray(dataAt, dataAt + compSize);
    if (compSize > 0) files[name] = method === 8 ? inflateRawSync(raw) : raw;
    p = dataAt + compSize;
  }

  const key = Object.keys(files).find((k) => k.startsWith('animations/') && k.endsWith('.json'));
  if (!key) throw new Error('không thấy animations/*.json trong file .lottie');
  return JSON.parse(files[key].toString('utf8'));
}

// --- recolor -----------------------------------------------------------------
const toHex = (k) =>
  k
    .slice(0, 3)
    .map((v) => Math.round(v * 255).toString(16).padStart(2, '0'))
    .join('');

const toRgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/**
 * Gradient color stops: [pos, r,g,b, pos, r,g,b, ...] on a 0-1 scale, possibly FOLLOWED
 * by opacity stops [pos, a, ...]. `p` is the number of color stops, so only the first
 * 4*p numbers may be touched: going further corrupts the opacity stops and leaves holes
 * in the picture.
 */
function recolorStops(stops, count, map, seen) {
  for (let i = 0; i + 3 < count * 4; i += 4) {
    const want = map[toHex(stops.slice(i + 1, i + 4))];
    if (!want) continue;
    const [r, g, b] = toRgb(want);
    stops[i + 1] = r;
    stops[i + 2] = g;
    stops[i + 3] = b;
    seen.n += 1;
  }
}

/**
 * Walks the whole tree, replacing every color found in the map. Returns the number replaced.
 *
 * Colors are stored in three places, not one: fills (fl), strokes (st) and gradient stops
 * (gf/gs). Missing gradients can mean missing the largest color areas: the count of
 * changes looks fine while the picture keeps its old color.
 */
function recolor(node, map, seen = { n: 0 }) {
  if (!node || typeof node !== 'object') return seen.n;
  if (Array.isArray(node)) {
    node.forEach((x) => recolor(x, map, seen));
    return seen.n;
  }

  if ((node.ty === 'fl' || node.ty === 'st') && node.c && Array.isArray(node.c.k)) {
    const want = map[toHex(node.c.k)];
    if (want) {
      const [r, g, b] = toRgb(want);
      node.c.k = [r, g, b, node.c.k[3] ?? 1];
      seen.n += 1;
    }
  }

  if ((node.ty === 'gf' || node.ty === 'gs') && Array.isArray(node.g?.k?.k)) {
    recolorStops(node.g.k.k, node.g.p, map, seen);
  }

  for (const k of Object.keys(node)) recolor(node[k], map, seen);
  return seen.n;
}

// --- run ---------------------------------------------------------------------
const event = process.argv[2];
const RECIPES = EVENTS[event];
if (!RECIPES) {
  console.error(`Dùng: node scripts/prep-lottie.mjs <${Object.keys(EVENTS).join('|')}> [thư-mục-nguồn]`);
  process.exit(1);
}

const srcDir = process.argv[3] || join(homedir(), 'Downloads');
if (!existsSync(srcDir)) {
  console.error(`Không thấy thư mục nguồn: ${srcDir}`);
  process.exit(1);
}

const OUT_DIR = `web/public/assets/event/${event}`;
mkdirSync(OUT_DIR, { recursive: true });
const pool = readdirSync(srcDir);
let made = 0;

for (const r of RECIPES) {
  const hit = pool.find((f) => slug(f) === slug(r.from));
  if (!hit) {
    console.warn(`⚠  bỏ qua "${r.from}" — không có trong ${srcDir}`);
    continue;
  }

  const buf = readFileSync(join(srcDir, hit));
  const anim = hit.endsWith('.lottie') ? jsonFromDotLottie(buf) : JSON.parse(buf.toString('utf8'));

  const before = anim.layers.length;
  if (r.dropLayers) anim.layers = anim.layers.filter((l) => !r.dropLayers.includes(l.nm));
  const dropped = before - anim.layers.length;

  // Walk `assets` too: many files keep their shapes in precomps rather than directly in
  // `layers`. Skipping it makes a file look like it has no color to change.
  const changed = recolor([anim.layers, anim.assets], r.colors || {});

  const out = join(OUT_DIR, `${r.to}.json`);
  writeFileSync(out, JSON.stringify(anim));
  made += 1;

  const kb = (readFileSync(out).length / 1024).toFixed(0);
  console.log(
    `✓ ${r.to}.json  ${anim.w}×${anim.h}  ${anim.layers.length} lớp` +
      `${dropped ? ` (bỏ ${dropped})` : ''}  ${changed} chỗ đổi màu  ${kb}KB`,
  );
}

console.log(`\n${made}/${RECIPES.length} file → ${OUT_DIR}`);
