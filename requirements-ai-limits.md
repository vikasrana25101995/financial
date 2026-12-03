# AI usage limits per plan

## Why

Every snapshot, voice note (Brave/Firefox), message read and AI insight is a paid OpenAI call.
Without limits one heavy user can cost more than they pay, and free users cost money with no revenue.
Limits keep the worst-case OpenAI cost of every plan well under its price.

## Plans

`profiles.plan` decides the limits. `Pro` and `Premium` are paid; anything else (`Basic`, `Starter`) is free.

| Monthly limit | Starter (free) | Pro ₹149 | Premium ₹299 |
|---|---|---|---|
| Snapshots (bill / receipt / UPI screenshot) | 10 | 60 | 200 |
| Voice notes transcribed on the server (Brave, Firefox) | 30 | 150 | 400 |
| Message reads with AI (typed text, SMS, voice text from Chrome/Safari/Edge) | 100 | 2,000 | 2,000 |
| AI insights (6-week plan insights, "Can I afford this?" explanation) | 0 | 100 | 300 |

- Limits reset on the 1st of every month (UTC).
- Voice in Chrome, Safari and Edge is turned into text by the browser for free; only reading that text counts, as a message read.

## Worst-case OpenAI cost per user per month (all limits used)

Unit costs, at $1 = ₹88: snapshot ~₹0.36, server voice note ~₹0.15 (+₹0.02 to read it), message read ~₹0.02, AI insight ~₹0.05.

| Plan | Max cost | Price |
|---|---|---|
| Starter | ~₹11 | ₹0 |
| Pro | ~₹92 | ₹149 |
| Premium | ~₹195 | ₹299 |

Typical paid users use far less: roughly ₹18 (Pro) and ₹36 (Premium) a month.
100 users (70 free, 20 Pro, 10 Premium) ≈ ₹1,500 OpenAI cost at most (free users capped at ~₹11 each) vs ≈ ₹5,970 revenue a month.

## What happens at the limit

| Feature | Over the limit |
|---|---|
| Snapshot | Blocked with a message naming the limit and the plan to upgrade to |
| Server voice note | Blocked with the same kind of message |
| Message read | Still works, using the built-in reader (no AI, no cost) |
| AI insights | Still works, using the built-in rule-based text (no AI, no cost) |

## Rules

- Only signed-in users can use AI. Signed-out requests to `/api/parse-transaction` get the built-in reader;
  `/api/transcribe` and image parsing return 401. `/api/ai-plan` now requires sign-in (it had no check before,
  so anyone could spend OpenAI credits through it).
- The bank SMS webhook (valid `SMS_WEBHOOK_SECRET`) keeps using AI without a limit: it is the owner's own server.
- A use is counted before the OpenAI call, so a failed call still counts. The check-and-count is one atomic
  database statement, so parallel requests can't go over the limit.
- If the usage table is missing (SQL not run yet), AI is treated as over the limit: snapshots and server voice
  are blocked and the server logs why. Text and insights fall back to the built-in versions.

## Setup

Run `supabase/postgres-schema.sql` again in the Supabase SQL Editor (it is safe to re-run).
It adds the `ai_usage` table and the `use_ai_quota` function.

## Where it lives

- Limit numbers: `AI_LIMITS` in `src/components/Profile/CORE/constants.ts`. The pricing cards (landing page and Profile) show lines built from it, so changing a number there updates the cards too.
- The check: `src/lib/ai-limits.ts`
- Counting: `public.ai_usage` table + `public.use_ai_quota()` in `supabase/postgres-schema.sql`
- Checks: `src/app/api/parse-transaction/route.ts`, `src/app/api/transcribe/route.ts`, `src/app/api/ai-plan/route.ts`

## Later (not built)

- Show "7 of 10 snapshots left" in the app.
- Switch voice to `gpt-4o-mini-transcribe` (about half the price of `whisper-1`, which is being deprecated).
- Try `detail: "low"` for snapshots (~₹0.05 instead of ~₹0.36) after testing it on real bills.
