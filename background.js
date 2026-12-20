// Settings live only in chrome.storage.local, never in source files.
const DEFAULTS = {
  botToken: '',
  chatId: '',
  notifyOnError: true,
  includeSource: false,
};

async function getSettings() {
  return chrome.storage.local.get(DEFAULTS);
}

async function sendTelegram(text, settings) {
  const s = settings || (await getSettings());
  if (!s.botToken || !s.chatId) {
    throw new Error('Bot token or chat ID is not configured');
  }
  const res = await fetch(`https://api.telegram.org/bot${s.botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: s.chatId,
      text,
      disable_web_page_preview: true,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.description || `HTTP ${res.status}`);
  }
}

function formatSize(bytes) {
  if (!bytes || bytes < 0) return 'unknown size';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(i ? 1 : 0)} ${units[i]}`;
}

function baseName(path) {
  return (path || '').split(/[\\/]/).pop() || 'file';
}

function sourceHost(item) {
  try {
    return new URL(item.finalUrl || item.url).host;
  } catch {
    return '';
  }
}

chrome.downloads.onChanged.addListener(async (delta) => {
  const state = delta.state && delta.state.current;
  if (state !== 'complete' && state !== 'interrupted') return;

  const settings = await getSettings();
  if (state === 'interrupted' && !settings.notifyOnError) return;

  const [item] = await chrome.downloads.search({ id: delta.id });
  if (!item) return;

  const lines = [];
  if (state === 'complete') {
    lines.push('✅ Download complete');
    lines.push(baseName(item.filename));
    lines.push(formatSize(item.fileSize || item.totalBytes));
  } else {
    lines.push('❌ Download failed');
    lines.push(baseName(item.filename) || item.url);
    if (item.error) lines.push(`Reason: ${item.error}`);
  }
  if (settings.includeSource) {
    const host = sourceHost(item);
    if (host) lines.push(`From: ${host}`);
  }

  try {
    await sendTelegram(lines.join('\n'), settings);
  } catch (e) {
    console.error('Telegram notify failed:', e.message);
  }
});

// Toolbar icon opens settings.
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

// Test message from the options page.
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'test') {
    sendTelegram('🔔 Test message from Download → Telegram')
      .then(() => sendResponse({ ok: true }))
      .catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  }
});
