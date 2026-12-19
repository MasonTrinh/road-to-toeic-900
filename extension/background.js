// Service worker: keeps the learner's personal key and calls the public word API (`/public/v1/words`,
// see server/openapi.public.yaml) for the pages' content script. Looking a word up needs no key; saving
// does. The key never leaves this file and the popup.
importScripts('config.js');

// Same rule as wordId() in packages/shared/words.js (scripts/test-words.mjs checks they agree).
const wordId = (text) => 'my-' + text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'save-selection', title: 'Save "%s" to Road to TOEIC', contexts: ['selection'] });
});
chrome.contextMenus.onClicked.addListener((info, tab) => tab?.id && tellTab(tab.id));
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'save-selection') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) tellTab(tab.id);
});

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  handle(message).then(
    (data) => reply({ ok: true, data }),
    (e) => reply({ ok: false, error: e.message, needKey: e.needKey === true }),
  );
  return true; // answer asynchronously
});

async function handle({ type, ...args }) {
  if (type === 'status') return { hasKey: Boolean(await readKey()), appUrl: CONFIG.APP_URL };
  if (type === 'set-key') return setKey(String(args.key || '').trim());
  if (type === 'remove-key') return chrome.storage.local.remove('extensionKey');
  if (type === 'lookup') return callApi('POST', '/words/lookup', { text: args.text, sentence: args.sentence });
  if (type === 'check') return (await readKey()) ? callApi('GET', `/words/${wordId(args.text)}`) : { already: false, noKey: true };
  if (type === 'save') return callApi('PUT', `/words/${wordId(args.text)}`, { text: args.text, sentence: args.sentence, entry: args.entry }, { needsKey: true });
  if (type === 'unsave') return callApi('DELETE', `/words/${args.id}`, undefined, { needsKey: true });
  throw new Error(`Unknown message ${type}`);
}

function tellTab(tabId) {
  chrome.tabs.sendMessage(tabId, { type: 'save-selection' }).catch(() => {}); // page without the content script
}

/** Keeps the key only after the API accepts it (asking whether a word is saved changes nothing). */
async function setKey(key) {
  if (!key) throw new Error('Paste your key first.');
  await callApi('GET', `/words/${wordId('hello')}`, undefined, { key });
  await chrome.storage.local.set({ extensionKey: key });
}

/** Calls the public API. The key rides along when there is one; the API answers 401 for a key it does not know. */
async function callApi(method, path, body, { needsKey = false, key } = {}) {
  if (CONFIG.API_URL.includes('YOUR-API-DOMAIN')) throw new Error('API_URL is not set in extension/config.js');
  const usedKey = key || (await readKey());
  if (needsKey && !usedKey) throw missingKey();
  const res = await fetch(`${CONFIG.API_URL}/public/v1${path}`, {
    method,
    headers: { ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(usedKey && { 'X-Extension-Key': usedKey }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) throw missingKey('That key is not valid. Copy it again from Settings in the app.');
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Request failed (${res.status})`);
  return res.json();
}

async function readKey() {
  return (await chrome.storage.local.get('extensionKey')).extensionKey || '';
}

function missingKey(message = 'Add your key in the extension to save words.') {
  return Object.assign(new Error(message), { needKey: true });
}
