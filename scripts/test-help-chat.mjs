// Acceptance checks for the help chat on the web: what one question does to the conversation, the message of every
// failure and when the chat is hidden.   node scripts/test-help-chat.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ABSOLUTELY_BANNED_PATTERNS, SWEAR_PATTERNS } from '../packages/shared/angryChicken/bannedWords.js';
import { HEAT, KIND_MESSAGE } from '../packages/shared/angryChicken/lines.js';
import { APP_GUIDE } from '../packages/shared/appGuide/index.js';
import {
  addAnswer,
  addQuestion,
  CHAT_QUESTION_MAX_LENGTH,
  chatGreeting,
  conversationFromSavedChat,
  dropUnansweredQuestion,
  gentleChatId,
  EMPTY_CONVERSATION,
  isHelpChatHidden,
  isSendableQuestion,
  keyboardInset,
  SUGGESTED_QUESTIONS,
  visibleChats,
} from '../web/features/chicken/rules/chatConversation.js';
import { finishBeforeSignOut, runBeforeSignOut } from '../web/features/auth/beforeSignOut.js';
import { chatErrorMessage } from '../web/features/chicken/rules/chatErrors.js';
import { overlapsAny } from '../web/features/chicken/rules/overlap.js';
import { CHAT_QUESTION_MAX_LENGTH as SERVER_MAX_LENGTH } from '../server/src/rules/chickenRules.js';

assert.equal(CHAT_QUESTION_MAX_LENGTH, SERVER_MAX_LENGTH, 'the input caps where the server does');
assert.equal(isSendableQuestion('   ', false), false);
assert.equal(isSendableQuestion('x'.repeat(CHAT_QUESTION_MAX_LENGTH + 1), false), false);
assert.equal(isSendableQuestion('x'.repeat(CHAT_QUESTION_MAX_LENGTH), false), true);
assert.equal(isSendableQuestion('Hỏi gì', true), false, 'no second send while waiting');

const asked = addQuestion(EMPTY_CONVERSATION, 'Điểm tính thế nào?');
assert.deepEqual(asked.messages, [{ from: 'learner', text: 'Điểm tính thế nào?' }]);
const answered = addAnswer(asked, { kind: 'answer', opener: 'Nghe đây!', answer: '<b>x</b>', isGentle: false });
assert.deepEqual(answered.messages[1], { from: 'chicken', opener: 'Nghe đây!', text: '<b>x</b>', isKind: false });
assert.equal(answered.isGentle, false);
assert.deepEqual(dropUnansweredQuestion(asked).messages, [], 'a failed question leaves the log, the box gets it back');

const distressed = addAnswer(asked, { kind: 'distress', opener: '', answer: KIND_MESSAGE, isGentle: true });
assert.equal(distressed.messages[1].isKind, true);
assert.equal(distressed.isGentle, true);
const later = addAnswer(addQuestion(distressed, 'a'), { kind: 'answer', opener: '', answer: 'b', isGentle: false });
assert.equal(later.isGentle, true, 'gentle for the rest of the chat');
console.log('✓ one question, one answer; a failure drops it; distress keeps the chat gentle');

const offered = addAnswer(asked, { kind: 'unknown', opener: '', answer: 'b', suggestions: ['Tắt con gà kiểu gì?'] });
assert.deepEqual(offered.messages[1].suggestions, ['Tắt con gà kiểu gì?']);
assert.ok(!('suggestions' in addAnswer(asked, { kind: 'answer', answer: 'b', suggestions: [] }).messages[1]));
assert.ok(!('suggestions' in answered.messages[1]), 'an older server sends none');
assert.equal(new Set(SUGGESTED_QUESTIONS).size, 4);
assert.deepEqual(
  SUGGESTED_QUESTIONS.slice(0, 3),
  ['exam-room', 'leaderboard', 'listening-practice'].map(
    (guideId) => APP_GUIDE.find((entry) => entry.id === guideId).chatQuestionVi,
  ),
  'the starter copies match the guide',
);
const panelSource = readFileSync('web/features/chicken/components/HelpChatPanel.js', 'utf8');
assert.ok(panelSource.includes('conversation.messages.at(-1)'), 'buttons only under the last message');
assert.ok(panelSource.includes('isWaiting ? []'), 'hidden while waiting');
assert.ok(!panelSource.includes('Ask anything'));
console.log('✓ suggestions are offered under the last reply only');

