# PROMPTS.md — AI Prompts Used

This file documents all AI prompts used in building cf_ai_email_shield, as required by the assignment.

---

## 1. Email phishing analysis prompt (Worker — `index.ts`)

Used to analyze pasted email content with Llama 3.3. Includes strict verdict rules to avoid over-classification:

```
You are a careful email security analyst. Analyze this email and classify it using STRICT rules below.

VERDICT RULES — follow exactly:
- "phishing" = ONLY if the email is actively impersonating a real trusted brand (PayPal, bank, Apple, Google, Microsoft, Amazon) AND trying to steal credentials, payment info, or personal data. Must have BOTH: impersonation + data theft attempt.
- "suspicious" = spammy, scammy, too-good-to-be-true, unsolicited offers, lottery wins, job scams, crypto schemes, prize claims — but NOT impersonating a specific real brand. Also use for unknown senders with vague or odd content.
- "safe" = legitimate known sender, expected content, professional or personal communication with no red flags.

Email content:
---
{EMAIL_CONTENT}
---

Respond with ONLY this JSON, no markdown, no extra text:
{
  "sender": "extracted sender email",
  "subject": "extracted subject line",
  "summary": "2-3 sentence plain English summary",
  "verdict": "safe or suspicious or phishing",
  "confidence": 85,
  "reasoning": "1-2 sentences explaining the verdict using the rules above",
  "threats": [
    { "ok": true, "text": "specific check result" },
    { "ok": false, "text": "specific check result" },
    { "ok": true, "text": "specific check result" },
    { "ok": false, "text": "specific check result" }
  ],
  "suggestedReplies": {
    "formal": "formal reply if safe, else null",
    "friendly": "friendly reply if safe, else null",
    "brief": "one-line reply if safe, else null"
  }
}
```

**Why this prompt:** Earlier versions used a simpler verdict definition which caused the model to over-classify scam/spam emails as "phishing". Adding explicit rules for each verdict level (with examples of what counts and what doesn't) significantly improved accuracy — scam emails now correctly score as "suspicious" rather than "phishing".

**Three-tone suggested replies:** Safe emails return three reply drafts (formal, friendly, brief) so the user can pick the tone that fits their context without rewriting from scratch.

---

## 2. Email chat assistant prompt (Worker — `index.ts`)

Used when the user asks follow-up questions about a specific email in the chat panel:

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

## 3. AI response parsing fix

The Cloudflare AI binding returns a nested response object, not a plain string. The raw shape is:

```json
{
  "response": { ...parsed JSON object... },
  "tool_calls": [],
  "usage": { "prompt_tokens": 50, "completion_tokens": 10, "total_tokens": 60 }
}
```

So `aiResponse.response` is already a parsed object, not a string. The fix was to detect the type and stringify accordingly:

```typescript
let rawText: string;
if (typeof aiResponse?.response === 'string') {
  rawText = aiResponse.response;
} else if (typeof aiResponse?.response === 'object' && aiResponse?.response !== null) {
  rawText = JSON.stringify(aiResponse.response);
} else {
  rawText = JSON.stringify(aiResponse);
}
```

Then extract the JSON object using a regex match before parsing:

```typescript
const match = text.match(/\{[\s\S]*\}/);
if (match) text = match[0];
parsed = JSON.parse(text);
```

---

## 4. Claude (claude.ai) prompts used during development

These are the prompts used with Claude to help build and iterate on the project:

- *"I need to build an AI-powered app on Cloudflare. Suggest what I can build related to email."*
- *"Explain Cloudflare Email Routing in simple words."*
- *"Show me the end to end flow of an AI email app on Cloudflare with phishing detection."*
- *"What would be the UI in this case? Show me a mockup."*
- *"Let's build a simple copy-paste version first — scaffold the full project with Worker, Durable Object, and frontend."*
- *"Generate the Cloudflare Worker code for analyzing emails with Llama 3.3 and detecting phishing."*
- *"Generate a single-file HTML frontend with sidebar, inbox list, detail panel, phishing analysis cards, and AI chat."*
- *"The AI is returning a nested object not a string — fix the response parsing in index.ts."*
- *"The model is marking all scam emails as phishing — update the prompt with stricter verdict rules."*
- *"Add a Safe filter to the sidebar, per-email delete button, and delete all button that respects the current filter."*
- *"For safe emails show 3 reply tone options: Formal, Friendly, Brief with a copy button."*
- *"Add a delete-all endpoint to emailStore.ts and wire it up in index.ts."*
