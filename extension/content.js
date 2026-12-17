// Runs on every page. Select 1-4 English words: a small card shows the meaning and a Lưu button.
// The card lives in a shadow root so the page's CSS cannot touch it, and every string goes in
// through textContent, never innerHTML.

// Same rule as lookupText() in features/words/words.js (scripts/test-words.mjs checks they agree).
const WORD_PATTERN = /^[A-Za-z]+(?:['’-][A-Za-z]+)*(?: [A-Za-z]+(?:['’-][A-Za-z]+)*){0,3}$/;
const MAX_SENTENCE = 400;
const BLOCK_TAGS = /^(P|LI|TD|TH|DIV|ARTICLE|SECTION|H[1-6]|BLOCKQUOTE|DD|DT|FIGCAPTION)$/;

const lookups = new Map(); // `${text}|${sentence}` → entry, so selecting the same word twice asks once
let host = null;
let card = null;
let current = null; // { text, sentence, entry, savedId, justSaved, selectionNumber }
let selectionCounter = 0;
let selectTimer = 0;

document.addEventListener('mouseup', (event) => scheduleCheck(event));
document.addEventListener('keyup', (event) => event.shiftKey && scheduleCheck(event));
document.addEventListener('mousedown', (event) => {
  if (host && !event.composedPath().includes(host)) hideCard();
});
document.addEventListener('keydown', (event) => event.key === 'Escape' && hideCard());

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'save-selection') saveSelection();
});

function scheduleCheck(event) {
  if (host && event.composedPath().includes(host)) return;
  clearTimeout(selectTimer);
  selectTimer = setTimeout(showCardForSelection, 300);
}

function showCardForSelection() {
  const selection = getSelection();
  const text = cleanText(selection?.toString());
  if (!text || !selection.rangeCount || isEditable(document.activeElement)) return hideCard();
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  if (!rect.width && !rect.height) return hideCard();
  showCard(text, sentenceOf(selection, text), rect);
}

function cleanText(raw) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
  return text.length >= 2 && text.length <= 60 && WORD_PATTERN.test(text) ? text : '';
}

function isEditable(element) {
  return Boolean(element && (element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName)));
}

/** The sentence around the selection, so the meaning fits the context. */
function sentenceOf(selection, text) {
  let element = selection.anchorNode?.nodeType === 3 ? selection.anchorNode.parentElement : selection.anchorNode;
  while (element && !BLOCK_TAGS.test(element.tagName)) element = element.parentElement;
  const block = String(element?.innerText || '').replace(/\s+/g, ' ');
  const at = block.indexOf(text);
  const near = at < 0 ? text : block.slice(Math.max(0, at - 600), at + text.length + 600); // a div can hold the whole page
  const sentences = near.split(/(?<=[.!?])\s+/);
  return (sentences.find((sentence) => sentence.includes(text)) || text).slice(0, MAX_SENTENCE);
}

async function showCard(text, sentence, rect) {
  const selectionNumber = ++selectionCounter;
  current = { text, sentence, entry: null, savedId: '', justSaved: false, selectionNumber };
  place(rect);
  render([line('Đang tra…', 'muted')]);

  const [looked, checked] = await Promise.all([lookup(text, sentence), send({ type: 'check', text })]);
  if (selectionNumber !== current?.selectionNumber) return; // another selection took over
  if (looked.needLogin || checked.needLogin) return renderLogin(rect);
  if (!looked.ok) return render([line(looked.error, 'error')]);

  current.entry = looked.data;
  current.savedId = checked.ok && checked.data.already ? checked.data.id : '';
  renderEntry();
}

async function lookup(text, sentence) {
  const key = `${text}|${sentence}`;
  if (lookups.has(key)) return { ok: true, data: lookups.get(key) };
  const answer = await send({ type: 'lookup', text, sentence });
  if (answer.ok) lookups.set(key, answer.data);
  return answer;
}

function renderEntry() {
  const { entry, savedId, justSaved } = current;
  const head = el('div', { class: 'head' }, [el('b', {}, entry.word), el('span', { class: 'pos' }, entry.pos)]);
  const ipa = [entry.ipa?.uk && `UK ${entry.ipa.uk}`, entry.ipa?.us && `US ${entry.ipa.us}`].filter(Boolean).join('   ');
  const actions = savedId
    ? [el('span', { class: 'saved' }, 'Đã lưu ✓'), justSaved && el('button', { class: 'link', onclick: undoSave }, 'Hoàn tác')]
    : [el('button', { class: 'primary', onclick: saveCurrent }, 'Lưu')];
  render([
    head,
    ipa && line(ipa, 'muted'),
    line(entry.meaningVi, 'meaning'),
    entry.example?.en && line(entry.example.en, 'example'),
    el('div', { class: 'actions' }, actions.filter(Boolean)),
  ]);
}

