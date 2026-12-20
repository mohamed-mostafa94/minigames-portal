/* Snake - web build. Rules follow the Android collection's snake.gd:
   16 columns, rows sized to the screen, Classic (walls) or No walls (wrap),
   150 ms per step ramping to 65 ms, +1 per food, best score kept on the device,
   end panel with score and best. No external requests, no image files. */
'use strict';
(function () {
  var COLS = 16;
  var BEST = 'snake.best', LANG = 'snake.lang', SND = 'snake.snd';

  var S = {
    ar: {
      title: 'الثعبان', score: 'النتيجة', best: 'الأفضل', choose: 'اختار النمط',
      walls: 'كلاسيك (جدران)', wrap: 'بلا جدران', start: 'اسحب أو اضغط علشان تبدأ',
      over: 'خسرت', again: 'العب تاني', menu: 'القائمة', nb: 'رقم قياسي جديد!',
      paused: 'متوقف', resume: 'اضغط للمتابعة', hint: 'اسحب في أي اتجاه علشان تلف',
      hintk: 'الأسهم أو WASD أو اسحب', bestp: 'الأفضل: '
    },
    en: {
      title: 'Snake', score: 'SCORE', best: 'BEST', choose: 'Choose a mode',
      walls: 'Classic (walls)', wrap: 'No walls', start: 'Swipe or tap to start',
      over: 'Game over', again: 'Play again', menu: 'Menu', nb: 'New best!',
      paused: 'Paused', resume: 'Tap to continue', hint: 'Swipe anywhere to turn',
      hintk: 'Arrow keys, WASD or swipe', bestp: 'Best: '
    }
  };
  var lang = localStorage.getItem(LANG) === 'en' ? 'en' : 'ar';
  var soundOn = localStorage.getItem(SND) !== '0';
  function t(k) { return (S[lang] && S[lang][k]) || S.en[k]; }
  function rtl() { return lang === 'ar'; }

  var C = {
    bg1: '#241A66', bg2: '#0B0B2B', text: '#F4F1FF', dim: '#B8B2E6', accent: '#FFC857',
    frame1: '#8a5a2c', frame2: '#3d230f', board: '#2f7a22', chip: 'rgba(0,0,0,0.35)',
    head: '#A8E040', tail: '#5AB52E', food: '#E01B24', foodLeaf: '#69F0AE'
  };

  var HEAD = null, TAIL = null, FOOD = null;

  var cvs = document.getElementById('c');
  var ctx = cvs.getContext('2d');
  var W = 0, H = 0, DPR = 1, PAD = 16, HUDTOP = 10, HUDH = 48, HEADER = 100;

  var G = {
    mode: -1, rows: 20, cell: 20, ox: 0, oy: 0, bw: 0, bh: 0, colX: 0, colW: 0,
    body: [], prev: [], dir: { x: 1, y: 0 }, ndir: { x: 1, y: 0 },
    food: { x: 0, y: 0 }, score: 0, best: 0, over: false, overT: 0,
    newBest: false, started: false, grace: 0, acc: 0, t: 0, sparks: [], paused: false
  };
  var buttons = [];

  HEAD = rgbOf(C.head); TAIL = rgbOf(C.tail); FOOD = rgbOf(C.food);

  G.best = (function () { var v = parseInt(localStorage.getItem(BEST) || '0', 10); return isFinite(v) ? v : 0; })();

  /* ---------------------------------------------------------------- audio */
  var ac = null;
  function tone(freqs, dur, vol) {
    if (!soundOn) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      var now = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      for (var i = 0; i < freqs.length; i++) o.frequency.setValueAtTime(freqs[i], now + dur * (i / freqs.length));
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + dur + 0.02);
    } catch (e) { /* silence is fine */ }
  }
  function sfx(n) {
    if (n === 'pop') tone([520, 620], 0.08, 0.12);
    else if (n === 'over') tone([330, 240], 0.35, 0.16);
    else if (n === 'tap') tone([700], 0.04, 0.08);
  }

  /* --------------------------------------------------------------- layout */
  var viewportReady = false;
  function resize() {
    var width = Math.floor(cvs.clientWidth), height = Math.floor(cvs.clientHeight);
    // A hidden or still-opening player can briefly expose an unusably small iframe.
    if (width < 72 || height < 120) { viewportReady = false; return false; }
    DPR = Math.min(window.devicePixelRatio || 1, 3);
    W = width;
    H = height;
    cvs.width = Math.floor(W * DPR);
    cvs.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    viewportReady = true;
    return true;
  }
  function layout() {
    PAD = Math.round(W * 0.045);
    HUDTOP = Math.round(PAD * 0.6);
    HUDH = Math.round(Math.min(56, Math.max(40, H * 0.07)));
    HEADER = HUDTOP + HUDH + 36;
    var wide = W > H * 1.15;
    if (wide) {
      /* desktop/landscape: fill the height, use the width, no 620px column cap */
      var cellW = Math.floor((H - HEADER - PAD) / 10);
      cellW = Math.min(cellW, Math.floor((W - PAD * 2) / COLS));
      var rowsW = Math.max(10, Math.floor((H - HEADER - PAD) / cellW));
      G.colW = Math.min(W, COLS * cellW + PAD * 2);
      G.colX = Math.round((W - G.colW) / 2);
      var cell = cellW;
      var rows = rowsW;
    } else {
      /* one content column: full width on a phone, a comfortable 620 px column on a desktop */
      G.colW = Math.min(W, 620);
      G.colX = Math.round((W - G.colW) / 2);
      /* portrait: board fills the frame nearly edge to edge */
      var cell = Math.floor((G.colW - 16) / COLS);
      var rows = Math.max(10, Math.floor((H - HEADER - 8) / cell));
      if (rows * cell > H - HEADER - 8) {
        rows = 10;
        cell = Math.max(8, Math.floor((H - HEADER - 8) / rows));
      }
    }
    G.cell = cell; G.rows = rows;
    G.bw = cell * COLS; G.bh = cell * rows;
    G.ox = Math.round((W - G.bw) / 2);
    G.oy = Math.round(HEADER + Math.max(0, (H - HEADER - 8 - G.bh) / 2));
  }
  window.addEventListener('resize', function () { if (resize()) layout(); });

  /* ----------------------------------------------------------------- game */
  function startGame(mode) {
    G.mode = mode;
    layout();
    var cy = Math.floor(G.rows / 2);
    G.body = [{ x: 5, y: cy }, { x: 4, y: cy }, { x: 3, y: cy }];
    G.prev = G.body.map(function (p) { return { x: p.x, y: p.y }; });
    G.dir = { x: 1, y: 0 }; G.ndir = { x: 1, y: 0 };
    G.score = 0; G.over = false; G.newBest = false; G.started = false;
    G.acc = 0; G.overT = 0; G.sparks = []; G.paused = false;
    placeFood();
  }
  function placeFood() {
    for (var guard = 0; guard < 4000; guard++) {
      var p = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * G.rows) };
      var hitBody = false;
      for (var i = 0; i < G.body.length; i++) if (G.body[i].x === p.x && G.body[i].y === p.y) hitBody = true;
      if (!hitBody) { G.food = p; return; }
    }
  }
  function interval() { return Math.max(0.065, 0.15 - G.score * 0.0022); }

  /* First input starts the game and buys a short beat before the snake moves,
     so a stray tap does not kill a run the player has not seen yet. */
  function begin() {
    if (!G.started) { G.started = true; G.grace = 0.3; }
  }

  function turn(d) {
    if (G.over || G.mode < 0) return;
    begin();
    if (d.x === -G.dir.x && d.y === -G.dir.y) return;
    G.ndir = d;
  }
  function step() {
    G.dir = { x: G.ndir.x, y: G.ndir.y };
    var h = { x: G.body[0].x + G.dir.x, y: G.body[0].y + G.dir.y };
    if (G.mode === 1) {
      h = { x: (h.x + COLS) % COLS, y: (h.y + G.rows) % G.rows };
    } else if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= G.rows) {
      die(); return;
    }
    var grow = (h.x === G.food.x && h.y === G.food.y);
    var limit = grow ? G.body.length : G.body.length - 1;
    for (var i = 0; i < limit; i++) if (G.body[i].x === h.x && G.body[i].y === h.y) { die(); return; }
    G.prev = G.body.map(function (p) { return { x: p.x, y: p.y }; });
    G.body.unshift(h);
    if (grow) {
      var tail = G.prev[G.prev.length - 1];
      G.prev.push({ x: tail.x, y: tail.y });
      G.score++;
      sfx('pop');
      burst(G.food);
      if (G.score > G.best) { G.best = G.score; localStorage.setItem(BEST, String(G.best)); G.newBest = true; }
      placeFood();
    } else {
      G.body.pop();
    }
  }
  function die() {
    G.over = true; G.overT = -0.35; sfx('over');
    if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) { } }
  }
  function burst(p) {
    for (var i = 0; i < 14; i++) {
      var a = Math.random() * Math.PI * 2, sp = 150 + Math.random() * 450;
      G.sparks.push({
        x: (p.x + 0.5) * G.cell + G.ox, y: (p.y + 0.5) * G.cell + G.oy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1,
        col: ['#FFEB3B', '#FF7043', '#FFFFFF'][Math.floor(Math.random() * 3)]
      });
    }
  }
  function update(dt) {
    G.t += dt;
    if (G.grace > 0) G.grace = Math.max(0, G.grace - dt);
    if (G.mode >= 0 && !G.over && G.started && !G.paused && G.grace === 0) {
      G.acc += Math.min(dt, 0.05);
      var guard = 0;
      while (G.acc >= interval() && !G.over && guard++ < 12) { G.acc -= interval(); step(); }
    }
    if (G.over) G.overT = Math.min(1, G.overT + dt * 3);
    for (var i = G.sparks.length - 1; i >= 0; i--) {
      var s = G.sparks[i];
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vx *= 0.95; s.vy *= 0.95; s.life -= dt * 1.8;
      if (s.life <= 0) G.sparks.splice(i, 1);
    }
  }

  /* ----------------------------------------------------------------- draw */
  function rr(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2)); // a negative w/h gave arcTo a negative radius and threw mid-draw
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function box(x, y, w, h, r, fill, stroke, lw) {
    rr(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 2; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function glow(cx, cy, r, col) {
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  function rgbOf(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function css(c) { return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; }
  function lighten(c, k) { return [Math.min(255, c[0] + 255 * k), Math.min(255, c[1] + 255 * k), Math.min(255, c[2] + 255 * k)]; }
  function ball(cx, cy, r, col) {
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.22, r * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fill();
    var g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
    g.addColorStop(0, css(lighten(col, 0.32))); g.addColorStop(1, css(col));
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  }
  function label(txt, x, y, size, col, align, weight) {
    ctx.fillStyle = col;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = (weight || '700') + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans Arabic", sans-serif';
    ctx.fillText(txt, x, y);
  }
  function button(id, x, y, w, h, fill, txt, size, action) {
    box(x, y, w, h, Math.min(h / 2, 26), fill, 'rgba(255,255,255,0.22)', 2);
    label(txt, x + w / 2, y + h / 2 + size * 0.36, size, '#FFFFFF', 'center', '800');
    buttons.push({ x: x, y: y, w: w, h: h, action: action, id: id });
  }
  function mix(a, b, k) {
    return [(a[0] + (b[0] - a[0]) * k), (a[1] + (b[1] - a[1]) * k), (a[2] + (b[2] - a[2]) * k)];
  }

  function draw() {
    buttons = [];
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, C.bg1); bg.addColorStop(1, C.bg2);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    glow(W * 0.15, H * 0.12, W * 0.9, 'rgba(156,39,255,0.35)');
    glow(W * 0.9, H * 0.55, W * 0.85, 'rgba(0,176,255,0.22)');

    drawHud();

    if (G.mode < 0) { drawMenu(); return; }

    var fx = G.ox - 10, fy = G.oy - 10, fw = G.bw + 20, fh = G.bh + 20;
    box(fx, fy + 6, fw, fh, 26, 'rgba(0,0,0,0.45)');
    box(fx, fy, fw, fh, 26, C.frame2);
    box(fx, fy, fw, fh - 6, 26, C.frame1, 'rgba(255,255,255,0.18)', 2);
    box(G.ox, G.oy, G.bw, G.bh, 16, C.board);
    ctx.save();
    rr(G.ox, G.oy, G.bw, G.bh, 16); ctx.clip();
    for (var r = 0; r < G.rows; r++) {
      for (var c = 0; c < COLS; c++) {
        if ((r + c) % 2 === 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.09)';
          ctx.fillRect(G.ox + c * G.cell, G.oy + r * G.cell, G.cell, G.cell);
        }
      }
    }

    var pul = 1 + 0.12 * Math.sin(G.t * 5);
    var fcx = G.ox + (G.food.x + 0.5) * G.cell, fcy = G.oy + (G.food.y + 0.5) * G.cell;
    glow(fcx, fcy, G.cell * 1.4 * pul, 'rgba(255,77,77,0.55)');
    ctx.beginPath(); ctx.arc(fcx, fcy, G.cell * 0.5 * pul, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,140,130,0.5)'; ctx.lineWidth = 3; ctx.stroke();
    ball(fcx, fcy, G.cell * 0.48 * pul, FOOD);
    ctx.beginPath(); ctx.arc(fcx + G.cell * 0.06, fcy - G.cell * 0.34 * pul, G.cell * 0.08, 0, Math.PI * 2);
    ctx.fillStyle = C.foodLeaf; ctx.fill();

    var k = G.started ? Math.min(1, G.acc / interval()) : 0;
    var n = G.body.length, pts = [], jump = [];
    for (var i = 0; i < n; i++) {
      var cur = G.body[i], pv = G.prev[i] || cur;
      var far = Math.abs(cur.x - pv.x) > 1 || Math.abs(cur.y - pv.y) > 1;
      var px = far ? cur.x : pv.x + (cur.x - pv.x) * k;
      var py = far ? cur.y : pv.y + (cur.y - pv.y) * k;
      pts.push({ x: G.ox + (px + 0.5) * G.cell, y: G.oy + (py + 0.5) * G.cell });
      jump.push(far);
    }
    for (i = n - 1; i >= 0; i--) {
      var f0 = n <= 1 ? 0 : i / (n - 1);
      glow(pts[i].x, pts[i].y, G.cell * (0.56 - 0.1 * f0) * 1.8, 'rgba(120,220,80,0.18)');
    }
    for (i = n - 2; i >= 0; i--) {
      if (jump[i] || jump[i + 1]) continue;
      if (Math.hypot(pts[i].x - pts[i + 1].x, pts[i].y - pts[i + 1].y) > G.cell * 1.6) continue;
      var f1 = i / Math.max(1, n - 1);
      ctx.strokeStyle = css(mix(HEAD, TAIL, f1));
      ctx.lineWidth = G.cell * (1 - 0.2 * f1);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pts[i + 1].x, pts[i + 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
    }
    for (i = n - 1; i >= 0; i--) {
      var f2 = n <= 1 ? 0 : i / (n - 1);
      var rad = G.cell * (0.56 - 0.1 * f2) * (i === 0 ? 1.1 : 1);
      ball(pts[i].x, pts[i].y, rad, mix(HEAD, TAIL, f2));
    }
    var dv = { x: G.dir.x, y: G.dir.y }, pv2 = { x: -dv.y, y: dv.x };
    [-1, 1].forEach(function (sgn) {
      var ex = pts[0].x + dv.x * G.cell * 0.15 + pv2.x * sgn * G.cell * 0.2;
      var ey = pts[0].y + dv.y * G.cell * 0.15 + pv2.y * sgn * G.cell * 0.2;
      ctx.beginPath(); ctx.arc(ex, ey, G.cell * 0.15, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + dv.x * G.cell * 0.05, ey + dv.y * G.cell * 0.05, G.cell * 0.075, 0, Math.PI * 2);
      ctx.fillStyle = '#1B1550'; ctx.fill();
    });
    G.sparks.forEach(function (s) {
      var a = Math.max(0, Math.min(1, s.life));
      glow(s.x, s.y, G.cell * 0.5 * a, 'rgba(255,235,59,' + (a * 0.45) + ')');
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(s.x, s.y, G.cell * 0.12 * Math.max(a, 0.2), 0, Math.PI * 2);
      ctx.fillStyle = s.col; ctx.fill();
      ctx.globalAlpha = 1;
    });
    ctx.restore();

    if (!G.started && !G.over) {
      /* below the snake, so the hint never sits on top of it */
      var w = Math.min(W - 40, 340), hh = 60, x = (W - w) / 2, y = G.oy + G.bh * 0.62;
      box(x, y, w, hh, 30, 'rgba(0,0,0,0.6)');
      label(t('start'), W / 2, y + hh / 2 + 8, 17, '#FFFFFF', 'center', '800');
    }
    if (G.over) drawOver();
    if (G.paused) drawPaused();
  }

  function drawHud() {
    var bw = Math.round(HUDH * 1.15);
    var left = G.colX + PAD, right = G.colX + G.colW - PAD;
    var langX = rtl() ? right - bw : left;
    var sndX = rtl() ? left : right - bw;
    button('lang', langX, HUDTOP, bw, HUDH, '#1B1550', lang === 'ar' ? 'EN' : 'ع', Math.round(HUDH * 0.42), function () {
      lang = lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem(LANG, lang);
      sfx('tap');
    });
    button('snd', sndX, HUDTOP, bw, HUDH, '#1B1550', soundOn ? '♪' : '×', Math.round(HUDH * 0.45), function () {
      soundOn = !soundOn;
      localStorage.setItem(SND, soundOn ? '1' : '0');
      sfx('tap');
    });
    /* chips hug the reading edge: score first, then best, clear of the two corner buttons */
    var chipW = Math.round(Math.min(104, W * 0.23));
    var inner = right - bw - 8;
    var scoreX = rtl() ? inner - chipW : inner - chipW * 2 - 8;
    var bestX = rtl() ? inner - chipW * 2 - 8 : inner - chipW;
    box(bestX, HUDTOP, chipW, HUDH, 12, C.chip, 'rgba(255,255,255,0.18)', 2);
    label(t('best'), bestX + chipW / 2, HUDTOP + HUDH * 0.38, Math.round(HUDH * 0.27), C.dim, 'center', '600');
    label(String(G.best), bestX + chipW / 2, HUDTOP + HUDH * 0.88, Math.round(HUDH * 0.44), C.accent, 'center', '800');
    box(scoreX, HUDTOP, chipW, HUDH, 12, C.chip, 'rgba(255,255,255,0.18)', 2);
    label(t('score'), scoreX + chipW / 2, HUDTOP + HUDH * 0.38, Math.round(HUDH * 0.27), C.dim, 'center', '600');
    label(String(G.score), scoreX + chipW / 2, HUDTOP + HUDH * 0.88, Math.round(HUDH * 0.44), C.text, 'center', '800');
    var ty = G.mode >= 0 ? G.oy - 14 : HUDTOP + HUDH + 30;
    label(t('title'), W / 2, ty, Math.round(Math.min(30, Math.max(20, HUDH * 0.52))), C.text, 'center', '800');
  }

  function drawMenu() {
    var cw = Math.min(W - 56, 340), ch = 68;
    var cx = (W - cw) / 2;
    var blockH = 30 + 18 + ch + 18 + ch + 40;
    var top = Math.round((H - blockH) / 2 + H * 0.03);
    label(t('choose'), W / 2, top + 26, 26, C.text, 'center', '800');
    var y1 = top + 48;
    button('walls', cx, y1, cw, ch, '#FF7043', t('walls'), 20, function () { sfx('tap'); startGame(0); });
    button('wrap', cx, y1 + ch + 18, cw, ch, '#26C6DA', t('wrap'), 20, function () { sfx('tap'); startGame(1); });
    /* a phone gets the swipe line; anything without a coarse pointer gets the keys line */
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    label(t(coarse ? 'hint' : 'hintk'), W / 2, y1 + ch * 2 + 18 + 34, 14, C.dim, 'center', '600');
  }

  function drawOver() {
    var k = Math.max(0, G.overT), e = 0.6 + 0.4 * (1 - Math.pow(1 - k, 3));
    ctx.fillStyle = 'rgba(5,5,26,' + (0.8 * k) + ')';
    ctx.fillRect(0, 0, W, H);
    var w = Math.min(W - 48, 320), h = 340;
    var x = (W - w) / 2, y = (H - h) / 2;
    box(x + w / 2 - w * e / 2, y + h / 2 - h * e / 2, w * e, h * e, 28, '#2A2078', C.accent, 3);
    if (k > 0.55) {
      label(t('over'), W / 2, y + 58, 25, C.text, 'center', '800');
      if (G.newBest) label(t('nb'), W / 2, y + 90, 17, C.accent, 'center', '800');
      label(String(G.score), W / 2, y + 156, 52, C.text, 'center', '800');
      label(t('bestp') + G.best, W / 2, y + 188, 16, C.dim, 'center', '600');
      button('again', x + 28, y + h - 116, w - 56, 52, '#FF7043', t('again'), 18, function () { sfx('tap'); startGame(G.mode); });
      button('menu', x + 28, y + h - 52, w - 56, 40, '#5C6BC0', t('menu'), 15, function () {
        sfx('tap'); G.mode = -1; G.over = false; G.body = []; G.score = 0;
      });
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,5,26,0.7)'; ctx.fillRect(0, 0, W, H);
    label(t('paused'), W / 2, H / 2 - 34, 25, C.text, 'center', '800');
    var w = Math.min(W - 80, 280), h = 54;
    button('resume', (W - w) / 2, H / 2, w, h, '#4CAF50', t('resume'), 17, function () { G.paused = false; sfx('tap'); });
  }

  /* ---------------------------------------------------------------- input */
  var press = null;
  function swipeThreshold() { return Math.max(16, Math.min(34, Math.round(Math.min(W, H) * 0.05))); }
  function pos(e) {
    var r = cvs.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function hitAt(p) {
    for (var i = buttons.length - 1; i >= 0; i--) {
      var b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
    }
    return null;
  }
  cvs.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    var p = pos(e), b = hitAt(p);
    if (b) { b.action(); return; }
    if (G.paused) { G.paused = false; return; }
    press = { x: p.x, y: p.y, dx: 0, dy: 0, moved: false };
    if (G.mode >= 0 && !G.over) begin();
  }, { passive: false });

  cvs.addEventListener('pointermove', function (e) {
    if (!press || G.over || G.mode < 0 || G.paused) return;
    var p = pos(e);
    press.dx += p.x - press.x; press.dy += p.y - press.y;
    press.x = p.x; press.y = p.y;
    var ax = Math.abs(press.dx), ay = Math.abs(press.dy);
    if (Math.max(ax, ay) > swipeThreshold() && Math.max(ax, ay) > Math.min(ax, ay) * 1.15) {
      if (ax > ay) turn({ x: press.dx > 0 ? 1 : -1, y: 0 });
      else turn({ x: 0, y: press.dy > 0 ? 1 : -1 });
      press.dx = 0; press.dy = 0; press.moved = true;
    }
  });

  cvs.addEventListener('pointerup', function () {
    if (press && !press.moved && G.mode >= 0 && !G.over) begin();
    press = null;
  });
  cvs.addEventListener('pointercancel', function () { press = null; });

  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { turn({ x: -1, y: 0 }); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { turn({ x: 1, y: 0 }); e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') { turn({ x: 0, y: -1 }); e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { turn({ x: 0, y: 1 }); e.preventDefault(); }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && G.mode >= 0 && !G.over && G.started) G.paused = true;
  });
  window.addEventListener('blur', function () {
    if (G.mode >= 0 && !G.over && G.started) G.paused = true;
  });

  /* ----------------------------------------------------------------- loop */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!viewportReady) {
      // Keep requesting frames until the nested player has measured itself.
      if (!resize()) { requestAnimationFrame(frame); return; }
      layout();
    }
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  if (resize()) layout();
  requestAnimationFrame(frame);
})();
