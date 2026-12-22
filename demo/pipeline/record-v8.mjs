import { chromium } from '/home/kaoru/projects/codegeist-2026/demo/browser/node_modules/playwright-core/index.mjs';
import { join } from 'node:path';
import { existsSync, readdirSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';

const BASE = 'https://one-atlas-wywx.atlassian.net';
const STATE = '/home/kaoru/projects/codegeist-2026/demo/browser/.auth/jira-user.json';
const ROOT = '/home/kaoru/projects/codegeist-2026/projects/decisionguard';
const TMP = join(ROOT, 'demo/pipeline/_tmp');
mkdirSync(TMP, { recursive: true });

const pw = join(homedir(), '.cache', 'ms-playwright');
const revs = readdirSync(pw).filter(d => d.startsWith('chromium-')).sort().reverse();
const exe = join(pw, revs[0], 'chrome-linux64', 'chrome');

async function attachZoom(page, zoom = '1.35') {
  await page.addInitScript((z) => {
    if (window === window.top) {
      const apply = () => { if (document.documentElement) document.documentElement.style.zoom = z; };
      if (document.documentElement) apply();
      document.addEventListener('DOMContentLoaded', apply);
    }
  }, zoom);
}

async function dismissPromos(page) {
  const btns = page.getByRole('button', { name: /^(Got it|Dismiss|Not now|No thanks|Maybe later|Skip)$/i });
  const count = await btns.count().catch(() => 0);
  for (let i = 0; i < count; i++) {
    await btns.nth(i).click({ timeout: 500 }).catch(() => {});
  }
  for (const text of ['Try Rovo on your phone', 'Introducing writing styles']) {
    const card = page.locator(`text=${text}`).first();
    if (await card.isVisible().catch(() => false)) {
      const closeBtn = card.locator('xpath=ancestor::div[position()<=5]//button[contains(@aria-label,"Close") or contains(@aria-label,"Dismiss") or contains(.,"Dismiss") or contains(.,"Got it")]').first();
      await closeBtn.click({ timeout: 800 }).catch(() => {});
    }
  }
}

async function collapseSidebarIfOpen(page) {
  const collapse = page.getByRole('button', { name: /Collapse sidebar/i }).first();
  if (await collapse.isVisible().catch(() => false)) {
    await collapse.click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(800);
  }
}

async function closeRovoIfOpen(page) {
  const rovoClose = page.locator('[aria-label="Close Rovo"], [data-testid*="rovo"] button[aria-label*="Close" i], aside button[aria-label*="Close" i]').first();
  if (await rovoClose.isVisible().catch(() => false)) {
    await rovoClose.click({ timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(600);
    return;
  }
  const hasRovo = await page.locator('text=Meet Rovo, your AI teammate').isVisible().catch(() => false)
    || await page.locator('button:has-text("Decision Archaeologist")').isVisible().catch(() => false);
  if (hasRovo) {
    const btns = page.locator('button[aria-label="Close"]');
    const n = await btns.count().catch(() => 0);
    if (n > 0) {
      await btns.last().click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(600);
    }
  }
}

async function findPanelFrame(page, needle) {
  // Check child iframes first, then fall back to mainFrame (UI Kit 2 native renders in mainFrame)
  const frames = page.frames();
  const ordered = [...frames.filter(f => f !== page.mainFrame()), page.mainFrame()];
  for (const f of ordered) {
    try {
      const text = await f.evaluate(() => document.body?.innerText || '');
      if (text.includes(needle)) return f;
    } catch {}
  }
  return null;
}

async function ensureDecisionLedgerOpen(page) {
  for (let i = 0; i < 6; i++) {
    if (await page.getByText('Decision Ledger', { exact: true }).first().isVisible().catch(() => false)) {
      return true;
    }
    await page.waitForTimeout(500);
  }
  const trigger = page.locator('[data-testid="issue-view-foundation.quick-add.quick-add-items-compact.apps-button-dropdown--trigger"]').first();
  if (await trigger.isVisible().catch(() => false)) {
    await trigger.click({ timeout: 5000 });
    await page.waitForTimeout(600);
    const item = page.getByRole('menuitem', { name: /Decision Ledger/i }).first();
    if (await item.isVisible().catch(() => false)) {
      await item.click({ timeout: 5000 });
      await page.waitForTimeout(1000);
      return true;
    }
    const opt = page.getByText('Decision Ledger', { exact: true }).first();
    if (await opt.isVisible().catch(() => false)) {
      await opt.click({ timeout: 5000 });
      await page.waitForTimeout(1000);
      return true;
    }
    await page.keyboard.press('Escape');
  }
  return false;
}

async function scrollIssueToTop(page) {
  await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    if (h1) h1.scrollIntoView({ behavior: 'instant', block: 'start' });
    let el = h1;
    while (el) {
      if (el.scrollTop > 0) el.scrollTop = 0;
      el = el.parentElement;
    }
    window.scrollTo(0, 0);
  }).catch(() => {});
}

async function scrollDecisionLedgerOffset(page, topPadding = 120) {
  return page.evaluate((pad) => {
    const all = Array.from(document.querySelectorAll('*'));
    const header = all.find(el => el.children.length === 0 && (el.textContent || '').trim() === 'Decision Ledger');
    if (!header) return false;
    const rect = header.getBoundingClientRect();
    let scroller = header.parentElement;
    while (scroller && scroller !== document.body) {
      const style = getComputedStyle(scroller);
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && scroller.scrollHeight > scroller.clientHeight + 20) {
        const delta = rect.top - pad;
        scroller.scrollTo({ top: Math.max(0, scroller.scrollTop + delta), behavior: 'smooth' });
        return true;
      }
      scroller = scroller.parentElement;
    }
    window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - pad), behavior: 'smooth' });
    return true;
  }, topPadding).catch(() => false);
}

