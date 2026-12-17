// Toolbar popup: shows who is signed in, and signs in or out.
const who = document.getElementById('who');
const action = document.getElementById('action');

show();

async function show() {
  const answer = await chrome.runtime.sendMessage({ type: 'status' });
  const { signedIn, email } = answer.data;
  who.textContent = signedIn ? `Đã đăng nhập: ${email}` : 'Chưa đăng nhập.';
  action.textContent = signedIn ? 'Đăng xuất' : 'Đăng nhập Google';
  action.hidden = false;
  action.onclick = async () => {
    const done = await chrome.runtime.sendMessage({ type: signedIn ? 'logout' : 'login' });
    if (!done.ok) who.textContent = done.error;
    else show();
  };
}
