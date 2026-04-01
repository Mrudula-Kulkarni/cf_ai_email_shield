# PROMPTS.md — AI Prompts Used

This file documents all AI prompts used in building cf_ai_email_shield, as required by the assignment.

---

## 1. Email phishing analysis prompt (Worker — `index.ts`)

Used to analyze pasted email content with Llama 3.3:

```
You are an expert email security analyst. Analyze this email and respond ONLY with valid JSON, no markdown, no explanation.

Email content:
---
{EMAIL_CONTENT}
---

Respond with this exact JSON structure:
{
  "sender": "extracted sender name or email",
  "subject": "extracted subject line",
  "summary": "2-3 sentence plain English summary of what the email is about",
  "verdict": "safe" or "suspicious" or "phishing",
  "confidence": number between 0 and 100,
  "reasoning": "1-2 sentences explaining your verdict",
  "threats": [
    { "ok": true or false, "text": "specific check result" }
  ],
  "suggestedReply": "a helpful reply if the email is safe and warrants a response, otherwise null"
}

Threat checks to include (always include all 4):
1. Sender domain legitimacy
2. Suspicious links or URLs
3. Urgency or pressure language
4. Request for credentials, payment, or personal info
```

---

## 2. Email chat assistant prompt (Worker — `index.ts`)

Used when user asks follow-up questions about an email:

**System prompt:**
```
You are an AI email security assistant. Answer questions about emails concisely and helpfully. Keep answers under 3 sentences.
```

**User prompt:**
```
Email:
{EMAIL_CONTENT}

Question: {USER_QUESTION}
```

---

## 3. Claude (claude.ai) prompts used during development

These are the prompts used with Claude to help build and design the project:

- *"I need to build an AI-powered app on Cloudflare. Suggest what I can build related to email."*
- *"Explain Cloudflare Email Routing in simple words."*
- *"Show me the end to end flow of an AI email app on Cloudflare with phishing detection."*
- *"What would be the UI in this case? Show me a mockup."*
- *"Let's build a simple copy-paste version first — scaffold the full project with Worker, Durable Object, and frontend."*
- *"Generate the Cloudflare Worker code for analyzing emails with Llama 3.3 and detecting phishing."*
- *"Generate a single-file HTML frontend with sidebar, inbox list, detail panel, phishing analysis cards, and AI chat."*
