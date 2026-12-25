// Keeps the chicken pictures from showing up late again: every one is imported (browsers keep it for a year), and every
// one is either downloaded ahead of its screen or listed here with the reason why not.
//   npm run test:chick-pictures
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { mayDownloadAhead, scenesAhead } from '../web/features/navigation/scenesAhead.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const SCREENS = ['/', '/lessons', '/exam', '/day/day-1', '/day/day-1/game'];
const NOT_AHEAD = {
  asleep: 'a rare error',
  dizzy: 'a rare error',
  lost: 'a wrong address',
  unplugged: 'AppShell keeps it on every page',
  hello: 'the chat button has it on every page',
  painter: 'settings',
  write: 'few listening sets',
  'slow-clap': 'the end of the flashcards',
};
/** The story picture is drawn on a canvas after a press on Share, never shown on a screen that waits for it. */
const LINKED_BY_ADDRESS = ['web/features/share/state/useStoryPicture.js'];

const problems = [];
for (const folder of ['web/features', 'web/shared', 'web/app'])
  for (const file of readdirSync(path.join(ROOT, folder), { recursive: true })) {
    const name = path.posix.join(folder, file.split(path.sep).join('/'));
    if (!name.endsWith('.js') || LINKED_BY_ADDRESS.includes(name)) continue;
    if (/["'`(]\/brand\/[^"'`)\s]*\.webp/.test(readFileSync(path.join(ROOT, name), 'utf8')))
      problems.push(`${name}: import the picture; one linked by /brand/… is asked for again at every visit`);
  }

const scene = readFileSync(path.join(ROOT, 'web/shared/ui/atoms/ChickScene.js'), 'utf8');
const table = scene.slice(scene.indexOf('const SCENES = {'), scene.indexOf('};'));
const poses = [...table.matchAll(/^ {2}'?([a-z-]+)'?[:,]/gm)].map((match) => match[1]);
const ahead = new Set(SCREENS.map(scenesAhead).flatMap(({ here, next }) => [...here, ...next]));
assert.ok(poses.length > ahead.size, 'the table of ChickScene could not be read');
for (const pose of ahead) if (!poses.includes(pose)) problems.push(`scenesAhead.js: ChickScene has no pose "${pose}"`);
for (const pose of poses)
  if (!ahead.has(pose) && !NOT_AHEAD[pose])
    problems.push(`${pose}: add it to web/features/navigation/scenesAhead.js, or to NOT_AHEAD here with the reason`);

assert.deepEqual(problems, [], problems.join('\n'));
assert.equal(mayDownloadAhead(undefined), true, 'Safari and Firefox do not describe the connection');
assert.equal(mayDownloadAhead({ saveData: true, effectiveType: '4g' }), false);
assert.equal(mayDownloadAhead({ saveData: false, effectiveType: '2g' }), false);
console.log(`✓ ${poses.length} chicken pictures: imported, and ${ahead.size} of them downloaded ahead`);
