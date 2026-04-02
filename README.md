# cf_ai_email_shield

An AI-powered email security app built on Cloudflare. Paste any email, and the app detects phishing, summarizes the content, analyzes threats, and lets you chat with AI about it — all in real time.

## Live Demo

- **Frontend:** https://cf-ai-email-shield-fe.mkulkarni5479.workers.dev
- **Worker API:** https://cf-ai-email-shield.mkulkarni5479.workers.dev

## Features

- **Phishing detection** — Llama 3.3 analyzes sender, links, urgency language, and credential requests
- **Smart verdict classification** — strict 3-tier system: phishing (brand impersonation + data theft), suspicious (scams/spam), safe (legitimate emails)
- **AI summary** — plain English explanation of what the email is about
- **Threat checklist** — 4-point security analysis with confidence score
- **3-tone suggested reply** — Formal, Friendly, and Brief drafts for safe emails with one-click copy
- **Chat** — ask follow-up questions about any email
- **Persistent inbox** — all analyzed emails stored in Durable Objects, survive page refreshes and worker restarts
- **Filtered views** — sidebar filters for All, Phishing, Suspicious, and Safe emails
- **Per-email delete** — hover any email to delete it individually
- **Delete all** — clear the current filtered view in one click
- **Preloaded samples** — 4 built-in test emails (phishing, suspicious, safe, GitHub notification)

## Architecture

```
User pastes email (HTML frontend)
        ↓
Cloudflare Worker (API)
        ↓
Llama 3.3 via Workers AI
        ↓
Durable Object (stores email + verdict persistently)
        ↓
Dashboard shows results + filtered inbox + chat
```

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org) 18+
- Cloudflare account (free): [cloudflare.com](https://cloudflare.com)
- Wrangler CLI (installed automatically via npx)

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/cf_ai_email_shield
cd cf_ai_email_shield
```

### 2. Run the Worker locally
```bash
cd worker
npm install
npx wrangler login   # opens browser — sign in with your Cloudflare account
npx wrangler dev     # worker runs at http://localhost:8787
```

### 3. Open the frontend
```bash
# In a new terminal tab
open frontend/public/index.html
```

The frontend connects to `http://localhost:8787` by default.

### 4. Try it out
1. Click any **sample chip** (e.g. "Phishing — fake PayPal")
2. Click **Analyze email**
3. Watch Llama 3.3 detect the threat in real time
4. Click **Inbox** to see results
5. Use the **sidebar filters** to view Phishing / Suspicious / Safe separately
6. Use the **chat box** to ask follow-up questions about any email
7. Hover an email to **delete** it, or use **Delete all** to clear the view

## Deploy to Cloudflare

### Deploy Worker
```bash
cd worker
npx wrangler deploy
# Deployed URL: https://cf-ai-email-shield.YOUR_SUBDOMAIN.workers.dev
```

### Deploy Frontend
1. Open `frontend/public/index.html`
2. Find `const WORKER_URL` at the top of the `<script>` tag and set it to your deployed worker URL
3. Go to [Cloudflare Pages](https://pages.cloudflare.com), create a new project
4. Upload the `frontend/public` folder
5. Done — your app is live!

## Project Structure

```
cf_ai_email_shield/
├── worker/
│   ├── src/
│   │   ├── index.ts        # Worker routes + Llama 3.3 AI analysis
│   │   └── emailStore.ts   # Durable Object — persistent email storage
│   ├── wrangler.toml       # Cloudflare Worker config
│   └── package.json
├── frontend/
│   └── public/
│       └── index.html      # Full UI — sidebar, inbox, detail panel, chat
├── README.md
└── PROMPTS.md              # All AI prompts used (assignment requirement)
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/analyze` | Analyze a pasted email with Llama 3.3 |
| GET | `/emails` | List all analyzed emails |
| POST | `/chat` | Ask AI a question about a specific email |
| DELETE | `/emails/:id` | Delete a single email |
| DELETE | `/emails` | Delete all emails |

## Assignment Requirements Coverage

| Requirement | Implementation |
|-------------|---------------|
| **LLM** | Llama 3.3 70B via Cloudflare Workers AI |
| **Workflow** | Cloudflare Worker handles routing, AI orchestration, and storage |
| **User input** | Paste UI + real-time chat panel |
| **Memory** | Durable Object stores all emails persistently across sessions |

## Cloudflare Products Used

- **Workers** — API routing + AI orchestration
- **Workers AI** — Llama 3.3 70B for phishing analysis and chat
- **Durable Objects** — persistent email storage and state management
- **Pages** — frontend hosting

## Future Scope — Gmail Integration

The current version uses a copy-paste interface to keep setup simple and focus on the AI pipeline. However, the architecture is designed to extend naturally to a full Gmail integration:

- **Gmail API + OAuth** — user clicks "Connect Gmail", authenticates via Google OAuth, and grants read access. The app then fetches emails directly from their inbox without any copy-pasting.
- **Auto-analysis** — new emails arriving in Gmail get automatically pulled and analyzed by the Worker in the background.
- **Real inbox replacement** — the sidebar inbox would mirror the user's actual Gmail inbox, with phishing emails flagged before the user even opens them.
- **One-click reply** — the 3-tone suggested reply drafts could be sent directly back via the Gmail API without leaving the app.

The only additions needed would be a Google Cloud project with the Gmail API enabled, an OAuth consent screen, and a token refresh flow in the Worker. The AI analysis pipeline, Durable Object storage, and frontend UI would all remain unchanged.
