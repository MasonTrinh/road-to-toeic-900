// Every key the app writes to the browser's localStorage, in one place: read this file to know what the app
// keeps on a device, and add a key here before using it anywhere. All keys start with `toeic900`.
// The language is also kept in a cookie (features/language) so the server can render the right language.

export const STORAGE_KEYS = {
  progress: 'toeic900:progress', // the learner's flat progress store (features/progress/localStore.js)
  progressSync: 'toeic900:sync', // what is not uploaded yet and the cloud cursor
  progressOwner: 'toeic900:owner', // the account the stored progress belongs to
  progressLegacy: 'toeic900', // the old per-lesson format, read once and migrated
  customer: 'toeic900:customer', // this device's copy of the learner's Phase and lesson percents (features/customer)
  language: 'toeic900:language',
  autoNext: 'toeic900:auto-next', // listening setting: seconds before moving on
  autoReplay: 'toeic900:auto-replay', // listening setting: replay the audio automatically
  blocksBest: 'toeic900:blocks:best', // best score of the block puzzle game
};
