// What the help chat shows and keeps: the messages, whether it turned gentle and when it is hidden. Nothing is stored in the browser.
// No React: scripts/test-help-chat.mjs runs it.
import { CHAT_LINES, HEAT } from '../../../../packages/shared/angryChicken/lines.js';
import { CHICKEN_OFF } from '../../../../packages/shared/angryChicken/reactions.js';

export const CHAT_QUESTION_MAX_LENGTH = 300; // the server refuses a longer one (server/src/rules/chickenRules.js)
export const EMPTY_CONVERSATION = { messages: [], isGentle: false, chatId: null }; // chatId: null until the server saves
// Shown in an empty chat. The first three are copies of guide entries' chatQuestionVi (test-help-chat.mjs compares
// them): importing the guide would load all of it on every page.
export const SUGGESTED_QUESTIONS = [
  'Có tạm dừng bài thi được không?',
  'Điểm Leaderboard tính thế nào?',
  'Nghe nhanh quá, chỉnh chậm lại kiểu gì?',
  'Sao từ tao đánh dấu Known rồi lại quay lại?',
];
const GENTLE_GREETING = 'Bạn muốn hỏi gì về trang này hay một từ tiếng Anh thì cứ hỏi nhé.';

/**
 * Whether the text can be sent now.
 * @param {string} text - what is in the box, e.g. "Điểm tính thế nào?"
 * @param {boolean} isWaiting - true while an answer is on its way
 * @returns {boolean} false for blank or too long text, and while waiting.
 */
export function isSendableQuestion(text, isWaiting) {
  const question = text.trim();
  return !isWaiting && question.length > 0 && question.length <= CHAT_QUESTION_MAX_LENGTH;
}

/**
 * The conversation with the learner's question at the end.
 * @param {Conversation} conversation - so far
 * @param {string} question - trimmed text
 * @returns {Conversation} a new conversation
 * @typedef {{from: 'learner'|'chicken', text: string, opener?: string, isKind?: boolean,
 *   suggestions?: string[]}} ChatMessage
 * @typedef {{messages: ChatMessage[], isGentle: boolean, chatId: ?string}} Conversation
 */
export function addQuestion(conversation, question) {
  return { ...conversation, messages: [...conversation.messages, { from: 'learner', text: question }] };
}

/**
 * The conversation with the server's reply at the end. A gentle chat stays gentle.
 * @param {Conversation} conversation - ends with the question
 * @param {{kind: string, opener: string, answer: string, isGentle: boolean, suggestions?: string[]}} reply - of POST
 *   /chicken/questions
 * @returns {Conversation} a new conversation
 */
export function addAnswer(conversation, reply) {
  const message = chickenMessage(reply);
  return {
    messages: [...conversation.messages, message],
    isGentle: conversation.isGentle || reply.isGentle || message.isKind,
    chatId: reply.chatId ?? null, // the server's word: it repeats the sent id, or gives a new one
  };
}

/**
 * Takes a question that got no answer out of the log; the box gets it back.
 * @param {Conversation} conversation - ends with the question
 * @returns {Conversation} a new conversation
 */
export function dropUnansweredQuestion(conversation) {
  return { ...conversation, messages: conversation.messages.slice(0, -1) };
}

/**
 * The first words of the chicken in an empty chat.
 * @param {number} heat - 1 to 3; any other value counts as 1
 * @param {boolean} isGentle - no insult when true
 * @returns {string} Vietnamese text
 */
export function chatGreeting(heat, isGentle) {
  if (isGentle) return GENTLE_GREETING;
  const [opener] = CHAT_LINES.opener[heat] || CHAT_LINES.opener[HEAT.GRUMPY];
  return `${opener} Hỏi gì về trang này thì hỏi nhanh.`;
}

/**
 * Whether there is no help chat at all, not even its button.
 * @param {{heat: number, isExamRunning: boolean, isTimedGameRunning?: boolean}} screen - the chicken setting, the exam
 *   room and the timed games
 * @returns {boolean} true when the chicken is Off, or an exam or a timed game runs.
 */
export function isHelpChatHidden({ heat, isExamRunning, isTimedGameRunning = false }) {
  return heat === CHICKEN_OFF || isExamRunning || isTimedGameRunning;
}

/**
 * How much of the bottom of the screen a phone keyboard covers.
 * @param {{innerHeight: number, visibleHeight: number, offsetTop: number}} viewport - window.innerHeight and the
 *   height and offsetTop of window.visualViewport, in px
 * @returns {number} px, never negative
 */
export function keyboardInset({ innerHeight, visibleHeight, offsetTop }) {
  return Math.max(0, Math.round(innerHeight - visibleHeight - offsetTop));
}

/**
 * A chat of the history as the conversation on screen. A chat that turned gentle stays gentle: the server never stores
 * the distress exchange, so the screen remembers which chats they were.
 * @param {{id: string, messages: {question: string, kind: string, opener: string, answer: string}[]}} savedChat - of
 *   GET /chicken/chats/:id
 * @param {Set<string>} [gentleIds] - chats that turned gentle since the page was loaded
 * @returns {Conversation} the conversation to continue
 */
export function conversationFromSavedChat(savedChat, gentleIds = new Set()) {
  const messages = savedChat.messages.flatMap((turn) => [
    { from: 'learner', text: turn.question },
    chickenMessage(turn),
  ]);
  const isGentle = gentleIds.has(savedChat.id) || messages.some((message) => message.isKind);
  return { messages, isGentle, chatId: savedChat.id };
}

/**
 * The id to remember as gentle.
 * @param {Conversation} conversation - on screen
 * @returns {?string} null for a calm chat, or a gentle one the server has not named yet
 */
export function gentleChatId(conversation) {
  return conversation.isGentle ? conversation.chatId : null;
}

/**
 * The chats of the history without the deleted ones.
 * @param {{id: string}[]} chats - as the server listed them
 * @param {string[]} deletedIds - deleted on this screen, maybe not yet on the server
 * @returns {{id: string}[]} the rows to show
 */
export function visibleChats(chats, deletedIds) {
  return chats.filter((chat) => !deletedIds.includes(chat.id));
}

/**
 * The chicken's side of one reply.
 * @param {{kind: string, opener: string, answer: string, suggestions?: string[]}} reply - of the server; a saved
 *   exchange and an older server have no `suggestions`
 * @returns {ChatMessage} the message
 */
function chickenMessage({ kind, opener, answer, suggestions }) {
  const message = { from: 'chicken', opener, text: answer, isKind: kind === 'distress' };
  return suggestions?.length ? { ...message, suggestions } : message;
}
