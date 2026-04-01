export { EmailStore } from './emailStore';

interface Env {
  AI: Ai;
  EMAIL_STORE: DurableObjectNamespace;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS });
    }

    const url = new URL(request.url);
    const stub = env.EMAIL_STORE.get(env.EMAIL_STORE.idFromName('global'));

    // GET /emails - list all analyzed emails
    if (url.pathname === '/emails' && request.method === 'GET') {
      const res = await stub.fetch(new Request('http://do/emails'));
      const data = await res.json();
      return json(data);
    }

    // POST /analyze - analyze a pasted email
    if (url.pathname === '/analyze' && request.method === 'POST') {
      const body = await request.json() as { raw: string };
      if (!body.raw?.trim()) return json({ error: 'No email content provided' }, 400);

      const result = await analyzeEmail(env, body.raw);

      // Save to Durable Object
      await stub.fetch(new Request('http://do/save', {
        method: 'POST',
        body: JSON.stringify(result),
      }));

      return json(result);
    }

    // POST /chat - ask AI about a specific email
    if (url.pathname === '/chat' && request.method === 'POST') {
      const body = await request.json() as { emailId: string; question: string; emailContent: string };
      const answer = await chatAboutEmail(env, body.emailContent, body.question);
      return json({ answer });
    }

    // DELETE /emails/:id
    if (url.pathname.startsWith('/emails/') && request.method === 'DELETE') {
      const id = url.pathname.split('/')[2];
      await stub.fetch(new Request(`http://do/delete/${id}`, { method: 'DELETE' }));
      return json({ success: true });
    }

    return json({ error: 'Not found' }, 404);
  },
};

async function analyzeEmail(env: Env, raw: string) {
  const prompt = `You are an expert email security analyst. Analyze this email and respond ONLY with valid JSON, no markdown, no explanation.

Email content:
---
${raw.slice(0, 3000)}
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
4. Request for credentials, payment, or personal info`;

  const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast' as any, {
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 800,
  }) as { response: string };

  let parsed: any;
  try {
    const text = response.response.replace(/```json|```/g, '').trim();
    parsed = JSON.parse(text);
  } catch {
    parsed = {
      sender: 'Unknown',
      subject: 'Unknown',
      summary: 'Could not parse email.',
      verdict: 'suspicious',
      confidence: 50,
      reasoning: 'Analysis failed.',
      threats: [{ ok: false, text: 'Could not complete analysis' }],
      suggestedReply: null,
    };
  }

  return {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    raw: raw.slice(0, 500),
    ...parsed,
  };
}

async function chatAboutEmail(env: Env, emailContent: string, question: string) {
  const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast' as any, {
    messages: [
      {
        role: 'system',
        content: 'You are an AI email security assistant. Answer questions about emails concisely and helpfully. Keep answers under 3 sentences.',
      },
      {
        role: 'user',
        content: `Email:\n${emailContent.slice(0, 2000)}\n\nQuestion: ${question}`,
      },
    ],
    max_tokens: 300,
  }) as { response: string };

  return response.response;
}
