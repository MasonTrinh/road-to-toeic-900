// All of the app's Firestore paths in one place. To change the DB layout, edit here
// (and services/*) instead of hunting strings across features/.
//
//   days/{slug}                         lesson metadata (light: the home page reads them all)
//   bundles/{slug}                      the whole lesson pre-assembled: the doc the app reads to open it
//   manifests/{slug}                    ordered ids of each section of a lesson
//   vocabulary/{id}                     one doc per word (the Vocabulary page pages through it, by id and by text)
//   {theory|listening|exercises|grammar}/{id}   one doc per item (app does not read)
//   days/{slug}/collections/{name}      fallback data when there is no bundle
//   exam/{form}                         one complete exam paper
//   progress/{uid}/vocabulary/{wordId}  star + memory status of ONE word
//   progress/{uid}/words/{wordId}       content of a word the learner saved
//   progress/{uid}/answers/{questionId} one answered listening / grammar question
//   progress/{uid}/dictation/{id}       one dictation sentence
//   progress/{uid}/exams/{attemptId}    one submitted attempt
//     (keyed by item id, NOT by lesson: moving items between lessons keeps progress)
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
  customers: () => ['customer'],
  customer: (uid) => ['customer', uid],
};
