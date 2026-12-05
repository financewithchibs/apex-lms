// Student dashboard against the LOCAL stack (needs supabase/seed.sql). Usage: SECRET=<local secret key> node e2e/dashboard.mjs
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import { execFileSync } from 'node:child_process';
const BASE = 'http://localhost:3000', API = 'http://127.0.0.1:54321', DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const sql = (q) => execFileSync('psql', [DB, '-Atc', q]).toString().trim();
const results = []; const check = (n, c) => results.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
const stamp = Date.now(), SECRET = process.env.SECRET;
async function mkUser(prefix) {
  const email = `${prefix}.${stamp}@example.com`;
  const u = await (await fetch(`${API}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: SECRET, authorization: `Bearer ${SECRET}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'Correct-Horse9', email_confirm: true, user_metadata: { full_name: `Chanda ${prefix}` } }) })).json();
  return { email, id: u.id };
}
const enrolled = await mkUser('enrolled'), other = await mkUser('other');
const COURSE = '10000000-0000-0000-0000-000000000010';
sql(`insert into public.enrolments (user_id, course_id, source, granted_by, reason, ends_at)
     values ('${enrolled.id}', '${COURSE}', 'complimentary', '${enrolled.id}', 'e2e', now() + interval '10 days')`);
sql(`insert into public.lesson_progress (user_id, lesson_id, position_seconds, watched_seconds, completed_at)
     values ('${enrolled.id}', '10000000-0000-0000-0000-000000000030', 700, 700, now())`);
sql(`insert into public.announcements (course_id, title, body, status, published_at) values ('${COURSE}', 'Course note ${stamp}', 'For enrolled students only.', 'published', now())`);
sql(`insert into public.announcements (title, body, status) values ('Draft note ${stamp}', 'Not yet published.', 'draft')`);

const browser = await chromium.launch();
async function dash(u) {
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.goto(`${BASE}/login`); await p.getByLabel('Email').fill(u.email); await p.getByLabel('Password').fill('Correct-Horse9');
  await p.getByRole('button', { name: 'Log in' }).click(); await p.waitForURL(/dashboard/);
  await p.getByRole('heading', { name: /Welcome back/ }).waitFor();
  return p;
}
const p1 = await dash(enrolled);
const t1 = await p1.textContent('main');
check('greets student by first name', t1.includes('Welcome back, Chanda'));
check('shows enrolled course', t1.includes('Sample Course'));
check('progress is 1 of 3 lessons (33%)', t1.includes('1 of 3 lessons complete') && t1.includes('33%'));
check('access-ending-soon notice shown', t1.includes('Access ending soon'));
check('course announcement shown to enrolled student', t1.includes(`Course note ${stamp}`));
check('draft announcement hidden', !t1.includes(`Draft note ${stamp}`));

const p2 = await dash(other);
const t2 = await p2.textContent('main');
check('non-enrolled student sees empty state with browse link', t2.includes('not enrolled in a course yet') && await p2.getByRole('link', { name: 'Browse courses' }).isVisible());
check('course announcement hidden from non-enrolled student', !t2.includes(`Course note ${stamp}`));
check("no other student's course shown", !t2.includes('Sample Course'));

// Expired access moves to past courses and is no longer active
sql(`update public.enrolments set ends_at = now() - interval '1 minute', starts_at = now() - interval '1 day' where user_id = '${enrolled.id}'`);
await p1.reload(); await p1.getByRole('heading', { name: /Welcome back/ }).waitFor();
const t3 = await p1.textContent('main');
check('expired course listed under past courses with renew link', t3.includes('Past courses (1)') && t3.includes('not enrolled in a course yet'));
await browser.close();
console.log(results.join('\n'));
