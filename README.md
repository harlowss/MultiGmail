<p align="center"><img src="docs/banner.png" alt="MultiGmail" width="100%"></p>

# MultiGmail

[🇫🇷 Français](README.fr.md) · 🇺🇸 English

**All your Gmail accounts in one extension for Edge and Chrome.** Free, open source, no ads and **no limit on the number of accounts**.

Juggling several Gmail addresses? MultiGmail watches them all at once, alerts you to every new email with a modern notification and the sound of your choice, and lets you read, reply, archive or delete without opening Gmail.

> 🌍 The interface is available in **English** and **French** (automatic or chosen in ⚙ → Appearance).

## ✨ Features

| | |
|---|---|
| 👥 **Unlimited accounts** | Add as many Gmail addresses as you like, each with its own color |
| 🔔 **Modern notifications** | Cards in each account's color with Read / Archive / Delete, or classic Windows notifications |
| 🎵 **12 sounds + your own** | 6 soft sounds, 6 fantasy sounds, and import of your own MP3/WAV files |
| 📖 **Preview without marking as read** | Emails stay in the list until you deal with them; images are blocked by default |
| ✉️ **Reply and compose** | Reply in the thread, write new emails and pick the sending account |
| ⏰ **Snooze** | Push an email to 1 hour, 3 hours, tonight, tomorrow or Monday: it comes back unread |
| 🔍 **Search** | Instant filtering by sender, subject or content across all accounts |
| 🎨 **6 themes, 7 icons** | Gmail dark / light, Midnight blue, AMOLED black, Violet, Forest, custom accent color |
| ⌨️ **Keyboard shortcuts** | J/K, Enter, E, #, L, P, R, / and Esc |
| 🌍 **English / Français** | Interface language: automatic or chosen in the settings |
| 🌙 **Do not disturb** | Mute notifications for 1, 3 or 8 hours, or per account |

<p align="center">
  <img src="docs/popup.png" width="49%" alt="Extension popup">
  <img src="docs/notification.png" width="40%" alt="Modern notification">
</p>
<p align="center">
  <img src="docs/options-apparence.png" width="49%" alt="Settings - Appearance">
  <img src="docs/options-sons.png" width="49%" alt="Settings - Notifications & sounds">
</p>

## 🚀 Installation

1. Download this repository (**Code → Download ZIP**) and unzip it into a folder you will keep, for example `Documents\MultiGmail`.
2. Open `edge://extensions` (or `chrome://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension` folder.

## 🔑 Create your Google key (once, ~10 min)

To read Gmail for free and without a server, each user uses their own Google key. The extension walks you through it in **⚙ Settings → Google key**:

1. At [console.cloud.google.com](https://console.cloud.google.com), create a project.
2. Enable the **Gmail API** (APIs & Services → Library).
3. Set up the **OAuth consent screen** as **External**, then add each of your Gmail addresses under **Test users**.
4. Create an **OAuth client ID** of type **Web application** with this redirect URI:
   ```
   https://gngppkpffbppgjppgekglddfegmbmjph.chromiumapp.org/
   ```
5. Paste the **client ID** into the extension settings, then click **+ Account**.

> When signing in, Google shows "Google hasn't verified this app": that's expected, it's your own app. Click **Continue**.

## 🔒 Privacy

- No server: the extension talks directly to Google's Gmail API from your browser.
- Your emails, sign-in tokens and settings stay in your browser.
- The only Google permission requested is `gmail.modify` (read, mark as read, archive, delete, send).

## 🛠️ Technical details

Manifest V3 extension in plain JavaScript, with no dependencies and no build step. OAuth sign-in through `chrome.identity.launchWebAuthFlow`, sounds played by an offscreen document, modern notifications in a small window in the bottom-right corner.

## 📄 License

[MIT](LICENSE). The bundled sounds were created for this project and are under the same license.
