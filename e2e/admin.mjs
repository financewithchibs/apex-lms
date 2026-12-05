// Admin content pipeline against the LOCAL stack. Usage: SECRET=<local secret key> node e2e/admin.mjs
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = 'http://localhost:3000', API = 'http://127.0.0.1:54321', DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const SECRET = process.env.SECRET;
const { execFileSync } = await import('node:child_process');
const sql = (q) => execFileSync('psql', [DB, '-Atc', q]).toString().trim();
const results = []; const check = (n, c) => { results.push(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const stamp = Date.now();
async function mkUser(prefix, role) {
  const email = `${prefix}.${stamp}@example.com`;
  const r = await fetch(`${API}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: SECRET, authorization: `Bearer ${SECRET}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'Correct-Horse9', email_confirm: true, user_metadata: { full_name: `${prefix} ${stamp}` } }) });
  const u = await r.json();
  if (role) sql(`insert into public.user_roles (user_id, role) values ('${u.id}', '${role}')`);
  return { email, id: u.id };
}
const admin = await mkUser('admin', 'admin'), director = await mkUser('director', 'super_admin'), student = await mkUser('learner');
const browser = await chromium.launch();
async function login(u) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  p.on('dialog', d => d.accept());
  await p.goto(`${BASE}/login`); await p.getByLabel('Email').fill(u.email); await p.getByLabel('Password').fill('Correct-Horse9');
  await p.getByRole('button', { name: 'Log in' }).click(); await p.waitForURL(/dashboard/);
  return p;
}
const msg = async (p, text) => {
  try { await p.getByText(text).first().waitFor({ timeout: 10000 }); return true; }
  catch { console.log('--- expected:', text, '\n--- alerts:', (await p.locator('[role=alert],[role=status]').allTextContents()).join(' | ')); return false; }
};
// Submit the form that contains a given element.
const submitIn = (loc, name) => loc.getByRole('button', { name }).click();

// 1. Students cannot reach admin
const sp = await login(student);
await sp.goto(`${BASE}/admin`); await sp.waitForLoadState('networkidle');
const adminHtml = await sp.content();
check('student gets not-found at /admin with no admin menu', adminHtml.includes('could not be found') && !adminHtml.includes('Quality reviews'));

// 2. Admin builds structure
const ap = await login(admin);
await ap.goto(`${BASE}/admin/catalogue`);
await ap.getByText('+ Add qualification').click();
let f = ap.locator('details[open] form').first();
await f.getByLabel('Name').fill(`E2E Qual ${stamp}`); await f.getByLabel('URL slug').fill(`e2e-qual-${stamp}`);
await f.getByLabel('Status').selectOption('published'); await submitIn(f, 'Add qualification');
check('qualification created', await msg(ap, 'Saved.'));
await ap.reload();
const qsec = ap.locator('section', { hasText: `E2E Qual ${stamp}` });
await qsec.getByText('+ Add level').click();
f = qsec.locator('details[open] form').last();
await f.getByLabel('Name').fill('E2E Level'); await f.getByLabel('URL slug').fill('e2e-level'); await f.getByLabel('Status').selectOption('published');
await submitIn(f, 'Add level'); await msg(ap, 'Saved.'); await ap.reload();
await ap.locator('section', { hasText: `E2E Qual ${stamp}` }).getByText('+ Add subject').click();
f = ap.locator('section', { hasText: `E2E Qual ${stamp}` }).locator('details[open] form').last();
await f.getByLabel('Name').fill('E2E Subject'); await f.getByLabel('URL slug').fill('e2e-subject'); await f.getByLabel('Paper code (optional)').fill('E2E');
await f.getByLabel('Status').selectOption('published'); await submitIn(f, 'Add subject');
check('level and subject created', await msg(ap, 'Saved.'));

// 3. Course
await ap.goto(`${BASE}/admin/courses/new`);
await ap.getByLabel('Title').fill(`E2E Course ${stamp}`);
await ap.getByLabel('Subject').selectOption({ label: `E2E Qual ${stamp} › E2E Level › E2E E2E Subject` });
await ap.getByLabel('URL slug').fill(`e2e-course-${stamp}`);
await ap.getByLabel('Price (ZMW)').fill('1500');
await ap.getByLabel('Access period (days)').fill('365');
await ap.getByRole('button', { name: 'Create course' }).click();
await ap.waitForURL(/\/admin\/courses\/[0-9a-f-]{36}$/);
const courseUrl = ap.url();
check('course created and editor opened', true);

// Publishing without currency fields is refused
await ap.getByLabel('Status').first().selectOption('published');
await ap.getByRole('button', { name: 'Save course' }).click();
check('publishing course without AQM s.11.3 fields refused', await msg(ap, 'requires: syllabus version'));

// Selar product: bad URL rejected, good saved
const prod = ap.locator('section', { hasText: 'Selar product' });
await prod.getByLabel('Selar product code').fill(`E2E-${stamp}`);
await prod.getByLabel('Selar checkout link').fill('https://evil.example.com/pay');
await prod.getByRole('button', { name: 'Save Selar product' }).click();
check('non-Selar checkout URL rejected', await msg(ap, 'Must be an https:// link on selar.com'));
await prod.getByLabel('Selar checkout link').fill(`https://selar.com/e2e-${stamp}`);
await prod.getByRole('button', { name: 'Save Selar product' }).click();
check('Selar product saved', await msg(ap, 'Selar product saved'));

