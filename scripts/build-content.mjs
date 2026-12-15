#!/usr/bin/env node
// Rebuilds content/<slug>/*.json (views) from the library plus the lesson manifests.
//
//   node scripts/build-content.mjs              every lesson with a manifest in content/days/
//   node scripts/build-content.mjs day-3        one lesson
//
// Views are read-only input (tests, validate-content, push-content). Edit content/library/ and
// content/days/ and run this again; direct edits to content/<slug>/ get overwritten.

import path from 'node:path';
import { readdirSync } from 'node:fs';
import { buildDayFiles, readLibrary, readManifest, writeView } from './lib/content.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const only = process.argv[2];
const lib = readLibrary(ROOT);
const slugs = only ? [only] : readdirSync(path.join(ROOT, 'content', 'days')).map((f) => f.replace(/\.json$/, ''));

for (const slug of slugs) writeView(ROOT, slug, buildDayFiles(lib, readManifest(ROOT, slug)));
console.log(`✓ đã dựng ${slugs.length} buổi từ content/library/`);
