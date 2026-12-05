import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = 'http://localhost:3000', MAIL = 'http://127.0.0.1:54324/api/v1', API = 'http://127.0.0.1:54321';
const results = []; const check = (n, c) => results.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
const SECRET = process.env.SECRET;
// Create a confirmed student through the Auth admin API (local stack only)
const email = `buyer.${Date.now()}@example.com`, password = 'Correct-Horse9';
const r = await fetch(`${API}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: SECRET, authorization: `Bearer ${SECRET}`, 'content-type': 'application/json' },
  body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: 'Buyer Test' } }) });
const user = await r.json();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
let selarUrl = null;
await page.route('https://selar.com/**', route => { selarUrl = route.request().url(); route.fulfill({ status: 200, body: 'stubbed selar' }); });

await page.goto(`${BASE}/courses`);
check('catalogue lists published course', await page.isVisible('text=Sample Course'));
check('catalogue hides draft course', !(await page.isVisible('text=Sample Draft Course')));
check('price formatted in ZMW', (await page.textContent('main')).includes('1,200.00'));
check('footer shows published legal pages only', await page.isVisible('footer >> text=Terms (sample)') && !(await page.isVisible('footer >> text=Refunds')));

await page.getByRole('link', { name: /Sample Course/ }).click();
await page.waitForURL(/\/courses\/sample-course/);
await page.waitForSelector('text=Log in to buy');
const main = await page.textContent('main');
check('detail shows published lessons', main.includes('Sample Lesson 1') && main.includes('Sample Lesson 3'));
check('detail hides draft lesson', !main.includes('Sample Draft Lesson'));
check('signed-out visitor offered login to buy', true);
for (const [u, leak] of [['/courses/sample-draft-course', 'must not appear'], ['/legal/refunds', 'Refund']]) {
  await page.goto(BASE + u); const html = await page.content();
  check(`${u} shows not-found, noindex, no content leak`, html.includes('could not be found') && html.includes('noindex') && !html.includes(leak));
}

await page.goto(`${BASE}/courses/sample-course`);
await page.getByRole('link', { name: 'Log in to buy' }).click();
await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill(password);
await page.getByRole('button', { name: 'Log in' }).click();
await page.waitForURL(/\/courses\/sample-course/);
await page.waitForSelector('text=Buy on Selar');
check('after login returns to course with Buy button and email notice', await page.isVisible(`text=${email}`));
await page.getByRole('button', { name: 'Buy on Selar' }).click();
for (let i = 0; i < 20 && !selarUrl; i++) await page.waitForTimeout(250);
check('Buy redirects to the Selar checkout URL', selarUrl === 'https://selar.com/sample-local-only');
await browser.close();
console.log(results.join('\n'));
console.log('USER', user.id);
