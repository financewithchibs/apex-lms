import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = 'http://localhost:3000', MAIL = 'http://127.0.0.1:54324/api/v1';
const email = `e2e.${Date.now()}@example.com`;
const results = [];
const check = (name, cond) => { results.push(`${cond ? 'PASS' : 'FAIL'} ${name}`); };
async function latestLink(to, subjectRe) {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAIL}/search?query=${encodeURIComponent('to:' + to)}`)).json();
    const m = list.messages?.find(x => subjectRe.test(x.Subject));
    if (m) {
      const msg = await (await fetch(`${MAIL}/message/${m.ID}`)).json();
      const href = msg.HTML.match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&');
      await fetch(`${MAIL}/messages`, { method: 'DELETE', headers: {'content-type':'application/json'}, body: JSON.stringify({ IDs: [m.ID] }) });
      return href;
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('no email for ' + to);
}
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

// Validation errors
await page.goto(`${BASE}/register`);
await page.getByLabel('Full name').fill('T');
await page.getByLabel('Email').fill('not-an-email');
await page.getByLabel('Password', { exact: true }).fill('short');
await page.getByLabel('Confirm password').fill('other');
await page.getByRole('button', { name: 'Create account' }).click();
await page.waitForSelector('text=Enter a valid email address.');
check('register shows field errors', await page.isVisible('text=Use at least 10 characters.') && await page.isVisible('text=You must accept the terms'));

// Valid registration
await page.getByLabel('Full name').fill('Test Student');
await page.getByLabel('Email').fill(email);
await page.getByLabel('Password', { exact: true }).fill('Correct-Horse9');
await page.getByLabel('Confirm password').fill('Correct-Horse9');
await page.getByRole('checkbox').check();
await page.getByRole('button', { name: 'Create account' }).click();
await page.waitForSelector('text=Check your email');
check('register succeeds with confirmation notice', true);

// Login before confirming is refused
await page.goto(`${BASE}/login`);
await page.getByLabel('Email').fill(email);
await page.getByLabel('Password').fill('Correct-Horse9');
await page.getByRole('button', { name: 'Log in' }).click();
await page.waitForSelector('text=confirm your email');
check('unconfirmed login refused', true);

// Confirm via email link
const link = await latestLink(email, /confirm/i);
await page.goto(link);
await page.waitForLoadState('networkidle');
check('confirmation link lands on /dashboard (signed in)', new URL(page.url()).pathname === '/dashboard');

// Account page
await page.goto(`${BASE}/account`);
await page.waitForSelector(`text=${email}`);
check('account page shows signed-in email', true);
await page.getByLabel('Full name').fill('Test Student Renamed');
await page.getByRole('button', { name: 'Save details' }).click();
await page.waitForSelector('text=Your details have been saved.');
check('profile update saved', true);

// Sign out (mobile menu)
await page.getByText('Menu').click();
await page.getByRole('button', { name: 'Sign out' }).first().click();
await page.waitForURL(BASE + '/');
await page.goto(`${BASE}/account`);
check('signed-out user redirected to login', page.url().includes('/login?next=%2Faccount'));

// Wrong password generic message
await page.getByLabel('Email').fill(email);
await page.getByLabel('Password').fill('Wrong-Password1');
await page.getByRole('button', { name: 'Log in' }).click();
await page.waitForSelector('text=Email or password is incorrect.');
check('wrong password generic error', true);

// Open redirect blocked
await page.goto(`${BASE}/login?next=//evil.example.com`);
await page.getByLabel('Email').fill(email);
await page.getByLabel('Password').fill('Correct-Horse9');
await page.getByRole('button', { name: 'Log in' }).click();
await page.waitForURL(u => u.pathname === '/dashboard');
check('external next= ignored (open redirect blocked)', new URL(page.url()).host === 'localhost:3000');
await page.context().clearCookies();

// Password reset
await page.goto(`${BASE}/forgot-password`);
await page.getByLabel('Email').fill(email);
await page.getByRole('button', { name: 'Send reset link' }).click();
await page.waitForSelector('text=If an account exists');
const reset = await latestLink(email, /reset/i);
await page.goto(reset);
await page.waitForURL(u => u.pathname === '/account/reset-password');
await page.getByLabel('New password', { exact: true }).fill('Another-Pass77');
await page.getByLabel('Confirm new password').fill('Another-Pass77');
await page.getByRole('button', { name: 'Set new password' }).click();
await page.waitForURL(u => u.pathname === '/dashboard');
await page.context().clearCookies();
await page.goto(`${BASE}/login`);
await page.getByLabel('Email').fill(email);
await page.getByLabel('Password').fill('Another-Pass77');
await page.getByRole('button', { name: 'Log in' }).click();
await page.waitForURL(u => u.pathname === '/dashboard');
check('password reset end to end, new password works', true);

// Unknown email reset gives same message
await page.context().clearCookies();
await page.goto(`${BASE}/forgot-password`);
await page.getByLabel('Email').fill('nobody.here@example.com');
await page.getByRole('button', { name: 'Send reset link' }).click();
await page.waitForSelector('text=If an account exists');
check('reset does not reveal unknown emails', true);

await browser.close();
console.log(results.join('\n'));