async function waitForRovoAnswer(page, maxWaitMs = 50000) {
  const start = Date.now();
  let lastLen = 0;
  let stableTicks = 0;
  let firstAnswerAt = null;
  let snippet = '';

  while (Date.now() - start < maxWaitMs) {
    const contBtn = page.getByRole('button', { name: /^Continue$/i }).first();
    if (await contBtn.isVisible().catch(() => false)) {
      await contBtn.click({ timeout: 1000 }).catch(() => {});
      await page.waitForTimeout(800);
    }
    await dismissPromos(page);

    const state = await page.evaluate(() => {
      const txt = document.body?.innerText || '';
      const hasStop = !!document.querySelector('button[aria-label*="Stop" i]');
      const idx = txt.lastIndexOf('Decision Archaeologist');
      const tail = idx >= 0 ? txt.slice(idx) : '';
      const rovoHasAnswer = tail.includes('ADR-001') && (/rejected|auditability|stateless|Rationale|Reason|contradict/i.test(tail)) && tail.length > 260;
      return { hasStop, rovoHasAnswer, tailLen: tail.length, tail: tail.slice(0, 900) };
    }).catch(() => ({ hasStop: false, rovoHasAnswer: false, tailLen: 0, tail: '' }));

    if (state.rovoHasAnswer && !firstAnswerAt) {
      firstAnswerAt = Date.now();
      console.log('Rovo cited answer detected at +' + ((firstAnswerAt - start) / 1000).toFixed(1) + 's, len=' + state.tailLen);
    }
    if (state.rovoHasAnswer && !state.hasStop) {
      if (state.tailLen === lastLen) {
        stableTicks++;
        if (stableTicks >= 3) {
          snippet = state.tail;
          return { ready: true, firstAnswerAt, doneAt: Date.now(), snippet, tailLen: state.tailLen };
        }
      } else {
        stableTicks = 0;
      }
    }
    lastLen = state.tailLen;
    await page.waitForTimeout(700);
  }
  return { ready: !!firstAnswerAt, firstAnswerAt, doneAt: Date.now(), snippet, tailLen: lastLen, timedOut: true };
}

