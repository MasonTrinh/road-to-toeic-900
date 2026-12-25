// Keeps the UI in step with the UI kit (docs/ui-kit.md, /kit).
//   npm run test:ui-kit
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
const filesIn = (dir) => readdirSync(path.join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? filesIn(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));

// Decorative art: listed in the doc, no need to show on /kit.
const DECOR = ['ChickScene', 'RoadArt', 'ChickArt', 'ScreenCover', 'LottiePiece', 'MidAutumnScene', 'WomenDayScene', 'HaGiangScene', 'ChristmasScene', 'TetScene'];
// Exceptions with a reason. Do not add here to dodge the test.
const HEX_ALLOWED = [
  'web/features/appearance/palettes.js', // this is where the palettes are declared
  'web/features/appearance/designs.js', // the mobile address-bar colour must be a literal (it cannot read a CSS variable)
  'web/features/game/blast/WordBlast.js', // the game's SVG art
  'web/features/event/events.js', // the mobile address-bar colour of each event must be a literal (it cannot read a CSS variable)
];
const RAW_BUTTON_ALLOWED = [];

const kit = ['web/features/kit/registry.js', ...filesIn('web/features/kit/entries')].map(read).join('\n');
const doc = read('docs/ui-kit.md');
const problems = [];

for (const file of ['atoms', 'molecules', 'organisms', 'templates'].flatMap((layer) => filesIn(`web/shared/ui/${layer}`))) {
  const name = path.basename(file, '.js');
  if (!doc.includes('`' + name + '`')) problems.push(`${name}: thiếu trong docs/ui-kit.md`);
  if (!DECOR.includes(name) && !kit.includes(`'@/${file.slice('web/'.length, -3)}'`)) problems.push(`${name}: thiếu trên trang /kit`);
}

for (const file of [...filesIn('web/features'), ...filesIn('web/app')]) {
  const text = read(file);
  if (/<select[\s>]/.test(text)) problems.push(`${file}: <select> thuần, dùng Select`);
  if (!HEX_ALLOWED.includes(file) && /['"]#(?:[0-9a-fA-F]{3}){1,2}['"]/.test(text)) problems.push(`${file}: mã màu trong JS, dùng var(--…)`);
  if (!RAW_BUTTON_ALLOWED.includes(file) && /className=["'`{ ]*btn[ "'`-]/.test(text)) problems.push(`${file}: nút tự chế, dùng Button`);
}

assert.deepEqual(problems, [], `Lệch bộ kit:\n${problems.join('\n')}`);
console.log('✓ mọi component nằm trong kit; không select thuần, mã màu hay nút tự chế');