// Module + lesson
await ap.getByText('+ Add module').click();
f = ap.locator('details[open]', { hasText: 'Module title' }).locator('form');
await f.getByLabel('Module title').fill('E2E Module'); await f.getByLabel('Status').selectOption('published');
await f.getByRole('button', { name: 'Add module' }).click(); await msg(ap, 'Module saved.');
await ap.reload();
await ap.getByLabel('New lesson title').fill('E2E Lesson');
await ap.getByRole('button', { name: 'Add lesson' }).click();
await ap.waitForURL(/\/admin\/lessons\//);
const lessonUrl = ap.url();
check('lesson created', await ap.isVisible('text=E2E Lesson'));

// Publish blocked without review
await ap.getByRole('button', { name: 'Publish lesson' }).click();
check('publish blocked without approved review', await msg(ap, 'has no approved AQM review for this version'));

// Admin records a 95/100 review failing accuracy minimum
async function recordReview(p, scores, production) {
  await p.getByText(/\+ Record a new review/).click();
  const form = p.locator('details[open]', { hasText: 'Scores (Appendix A)' }).locator('form');
  const labels = ['Syllabus alignment and coverage','Technical accuracy and authority','Depth and completeness','Instructional effectiveness','Practical application and examples','Examination relevance','Visual and presentation quality','Narration and audio quality'];
  for (let i = 0; i < 8; i++) await form.getByLabel(`${labels[i]} score`).fill(String(scores[i]));
  if (production) await form.getByLabel('Academic and production reviews completed').check();
  return form;
}
let form = await recordReview(ap, [20, 15, 15, 15, 10, 10, 5, 5], true);
check('live evaluation shows 95 and failed minimum', await form.getByText('95 / 100').isVisible() && await form.getByText('Technical accuracy and authority: 15 is below the minimum of 16').isVisible());
await form.getByRole('button', { name: /Record review for V1.0/ }).click();
check('failing review recorded as not eligible', await msg(ap, '95/100 — not eligible'));
await ap.reload();
form = await recordReview(ap, [18, 18, 13, 13, 8, 8, 4, 4], true);
await form.getByRole('button', { name: /Record review for V1.0/ }).click();
check('passing review recorded as eligible', await msg(ap, '86/100 — eligible'));
await ap.reload();
const approveCount = await ap.getByRole('button', { name: 'Approve', exact: true }).count();
const awaiting = await ap.getByText('Awaiting the Academic Director').count();
check(`ordinary admin sees no Approve button (approve=${approveCount}, awaiting=${awaiting})`, approveCount === 0 && awaiting > 0);

// Director approves; failing review has no Approve button
const dp = await login(director);
await dp.goto(lessonUrl);
const passing = dp.locator('li', { hasText: '86/100' });
const failing = dp.locator('li', { hasText: '95/100' });
await failing.locator('summary').click().catch(() => {});
check('no Approve button on failing review', (await failing.getByRole('button', { name: 'Approve' }).count()) === 0);
if (!(await passing.getByRole('button', { name: 'Approve' }).isVisible())) await passing.locator('summary').click();
await passing.getByRole('button', { name: 'Approve' }).click();
check('director approves passing review', await msg(dp, 'Approved. The lesson can now be published.'));
await dp.reload();
await dp.getByRole('button', { name: 'Publish lesson' }).click();
check('lesson publishes after approval', await msg(dp, 'Lesson published.'));

// New version returns lesson to draft and needs new approval
await dp.reload();
await dp.getByText('Start a new version').click();
await dp.getByRole('button', { name: 'Start new version' }).click();
check('new version started (V1.1)', await msg(dp, 'New version started'));
await dp.reload();
await dp.getByRole('button', { name: 'Publish lesson' }).click();
check('V1.1 blocked until its own approval', await msg(dp, '(V1.1) has no approved AQM review'));

// Publish course with currency fields
await dp.goto(courseUrl);
await dp.getByLabel('Syllabus version').fill('2026'); await dp.getByLabel('Technical reference date').fill('2026-11-01');
await dp.getByLabel('Last academic review').fill('2026-11-20'); await dp.getByLabel('Next scheduled review').fill('2027-11-20');
await dp.getByLabel('Status').first().selectOption('published');
await dp.getByRole('button', { name: 'Save course' }).click();
check('course publishes with currency fields', await msg(dp, 'Course saved.'));
const pub = await (await fetch(`${BASE}/courses/e2e-course-${stamp}`)).text();
check('public course page live (cache invalidated)', pub.includes(`E2E Course ${stamp}`));

// Grant access + suspend
await dp.goto(`${BASE}/admin/students?q=${encodeURIComponent(student.email)}`);
await dp.getByRole('link', { name: `learner ${stamp}` }).click();
await dp.getByText('+ Grant complimentary or manual access').click();
await dp.getByLabel('Course', { exact: true }).selectOption({ label: `E2E Course ${stamp}` });
await dp.getByRole('button', { name: 'Grant access' }).click();
check('grant without reason refused', await msg(dp, 'Give a reason'));
await dp.getByLabel('Reason (required, kept in audit log)').fill('E2E scholarship');
await dp.getByRole('button', { name: 'Grant access' }).click();
check('complimentary access granted', await msg(dp, 'Access granted.'));
await dp.getByRole('button', { name: 'Suspend account' }).click();
check('account suspended', await msg(dp, 'Account suspended'));
await sp.goto(`${BASE}/account`);
await sp.waitForURL(/suspended/);
check('suspended student redirected to suspension notice', sp.url().includes('/account/suspended'));
const audit = sql(`select count(*) from public.audit_logs where entity in ('enrolments','lesson_reviews','lessons','courses') and actor_id in ('${admin.id}','${director.id}')`);
check(`audit log recorded admin actions (${audit} rows)`, Number(audit) >= 6);

await browser.close();
console.log(results.join('\n'));
