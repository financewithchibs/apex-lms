# Apex Accounting Academy LMS

Next.js 16 (App Router, Cache Components) · Supabase (Postgres + RLS, Auth, Storage) · Tailwind 4.
Video (Mux) and Selar payment verification arrive in Phase 4.

## Local development

Requires Node 22 and Docker.

```bash
npm install
npx supabase start            # local Postgres, Auth, Storage, Mailpit (http://127.0.0.1:54324)
cp .env.example .env.local    # fill from: npx supabase status -o env ; LOG_HASH_SECRET from: openssl rand -hex 32
npx supabase db reset         # applies migrations + supabase/seed.sql (local SAMPLE data only)
npm run dev
```

To make yourself an administrator locally, register, confirm via Mailpit, then:

```sql
insert into public.user_roles (user_id, role)
select id, 'super_admin' from auth.users where email = 'you@example.com';
```

## Tests

| Command | What it checks |
| --- | --- |
| `npm run test:db` | 53 pgTAP tests: RLS isolation between students, admin-only data, AQM approval and publication gate, access rules, assessment grading |
| `npm test` | Unit tests for the AQM scoring rules |
| `npm run typecheck`, `npm run lint` | Types and lint |
| `node e2e/*.mjs` | Browser checks against the local stack (see `e2e/README.md`) |

All tests run against the **local** stack only. No external service is contacted.

## Security model (summary)

- Deny-by-default Row Level Security on every table; students can read only their own records.
- Writes to payments, enrolments, progress and assessment results go through checked database functions or the server (service role), never directly from the browser.
- `has_course_access()` is the single access rule. Access is granted only by a verified payment (Phase 4) or by an admin with a recorded reason.
- A lesson can be published only after the Academic Director approves an AQM review that meets Appendix B for that exact version. Enforced in the database.
- Append-only audit log for roles, courses, lessons, reviews, enrolments, payments and settings.
- Secrets live only in environment variables; `.env*` files are git-ignored.

## Before production (owner actions)

- Publish Terms and Privacy pages in Admin → Site content (the sign-up form links to them).
- Configure Supabase Auth email templates, SMTP and the production site URL/redirects.
- Set every variable in `.env.example` in Vercel. Never expose `SUPABASE_SECRET_KEY`.
