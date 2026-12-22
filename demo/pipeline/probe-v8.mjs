import { chromium } from '/home/kaoru/projects/codegeist-2026/demo/browser/node_modules/playwright-core/index.mjs';
import { join } from 'node:path';
import { existsSync, readdirSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';

const state = '/home/kaoru/projects/codegeist-2026/demo/browser/.auth/jira-user.json';
const scratch = '/home/kaoru/projects/codegeist-2026/projects/decisionguard/demo/pipeline/_tmp';
mkdirSync(scratch, { recursive: true });

const pw = join(homedir(), '.cache', 'ms-playwright');
const revs = readdirSync(pw).filter(d => d.startsWith('chromium-')).sort().reverse();
const exe = join(pw, revs[0], 'chrome-linux64', 'chrome');
console.log('Chrome:', exe, 'Auth exists:', existsSync(state));

const browser = await chromium.launch({ executablePath: exe, headless: true });
const ctx = await browser.newContext({
  storageState: existsSync(state) ? state : undefined,
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1.5,
  recordVideo: { dir: scratch, size: { width: 1920, height: 1080 } },
});
const page = await ctx.newPage();
await page.goto('https://one-atlas-wywx.atlassian.net/browse/MOBL-59', { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(4000);
console.log('URL:', page.url());
console.log('Title:', await page.title());
const h1 = await page.locator('h1').first().textContent().catch(() => null);
console.log('H1:', h1);
const vp = await page.evaluate(() => ({
  innerWidth: window.innerWidth,
  innerHeight: window.innerHeight,
  dpr: window.devicePixelRatio,
}));
console.log('Viewport eval:', vp);
await page.screenshot({ path: join(scratch, 'probe-dsf.png') });
const vid = page.video();
await ctx.close();
await browser.close();
console.log('Video:', await vid.path());
