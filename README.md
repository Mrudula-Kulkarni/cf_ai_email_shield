# cf_ai_email_shield

An AI-powered email security app built on Cloudflare. Paste any email, and the app detects phishing, summarizes the content, analyzes threats, and lets you chat with AI about it — all in real time.

## Features

- **Phishing detection** — Llama 3.3 analyzes sender, links, urgency language, and credential requests
- **AI summary** — plain English explanation of what the email is about
- **Threat checklist** — 4-point security analysis with confidence score
- **Suggested reply** — AI drafts a response for safe emails
- **Chat** — ask follow-up questions about any email
- **Persistent inbox** — all analyzed emails stored in Durable Objects
- **Preloaded samples** — 4 built-in test emails (phishing, suspicious, safe, notification)

## Architecture

```
User pastes email (Cloudflare Pages)
        ↓
Cloudflare Worker (API)
        ↓
Llama 3.3 via Workers AI
        ↓
Durable Object (stores email + verdict)
        ↓
Dashboard (Pages) shows results + chat
```

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org) 18+
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/): `npm install -g wrangler`
- Cloudflare account (free): [cloudflare.com](https://cloudflare.com)

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/cf_ai_email_shield
cd cf_ai_email_shield
```

### 2. Run the Worker locally
```bash
cd worker
npm install
npx wrangler dev
# Worker runs at http://localhost:8787
```

### 3. Open the frontend
```bash
# In a new terminal, from project root
cd frontend/public
# Just open index.html in your browser
open index.html
# OR serve it:
npx serve .
```

The frontend points to `http://localhost:8787` by default.

### 4. Try it out
1. Click any **sample chip** (e.g. "Phishing — fake PayPal")
2. Click **Analyze email**
3. Watch Llama 3.3 detect the threat in real time
4. Click **Inbox** to see the result
5. Use the **chat box** to ask questions

## Deploy to Cloudflare

### Deploy Worker
```bash
cd worker
npx wrangler login
npx wrangler deploy
# Note the deployed URL e.g. https://cf-ai-email-shield.YOUR_SUBDOMAIN.workers.dev
```

### Deploy Frontend
1. Open `frontend/public/index.html`
2. Find `window.WORKER_URL` at the top of the `<script>` tag and set it to your deployed worker URL
3. Go to [Cloudflare Pages](https://pages.cloudflare.com), create a new project
4. Upload the `frontend/public` folder
5. Done — your app is live!

## Project Structure

```
cf_ai_email_shield/
├── worker/
│   ├── src/
│   │   ├── index.ts        # Worker routes + AI analysis
│   │   └── emailStore.ts   # Durable Object for storage
│   ├── wrangler.toml
│   └── package.json
├── frontend/
│   └── public/
│       └── index.html      # Full UI (single file)
├── README.md
└── PROMPTS.md
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/analyze` | Analyze a pasted email |
| GET | `/emails` | List all analyzed emails |
| POST | `/chat` | Chat about a specific email |
| DELETE | `/emails/:id` | Delete an email |

## Cloudflare Products Used

- **Workers** — API + AI orchestration
- **Workers AI** — Llama 3.3 70B for analysis
- **Durable Objects** — persistent email storage + state
- **Pages** — frontend hosting
