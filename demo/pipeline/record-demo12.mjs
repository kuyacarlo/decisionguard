import { chromium } from 'playwright-core';
import { dirname, join } from 'node:path';
import { existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
const dir = dirname(fileURLToPath(import.meta.url));
const state = join(dir, '.auth', 'jira-user.json');
const outDir = join(dir, 'video');
mkdirSync(outDir, { recursive: true });
const pw = join(homedir(), '.cache', 'ms-playwright');
const revs = readdirSync(pw).filter(d=>d.startsWith('chromium-')).sort().reverse();
const exe = join(pw, revs[0], 'chrome-linux64', 'chrome');
const browser = await chromium.launch({ executablePath: exe, headless: true });
const ctx = await browser.newContext({
  storageState: existsSync(state)?state:undefined,
  viewport:{width:1440,height:1000},
  recordVideo:{ dir: outDir, size:{width:1440,height:1000} },
});
const page = await ctx.newPage();
const t0 = Date.now();
const now = () => (Date.now()-t0)/1000;
const beats = [];
await page.addInitScript(() => {
  const style = document.createElement('style');
  style.textContent = '* { cursor: none !important; }';
  (document.head || document.documentElement).appendChild(style);
  const mk = () => {
    if (document.getElementById('demo-cursor')) return;
    const dot = document.createElement('div');
    dot.id='demo-cursor';
    dot.style.cssText='position:fixed;z-index:999999;width:24px;height:24px;border-radius:50%;background:#ff5630;border:3px solid #fff;box-shadow:0 0 0 3px rgba(255,86,48,.5);pointer-events:none;left:720px;top:500px;transform:translate(-50%,-50%);opacity:0;transition:opacity .2s';
    document.body.appendChild(dot);
    document.addEventListener('mousemove', e=>{dot.style.left=e.clientX+'px';dot.style.top=e.clientY+'px';}, true);
    document.addEventListener('mousedown', ()=>{dot.style.transform='translate(-50%,-50%) scale(1.6)';}, true);
    document.addEventListener('mouseup', ()=>{dot.style.transform='translate(-50%,-50%) scale(1)';}, true);
  };
  if (document.body) mk(); else document.addEventListener('DOMContentLoaded', mk);
});
const setCursor = (v) => page.evaluate((v)=>{ const c=document.getElementById('demo-cursor'); if(c) c.style.opacity=v?'1':'0'; }, v).catch(()=>{});
let cur = {x:720,y:500};
const easeInOut = (t)=> t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
async function moveTo(x,y){
  await setCursor(true);
  const sx=cur.x, sy=cur.y;
  const dist=Math.hypot(x-sx,y-sy);
  const dur=Math.min(1150, Math.max(380, dist*0.85));
  const cx=(sx+x)/2 + (Math.random()*120-60), cy=(sy+y)/2 - Math.min(90, dist*0.18);
  const steps=Math.max(16, Math.round(dur/16));
  for(let i=1;i<=steps;i++){
    const t=easeInOut(i/steps), u=1-t;
    await page.mouse.move(u*u*sx+2*u*t*cx+t*t*x, u*u*sy+2*u*t*cy+t*t*y);
    await page.waitForTimeout(16);
  }
  // small human overshoot + settle
  await page.mouse.move(x+7, y+4); await page.waitForTimeout(70);
  await page.mouse.move(x,y);
  cur={x,y};
}
async function frameRects(evaluateFn){
  for (const frame of page.frames()) {
    try {
      const hit = await evaluateFn(frame);
      if (hit) {
        let ox=0, oy=0;
        if (frame !== page.mainFrame()) {
          const fb = await frame.frameElement().boundingBox().catch(()=>null);
          if (fb) { ox=fb.x; oy=fb.y; }
        }
        return {x:hit.x+ox, y:hit.y+oy, width:hit.width, height:hit.height};
      }
    } catch {}
  }
  return null;
}
async function rectForText(text){
  return frameRects((frame)=>frame.evaluate((text)=>{
    const walk=(root,out=[])=>{ for(const e of root.querySelectorAll('*')){ out.push(e); if(e.shadowRoot) walk(e.shadowRoot,out); } return out; };
    const allEls=walk(document);
    const els=allEls.filter(e=>e.children.length===0 && (e.textContent||'').trim()===text);
    let el=els[els.length-1];
    if(!el){
      const all=allEls.filter(e=>(e.textContent||'').trim().startsWith(text));
      el=all.sort((a,b)=>a.querySelectorAll('*').length-b.querySelectorAll('*').length)[0];
    }
    if(!el) return null;
    const r=el.getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height};
  }, text));
}
async function panelAdrBox(){
  return frameRects((frame)=>frame.evaluate(()=>{
    const walk=(root,out=[])=>{ for(const e of root.querySelectorAll('*')){ out.push(e); if(e.shadowRoot) walk(e.shadowRoot,out); } return out; };
    const anchors=walk(document).filter(e=>e.tagName==='A' && (e.getAttribute('href')||'').includes('/pages/3244036'));
    const pick=anchors.find(a=>{
      let el=a;
      for(let i=0;i<6 && el;i++){ el=el.parentElement; if(el && /This issue contradicts this decision/.test(el.innerText||'')) return true; }
      return false;
    }) || anchors[anchors.length-1];
    if(!pick) return null;
    const r=pick.getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height};
  }));
}
async function dwellOnBox(box, ms){
  if(!box) { await page.waitForTimeout(ms); return; }
  await moveTo(box.x+box.width/2 + (Math.random()*30-15), box.y+box.height/2 + (Math.random()*10-5));
  const start=now();
  await page.waitForTimeout(ms);
  beats[beats.length-1].t1 = now();
  beats[beats.length-1].t0 = start;
}
function logBeat(label, box){
  beats.push({label, box, t0:now(), t1:now()});
}

