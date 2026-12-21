import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
const files = ['README.md', 'AGENTS.md', 'CLAUDE.md', 'web/features/README.md', 'web/shared/README.md',
  'web/adapters/README.md', 'server/README.md', 'extension/README.md'];
for (const folder of ['docs', '.claude/skills']) {
  for (const name of readdirSync(folder, { recursive: true })) {
    if (name.endsWith('.md')) files.push(join(folder, name));
  }
}

const errors = [];
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    const location = file + ':' + (index + 1);
    for (const [, target] of line.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:https?:|mailto:|#)/.test(target)) continue;
      const path = decodeURIComponent(target.split('#')[0]);
      if (!existsSync(resolve(dirname(file), path))) errors.push(location + ' missing ' + path);
    }
    for (const [, name] of line.matchAll(/\bnpm run ([\w:-]+)/g)) {
      if (!Object.hasOwn(scripts, name)) errors.push(location + ' unknown npm script ' + name);
    }
    for (const [, path] of line.matchAll(/\bnode (scripts\/[\w/-]+\.mjs)/g)) {
      if (!existsSync(path)) errors.push(location + ' missing ' + path);
    }
  });
}
// Every page in docs/ must be reachable: linked from docs/README.md or from the README.md of its own folder.
for (const file of files.filter((name) => name.startsWith('docs/') && !name.endsWith('/README.md'))) {
  const indexes = ['docs/README.md', join(dirname(file), 'README.md')];
  const linked = indexes.some((index) => existsSync(index) && [...readFileSync(index, 'utf8').matchAll(/\]\(([^)#]+)/g)]
    .some(([, target]) => resolve(dirname(index), decodeURIComponent(target)) === resolve(file)));
  if (!linked) errors.push(file + ' is not linked from docs/README.md or its folder README.md');
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('✓ Local links and script references in ' + files.length + ' Markdown files');
}
