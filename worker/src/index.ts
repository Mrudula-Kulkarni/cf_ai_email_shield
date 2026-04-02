export { EmailStore } from './emailStore';

interface Env {
  AI: Ai;
  EMAIL_STORE: DurableObjectNamespace;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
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

    if (url.pathname === '/emails' && request.method === 'GET') {
      const res = await stub.fetch(new Request('http://do/emails'));
      const data = await res.json();
      return json(data);
    }

    if (url.pathname === '/emails' && request.method === 'DELETE') {
      await stub.fetch(new Request('http://do/delete-all', { method: 'DELETE' }));
      return json({ success: true });
    }

    if (url.pathname === '/analyze' && request.method === 'POST') {
      const body = await request.json() as { raw: string };
      if (!body.raw?.trim()) return json({ error: 'No email content provided' }, 400);
      const result = await analyzeEmail(env, body.raw);
      await stub.fetch(new Request('http://do/save', {
        method: 'POST',
        body: JSON.stringify(result),
      }));
      return json(result);
    }

    if (url.pathname === '/chat' && request.method === 'POST') {
      const body = await request.json() as { emailId: string; question: string; emailContent: string };
      const answer = await chatAboutEmail(env, body.emailContent, body.question);
      return json({ answer });
    }

    if (url.pathname.startsWith('/emails/') && request.method === 'DELETE') {
      const id = url.pathname.split('/')[2];
      await stub.fetch(new Request(`http://do/delete/${id}`, { method: 'DELETE' }));
      return json({ success: true });
    }

    return json({ error: 'Not found' }, 404);
  },
};

async function analyzeEmail(env: Env, raw: string) {
  const prompt = `You are a careful email security analyst. Analyze this email and classify it using STRICT rules below.

VERDICT RULES — follow exactly:
- "phishing" = ONLY if the email is actively impersonating a real trusted brand (PayPal, bank, Apple, Google, Microsoft, Amazon) AND trying to steal credentials, payment info, or personal data. Must have BOTH: impersonation + data theft attempt.
- "suspicious" = spammy, scammy, too-good-to-be-true, unsolicited offers, lottery wins, job scams, crypto schemes, prize claims — but NOT impersonating a specific real brand. Also use for unknown senders with vague or odd content.
- "safe" = legitimate known sender, expected content, professional or personal communication with no red flags.

Email content:
---
${raw.slice(0, 3000)}
---

Respond with ONLY this JSON, no markdown, no extra text:
{"sender":"extracted sender email","subject":"extracted subject line","summary":"2-3 sentence plain English summary","verdict":"safe or suspicious or phishing","confidence":85,"reasoning":"1-2 sentences explaining the verdict using the rules above","threats":[{"ok":true,"text":"specific check result"},{"ok":false,"text":"specific check result"},{"ok":true,"text":"specific check result"},{"ok":false,"text":"specific check result"}],"suggestedReplies":{"formal":"formal reply if safe, else null","friendly":"friendly reply if safe, else null","brief":"one-line reply if safe, else null"}}`;

  const aiResponse = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast' as any, {
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 1000,
  }) as any;

  let rawText: string;
  if (typeof aiResponse?.response === 'string') {
    rawText = aiResponse.response;
  } else if (typeof aiResponse?.response === 'object' && aiResponse?.response !== null) {
    rawText = JSON.stringify(aiResponse.response);
  } else {
    rawText = JSON.stringify(aiResponse);
  }

  let parsed: any;
  try {
    let text = rawText.trim();
    text = text.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
    const match = text.match(/\{[\s\S]*\}/);
    if (match) text = match[0];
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
      suggestedReplies: null,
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
  const aiResponse = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast' as any, {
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
  }) as any;

  if (typeof aiResponse?.response === 'string') {
    return aiResponse.response;
  } else if (typeof aiResponse?.response === 'object') {
    return JSON.stringify(aiResponse.response);
  }
  return String(aiResponse);
}
