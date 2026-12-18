#!/usr/bin/env node
// Pushes content to Firestore. Source: content/library/ (items) + content/days/ (lesson lists).
//
//   npm run push-content           push every lesson in content/days.json
//   npm run push-content day-2     push one lesson
//   npm run push-content -- --dry  build local files and preview, no Firestore writes
//
// In Firestore (see services/paths.js):
//
//   vocabulary/{id} theory/{id} listening/{id} exercises/{id} grammar/{id} quiz/{id}
//                                   ONE DOC PER ITEM, to browse, search and query across lessons. Not read by the app.
//   manifests/{slug}                the lesson's ordered list: { sections: { <collection>: { items: [id…] } } }
//   days/{slug}                     lesson info + counts (the home page reads them all, so keep it light)
//   bundles/{slug}                  the whole lesson PACKED and assembled: the app reads just this doc to open it
//   meta/vocabulary-{phase}         vocabulary index of a whole Phase, for cross-lesson games
//   meta/vocabulary-phase           map { phases: { wordId: phase } }, to know which Phase index to load
//   meta/days                       { days: [slug…] }
//   days/{slug}/collections/{name}  compatibility copy, read when the bundle is missing (skip with --no-legacy)
//
// Bundles and indexes are GENERATED from items + lists: do not hand-edit them, the next push overwrites.
//
// Needs a service account key at .cache/firebase-admin.json (gitignored, NEVER commit it).

import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { buildBundle, buildDayFiles, readDayIndex, readJson, readLibrary, readManifest, writeView } from './lib/content.mjs';
import { buildVocabularyIndex } from './lib/vocabulary-index.mjs';
import { clearContentCache, contentCacheClientFromEnv, reportCacheClear } from './lib/contentCache.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');
const LIMIT = 900_000; // Firestore limits a doc to 1 MB

const kb = (data) => `${(Buffer.byteLength(JSON.stringify(data)) / 1024).toFixed(0)} KB`;

// Counts for one lesson, stored in `days/<slug>`: the home page needs total words and
// listening questions of EVERY lesson without loading each lesson's content.
const countQuestions = (c) => (c?.items || []).reduce((n, set) => n + (set.questions || []).length, 0);
const countsOf = (files) => ({
  vocabulary: (files.vocabulary?.items || []).length,
  listening: countQuestions(files.listening),
  exercises: countQuestions(files.exercises),
});

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const legacy = !args.includes('--no-legacy');
  const only = args.find((a) => !a.startsWith('--'));

  if (!dry && !existsSync(KEY_PATH)) {
    console.error(
      `Thiếu service account key: ${path.relative(ROOT, KEY_PATH)}\n\n` +
        'Lấy ở Firebase Console → Project settings → Service accounts →\n' +
        'Generate new private key, rồi lưu file JSON vào đúng đường dẫn trên.\n' +
        'File đó đã nằm trong .gitignore — đừng commit.',
    );
    process.exit(1);
  }

  const index = readDayIndex(ROOT);
  const slugs = only ? [only] : index;
  const lib = readLibrary(ROOT);

  if (!dry) initializeApp({ credential: cert(readJson(KEY_PATH)) });
  const store = dry ? null : getFirestore();
  const writer = store?.bulkWriter();
  const set = (ref, data) => { if (writer) writer.set(store.doc(ref), data); };

  let failed = false;
  let touched = []; // Phases whose index was pushed; the cache is cleared for them even if the push stops half way
  try {
    for (const slug of slugs) {
      if (!existsSync(path.join(ROOT, 'content', 'days', `${slug}.json`))) {
        console.error(`✖ ${slug}: chưa có content/days/${slug}.json (chạy node scripts/migrate-content.mjs ${slug})`);
        failed = true;
        continue;
      }
      const manifest = readManifest(ROOT, slug);
      const files = buildDayFiles(lib, manifest);
      writeView(ROOT, slug, files); // the built view always matches what was just pushed
      const counts = countsOf(files);
      const { day } = files;

      console.log(`\n${slug}`);
      console.log(`  days/${slug}  ${JSON.stringify(counts)}`);
      set(`days/${slug}`, { ...day, counts });
      set(`manifests/${slug}`, { slug, sections: manifest.sections });

      let items = 0;
      for (const [collection, { items: ids }] of Object.entries(manifest.sections)) {
        for (const id of ids) set(`${collection}/${id}`, lib.get(collection).get(id).item);
        items += ids.length;
      }
      console.log(`  ${items} item riêng (vocabulary/…, theory/…, listening/…)`);

      const bundle = buildBundle(files);
      bundle.sourceHash = createHash('sha1').update(JSON.stringify(files)).digest('hex').slice(0, 12);
      if (Buffer.byteLength(JSON.stringify(bundle)) > LIMIT) {
        console.error(`  ✖ bundles/${slug} nặng ${kb(bundle)} — sát giới hạn 1 MB của Firestore`);
        failed = true;
        continue;
      }
      console.log(`  bundles/${slug}  (${kb(bundle)})`);
      set(`bundles/${slug}`, bundle);

      if (legacy) {
        for (const [name, data] of Object.entries(files)) {
          if (name === 'day') continue;
          set(`days/${slug}/collections/${name}`, data);
        }
        console.log('  days/…/collections/*  (bản dự phòng khi thiếu bundle)');
      }
    }

    // Phase vocabulary index: rebuilt from EVERY lesson of the Phase, even when pushing one.
    const everySlug = Array.from(new Set([...index, ...(only ? [only] : [])]));
    const vocabIndex = await buildVocabularyIndex(ROOT, everySlug);
    touched = only ? [...vocabIndex].filter(([, words]) => words.some((w) => w.day === only)) : [...vocabIndex];
    for (const [phase, words] of touched) {
      if (Buffer.byteLength(JSON.stringify(words)) > LIMIT) { console.error(`  ✖ meta/vocabulary-${phase} sát giới hạn 1 MB`); failed = true; continue; }
      console.log(`meta/vocabulary-${phase}  ← ${words.length} từ  (${kb(words)})`);
      set(`meta/vocabulary-${phase}`, { phase, words });
    }

    const phaseOfWord = {};
    for (const [phase, words] of vocabIndex) for (const w of words) phaseOfWord[w.id] = phase;
    console.log(`meta/vocabulary-phase  ← ${Object.keys(phaseOfWord).length} từ`);
    set('meta/vocabulary-phase', { phases: phaseOfWord });

    const list = only ? Array.from(new Set([...index, only])) : index;
    console.log(`\nmeta/days  ← [${list.join(', ')}]`);
    set('meta/days', { days: list });

    if (writer) await writer.close();
  } finally {
    if (!dry) reportCacheClear(await clearContentCache(contentCacheClientFromEnv(), { slugs, phases: touched.map(([phase]) => phase) }));
  }
  if (failed) process.exitCode = 1;
  console.log(dry ? '\n(--dry: chưa ghi gì cả)' : failed ? '\n✖ đẩy xong nhưng có lỗi ở trên' : '\n✓ đã đẩy lên Firestore');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
