// Runs on every page. Select 1-4 English words: a card (same look and copy as the app's word card,
// see ui.css) shows the meaning, and a Save button when the learner has added their key. The card lives in a shadow root so the page's CSS
// cannot touch it, and every string goes in through textContent, never innerHTML.

// Same rule as lookupText() in packages/shared/words.js (scripts/test-words.mjs checks they agree).
const WORD_PATTERN = /^[A-Za-z]+(?:['’-][A-Za-z]+)*(?: [A-Za-z]+(?:['’-][A-Za-z]+)*){0,3}$/;
const MAX_SENTENCE = 400;
const BLOCK_TAGS = /^(P|LI|TD|TH|DIV|ARTICLE|SECTION|H[1-6]|BLOCKQUOTE|DD|DT|FIGCAPTION)$/;

// The app's top bar (web/features/navigation/AppShell.js), which comes with the app's own selection lookup.
const APP_SHELL = 'html[data-palette] .workspace-brand';

const lookups = new Map(); // `${text}|${sentence}` → entry, so selecting the same word twice asks once
let host = null;
let card = null;
let current = null; // { text, sentence, entry, noKey, savedId, justSaved, selectionNumber }
let selectionCounter = 0;
let selectTimer = 0;
let anchorRect = null; // where the selection is, so the card can move when its height changes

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

/** Selecting only offers a Look up button (no Gemini call). `lookUpNow` is for Save by shortcut or menu. */
function showCardForSelection(lookUpNow = false) {
  if (document.querySelector(APP_SHELL)) return hideCard(); // the app on localhost, any port: it has its own lookup
  const selection = getSelection();
  const text = cleanText(selection?.toString());
  if (!text || !selection.rangeCount || isEditable(document.activeElement)) return hideCard();
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  if (!rect.width && !rect.height) return hideCard();
  const sentence = sentenceOf(selection, text);
  if (lookUpNow) showCard(text, sentence, rect);
  else showPick(text, sentence, rect);
}

function showPick(text, sentence, rect) {
  const selectionNumber = ++selectionCounter;
  current = { text, sentence, entry: null, savedId: '', justSaved: false, selectionNumber };
  place(rect, true);
  render([el('button', { class: 'btn btn-primary', onclick: () => showCard(text, sentence, rect) }, [
    el('img', { src: chrome.runtime.getURL('icons/icon-32.png'), alt: '', width: '20', height: '20' }),
    'Look up',
  ])]);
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
  render(loadingRows('Looking up the word'));

  const [looked, checked] = await Promise.all([lookup(text, sentence), send({ type: 'check', text })]);
  if (selectionNumber !== current?.selectionNumber) return; // another selection took over
  if (!looked.ok) return renderError(looked.error, () => showCard(text, sentence, rect));

  current.entry = looked.data;
  current.noKey = checked.needKey === true || (checked.ok && checked.data.noKey === true); // no key, or one the app rejects: look up only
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
  const ipa = [entry.ipa?.uk && `UK ${entry.ipa.uk}`, entry.ipa?.us && `US ${entry.ipa.us}`].filter(Boolean).join('   ');
  const actions = savedId
    ? [el('span', { class: 'word-saved' }, justSaved ? 'Saved to My words.' : 'Already in My words.'), justSaved && el('button', { class: 'btn btn-quiet', onclick: undoSave }, 'Undo')]
    : current.noKey
      ? [el('span', { class: 'word-note' }, 'To save words, add your API key in the extension (toolbar icon).')]
      : [el('button', { class: 'btn btn-primary', onclick: saveCurrent }, 'Save')];
  render([
    el('div', { class: 'word-head' }, [el('strong', {}, entry.word), entry.pos && el('span', { class: 'word-pos' }, entry.pos)]),
    ipa && el('div', { class: 'word-ipa' }, ipa),
    el('p', { class: 'word-meaning' }, entry.meaningVi),
    entry.example?.en && el('blockquote', { class: 'word-example' }, [entry.example.en, entry.example.vi && el('span', {}, entry.example.vi)]),
    el('div', { class: 'word-actions' }, actions.filter(Boolean)),
  ]);
}

async function saveSelection() {
  if (!getSelection()?.toString().trim() && !current) return;
  if (!current?.entry) {
    showCardForSelection(true);
    await waitForEntry();
  }
  if (current?.entry && !current.savedId && !current.noKey) saveCurrent();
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
  render(loadingRows('Saving'));
  const saved = await send({ type: 'save', text, sentence, entry });
  if (selectionNumber !== current?.selectionNumber) return;
  if (saved.needKey) {
    current.noKey = true;
    return renderEntry();
  }
  if (!saved.ok) return renderError(saved.error, saveCurrent);

  current.savedId = saved.data.id;
  current.justSaved = saved.data.saved === true; // false = it was saved before this click, nothing to undo
  renderEntry();
}

async function undoSave() {
  const { savedId } = current;
  const removed = await send({ type: 'unsave', id: savedId });
  if (!removed.ok) return renderError(removed.error, undoSave);
  current.savedId = '';
  current.justSaved = false;
  renderEntry();
}

/** An error says what failed and offers a retry (same pattern as the app's screens). */
function renderError(message, retry) {
  render([el('p', { class: 'word-error' }, message), el('div', { class: 'word-actions' }, [el('button', { class: 'btn', onclick: retry }, 'Retry')])]);
}

/** Skeleton as tall as a real card, so the card does not jump when the meaning arrives. */
function loadingRows(label) {
  const bar = (height, width) => {
    const node = el('div', { class: 'skeleton' });
    Object.assign(node.style, { height: `${height}px`, width }); // CSSOM, not a style attribute: strict page CSP allows it
    return node;
  };
  return [el('div', { class: 'word-note' }, label), bar(30, '50%'), bar(22, '85%'), bar(64, '100%'), bar(40, '35%')];
}

function send(message) {
  return chrome.runtime.sendMessage(message).catch((e) => ({ ok: false, error: e.message }));
}

// ---- card ----

function place(rect, compact = false) {
  if (!host) {
    host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;';
    const root = host.attachShadow({ mode: 'open' });
    root.append(el('link', { rel: 'stylesheet', href: chrome.runtime.getURL('ui.css') }));
    card = el('div');
    root.append(card);
  }
  card.className = compact ? 'ui-card ui-pick' : 'ui-card word-card';
  if (!host.isConnected) document.documentElement.append(host);
  const width = compact ? 130 : 320;
  const left = Math.min(Math.max(8, rect.left), innerWidth - width - 8);
  const below = rect.bottom + 10;
  host.style.left = `${left}px`;
  host.style.top = `${below}px`;
  anchorRect = rect;
}

/** After every render the card has a new height: put it below the selection, else above, else pinned inside the window. */
function keepInView() {
  if (!host?.isConnected || !anchorRect) return;
  const { height } = host.getBoundingClientRect();
  const below = anchorRect.bottom + 10;
  const above = anchorRect.top - height - 10;
  const top = below + height <= innerHeight - 8 ? below : above >= 8 ? above : Math.max(8, innerHeight - height - 8);
  host.style.top = `${top}px`;
}

function hideCard() {
  clearTimeout(selectTimer);
  current = null;
  host?.remove();
}

function render(children) {
  card.replaceChildren(...children.filter(Boolean));
  requestAnimationFrame(keepInView);
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) node.append(child);
  return node;
}
