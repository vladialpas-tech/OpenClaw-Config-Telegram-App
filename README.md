# 🦞 OpenClaw Config — Telegram Mini App

A beautiful GUI configurator for [OpenClaw](https://openclaw.ai) — the self-hosted personal AI assistant. Configure your OpenClaw Gateway directly from Telegram.

## ✨ Features

- 🤖 **AI Models** — Choose from Claude, GPT-4o, o3, Gemini 2.0, Llama, DeepSeek and more
- 💬 **Channels** — Connect WhatsApp, Telegram, Discord, Slack, Signal, iMessage
- 🎯 **Skills** — Enable/disable bundled skills and plugins
- 🧠 **Memory** — Session isolation, timeout, persistent memory settings
- 🔒 **Security** — Sandbox, trusted proxy, gateway token, webhook events
- 📝 **JSON Editor** — Raw config editing with format/copy/sync

## 🚀 How to Use

### As a Telegram Mini App

1. Create a Telegram Bot via [@BotFather](https://t.me/BotFather)
2. Use `/newapp` to create a Mini App pointing to your deployed URL
3. Send the Mini App link to your users

### Locally

Open `index.html` in any browser. The app works fully offline with demo mode.

### Connecting to OpenClaw

Make sure OpenClaw Gateway is running:

```bash
npm install -g openclaw@latest
openclaw onboard --install-daemon
openclaw gateway --port 18789
```

Then enter your Gateway URL in the app (default: `http://127.0.0.1:18789`).

## 📁 Project Structure

```
├── index.html    # Main app — all pages and Telegram Web App SDK
├── styles.css    # Dark theme design system with glassmorphism
├── app.js        # Application logic, navigation, config builder
└── README.md
```

## 🛠 Tech Stack

- **Pure HTML/CSS/JS** — no build step required
- **Telegram Web App SDK** — native Telegram UI integration
- **Inter font** — modern typography
- Connects to OpenClaw Gateway REST API at `http://127.0.0.1:18789`

## 📄 License

MIT