const failures = [
  { status: 401 },
  { status: 429, code: 'chat_learner_minute_limit' },
  { status: 429, code: 'chat_site_minute_limit' },
  { status: 429, code: 'chat_site_day_limit' },
  { status: 429, code: 'chat_provider_quota' },
  { status: 503 },
  { status: 502 },
  { status: 504 },
  { status: 0 },
  { status: 500 },
];
const messages = failures.map(chatErrorMessage);
assert.equal(new Set(messages).size, failures.length, 'every failure has its own message');
assert.ok(chatErrorMessage({ status: 429 }), 'a 429 without a code still says something');
assert.ok(chatErrorMessage(new Error('bug')));
const greetings = [...Object.values(HEAT).map((heat) => chatGreeting(heat, false)), chatGreeting(HEAT.SWEARING, true)];
for (const text of [...messages, chatGreeting(HEAT.SWEARING, true)])
  for (const pattern of [...ABSOLUTELY_BANNED_PATTERNS, ...SWEAR_PATTERNS])
    assert.ok(!new RegExp(pattern.source, pattern.flags.replace('g', '')).test(text), `banned word in: ${text}`);
assert.equal(new Set(greetings).size, greetings.length);
console.log('✓ every failure has its own message');

assert.equal(isHelpChatHidden({ heat: 0, isExamRunning: false }), true);
assert.equal(isHelpChatHidden({ heat: 1, isExamRunning: true }), true);
assert.equal(isHelpChatHidden({ heat: 1, isExamRunning: false }), false);
assert.equal(isHelpChatHidden({ heat: 1, isExamRunning: false, isTimedGameRunning: true }), true, 'timed game');
for (const file of ['HelpChat.js', 'HelpChatPanel.js'])
  assert.ok(!readFileSync(`web/features/chicken/components/${file}`, 'utf8').includes('dangerouslySetInnerHTML'));
console.log('✓ hidden when Off or in an exam; AI text is rendered as text');

// The widget: a face floating bottom right and a card over the page.
const read = (file) => readFileSync(file, 'utf8');
const [shell, opener, panel, styles] = [
  'web/features/navigation/AppShell.js',
  'web/features/chicken/components/HelpChat.js',
  'web/features/chicken/components/HelpChatPanel.js',
  'web/styles/help-chat.css',
].map(read);
const topBar = shell.slice(shell.indexOf('className="workspace-bar"'), shell.indexOf('<main'));
assert.ok(shell.includes('<HelpChat ') && !topBar.includes('<HelpChat '), 'no chat control in the top bar');
assert.ok(opener.includes('help-chat-fab') && opener.includes('aria-label="Help chat"'));
assert.ok(!/aria-modal=\{|scrim|\.inert\b/.test(panel), 'the card does not block the page');
assert.ok(panel.includes("'Expand'") && panel.includes('aria-label="Minimise"'));
assert.ok(!/account\.email/.test(panel), 'no email');
assert.ok(!/help-chat-note|rude on purpose|Chats are saved/i.test(panel + styles), 'no note under the box');
assert.ok(!/margin-right:\d/.test(styles), 'opening the card moves nothing'); // the drawer's version pushed the page
assert.ok(styles.includes('dvh'));
for (const bar of ['.screen-footer', '.arcade-next-slot'])
  assert.ok(styles.includes(`body:has(${bar})`), `sits above ${bar}`);
assert.equal(keyboardInset({ innerHeight: 800, visibleHeight: 800, offsetTop: 0 }), 0);
assert.equal(keyboardInset({ innerHeight: 800, visibleHeight: 460, offsetTop: 0 }), 340);
assert.equal(keyboardInset({ innerHeight: 800, visibleHeight: 820, offsetTop: 0 }), 0);
console.log('✓ floating face and card: nothing in the top bar, page not moved, above the action bars');

const face = { left: 322, top: 700, right: 378, bottom: 756 };
assert.equal(overlapsAny(face, [{ left: 200, top: 720, right: 340, bottom: 760, width: 140 }]), true);
assert.equal(overlapsAny(face, [{ left: 16, top: 720, right: 300, bottom: 760, width: 284 }]), false);
assert.equal(overlapsAny(face, [{ left: 340, top: 720, right: 340, bottom: 720, width: 0 }]), false, 'hidden control');
assert.ok(/min-width:701px[\s\S]*\.app-shell[^}]*padding-right/.test(styles), 'a wide page leaves the face a gutter');
assert.ok(styles.includes('data-tucked'), 'on a phone the face steps aside from a control');
console.log('✓ the face covers no control: its own gutter when wide, tucked into the edge on a phone');

