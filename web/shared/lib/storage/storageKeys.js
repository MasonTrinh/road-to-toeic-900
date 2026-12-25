// Every key the app writes to the browser's localStorage, in one place: read this file to know what the app
// keeps on a device, and add a key here before using it anywhere. All keys start with `toeic900`.

export const STORAGE_KEYS = {
  progress: 'toeic900:progress', // the learner's flat progress store (features/progress/localStore.js)
  progressSync: 'toeic900:sync', // what is not uploaded yet and the cloud cursor
  progressOwner: 'toeic900:owner', // the account the stored progress belongs to
  progressLegacy: 'toeic900', // the old per-lesson format, read once and migrated
  customer: 'toeic900:customer', // this device's copy of the learner's Phase and lesson percents (features/customer)
  autoNext: 'toeic900:auto-next', // listening setting: seconds before moving on
  autoReplay: 'toeic900:auto-replay', // listening setting: replay the audio automatically
  practiceSize: 'toeic900:practice:size', // Practice by Part: questions per round
  chickenHeat: 'toeic900:chicken:heat', // angry chicken setting: 0 off, 1 to 3 how rude
  chickenVoice: 'toeic900:chicken:voice', // angry chicken setting: play the recorded lines
  chickenBubble: 'toeic900:chicken:bubble', // what the chicken's button said today, and whether it was closed
  rooms: 'toeic900:rooms', // shared links: this browser's guest key and name, the rooms it made or played in
  blocksBest: 'toeic900:blocks:best', // best score of the block puzzle game
};
