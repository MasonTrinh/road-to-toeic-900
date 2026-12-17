// Service worker: signs the learner in with Google, keeps the Firebase token fresh, and calls the
// app's word API for the pages' content script. The token never leaves this file.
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
    (e) => reply({ ok: false, error: e.message, needLogin: e.needLogin === true }),
  );
  return true; // answer asynchronously
});

async function handle({ type, ...args }) {
  if (type === 'status') return { signedIn: Boolean(await readSession()), email: (await readSession())?.email || '' };
  if (type === 'login') return { email: (await login()).email };
  if (type === 'logout') return chrome.storage.local.remove('session');
  if (type === 'lookup') return callApi('/api/words/lookup', { text: args.text, sentence: args.sentence });
  if (type === 'check') return callApi('/api/words/save', { text: args.text, checkOnly: true });
  if (type === 'save') return callApi('/api/words/save', { text: args.text, sentence: args.sentence, entry: args.entry });
  if (type === 'unsave') return callApi('/api/words/unsave', { id: args.id });
  throw new Error(`Unknown message ${type}`);
}

function tellTab(tabId) {
  chrome.tabs.sendMessage(tabId, { type: 'save-selection' }).catch(() => {}); // page without the content script
}

/** Calls the app with the learner's token. One retry with a fresh token when the app says 401. */
async function callApi(path, body) {
  if (CONFIG.APP_URL.includes('YOUR-APP-DOMAIN')) throw new Error('APP_URL is not set in extension/config.js');
  for (const forceRefresh of [false, true]) {
    const token = await getIdToken(forceRefresh);
    const res = await fetch(CONFIG.APP_URL + path, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.status === 401 && !forceRefresh) continue;
    if (res.status === 401) throw needLogin();
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Request failed (${res.status})`);
    return res.json();
  }
}

async function getIdToken(forceRefresh) {
  const session = await readSession();
  if (!session) throw needLogin();
  if (!forceRefresh && session.expiresAt - Date.now() > 120000) return session.idToken;

  const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${CONFIG.FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: session.refreshToken }),
  });
  if (res.status === 400) {
    await chrome.storage.local.remove('session'); // refresh token revoked or expired
    throw needLogin();
  }
  if (!res.ok) throw new Error(`Could not refresh the sign-in (${res.status})`);
  const fresh = await res.json();
  await saveSession({ ...session, idToken: fresh.id_token, refreshToken: fresh.refresh_token, expiresIn: fresh.expires_in });
  return fresh.id_token;
}

/** Google sign-in window, then trade Google's id_token for a Firebase session (same uid as the app). */
async function login() {
  if (CONFIG.OAUTH_CLIENT_ID.startsWith('xxxx')) throw new Error('OAUTH_CLIENT_ID is not set in extension/config.js');
  const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: CONFIG.OAUTH_CLIENT_ID,
    response_type: 'id_token',
    redirect_uri: chrome.identity.getRedirectURL(),
    scope: 'openid email profile',
    nonce: crypto.randomUUID(),
    prompt: 'select_account',
  });
  const returned = await chrome.identity.launchWebAuthFlow({ url: authUrl, interactive: true });
  const googleIdToken = new URLSearchParams(new URL(returned).hash.slice(1)).get('id_token');
  if (!googleIdToken) throw new Error('Google did not return an id_token');

  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${CONFIG.FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      postBody: `id_token=${googleIdToken}&providerId=google.com`,
      requestUri: 'http://localhost',
      returnSecureToken: true,
    }),
  });
  if (!res.ok) throw new Error(`Firebase sign-in failed (${res.status}): ${(await res.text()).slice(0, 160)}`);
  const user = await res.json();
  return saveSession({ idToken: user.idToken, refreshToken: user.refreshToken, expiresIn: user.expiresIn, email: user.email });
}

async function readSession() {
  return (await chrome.storage.local.get('session')).session || null;
}

async function saveSession({ idToken, refreshToken, expiresIn, email }) {
  const session = { idToken, refreshToken, email, expiresAt: Date.now() + Number(expiresIn) * 1000 };
  await chrome.storage.local.set({ session });
  return session;
}

function needLogin() {
  return Object.assign(new Error('Sign-in required'), { needLogin: true });
}