async function saveSelection() {
  if (!getSelection()?.toString().trim() && !current) return;
  if (!current?.entry) {
    showCardForSelection();
    await waitForEntry();
  }
  if (current?.entry && !current.savedId) saveCurrent();
}

function waitForEntry() {
  return new Promise((resolve) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (current?.entry || Date.now() - started > 8000) {
        clearInterval(timer);
        resolve();
      }
    }, 150);
  });
}

async function saveCurrent() {
  const { text, sentence, entry, selectionNumber } = current;
  render([line('Đang lưu…', 'muted')]);
  const saved = await send({ type: 'save', text, sentence, entry });
  if (selectionNumber !== current?.selectionNumber) return;
  if (saved.needLogin) return renderLogin();
  if (!saved.ok) return render([line(saved.error, 'error'), el('button', { onclick: saveCurrent }, 'Thử lại')]);

  current.savedId = saved.data.id;
  current.justSaved = saved.data.saved === true; // false = it was saved before this click, nothing to undo
  renderEntry();
}

async function undoSave() {
  const { savedId } = current;
  const removed = await send({ type: 'unsave', id: savedId });
  if (!removed.ok) return render([line(removed.error, 'error')]);
  current.savedId = '';
  current.justSaved = false;
  renderEntry();
}

function renderLogin(rect) {
  const { text, sentence } = current;
  render([
    line('Đăng nhập Google để lưu từ.', 'muted'),
    el('button', {
      class: 'primary',
      onclick: async () => {
        const signedIn = await send({ type: 'login' });
        if (!signedIn.ok) return render([line(signedIn.error, 'error')]);
        showCard(text, sentence, rect || host.getBoundingClientRect());
      },
    }, 'Đăng nhập Google'),
  ]);
}

function send(message) {
  return chrome.runtime.sendMessage(message).catch((e) => ({ ok: false, error: e.message }));
}

// ---- card ----

function place(rect) {
  if (!host) {
    host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;';
    const root = host.attachShadow({ mode: 'open' });
    root.append(el('style', {}, STYLE));
    card = el('div', { class: 'card' });
    root.append(card);
  }
  if (!host.isConnected) document.documentElement.append(host);
  const width = 300;
  const left = Math.min(Math.max(8, rect.left), innerWidth - width - 8);
  const below = rect.bottom + 10;
  host.style.left = `${left}px`;
  host.style.top = `${below + 200 > innerHeight && rect.top > 220 ? Math.max(8, rect.top - 210) : below}px`;
}

function hideCard() {
  clearTimeout(selectTimer);
  current = null;
  host?.remove();
}

function render(children) {
  card.replaceChildren(...children.filter(Boolean));
}

const line = (text, kind) => el('div', { class: kind }, text);

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) node.append(child);
  return node;
}

const STYLE = `
  .card { width: 300px; box-sizing: border-box; padding: 12px 14px; border-radius: 12px; background: #fff; color: #1d1d1f;
    font: 14px/1.45 system-ui, -apple-system, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,.18); border: 1px solid #e5e5ea; }
  .head { display: flex; gap: 8px; align-items: baseline; }
  .head b { font-size: 18px; }
  .pos, .muted { color: #6e6e73; font-size: 12px; }
  .meaning { margin: 6px 0; font-weight: 600; }
  .example { color: #3a3a3c; font-style: italic; font-size: 13px; }
  .error { color: #c62828; }
  .saved { color: #1b7f3b; font-weight: 600; }
  .actions { margin-top: 10px; display: flex; gap: 10px; align-items: center; }
  button { font: inherit; cursor: pointer; border-radius: 8px; border: 1px solid #d1d1d6; background: #f5f5f7; padding: 6px 12px; }
  button.primary { background: #0a66ff; border-color: #0a66ff; color: #fff; font-weight: 600; }
  button.link { border: 0; background: none; color: #0a66ff; padding: 0; text-decoration: underline; }
`;
