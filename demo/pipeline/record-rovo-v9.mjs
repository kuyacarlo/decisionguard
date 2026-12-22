// Records a clean Rovo-answer segment for DecisionGuard v9.
// 1920x1080, zoom 1.35, collapsed sidebar — matches part1-v8-zoom style.
import { chromium } from '/home/kaoru/projects/codegeist-2026/demo/browser/node_modules/playwright-core/index.mjs';
import { existsSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const BASE = 'https://one-atlas-wywx.atlassian.net';
const STATE = '/home/kaoru/projects/codegeist-2026/demo/browser/.auth/jira-user.json';
const TMP = '/home/kaoru/projects/codegeist-2026/projects/decisionguard/demo/pipeline/_tmp';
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
await page.addInitScript((z) => {
  if (window === window.top) {
    const apply = () => { if (document.documentElement) document.documentElement.style.zoom = z; };
    if (document.documentElement) apply();
    document.addEventListener('DOMContentLoaded', apply);
  }
}, '1.35');
const t0 = Date.now();
const now = () => Number(((Date.now() - t0) / 1000).toFixed(2));
const marks = {};

await page.goto(`${BASE}/browse/MOBL-59`, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.locator('h1').first().waitFor({ state: 'visible', timeout: 30000 });
await page.waitForTimeout(1500);
await page.mouse.move(960, 540);
await page.getByRole('button', { name: /Collapse sidebar/i }).first().click({ timeout: 3000 }).catch(() => {});
await page.waitForTimeout(1200);

// ensure Decision Ledger panel open
for (let i = 0; i < 20; i++) {
  if (await page.getByText('Decision Ledger', { exact: true }).first().isVisible().catch(() => false)) break;
  await page.waitForTimeout(700);
}
const trigger = page.locator('[data-testid="issue-view-foundation.quick-add.quick-add-items-compact.apps-button-dropdown--trigger"]').first();
if (!(await page.getByText('Decision Ledger', { exact: true }).first().isVisible().catch(() => false)) && await trigger.isVisible().catch(() => false)) {
  await trigger.click({ timeout: 5000 });
  await page.waitForTimeout(700);
  const item = page.getByRole('menuitem', { name: /Decision Ledger/i }).first();
  if (await item.isVisible().catch(() => false)) { await item.click({ timeout: 5000 }); await page.waitForTimeout(1500); }
}
marks.panelReady = now();

const btn = page.getByRole('button', { name: /Ask the agent/i }).first();
await btn.waitFor({ state: 'visible', timeout: 25000 });
marks.askClick = now();
await btn.click({ timeout: 5000 });

// wait for Response complete + ADR-001, no Stop button
let done = false;
while (Date.now() - t0 < 150000) {
  const st = await page.evaluate(() => {
    const t = document.body?.innerText || '';
    return { complete: t.includes('Response complete'), adr: t.includes('ADR-001'), stop: !!document.querySelector('button[aria-label*="Stop" i]') };
  }).catch(() => ({}));
  if (st.complete && st.adr && !st.stop) { done = true; break; }
  await page.waitForTimeout(2000);
}
marks.answerDone = now();
marks.done = done;
await page.waitForTimeout(1000);
marks.holdStart = now();
await page.waitForTimeout(6500);
marks.holdEnd = now();

const vid = page.video();
await ctx.close();
const target = join(TMP, 'rovo-answer-v9.webm');
renameSync(await vid.path(), target);
writeFileSync(join(TMP, 'rovo-answer-v9-beats.json'), JSON.stringify({ marks }, null, 2));
console.log('DONE', JSON.stringify({ marks, target }));
await browser.close();