const head = panel.slice(panel.indexOf('<header'), panel.indexOf('</header>'));
assert.ok(!/>\s*Help chat\s*</.test(panel) && !head.includes('Help chat'), 'the words are never shown');
assert.ok(panel.includes('aria-label="Help chat"') && head.includes('help-chat-face'));
console.log('✓ the header shows only the face; "Help chat" is a label for screen readers');

// Smooth open and close: both stay mounted and CSS moves between them, so a quick second press just turns back.
assert.ok(
  panel.includes("isOpen ? ' is-open' : ''") && panel.includes('inert={!isOpen}'),
  'a closed card takes nothing',
);
assert.ok(opener.includes('inert={isOpen}') && opener.includes('is-handed-over'), 'the face hands over to the card');
assert.ok(!/@keyframes help-chat/.test(styles) && styles.includes('transform-origin'), 'grows out of the face');
for (const token of ['--motion-quick', '--motion-medium', '--ease-sheet']) assert.ok(styles.includes(token), token);
assert.ok(panel.includes('help-chat-sheet'), 'expanding does not reflow the text on every frame');
console.log('✓ card and face hand over with the motion tokens; a closed card is inert');

// New chat and saved chats.
assert.equal(EMPTY_CONVERSATION.chatId, null);
const saved = addAnswer(asked, { kind: 'answer', opener: '', answer: 'b', isGentle: false, chatId: 'c1' });
assert.equal(saved.chatId, 'c1');
assert.equal(
  addAnswer(addQuestion(saved, 'a'), { kind: 'answer', answer: 'b', chatId: 'c3' }).chatId,
  'c3',
  'always the id of the response',
);
assert.equal(addAnswer(asked, { kind: 'answer', answer: 'b', chatId: null }).chatId, null, 'nothing was saved');
const opened = conversationFromSavedChat({
  id: 'c2',
  messages: [
    { question: 'q1', kind: 'answer', opener: 'o', answer: 'a1' },
    { question: 'q2', kind: 'distress', opener: '', answer: 'a2' },
  ],
});
assert.equal(opened.chatId, 'c2');
assert.equal(opened.isGentle, true);
assert.deepEqual(
  opened.messages.map((message) => [message.from, message.text]),
  [
    ['learner', 'q1'],
    ['chicken', 'a1'],
    ['learner', 'q2'],
    ['chicken', 'a2'],
  ],
);
assert.deepEqual(visibleChats([{ id: 'a' }, { id: 'b' }], ['a']), [{ id: 'b' }]);
const [hook, history, adapter] = [
  'web/features/chicken/state/useHelpChat.js',
  'web/features/chicken/components/ChatHistory.js',
  'web/adapters/resources/chicken.js',
].map(read);
assert.equal(hook.match(/setConversation\(next\)/g).length, 1, 'one function starts another conversation');
assert.ok(!/localStorage|sessionStorage|saveText/.test(hook + history), 'nothing is stored in the browser');
assert.ok(panel.includes('aria-label="New chat"') && panel.includes('title="New chat"'));
assert.ok(
  panel.includes('aria-label="Chat history"') && panel.includes('isHistoryOpen && '),
  'the list loads on demand',
);
assert.ok(history.includes('undo-bar') && !history.includes('confirm('), 'delete offers undo');
for (const part of ['Skeleton', 'InlineError', 'empty-state']) assert.ok(history.includes(part), part);
assert.ok(adapter.includes("method: 'DELETE'"));
console.log('✓ new chat and history: one reset, stale answers dropped by it, delete with undo');

