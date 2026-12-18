// The `quiz` content collection no longer exists. What published data still holds of it:
// days/{slug}.collections, manifests/{slug}.sections.quiz, bundles/{slug}.quiz (and its day.collections),
// days/{slug}/collections/quiz and every quiz/{id} doc.

const withoutQuizName = (names) => (Array.isArray(names) ? names.filter((name) => name !== 'quiz') : names);

export function withoutQuizFromDay(day) {
  return { ...day, collections: withoutQuizName(day.collections) };
}

export function withoutQuizFromManifest(manifest) {
  if (!manifest.sections) return manifest;
  const { quiz, ...sections } = manifest.sections;
  return { ...manifest, sections };
}

export function withoutQuizFromBundle(bundle) {
  const { quiz, ...rest } = bundle;
  return rest.day ? { ...rest, day: withoutQuizFromDay(rest.day) } : rest;
}
