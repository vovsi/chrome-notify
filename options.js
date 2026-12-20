const DEFAULTS = {
  botToken: '',
  chatId: '',
  notifyOnError: true,
  includeSource: false,
  notifyProgress: false,
};

const $ = (id) => document.getElementById(id);
const status = (text, ok = true) => {
  $('status').textContent = text;
  $('status').style.color = ok ? 'green' : 'crimson';
};

async function load() {
  const s = await chrome.storage.local.get(DEFAULTS);
  $('botToken').value = s.botToken;
  $('chatId').value = s.chatId;
  $('notifyOnError').checked = s.notifyOnError;
  $('includeSource').checked = s.includeSource;
  $('notifyProgress').checked = s.notifyProgress;
}

async function save() {
  await chrome.storage.local.set({
    botToken: $('botToken').value.trim(),
    chatId: $('chatId').value.trim(),
    notifyOnError: $('notifyOnError').checked,
    includeSource: $('includeSource').checked,
    notifyProgress: $('notifyProgress').checked,
  });
}

$('save').addEventListener('click', async () => {
  await save();
  status('Saved');
});

$('test').addEventListener('click', async () => {
  await save();
  status('Sending…');
  const res = await chrome.runtime.sendMessage({ type: 'test' });
  status(res && res.ok ? 'Test message sent' : `Error: ${res && res.error}`, !!(res && res.ok));
});

load();
