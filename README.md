<p align="center">
  <img src="icons/icon128.png" width="96" alt="Download → Telegram icon">
</p>

# Download → Telegram

Chrome extension (Manifest V3) that sends a Telegram bot message when a download finishes (and optionally when it fails). Optionally, downloads running longer than 15 minutes get a progress report every 15 minutes.

## Setup

1. Create a bot via [@BotFather](https://t.me/BotFather), copy the token.
2. Send any message to your bot, then open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `message.chat.id`.
3. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select this folder.
4. Click the extension icon (or **Details → Extension options**), paste token and chat ID, press **Send test**.

## Privacy

- Token and chat ID are stored only in `chrome.storage.local` of your browser — nothing secret lives in this repo.
- Message contains file name and size; source domain is sent only if enabled in options.
