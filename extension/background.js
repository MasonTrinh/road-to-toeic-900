// Service worker: keeps the learner's personal key and calls the app's word API for the pages' content
// script. Looking a word up needs no key; saving does. The key never leaves this file and the popup.
importScripts('config.js');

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
  if (type === 'lookup') return callApi('/api/words/lookup', { text: args.text, sentence: args.sentence });
  if (type === 'check') return (await readKey()) ? callApi('/api/words/save', { text: args.text, checkOnly: true }) : { already: false, noKey: true };
  if (type === 'save') return callApi('/api/words/save', { text: args.text, sentence: args.sentence, entry: args.entry }, { needsKey: true });
  if (type === 'unsave') return callApi('/api/words/unsave', { id: args.id }, { needsKey: true });
  throw new Error(`Unknown message ${type}`);
}

function tellTab(tabId) {
  chrome.tabs.sendMessage(tabId, { type: 'save-selection' }).catch(() => {}); // page without the content script
}

/** Keeps the key only after the app accepts it (a checkOnly call saves nothing). */
async function setKey(key) {
  if (!key) throw new Error('Paste your key first.');
  await callApi('/api/words/save', { text: 'hello', checkOnly: true }, { key });
  await chrome.storage.local.set({ extensionKey: key });
}

/** Calls the app. The key rides along when there is one; the app answers 401 for a key it does not know. */
async function callApi(path, body, { needsKey = false, key } = {}) {
  if (CONFIG.APP_URL.includes('YOUR-APP-DOMAIN')) throw new Error('APP_URL is not set in extension/config.js');
  const usedKey = key || (await readKey());
  if (needsKey && !usedKey) throw missingKey();
  const res = await fetch(CONFIG.APP_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(usedKey && { 'X-Extension-Key': usedKey }) },
    body: JSON.stringify(body),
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
