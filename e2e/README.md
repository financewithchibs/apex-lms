# Browser checks (local stack only)

These scripts drive the real app in Chromium against the **local** Supabase
stack (emails are read from local Mailpit; nothing external is contacted;
the Selar checkout page is stubbed in the browser).

```bash
npx supabase db reset          # loads supabase/seed.sql sample data
npm run build && npx next start -p 3000
node e2e/auth.mjs
SECRET=<local SUPABASE_SECRET_KEY from .env.local> node e2e/catalogue.mjs
```
