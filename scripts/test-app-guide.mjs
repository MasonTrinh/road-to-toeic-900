// Keeps the app guide (packages/shared/appGuide) in step with the code: its routes, files, button labels and numbers must
// exist, every page in docs/features/ needs an entry, and no text calls the website an app.
//   npm run test:app-guide
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { APP_GUIDE, GUIDE_GROUPS, guideForAssistant } from '../packages/shared/appGuide/index.js';

const NOT_A_FEATURE = ['README', 'accounts', 'site-events', 'landing']; // accounts is told under progress-sync, site-events is for the operator
const problems = [];
const ids = new Set(APP_GUIDE.map((feature) => feature.id));
if (ids.size !== APP_GUIDE.length) problems.push('duplicate id');

for (const feature of APP_GUIDE) {
  const fail = (text) => problems.push(`${feature.id}: ${text}`);
  for (const field of ['name', 'summary', 'whatItDoes']) if (!feature[field]) fail(`empty ${field}`);
  for (const field of ['howToUse', 'where', 'limits', 'questions']) if (!feature[field]?.length) fail(`empty ${field}`);
  if (!GUIDE_GROUPS.some((group) => group.id === feature.group)) fail(`unknown group ${feature.group}`);
  for (const id of feature.related) if (!ids.has(id)) fail(`related feature ${id} does not exist`);
  for (const { route } of feature.where)
    if (!existsSync(`web/app/(site)${route}/page.js`)) fail(`no page for ${route}`);
  for (const file of feature.checks.files) if (!existsSync(file)) fail(`missing ${file}`);
  for (const { file, text } of feature.checks.labels)
    if (!existsSync(file) || !readFileSync(file, 'utf8').includes(text)) fail(`"${text}" is not in ${file}`);
  for (const { file, name, value } of feature.checks.numbers) {
    const found = readFileSync(file, 'utf8').match(new RegExp(`${name}\\s*=\\s*([\\d_]+)`))?.[1];
    if (Number(found) !== value) fail(`${name} is ${found} in ${file}, the guide says ${value}`);
  }
}
const wording = JSON.stringify(guideForAssistant()).match(/.{0,40}\bapps?\b.{0,20}/i);
if (wording) problems.push(`say website, not app: …${wording[0]}…`);
const covered = new Set(APP_GUIDE.map((feature) => feature.checks.docs));
for (const page of readdirSync('docs/features').map((name) => name.replace('.md', ''))) {
  if (!NOT_A_FEATURE.includes(page) && !covered.has(page)) problems.push(`docs/features/${page}.md has no guide entry`);
}
const size = JSON.stringify(guideForAssistant()).length;
console.log(
  problems.length
    ? problems.join('\n')
    : `✓ ${APP_GUIDE.length} features match the code; the assistant reads ${size} characters`,
);
process.exitCode = problems.length ? 1 : 0;
