// Settings live only in chrome.storage.local, never in source files.
const DEFAULTS = {
  botToken: '',
  chatId: '',
  notifyOnError: true,
  includeSource: false,
  notifyProgress: false,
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

// Progress reports for long downloads: one alarm per download.
const PROGRESS_INTERVAL_MIN = 15;
const ALARM_PREFIX = 'progress-';

function formatDuration(ms) {
  const totalMin = Math.round(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
}

chrome.downloads.onCreated.addListener((item) => {
  chrome.alarms.create(`${ALARM_PREFIX}${item.id}`, {
    delayInMinutes: PROGRESS_INTERVAL_MIN,
    periodInMinutes: PROGRESS_INTERVAL_MIN,
  });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith(ALARM_PREFIX)) return;
  const id = Number(alarm.name.slice(ALARM_PREFIX.length));

  const [item] = await chrome.downloads.search({ id });
  if (!item || item.state !== 'in_progress') {
    chrome.alarms.clear(alarm.name);
    return;
  }

  const settings = await getSettings();
  if (!settings.botToken || !settings.chatId || !settings.notifyProgress) return;

  const lines = [];
  const elapsed = Date.now() - new Date(item.startTime).getTime();
  lines.push(`⏳ Downloading for ${formatDuration(elapsed)}${item.paused ? ' (paused)' : ''}`);
  lines.push(baseName(item.filename) || item.url);
  if (item.totalBytes > 0) {
    const pct = Math.floor((item.bytesReceived / item.totalBytes) * 100);
    lines.push(`${formatSize(item.bytesReceived)} / ${formatSize(item.totalBytes)} (${pct}%)`);
  } else {
    lines.push(`${formatSize(item.bytesReceived)} received`);
  }
  if (item.estimatedEndTime && !item.paused) {
    const left = new Date(item.estimatedEndTime).getTime() - Date.now();
    if (left > 0) lines.push(`~${formatDuration(left)} left`);
  }
  if (settings.includeSource) {
    const host = sourceHost(item);
    if (host) lines.push(`From: ${host}`);
  }

  try {
    await sendTelegram(lines.join('\n'), settings);
  } catch (e) {
    console.error('Telegram progress notify failed:', e.message);
  }
});

chrome.downloads.onChanged.addListener(async (delta) => {
  const state = delta.state && delta.state.current;
  if (state !== 'complete' && state !== 'interrupted') return;

  chrome.alarms.clear(`${ALARM_PREFIX}${delta.id}`);

  const settings = await getSettings();
  // Not configured yet: nothing to send, not an error.
  if (!settings.botToken || !settings.chatId) return;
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
