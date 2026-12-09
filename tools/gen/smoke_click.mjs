// Click-path smoke test: does the Play overlay actually open a running player?
//
// Loads one page per source, clicks the Play overlay the way a visitor does, and
// asserts that the player frame carries a real src, that no exception was thrown,
// and that the wrapper's loading overlay is gone. The frame-reach check cannot see
// this: on 9 Dec the frame URL was valid the whole time while the wrapper's script
// failed to parse, so the overlay never came off and the frame stayed empty.
//
// Not part of the deploy path on purpose: a publisher outage must not block a build.
// Run it from the daily open-check:  node tools/gen/smoke_click.mjs
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PAGES = [
  ['gamepix', 'https://boxgames.online/game/basketball-stars/'],
  ['gamemonetize', 'https://boxgames.online/game/colony-flow/'],
  ['own', 'https://boxgames.online/game/2048/'],
];
const PORT = 9400 + Math.floor(Math.random() * 400);
const CHROME = process.env.CHROME || 'google-chrome';
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--no-sandbox',
  '--disable-gpu', '--hide-scrollbars', `--user-data-dir=/tmp/smoke-click-${PORT}`, 'about:blank'],
  { stdio: 'ignore' });

let ws, id = 0; const pend = new Map(); let exceptions = [];
async function connect() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) break; } catch { }
    await sleep(250);
  }
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown')
      exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  });
  await send('Runtime.enable'); await send('Page.enable');
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? null; };

const fails = [];
try {
  await connect();
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const [kind, url] of PAGES) {
    exceptions = [];
    await send('Page.navigate', { url: url + '?smoke=' + Date.now() });
    await sleep(2500);
    const clicked = await ev(`(function(){var a=[...document.querySelectorAll('a,button')].find(x=>/play/i.test(x.textContent||''));if(!a)return false;a.click();return true;})()`);
    await sleep(6000);
    const st = JSON.parse(await ev(`(function(){
      var f=document.querySelector('iframe');
      var out={hasFrame:!!f, src:f?(f.src||''):'', inner:null, err:null};
      try{ var d=f&&f.contentDocument; if(d){ var w=d.getElementById('frame')||d.querySelector('iframe');
        var s=d.getElementById('status'); var cv=d.querySelector('canvas');
        out.inner=w?(w.src||''):''; out.canvas=!!(cv&&cv.width>0); out.err=s?getComputedStyle(s).display:'gone'; } }catch(e){ out.err='unreadable'; }
      return JSON.stringify(out);})()`));
    // a provider game plays in the wrapper's own frame; our own games run in the page itself
    const realSrc = (st.inner && !/^about:blank/.test(st.inner) && /^https:\/\//.test(st.inner)) || st.canvas;
    if (!clicked) fails.push(`${kind} ${url}: no Play control found to click`);
    else if (!st.hasFrame) fails.push(`${kind} ${url}: no player frame in the page`);
    else if (!realSrc) fails.push(`${kind} ${url}: no player (wrapper frame src="${st.inner || ''}", canvas=${!!st.canvas})`);
    else if (st.err && st.err !== 'gone' && st.err !== 'none') fails.push(`${kind} ${url}: wrapper loading overlay still up (display=${st.err})`);
    else if (exceptions.length) fails.push(`${kind} ${url}: exception on the page: ${exceptions[0]}`);
    else console.log(`ok  ${kind}  ${url}  player=${st.inner ? st.inner.slice(0, 60) : 'canvas'}`);
  }
} catch (e) {
  fails.push('harness error: ' + (e && e.message));
} finally {
  try { ws && ws.close(); } catch { }
  chrome.kill('SIGKILL');
}
if (fails.length) { console.error('smoke_click: FAIL'); fails.forEach((f) => console.error('  ' + f)); process.exit(1); }
console.log('smoke_click: ok  ' + PAGES.length + ' pages, Play opens a real player on each');
