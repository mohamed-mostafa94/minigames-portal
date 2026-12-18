// Pre-publish playability gate: does the page reach a real game frame in a real browser?
//
// Spec: /downloads/gate-spec-de00fe62.md (parent, 18 Dec 2026). One process drives the browser and
// hashes the frames - CDP returns the screenshot bytes to this process, so the frame-diff check
// works here and needs no second machine.
//
// Click order is the whole game: the site's "Play now" overlay, then Playgama's own "Not now"
// consent/ad prompt when it appears, then "Let's Play!". Measured: skipping the site button leaves
// the player on its splash with no ad and no game (a false BLOCK), and skipping "Not now" leaves a
// modal over the player.
//
//   node tools/gen/playability_gate.js --slugs car-destruction-king
//   node tools/gen/playability_gate.js --slugs a,b,c --cap 170 --json
//
// Verdicts: PASS (frame under 60 s), FLAG (frame at 60 s or later), BLOCK (no frame in two
// attempts), FROZEN (frame reached, identical 10 s later - reported, not auto-blocked).

const { spawn } = require('child_process');
const crypto = require('crypto');

const argv = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = argv.indexOf('--' + name);
  return i > -1 ? argv[i + 1] : dflt;
};
const SLUGS = (arg('slugs', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
const CAP = parseInt(arg('cap', '170'), 10);
const RETRY = parseInt(arg('retry', '1'), 10);
const PASS_AT = 60;
const ORIGIN = arg('origin', 'https://boxgames.online');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!SLUGS.length) {
    console.log('usage: node tools/gen/playability_gate.js --slugs slug1,slug2');
    return 2;
  }
  const port = 9600 + Math.floor(Math.random() * 200);
  const chrome = spawn('google-chrome',
    ['--headless=new', '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars', '--mute-audio',
     '--remote-debugging-port=' + port, '--window-size=1280,900', 'about:blank'],
    { stdio: 'ignore' });

  let tabs = null;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + port + '/json/list');
      tabs = await r.json();
      if (tabs && tabs.length) break;
    } catch (e) { /* not up yet */ }
    await sleep(250);
  }
  if (!tabs || !tabs.length) { chrome.kill(); throw new Error('browser did not start'); }

  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  await new Promise((r) => { ws.onopen = r; });
  const send = (method, params = {}, sessionId) => new Promise((res) => {
    const i = ++id;
    pending.set(i, res);
    const msg = { id: i, method, params };
    if (sessionId) msg.sessionId = sessionId;
    ws.send(JSON.stringify(msg));
  });
  const evaluate = async (expr, sessionId) => {
    const r = await send('Runtime.evaluate',
      { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
    if (r.result && r.result.exceptionDetails) return null;
    return r.result && r.result.result ? r.result.result.value : null;
  };
  const shot = async () => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    if (!r.result || !r.result.data) return null;
    return crypto.createHash('sha1').update(Buffer.from(r.result.data, 'base64')).digest('hex');
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  await send('Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  const results = [];

  const attempt = async (slug) => {
    await send('Page.navigate', { url: ORIGIN + '/game/' + slug + '/?gate=' + Date.now() });
    await sleep(4500);

    const clicked = await evaluate(`(function(){var b=document.querySelector('.poster,.play-btn,.play-circle');
      if(!b) return 'no-button'; b.click(); return 'clicked';})()`);
    if (clicked !== 'clicked') return { verdict: 'BLOCK', why: 'no site play button' };
    await sleep(2000);

    // Playgama's player lives in a cross-origin frame; attach to it.
    const targets = await send('Target.getTargets');
    const pg = (targets.result.targetInfos || []).find(
      (t) => t.type === 'iframe' && /playgama\.com\/export\/game/.test(t.url));
    if (!pg) return { verdict: 'BLOCK', why: 'playgama player frame never appeared' };

    const att = await send('Target.attachToTarget', { targetId: pg.targetId, flatten: true });
    const sid = att.result && att.result.sessionId;
    if (!sid) return { verdict: 'BLOCK', why: 'could not attach to the player frame' };
    await send('Runtime.enable', {}, sid);

    // "Not now" first, when the player shows it.
    await sleep(1200);
    await evaluate(`(function(){var els=[].slice.call(document.querySelectorAll('button,a,div[role=button]'));
      var b=els.find(function(e){return /^not now$/i.test((e.textContent||'').trim())});
      if(b){b.click();return 'not-now'}return 'none'})()`, sid);

    const t0 = Date.now();
    const play = await evaluate(`(function(){var els=[].slice.call(document.querySelectorAll('button,a,div[role=button]'));
      var b=els.find(function(e){return /let'?s play|play now|start/i.test((e.textContent||'').trim())});
      if(b){b.click();return 'clicked'}return 'none'})()`, sid);
    if (play !== 'clicked') {
      // Some players start on their own once the ad is done; do not fail on the click alone.
    }

    let firstFrameAt = null;
    let lastShot = null;
    let closeClicks = 0;
    while (Date.now() - t0 < CAP * 1000) {
      // close control, every 2 s
      const closed = await evaluate(`(function(){
        var els=[].slice.call(document.querySelectorAll('button,a,div,span'));
        var b=els.find(function(e){var t=(e.textContent||'').trim().toLowerCase();
          var c=(e.className&&e.className.toString?e.className.toString():'').toLowerCase();
          return t==='close'||t==='skip'||t==='skip ad'||t==='×'||c.indexOf('close')>=0});
        if(b){b.click();return 'closed'}return 'none'})()`, sid);
      if (closed === 'closed') closeClicks++;

      // Is the game actually on screen? Measured on 18 Dec inside the Playgama player: the game
      // slot is an iframe with an EMPTY src (916x515, filled by script), so a src test can never
      // find it and a size test finds it while it is still a splash - that gave a PASS at 2.3 s.
      // What separates the two is the picture: a splash is a near-uniform or still frame, a running
      // game is a heavy, moving one. So sample the slot, and only call it a game when the frame is
      // big AND it changed since the previous sample.
      // The ad creative that plays before the game has its own Close pill INSIDE the creative,
      // which is cross-origin: no DOM click can reach it (measured 18 Dec - the frame sat on an
      // "HEXA ALCHEMY / PLAY NOW" ad for 40 s untouched). So click that pill by position.
      if ((Date.now() - t0) < 24000) {
        try {
          const r0 = await evaluate(`(function(){var e=document.querySelector('#gameFrame');var r=e?e.getBoundingClientRect():{x:0,y:0,width:innerWidth,height:innerHeight};return JSON.stringify({x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)})})()`);
          if (r0 && r0 !== 'none') {
            const q = JSON.parse(r0);
            const px = q.x + q.w - 46, py = q.y + 30;
            for (const type of ['mousePressed', 'mouseReleased']) {
              await send('Input.dispatchMouseEvent', { type, x: px, y: py, button: 'left', clickCount: 1 });
            }
          }
        } catch (e) {}
      }

      let frame = 'none';
      try {
        // Three states, measured on car-destruction-king (18 Dec): the ad creative (huge, ~1 MB,
        // closed by clicking its pill), then the Playgama loader (a small dark frame, ~18 KB, still
        // there at 35 s), then the game itself. The loader and the game look the same to a size
        // test, so the game is identified by its own target - <slug>.games.playgama.net - and the
        // frame only counts once it is heavy and still changing, which the loader is not.
        const tg = await send('Target.getTargets');
        const gameTarget = (tg.result.targetInfos || []).some(
          (t) => /\.games\.playgama\.net\//.test(t.url || ''));
        if (process.env.PG_DEBUG) console.log('  t=' + ((Date.now() - t0) / 1000).toFixed(0) + 's target=' + gameTarget);
        if (gameTarget) {
          const rect = await evaluate(`(function(){
            var e=document.querySelector('#gameFrame');
            var r=e?e.getBoundingClientRect():{x:0,y:0,width:innerWidth,height:innerHeight};
            return JSON.stringify({x:Math.round(r.x+window.scrollX),y:Math.round(r.y+window.scrollY),w:Math.round(r.width),h:Math.round(r.height)});})()`);
          const b = JSON.parse(rect);
          const clip = { x: b.x, y: b.y, width: b.w, height: b.h, scale: 1 };
          const s1 = await send('Page.captureScreenshot', { format: 'png', clip });
          const d1 = (s1.result && s1.result.data) || '';
          await sleep(2000);
          const s2 = await send('Page.captureScreenshot', { format: 'png', clip });
          const d2 = (s2.result && s2.result.data) || '';
          if (process.env.PG_DEBUG) console.log('  t=' + ((Date.now() - t0) / 1000).toFixed(0) + 's target=' + gameTarget + ' d1=' + d1.length + ' d2=' + d2.length);
          if (d1.length > 60000 && d2.length > 60000 && d1 !== d2) frame = 'game';
        }
      } catch (e) {}

      if (frame !== 'none' && !firstFrameAt) {
        firstFrameAt = (Date.now() - t0) / 1000;
        lastShot = await shot();
        // second frame 10 s later, for the frozen check
        await sleep(10000);
        const second = await shot();
        const frozen = second && lastShot && second === lastShot;
        const verdict = frozen ? 'FROZEN' : (firstFrameAt < PASS_AT ? 'PASS' : 'FLAG');
        return { verdict, ready_at: +firstFrameAt.toFixed(1), frame, closeClicks };
      }
      await sleep(2000);
    }
    return { verdict: 'BLOCK', why: 'no game frame within ' + CAP + 's', closeClicks };
  };

  for (const slug of SLUGS) {
    let res = await attempt(slug);
    let tries = 1;
    while (res.verdict === 'BLOCK' && tries <= RETRY) {
      tries++;
      await sleep(3000);
      res = await attempt(slug);
    }
    res.slug = slug;
    res.attempts = tries;
    results.push(res);
    console.log(slug + ': ' + res.verdict +
      (res.ready_at !== undefined ? ' at ' + res.ready_at + 's' : '') +
      (res.why ? ' (' + res.why + ')' : '') + ' attempts=' + tries);
  }

  ws.close();
  chrome.kill();
  if (argv.includes('--json')) console.log(JSON.stringify(results));
  return 0;
}

main().then((c) => process.exit(c)).catch((e) => { console.error('GATE ERROR: ' + e.message); process.exit(1); });