assert.ok(
  /\.help-chat-rows \{[^}]*grid-template-columns:minmax\(0,1fr\)/.test(styles),
  'a long title stays inside the card',
);

// Review fixes: a gentle chat stays gentle when reopened; a delete that fails after the history closed is still told.
const calm = { id: 'c5', messages: [{ question: 'q', kind: 'answer', opener: 'o', answer: 'a' }] };
assert.equal(conversationFromSavedChat(calm).isGentle, false);
assert.equal(conversationFromSavedChat(calm, new Set(['c5'])).isGentle, true, 'distress exchanges are never stored');
const distressedNew = addAnswer(asked, { kind: 'distress', opener: '', answer: 'k', isGentle: true, chatId: null });
assert.equal(gentleChatId(distressedNew), null, 'no id yet');
const named = addAnswer(addQuestion(distressedNew, 'a'), { kind: 'answer', answer: 'b', chatId: 'c6' });
assert.equal(gentleChatId(named), 'c6', 'the id of a later question');
assert.equal(gentleChatId(saved), null, 'a calm chat is not remembered');
assert.equal(addAnswer(addQuestion(saved, 'a'), { kind: 'answer', answer: 'b', chatId: null }).chatId, null, 'deleted');
assert.ok(hook.includes('gentleChatIds') && history.includes('chat.gentleChatIds') === false);
const historyState = read('web/features/chicken/state/useChatHistory.js');
assert.ok(historyState.includes('conversationFromSavedChat(savedChat, chat.gentleChatIds)'));
assert.ok(
  hook.includes('hasFailedDelete') && history.includes('chat.hasFailedDelete'),
  'the failure outlives the list',
);
console.log('✓ a reopened gentle chat stays gentle; a failed delete is told when the history opens again');

// A delete still inside its Undo window is sent while the learner is still signed in.
const order = [];
const forget = runBeforeSignOut(async () => {
  await Promise.resolve();
  order.push('deleted');
});
runBeforeSignOut(() => Promise.reject(new Error('offline'))); // a failure does not keep the learner signed in
await finishBeforeSignOut();
order.push('signed out');
assert.deepEqual(order, ['deleted', 'signed out']);
forget();
await finishBeforeSignOut();
assert.equal(order.length, 2, 'a forgotten task does not run again');
const authProvider = read('web/features/auth/AuthProvider.js');
assert.ok(authProvider.indexOf('await finishBeforeSignOut()') < authProvider.indexOf('await signOutUser()'));
assert.ok(historyState.includes('runBeforeSignOut(commit)'));
console.log('✓ a waiting delete goes out before sign-out');

// A delete that never answers holds the sign-out back only for a short, fixed time.
runBeforeSignOut(() => new Promise(() => {}));
const startedAt = Date.now();
const outcome = await Promise.race([
  finishBeforeSignOut().then(() => 'signed out'),
  new Promise((resolve) => setTimeout(() => resolve('stuck'), 3000)),
]);
assert.equal(outcome, 'signed out');
assert.ok(Date.now() - startedAt < 2500);
console.log('✓ a delete with no answer does not keep the learner signed in');
