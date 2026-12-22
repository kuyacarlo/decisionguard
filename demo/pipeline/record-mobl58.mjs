import { chromium } from '/home/kaoru/projects/codegeist-2026/demo/browser/node_modules/playwright-core/index.mjs';
import { join } from 'node:path';
import { existsSync, readdirSync, mkdirSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';

const BASE = 'https://one-atlas-wywx.atlassian.net';
const STATE = '/home/kaoru/projects/codegeist-2026/demo/browser/.auth/jira-user.json';
const ROOT = '/home/kaoru/projects/codegeist-2026/projects/decisionguard';
const TMP = join(ROOT, 'demo/pipeline/_tmp');
mkdirSync(TMP, { recursive: true });
const pw = join(homedir(), '.cache', 'ms-playwright');
const revs = readdirSync(pw).filter(d => d.startsWith('chromium-')).sort().reverse();
const exe = join(pw, revs[0], 'chrome-linux64', 'chrome');

const browser = await chromium.launch({ executablePath: exe, headless: true });
const ctx = await browser.newContext({
  storageState: existsSync(STATE) ? STATE : undefined,
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } },
});
const page = await ctx.newPage();
await page.addInitScript(() => {
  if (window === window.top) {
    const apply = () => { if (document.documentElement) document.documentElement.style.zoom = '1.35'; };
    if (document.documentElement) apply();
    document.addEventListener('DOMContentLoaded', apply);
  }
});

const t0 = Date.now();
const now = () => Number(((Date.now() - t0) / 1000).toFixed(2));
await page.goto(`${BASE}/browse/MOBL-58`, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.locator('h1').first().waitFor({ state: 'visible', timeout: 30000 });
await page.waitForTimeout(1500);
await page.mouse.move(960, 540);
const collapse = page.getByRole('button', { name: /Collapse sidebar/i }).first();
if (await collapse.isVisible().catch(() => false)) {
  await collapse.click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(600);
}
// Open Decision Ledger if not visible
if (!await page.getByText('Decision Ledger', { exact: true }).first().isVisible().catch(() => false)) {
  const trigger = page.locator('[data-testid="issue-view-foundation.quick-add.quick-add-items-compact.apps-button-dropdown--trigger"]').first();
  if (await trigger.isVisible().catch(() => false)) {
    await trigger.click({ timeout: 5000 });
    await page.waitForTimeout(600);
    const opt = page.getByRole('menuitem', { name: /Decision Ledger/i }).first();
    if (await opt.isVisible().catch(() => false)) await opt.click({ timeout: 5000 });
    else await page.getByText('Decision Ledger', { exact: true }).first().click({ timeout: 5000 }).catch(() => {});
  }
}
// Wait for Supports + via Teamwork Graph inside Decision Ledger iframe
let found = false;
for (let i = 0; i < 60; i++) {
  for (const f of page.frames()) {
    try {
      const txt = await f.evaluate(() => document.body?.innerText || '');
      if (txt.includes('1 standing decision checked') && txt.includes('Supports') && txt.includes('via Teamwork Graph')) {
        found = true;
        break;
      }
    } catch {}
  }
  if (found) break;
  await page.waitForTimeout(500);
}
console.log('MOBL-58 Decision Ledger ready:', found, 'at', now());

// Scroll Decision Ledger heading directly to top padding so Precedent & Stall Card is completely above the viewport!
await page.evaluate(() => {
  const all = Array.from(document.querySelectorAll('h2, h3, h4, span, div'));
  const el = all.find(e => e.children.length === 0 && (e.textContent || '').trim() === 'Decision Ledger');
  if (el) {
    el.scrollIntoView({ behavior: 'instant', block: 'start' });
    // Nudge down by ~70px so breadcrumb/top bar doesn't overlap header
    let sc = el.parentElement;
    while (sc && sc !== document.body) {
      const st = getComputedStyle(sc);
      if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && sc.scrollHeight > sc.clientHeight + 20) {
        sc.scrollTop = Math.max(0, sc.scrollTop - 80);
        break;
      }
      sc = sc.parentElement;
    }
  }
});
await page.waitForTimeout(1000);
const cleanStart = now();
await page.waitForTimeout(4500);
const cleanEnd = now();
console.log('MOBL-58 clean range:', cleanStart, '..', cleanEnd);
const vid = page.video();
await ctx.close();
await browser.close();
const target = join(TMP, 'part2-mobl58-clean.webm');
renameSync(await vid.path(), target);
console.log('SAVED:', target);