await page.goto('https://one-atlas-wywx.atlassian.net/browse/MOBL-59', {waitUntil:'domcontentloaded'});
await page.getByText('Auth: switch service tokens to stateless JWTs for performance').waitFor({state:'visible', timeout:30000});
// hide native cursor inside the panel iframe too (single cursor only)
for (const f of page.frames()) { f.addStyleTag({content:'* { cursor: none !important; }'}).catch(()=>{}); }
await page.waitForTimeout(900);
// Collapse the left sidebar for a cleaner frame.
await page.getByRole('button', {name:'Collapse sidebar'}).first().click({timeout:8000}).catch(()=>{});
await page.waitForTimeout(1800);
const collapsedAt = now();

// Beat 1: the proposal itself.
logBeat('1 · This ticket proposes stateless JWT tokens', await page.evaluate(()=>{
  const h=document.querySelector('h1'); if(!h) return null;
  const r=h.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height};
}).catch(()=>null));
await dwellOnBox(beats[beats.length-1].box, 1500);

// Beat 2: scroll the panel into view ONCE (smooth), then wait for its scan.
await page.mouse.move(700,600); cur={x:700,y:600};
const scrolled = await page.evaluate(()=>{
  const walk=(root,out=[])=>{ for(const e of root.querySelectorAll('*')){ out.push(e); if(e.shadowRoot) walk(e.shadowRoot,out); } return out; };
  const el=walk(document).find(e=>(e.textContent||'').trim().startsWith('Decision Ledger'));
  if(el){ el.scrollIntoView({behavior:'smooth', block:'center'}); return true; }
  return false;
}).catch(()=>false);
if (!scrolled) { for(let i=0;i<4;i++){ await page.mouse.wheel(0,260); await page.waitForTimeout(320); } }
await page.waitForTimeout(1400);
const scanStart = now();
await setCursor(false);
for(let i=0;i<70;i++){
  let ready=false;
  for (const f of page.frames()) { try { if (await f.evaluate(()=>document.body?.innerText?.includes('1 possible contradiction'))) { ready=true; break; } } catch {} }
  if (ready) break;
  await page.waitForTimeout(300);
}
logBeat('2 · DecisionGuard checks it against standing decisions', await rectForText('Decision Ledger'), scanStart, now());

// Beat 3: the flag.
logBeat('3 · Flagged: contradicts ADR-001', await rectForText('1 possible contradiction(s)'));
await dwellOnBox(beats[beats.length-1].box, 1500);

// Beat 4: evidence links in the panel.
logBeat('4 · Evidence: the ADR + this issue', await panelAdrBox());
{
  const b = beats[beats.length-1].box;
  if (b) await moveTo(b.x+b.width+36, b.y+b.height/2);
  await page.waitForTimeout(1500);
  beats[beats.length-1].t1 = now();
}

// Beat 5: human approval — real click, review task lands.
{
  const b = await rectForText('Approve & create review task');
  logBeat('5 · Approve & create review task', b);
  if (b) {
    await moveTo(b.x+b.width/2, b.y+b.height/2);
    await page.waitForTimeout(250);
    await page.mouse.click(b.x+b.width/2, b.y+b.height/2);
  }
  await page.waitForTimeout(1500);
  beats[beats.length-1].t1 = now();
}
// Beat 6: the review task that got created.
{
  await page.waitForTimeout(1200);
  const texts = ['Review task created','created','MOBL-','Review task'];
  let box = null;
  for (const t of texts) { box = await rectForText(t); if (box) break; }
  logBeat('6 · Review task created in Jira', box);
  await dwellOnBox(box, 2200);
}

await setCursor(false);
await page.waitForTimeout(900);
const video = page.video();
await ctx.close(); await browser.close();
const raw = await video.path();
const finalRaw = join(outDir,'raw12.webm');
const { renameSync } = await import('node:fs');
renameSync(raw, finalRaw);
writeFileSync(join(outDir,'beats12.json'), JSON.stringify({t0, collapsedAt, beats}, null, 1));
console.log('RAW:', finalRaw);
console.log(JSON.stringify(beats, null, 1));
