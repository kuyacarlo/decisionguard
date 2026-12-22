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

const browser = await chromium.launch({ executablePath: exe, headless: true });
const ctx = await browser.newContext({
  storageState: existsSync(state) ? state : undefined,
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  recordVideo: { dir: scratch, size: { width: 1920, height: 1080 } },
});
const page = await ctx.newPage();
await page.addInitScript(() => {
  if (window === window.top) {
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.zoom = '1.35';
    });
  }
});
await page.goto('https://one-atlas-wywx.atlassian.net/browse/MOBL-59', { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.getByText('Auth: switch service tokens to stateless JWTs for performance').first().waitFor({ state: 'visible', timeout: 30000 });
await page.waitForTimeout(3000);
// Do NOT call page.screenshot() before closing so we verify the raw video without screenshot repaint!
const vid = page.video();
await ctx.close();
await browser.close();
console.log('PROBE_ZOOM_VIDEO:', await vid.path());