async function main() {
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const results = { mobl59: {}, mobl58: {} };

  // === PART 1: MOBL-59 (1920x1080 dsf=1 + zoom=1.35 — ZERO letterbox quirk) ===
  {
    const ctx = await browser.newContext({
      storageState: existsSync(STATE) ? STATE : undefined,
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } },
    });
    const page = await ctx.newPage();
    await attachZoom(page, '1.35');
    const t0 = Date.now();
    const now = () => Number(((Date.now() - t0) / 1000).toFixed(2));
    const marks = {};

    console.log('[Part 1] Navigating to MOBL-59...');
    await page.goto(`${BASE}/browse/MOBL-59`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.getByText('Auth: switch service tokens to stateless JWTs for performance').first().waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForTimeout(1500);
    await page.mouse.move(960, 540);
    await collapseSidebarIfOpen(page);
    await closeRovoIfOpen(page);
    await dismissPromos(page);

    const opened = await ensureDecisionLedgerOpen(page);
    console.log('[Part 1] Decision Ledger open:', opened);

    let panelFrame = null;
    for (let i = 0; i < 60; i++) {
      panelFrame = await findPanelFrame(page, '1 possible contradiction');
      if (panelFrame) {
        const txt = await panelFrame.evaluate(() => document.body?.innerText || '').catch(() => '');
        if (txt.includes('via Teamwork Graph') && txt.includes('ADR-001')) break;
      }
      await page.waitForTimeout(500);
    }
    if (!panelFrame) throw new Error('Decision Ledger panel did not render contradiction on MOBL-59');
    console.log('[Part 1] Panel rendered contradiction + ADR-001!');

    // Cold open on MOBL-59 title + description
    await scrollIssueToTop(page);
    await page.mouse.move(960, 540);
    await page.waitForTimeout(800);
    marks.coldOpenStart = now();
    await page.waitForTimeout(3000);
    marks.coldOpenEnd = now();

    // Smooth scroll to Decision Ledger
    await scrollDecisionLedgerOffset(page, 120);
    await page.waitForTimeout(1400);
    marks.ledgerSettled = now();
    await page.waitForTimeout(3800);
    marks.ledgerHoldEnd = now();

    // Real click on "Approve & create review task" (keep mouse right of sidebar!)
    panelFrame = await findPanelFrame(page, 'Approve & create review task');
    if (!panelFrame) throw new Error('Approve & create review task button not found');
    const approveBtn = panelFrame.getByRole('button', { name: /Approve & create review task/i }).first();
    await page.mouse.move(960, 540);
    await page.waitForTimeout(200);
    marks.approveClick = now();
    await approveBtn.click({ timeout: 5000 });

    let createdKey = null;
    for (let i = 0; i < 40; i++) {
      const txt = await panelFrame.evaluate(() => document.body?.innerText || '').catch(() => '');
      const m = txt.match(/Review task created:\s*(MOBL-\d+)/i);
      if (m) {
        createdKey = m[1];
        break;
      }
      await page.waitForTimeout(350);
    }
    marks.toastVisible = now();
    results.mobl59.createdTaskKey = createdKey;
    console.log('[Part 1] Toast visible! Created task key:', createdKey, 'at', marks.toastVisible);
    await page.waitForTimeout(3400);
    marks.toastHoldEnd = now();

    // Real click on "Ask the agent"
    const askBtn = panelFrame.getByRole('button', { name: /Ask the agent/i }).first();
    await page.mouse.move(960, 540);
    await page.waitForTimeout(150);
    marks.askClick = now();
    await askBtn.click({ timeout: 5000 });

    await page.waitForTimeout(2200);
    marks.rovoOpened = now();
    const contBtn = page.getByRole('button', { name: /^Continue$/i }).first();
    if (await contBtn.isVisible().catch(() => false)) {
      await contBtn.click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(1000);
    }
    await dismissPromos(page);

    const rovoRes = await waitForRovoAnswer(page, 50000);
    marks.rovoAnswerDone = now();
    results.mobl59.rovo = {
      ready: rovoRes.ready,
      timedOut: !!rovoRes.timedOut,
      tailLen: rovoRes.tailLen,
      snippet: rovoRes.snippet,
    };
    console.log('[Part 1] Rovo done:', rovoRes.ready, 'at', marks.rovoAnswerDone, 'len:', rovoRes.tailLen);

    // Keep full cited response nicely framed and hold 5.0s
    await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('*')).filter(el => el.children.length === 0 && /Contradicted Decision|ADR-001/i.test(el.textContent || ''));
      const rovoNode = nodes[nodes.length - 1];
      if (rovoNode) rovoNode.scrollIntoView({ behavior: 'instant', block: 'center' });
    }).catch(() => {});
    await page.waitForTimeout(1000);
    marks.rovoHoldStart = now();
    await page.waitForTimeout(5000);
    marks.rovoHoldEnd = now();

    const allText = await page.evaluate(() => document.body?.innerText || '').catch(() => '');
    const panelText = await panelFrame.evaluate(() => document.body?.innerText || '').catch(() => '');
    results.mobl59.hasDevBadge = /Decision Ledger\s+DEV/i.test(allText) || /DecisionGuard\s+DEV/i.test(allText) || /\bDEV\b/.test(panelText);

    const vid = page.video();
    await ctx.close();
    const target = join(TMP, 'part1-v8-zoom.webm');
    renameSync(await vid.path(), target);
    results.mobl59.video = target;
    results.mobl59.marks = marks;
  }

  // === PART 2: MOBL-58 (clean Supports badge, zoom=1.35) ===
  {
    const ctx = await browser.newContext({
      storageState: existsSync(STATE) ? STATE : undefined,
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } },
    });
    const page = await ctx.newPage();
    await attachZoom(page, '1.35');
    const t0 = Date.now();
    const now = () => Number(((Date.now() - t0) / 1000).toFixed(2));
    const marks = {};

    console.log('[Part 2] Navigating to MOBL-58...');
    await page.goto(`${BASE}/browse/MOBL-58`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.locator('h1').first().waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForTimeout(1500);
    await page.mouse.move(960, 540);
    await collapseSidebarIfOpen(page);
    await closeRovoIfOpen(page);
    await dismissPromos(page);

    const opened = await ensureDecisionLedgerOpen(page);
    console.log('[Part 2] Decision Ledger open:', opened);

    let panelFrame = null;
    for (let i = 0; i < 60; i++) {
      panelFrame = await findPanelFrame(page, 'standing decision checked');
      if (panelFrame) {
        const txt = await panelFrame.evaluate(() => document.body?.innerText || '').catch(() => '');
        if (txt.includes('Supports') && txt.includes('via Teamwork Graph') && txt.includes('ADR-001')) break;
      }
      await page.waitForTimeout(500);
    }
    console.log('[Part 2] MOBL-58 panel found:', !!panelFrame);

    await scrollDecisionLedgerOffset(page, 120);
    await page.waitForTimeout(1400);
    marks.cleanStart = now();
    await page.waitForTimeout(3800);
    marks.cleanEnd = now();

    const ptxt = panelFrame ? await panelFrame.evaluate(() => document.body?.innerText || '').catch(() => '') : '';
    results.mobl58.hasSupports = ptxt.includes('Supports');
    results.mobl58.hasTwg = ptxt.includes('via Teamwork Graph');
    results.mobl58.panelText = ptxt.slice(0, 400);

    const vid = page.video();
    await ctx.close();
    const target = join(TMP, 'part2-v8-zoom.webm');
    renameSync(await vid.path(), target);
    results.mobl58.video = target;
    results.mobl58.marks = marks;
  }

  await browser.close();
  writeFileSync(join(ROOT, 'demo/pipeline/beats-v8.json'), JSON.stringify(results, null, 2));
  console.log('=== DONE ===');
  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error('RECORD FAILED:', err);
  process.exit(1);
});
