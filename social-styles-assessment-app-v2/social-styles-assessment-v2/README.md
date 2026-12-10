# Social Styles Assessment

Next.js 14 (App Router) · TypeScript · Tailwind · Supabase Auth + Postgres · Recharts. Bilingual UI (Arabic RTL / English).

## 1. Supabase setup
1. **SQL Editor** → run `supabase/schema.sql` (tables, RLS, functions, and the 30 seeded question pairs).
2. **Authentication → URL Configuration**: set *Site URL* to your Vercel URL and add the *Redirect URLs*:
   `https://YOUR-APP.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`.
3. **Authentication → Providers → Email**: keep *Confirm email* ON for production (recommended), or OFF while testing.

## 2. Environment variables (Vercel and `.env.local`)
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The service-role key is not used and must NOT be added.

## 3. Run locally
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # scoring unit tests (Node 22+)
```

## Rules enforced in the database
| Rule | Mechanism |
|---|---|
| One attempt per account | `attempts.user_id UNIQUE`; `start_attempt()` is idempotent and never resets the clock |
| No client-side bypass | browsers have SELECT-only on own rows (RLS); every write is a `SECURITY DEFINER` function |
| Timer | `attempts.deadline_at` set by the server and checked in every function |
| Extensions | `extend_attempt(2|4|5)` only after expiry |
| Submit twice / two tabs | `submit_assessment()` row-locks and is idempotent |
| Scoring | computed in SQL from saved answers |

## Scoring
Each chosen statement = +1 for its letter. Quadrants: Analytical = A+C, Driving = T+C, Amiable = A+E, Expressive = T+E.
Pie = each quadrant's share of the four sums (always 60 points). Dominant style = larger of T/A combined with larger of C/E (never tied).

The owner dashboard is a separate app (social-styles-admin) deployed on its own link; it shares this Supabase project.
