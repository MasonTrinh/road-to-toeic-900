// All of the app's Firestore paths in one place. To change the DB layout, edit here
// (and services/*) instead of hunting strings across features/.
//
//   days/{slug}                         lesson metadata (light: the home page reads them all)
//   bundles/{slug}                      the whole lesson pre-assembled: the doc the app reads to open it
//   manifests/{slug}                    ordered ids of each section of a lesson
//   {vocabulary|theory|listening|exercises|grammar|quiz}/{id}   one doc per item (app does not read)
//   days/{slug}/collections/{name}      fallback data when there is no bundle
//   exam/{form}                         one complete exam paper
//   progress/{uid}/vocabulary/{wordId}  star + memory status of ONE word
//   progress/{uid}/words/{wordId}       content of a word the learner saved
//   progress/{uid}/answers/{questionId} one answered listening / grammar question
//   progress/{uid}/dictation/{id}       one dictation sentence
//   progress/{uid}/exams/{attemptId}    one submitted attempt
//     (keyed by item id, NOT by lesson: moving items between lessons keeps progress)
//   meta/vocabulary-{phase}                  vocabulary index of a Phase (for cross-lesson games)
//   meta/vocabulary-phase               word id → Phase lookup table
//   customer/{uid}                      leaderboard profile + preferences (Phase, language, colour)

export const paths = {
  day: (slug) => ['days', slug],
  dayCollections: (slug) => ['days', slug, 'collections'],
  bundle: (slug) => ['bundles', slug],
  days: () => ['days'],
  exams: () => ['exam'],
  progressVocabulary: (uid) => ['progress', uid, 'vocabulary'],
  progressWords: (uid) => ['progress', uid, 'words'],
  progressAnswers: (uid) => ['progress', uid, 'answers'],
  progressDictation: (uid) => ['progress', uid, 'dictation'],
  progressExams: (uid) => ['progress', uid, 'exams'],
  vocabularyIndex: (phase) => ['meta', `vocabulary-${phase}`],
  vocabularyPhases: () => ['meta', 'vocabulary-phase'],
  customers: () => ['customer'],
  customer: (uid) => ['customer', uid],
};
