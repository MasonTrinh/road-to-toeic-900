// Toolbar popup: add or remove the learner's API key. Copy follows the app (language/locale/*.json).
const status = document.getElementById('status');
const keyInput = document.getElementById('key');
const action = document.getElementById('action');
const guide = document.getElementById('guide');

show();

async function show() {
  const { data } = await chrome.runtime.sendMessage({ type: 'status' });
  guide.href = `${data.appUrl}/guides/extension`;
  guide.hidden = data.hasKey;
  keyInput.hidden = data.hasKey;
  keyInput.value = '';
  action.hidden = false;
  if (data.hasKey) {
    status.textContent = 'API key added. Select a word on any page, then press Save.';
    action.textContent = 'Remove API key';
    action.className = 'btn';
    action.onclick = async () => {
      await chrome.runtime.sendMessage({ type: 'remove-key' });
      show();
    };
    return;
  }
  status.textContent = 'You can look words up now. Add your API key to save them.';
  action.textContent = 'Save API key';
  action.className = 'btn btn-primary'; // the only primary button, and only when there is no key yet
  action.onclick = async () => {
    action.disabled = true;
    const done = await chrome.runtime.sendMessage({ type: 'set-key', key: keyInput.value });
    action.disabled = false;
    if (done.ok) show();
    else status.textContent = done.error;
  };
}
