// Writes `type` (and `relatedPart` if any) into each listening / exercise set in
// content/library/, using shared/constants/toeic. Idempotent.
//
//   node scripts/tag-set-types.mjs          # write
//   node scripts/tag-set-types.mjs --dry    # count only
//
// `type` is 'part-1'…'part-7' or a practice type (see practiceTypes.js). Sets that
// cannot be classified are left as is and printed; NO guessing.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { FAMILY, classifySet } from '../web/shared/constants/toeic/index.js';

const dry = process.argv.includes('--dry');
const counts = new Map();
const unknown = [];
let changed = 0;

// Edit the library (content/library/) directly, not the built content/<slug>/.
for (const collection of ['listening', 'exercises']) {
  const libDir = `content/library/${collection}`;
  if (!existsSync(libDir)) continue;
  for (const name of readdirSync(libDir).filter((f) => f.endsWith('.json'))) {
    const dir = name.replace(/.json$/, '');
    const file = `${libDir}/${name}`;
    const raw = readFileSync(file, 'utf8');
    const data = JSON.parse(raw);
    let touched = false;
    for (const set of data.items) {
      const c = classifySet(set, collection);
      counts.set(c.type, (counts.get(c.type) || 0) + 1);
      if (c.family === FAMILY.UNKNOWN) { unknown.push(`${dir}/${collection}/${set.code || set.id}`); continue; }
      const relatedPart = c.family === FAMILY.PRACTICE && c.relatedPart ? c.relatedPart : undefined;
      if (set.type !== c.type || set.relatedPart !== relatedPart) {
        set.type = c.type;
        if (relatedPart) set.relatedPart = relatedPart; else delete set.relatedPart;
        touched = true;
      }
    }
    if (touched) {
      changed += 1;
      if (!dry) writeFileSync(file, JSON.stringify(data, null, 2) + (raw.endsWith('\n') ? '\n' : ''));
    }
  }
}
console.log([...counts].sort().map(([k, v]) => `${k}:${v}`).join(' '));
console.log(`${dry ? '(dry) ' : ''}${changed} file đổi${unknown.length ? `, chưa phân loại: ${unknown.join(', ')}` : ''}`);
