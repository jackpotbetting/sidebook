# Sidebook

A tracker for starting six online side hustles: Prolific studies, AI training work, website and app testing, reselling on Vinted and eBay, matched betting, and digital products on Etsy.

- **Today**: earnings this month and all time, time logged, £/hour, and a row per stream with plan progress, earnings and the next step. Claude's weekly check-in sits underneath.
- **Plans**: a getting-started checklist for each stream, with a status, tips and links, plus an **Ask Claude** box for that stream (questions, listing drafts, product ideas).
- **Log**: sessions with date, stream, minutes, £ and a note, totals by stream, and Copy as CSV.
- **Study radar**: tap a button when a study or test turns up. A day-by-hour grid shows when they usually appear. The sites don't offer a public feed, so the alerts come from their own notifications.

## How it runs

- A Cloudflare Worker (`wrangler.jsonc`). `worker/index.js` serves the static files and handles `/api/coach`, which calls the Anthropic API (Claude). Every push to GitHub redeploys the site.
- `/api/coach` only answers signed-in users: it checks the Supabase login token first.
- Cloudflare → Workers & Pages → sidebook → Settings → **Variables and secrets** (the runtime section at the top, not the one under Builds): add a **Secret** called `ANTHROPIC_API_KEY`. Optional: a text variable `COACH_MODEL` to change the model (default `claude-sonnet-5-5`).

## Sign-in and data

- Same Supabase project and login as the casebook, Daybook and Handstand Quest.
- Data lives in the `sidebook_state` table (one row per user), locked to your account with row-level security. `supabase/setup.sql` creates it. Run it once in the Supabase SQL Editor.
- The Supabase URL and publishable key in `index.html` are safe to publish; on their own they can't read your data.
- Opened as a local file, inside the Claude preview, or with `#local` on the end of the address, it runs in preview mode and saves to that browser only. Claude features need the live site.
