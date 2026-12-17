// Toolbar popup: shows who is signed in, and signs in or out. Copy follows the app (messages.json).
const who = document.getElementById('who');
const action = document.getElementById('action');

show();

async function show() {
  const answer = await chrome.runtime.sendMessage({ type: 'status' });
  const { signedIn, email } = answer.data;
  who.textContent = signedIn ? `Signed in as ${email}` : 'Sign in with Google to look up and save words.';
  action.textContent = signedIn ? 'Sign out' : 'Sign in with Google';
  action.className = signedIn ? 'btn' : 'btn btn-primary'; // the only primary button, and only when signed out
  action.hidden = false;
  action.onclick = async () => {
    const done = await chrome.runtime.sendMessage({ type: signedIn ? 'logout' : 'login' });
    if (!done.ok) who.textContent = done.error;
    else show();
  };
}
