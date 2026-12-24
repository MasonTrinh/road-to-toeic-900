// Saved help-chat conversations (`chat/{chatId}`): what a document holds, how long it may grow and whose it is.
// A distress exchange never gets here (services/chicken/answerChickenQuestion.js).

export const CHAT_ID_PATTERN = '^[A-Za-z0-9_-]{1,100}$';
export const CHAT_HISTORY_LIMIT = 20;
// PROVISIONAL: no measured basis. How long a reply waits for its save, and how often a transaction is tried (the SDK's
// 5 tries wait up to 82 s each when Firestore is over quota).
export const CHAT_SAVE_TIME_LIMIT_MS = 3000;
export const CHAT_SAVE_MAX_ATTEMPTS = 2;
// PROVISIONAL: no measured basis. With the two limits below a full document stays under half of Firestore's 1 MiB:
// 50 x (300 question + 2000 answer characters, at most 3 bytes each) is about 350 KB. Older exchanges are dropped.
export const CHAT_EXCHANGES_KEPT = 50;
export const CHAT_STORED_ANSWER_MAX_LENGTH = 2000;
export const CHAT_TITLE_MAX_LENGTH = 60;

/**
 * The one field the history list ranges and sorts on: owner, then last change. Ranging one field needs only
 * Firestore's automatic index; `where uid` + `orderBy updatedAt` would need a composite index deployed.
 */
export const CHAT_HISTORY_FIELD = 'uidAndUpdatedAt';
const OWNER_SEPARATOR = '|'; // not part of a Firebase uid
const AFTER_EVERY_TIME = '\uf8ff'; // sorts after every character of an ISO time

/**
 * The range of CHAT_HISTORY_FIELD that holds one learner's conversations and nobody else's.
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {{ field: string, from: string, below: string }}
 */
export function chatHistoryRangeOf(learnerId) {
  const from = `${learnerId}${OWNER_SEPARATOR}`;
  return { field: CHAT_HISTORY_FIELD, from, below: `${from}${AFTER_EVERY_TIME}` };
}

/**
 * A conversation with one more exchange: a new one when `current` is null. Keeps the first title and the latest
 * CHAT_EXCHANGES_KEPT exchanges.
 * @param {object | null} current - the stored document, or null to start one
 * @param {object} added
 * @param {string} added.learnerId - its owner
 * @param {string} added.question - what the learner typed
 * @param {{ kind: string, opener: string, answer: string }} added.reply - what the learner read
 * @param {string} added.now - ISO-8601 time
 * @returns {object} `{ uid, title, messages, createdAt, updatedAt, uidAndUpdatedAt }`
 */
export function chatDocumentWithExchange(current, { learnerId, question, reply, now }) {
  const exchange = {
    question,
    kind: reply.kind,
    opener: reply.opener,
    answer: reply.answer.slice(0, CHAT_STORED_ANSWER_MAX_LENGTH),
  };
  // A save that completes late must not move the conversation back in time.
  const updatedAt = current?.updatedAt > now ? current.updatedAt : now;
  return {
    uid: learnerId,
    title: current?.title ?? chatTitleFrom(question),
    messages: [...(current?.messages ?? []), exchange].slice(-CHAT_EXCHANGES_KEPT),
    createdAt: current?.createdAt ?? now,
    updatedAt,
    [CHAT_HISTORY_FIELD]: `${learnerId}${OWNER_SEPARATOR}${updatedAt}`,
  };
}

/**
 * Is this an existing conversation of this learner.
 * @param {object | null} chatDocument - the stored document, or null
 * @param {string} learnerId - the signed-in learner
 * @returns {boolean}
 */
export function isChatOfLearner(chatDocument, learnerId) {
  return chatDocument?.uid === learnerId;
}

/**
 * A question shortened to a title, cut between characters (never inside an emoji).
 * @param {string} question - the first saved question
 * @returns {string} at most CHAT_TITLE_MAX_LENGTH characters, ending in "…" when cut
 */
function chatTitleFrom(question) {
  const characters = [...question];
  if (characters.length <= CHAT_TITLE_MAX_LENGTH) return question;
  return `${characters.slice(0, CHAT_TITLE_MAX_LENGTH - 1).join('')}…`;
}
