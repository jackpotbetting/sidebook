// Sidebook Worker: serves the static site, plus /api/coach (Claude).
// Needs a secret called ANTHROPIC_API_KEY in Cloudflare: Workers & Pages -> sidebook -> Settings -> Variables and secrets.
// Only signed-in users can call it: the Supabase login token is checked first, so nobody else can spend your API credit.
const SUPABASE_URL = 'https://yadbmmgdbpaqsdjovuut.supabase.co';
const SUPABASE_KEY = 'sb_publishable_QaLs-KOXxSUeL6AmnCB47g_5VlXPtjV';
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

const BASE = `You are a practical side-income coach inside Sidebook, a tracker used by a beginner in the UK who is trying six online side hustles: Prolific studies, AI training work (DataAnnotation, Outlier), website and app testing (UserTesting, Userlytics), reselling on Vinted and eBay, matched betting, and digital products on Etsy. They work on these sporadically, around other commitments.

Rules:
- UK English, pounds (£), plain and direct, encouraging but honest. No hype, no income promises.
- Use only the numbers in their tracker data. Never invent earnings, rates or platform policies. If you are unsure about a platform rule, say to check that platform's help pages.
- Matched betting: only ever describe it as the risk-free matched method, remind them to double-check stakes, and if their data shows losses or they mention chasing losses, advise pausing and point to BeGambleAware.
- Format: short paragraphs and lines starting with "- " for lists. You may use **bold** for a few words. No headings with #, no tables.`;

const REVIEW = `${BASE}

Task: write their weekly check-in from the tracker data. Structure:
**Where you are** then 1-2 sentences with their real figures (this month, best £/hour stream).
**Focus this week** then exactly 3 lines starting "- ", each a concrete action tied to a specific next step in their plans or a pattern in their data (for example, the hours when studies usually appear).
**Watch out** then one line.
Under 170 words. If they have logged nothing yet, focus on getting the quickest streams (Prolific, testing, reselling) to their first £.`;

const ASK = (stream) => `${BASE}

Task: answer their question about the "${stream}" stream. Be specific and practical, under 230 words. If they ask you to write something (a listing, a description, a reply to a buyer, a product idea), write it ready to paste. Use their tracker data only where it helps.`;

async function coach(request, env) {
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'setup', message: "Claude isn't connected yet: add the ANTHROPIC_API_KEY secret in Cloudflare." }, 500);
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'auth', message: 'Sign in first.' }, 401);
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` } });
  if (!who.ok) return json({ error: 'auth', message: 'Your sign-in has expired. Reload and try again.' }, 401);

  let body; try { body = await request.json(); } catch { return json({ error: 'input', message: 'Bad request.' }, 400); }
  const context = String(body?.context || '').slice(0, 12000);
  const mode = body?.mode === 'ask' ? 'ask' : 'review';
  const question = String(body?.question || '').slice(0, 1500).trim();
  const stream = String(body?.stream || '').slice(0, 60);
  if (mode === 'ask' && question.length < 3) return json({ error: 'input', message: 'Type a question first.' }, 400);

  const content = mode === 'ask'
    ? `My tracker data:\n${context}\n\nMy question about ${stream}:\n${question}`
    : `My tracker data:\n${context}\n\nWrite my weekly check-in.`;
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.COACH_MODEL || 'claude-sonnet-5-5', max_tokens: 900, system: mode === 'ask' ? ASK(stream) : REVIEW, messages: [{ role: 'user', content }] }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return json({ error: 'ai', message: d?.error?.message || `Claude returned ${r.status}.` }, 502);
  const text = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim();
  return json({ text });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/coach') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      try { return await coach(request, env); }
      catch (e) { return json({ error: 'server', message: 'Server error: ' + (e && e.message) }, 500); }
    }
    return env.ASSETS.fetch(request);
  },
};
