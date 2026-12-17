// The layout gate that runs after a push, against the live site.
//
// Main, 18 Dec 2026: a density change went out that drew two 623px cards across a 1280 window and
// stayed live until it was measured by hand. Every other gate in push.sh reads the tree; none of
// them looked at what the browser actually lays out. This one does, after the deploy, on three
// pages and three widths, and it fails the push when the columns are not the numbers the design
// asks for.
//
//   node tools/gen/deploy_gate.js          # wait for the deploy, then check
//   node tools/gen/deploy_gate.js --quick  # single pass, no waiting (for a manual run)
//
// Exit 0 when every page draws the expected columns, 1 otherwise.

const { spawn } = require('child_process');

const PAGES = [
  ['/', 'الرئيسية'],
  ['/ar/', 'الرئيسية عربي'],
  ['/ar/category/puzzle/', 'قسم'],
  ['/ar/tag/ball-physics/', 'تصنيف'],
];
const WIDTHS = [[1280, 6], [768, 4], [390, 2]];
const WAIT_LIMIT_MS = 6 * 60 * 1000;
const quick = process.argv.includes('--quick');
// The fingerprint of the page as it was served BEFORE this push. The gate waits for it to change
// before it measures: a push is live two to four minutes after it lands, and a gate that measures
// the previous deploy reports the previous deploy's layout as this push's result.
const sinceIdx = process.argv.indexOf('--since');
const since = sinceIdx > -1 ? process.argv[sinceIdx + 1] : null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MEASURE = `(function(){
  var g = document.querySelector('.b2-g');
  if (!g) return JSON.stringify({cols:null,cardW:null});
  var cards = [].slice.call(g.querySelectorAll('.b2-c'));
  if (!cards.length) return JSON.stringify({cols:0,cardW:null});
  var top0 = Math.round(cards[0].getBoundingClientRect().top);
  var row = cards.filter(function(c){ return Math.abs(c.getBoundingClientRect().top - top0) < 2; });
  return JSON.stringify({cols: row.length, total: cards.length,
                         cardW: Math.round(row[0].getBoundingClientRect().width),
                         tpl: getComputedStyle(g).gridTemplateColumns.slice(0,60)});
})()`;

async function main() {
  const port = 9700 + Math.floor(Math.random() * 200);
  const chrome = spawn('google-chrome',
    ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
     '--remote-debugging-port=' + port, '--window-size=1400,1000', 'about:blank'],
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
  if (!tabs || !tabs.length) {
    console.log('DEPLOY GATE: could not start a browser, so the live layout was not checked.');
    chrome.kill();
    return 1;
  }

  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  await new Promise((r) => { ws.onopen = r; });
  const send = (method, params = {}) => new Promise((res) => {
    const i = ++id; pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result && r.result.result ? r.result.result.value : null;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });

  const fingerprint = async () => {
    const r = await fetch('https://boxgames.online/ar/category/puzzle/?fp=' + Date.now(), { cache: 'no-store' });
    const t = await r.text();
    let h = 0;
    for (let i = 0; i < t.length; i++) { h = (h * 31 + t.charCodeAt(i)) | 0; }
    return String(h);
  };

  if (since && !quick) {
    const until = Date.now() + WAIT_LIMIT_MS;
    let now = await fingerprint();
    while (now === since && Date.now() < until) {
      await sleep(20000);
      now = await fingerprint();
    }
    if (now === since) {
      console.log('DEPLOY GATE: the deploy never landed - the page still serves the pre-push content.');
      ws.close(); chrome.kill();
      return 1;
    }
  }

  const check = async () => {
    const bad = [];
    for (const [path, label] of PAGES) {
      for (const [width, want] of WIDTHS) {
        await send('Emulation.setDeviceMetricsOverride',
          { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
        await send('Page.navigate', { url: 'https://boxgames.online' + path + '?gate=' + Date.now() });
        await sleep(5500);
        const raw = await evaluate(MEASURE);
        const got = JSON.parse(raw || '{}');
        // A grid with fewer cards than columns draws fewer: the tag page holds five games, so
        // five across is the right answer there and six would be the bug.
        const expected = Math.min(want, got.total || want);
        if (got.cols !== expected) bad.push({ label, path, width, want: expected, got });
      }
    }
    return bad;
  };

  const started = Date.now();
  let bad = await check();
  if (!quick) {
    // A push is live 2-4 minutes after it lands; a page that is still the old one looks exactly
    // like a broken one, so keep looking until the deadline before calling it broken.
    while (bad.length && Date.now() - started < WAIT_LIMIT_MS) {
      await sleep(30000);
      bad = await check();
    }
  }
  ws.close();
  chrome.kill();

  if (!bad.length) {
    console.log('DEPLOY GATE: ٦ / ٤ / ٢ على الحي في ' + PAGES.length + ' صفحات × ' + WIDTHS.length + ' عروض — مطابق.');
    return 0;
  }
  for (const b of bad) {
    console.log('DEPLOY GATE FAIL: ' + b.label + ' ' + b.path + ' على ' + b.width +
                ': ' + (b.got && b.got.cols) + ' أعمدة (كارت ' + (b.got && b.got.cardW) +
                'px) والمطلوب ' + b.want);
  }
  console.log('DEPLOY GATE: النزلة نزلت بشكل مختلف عن التصميم — لازم ترجع.');
  return 1;
}

main().then((code) => process.exit(code)).catch((e) => {
  console.log('DEPLOY GATE: error ' + e.message);
  process.exit(1);
});
