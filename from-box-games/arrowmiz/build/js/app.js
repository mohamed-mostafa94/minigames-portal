/* Arrow Maze - web build. UI, canvas board, GamePix wiring. */
(function () {
  'use strict';
  var A = window.AM, CFG = A.CFG, DR = A.DR, DC = A.DC, COLORS = A.SNAKE_COLORS;
  var Store = A.Store, Board = A.Board, Eco = A.Economy;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* ============ saved state ============ */
  /* The network SDK is loaded on this page because the network requires the tag, and on this
     domain it ends its start-up by calling localStorage.clear(): it lifts its own record into
     memory, then wipes the origin. A save kept only in localStorage is therefore destroyed on
     the next page load, which is why the game came back at level 1 with 0 of 2,200 done.
     So the save is written twice: localStorage is the fast copy, IndexedDB is the durable one
     and the SDK never touches it. Boot reads both and keeps whichever is newer. */
  var S = { coins: CFG.START_COINS, furthest: 1, stars: '', sound: true, haptics: true, lang: 'en', ts: 0, session: null };
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function lsJSON(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }

  var Save = (function () {
    var dbp = null;
    function db() {
      if (dbp) return dbp;
      dbp = new Promise(function (res) {
        try {
          if (!window.indexedDB) return res(null);
          var rq = indexedDB.open('arumiz-save', 1);
          rq.onupgradeneeded = function () { try { rq.result.createObjectStore('kv'); } catch (e) {} };
          rq.onsuccess = function () { res(rq.result); };
          rq.onerror = function () { res(null); };
          rq.onblocked = function () { res(null); };
        } catch (e) { res(null); }
      });
      return dbp;
    }
    return {
      read: function () {
        return db().then(function (d) {
          if (!d) return null;
          return new Promise(function (res) {
            try {
              var rq = d.transaction('kv', 'readonly').objectStore('kv').get('save');
              rq.onsuccess = function () { res(rq.result || null); };
              rq.onerror = function () { res(null); };
            } catch (e) { res(null); }
          });
        }).catch(function () { return null; });
      },
      write: function (rec) {
        return db().then(function (d) {
          if (!d) return;
          try { d.transaction('kv', 'readwrite').objectStore('kv').put(rec, 'save'); } catch (e) {}
        }).catch(function () {});
      }
    };
  })();

  function applySave(rec) {
    if (!rec) return;
    S.coins = Math.max(0, parseInt(rec.coins, 10) || 0);
    S.furthest = Math.max(1, parseInt(rec.furthest, 10) || 1);
    S.stars = typeof rec.stars === 'string' ? rec.stars : '';
    if (typeof rec.sound === 'boolean') S.sound = rec.sound;
    if (typeof rec.haptics === 'boolean') S.haptics = rec.haptics;
    if (typeof rec.lang === 'string') S.lang = rec.lang;
    S.session = (rec.session && typeof rec.session === 'object') ? rec.session : null;
    S.ts = parseInt(rec.ts, 10) || 0;
  }
  function loadSave() {
    applySave({
      coins: lsGet('am.coins', CFG.START_COINS),
      furthest: lsGet('am.furthest', 1),
      stars: lsGet('am.stars', ''),
      sound: lsGet('am.sound', '1') === '1',
      haptics: lsGet('am.haptics', '1') === '1',
      lang: lsGet('am.lang', ''),
      session: lsJSON('am.session'),
      ts: lsGet('am.ts', 0)
    });
  }
  function save() {
    S.ts = Date.now();
    var rec = { coins: S.coins, furthest: S.furthest, stars: S.stars, sound: S.sound, haptics: S.haptics, lang: S.lang, session: S.session || null, ts: S.ts };
    lsSet('am.coins', rec.coins); lsSet('am.furthest', rec.furthest); lsSet('am.stars', rec.stars);
    lsSet('am.sound', rec.sound ? '1' : '0'); lsSet('am.haptics', rec.haptics ? '1' : '0'); lsSet('am.lang', rec.lang);
    lsSet('am.ts', rec.ts);
    lsSet('am.session', rec.session ? JSON.stringify(rec.session) : '');
    Save.write(rec);
  }
  /* A level in progress is worth keeping too: a phone reloads a backgrounded page and the player
     should not lose the arrows he has already cleared. The record holds the level, which arrows
     are gone, the moves left on a move-limited board and the mistakes so far, and it is rewritten
     on every cleared arrow. It is dropped the moment the level ends, so a win, a loss or a restart
     never resumes into a finished or failed board. */
  function recordSession() {
    if (!G || G.won || G.failed) return;
    var removed = [];
    for (var i = 0; i < G.board.alive.length; i++) if (!G.board.alive[i]) removed.push(i);
    if (!removed.length || removed.length >= G.level.paths.length) { S.session = null; save(); return; }
    S.session = { id: G.id, removed: removed, movesLeft: G.movesLeft, mistakes: G.mistakes, ts: Date.now() };
    save();
  }
  /* The durable copy wins only when it is newer than the localStorage copy, so a save made a
     moment ago in this session is never rolled back by a stale record. */
  function restoreSave() {
    return Save.read().then(function (rec) {
      if (rec && (parseInt(rec.ts, 10) || 0) > (S.ts || 0)) applySave(rec);
      save();
    }).catch(function () {});
  }
  function starsOf(id) { return parseInt((S.stars || '').charAt(id - 1) || '0', 10) || 0; }
  function setStars(id, n) {
    var s = (S.stars || '').split('');
    while (s.length < id) s.push('0');
    if (n > (parseInt(s[id - 1], 10) || 0)) s[id - 1] = String(n);
    S.stars = s.join('');
  }
  function doneCount() { var n = 0; for (var i = 1; i <= Store.count; i++) if (starsOf(i) > 0) n++; return n; }

  /* ============ i18n ============ */
  var SUPPORTED = window.LANG_NAMES.map(function (l) { return l[0]; });
  function t(key) {
    var args = Array.prototype.slice.call(arguments, 1);
    var d = window.I18N[S.lang] || {}, e = window.I18N.en;
    var s = d[key] != null ? d[key] : (e[key] != null ? e[key] : key);
    args.forEach(function (a, i) { s = s.replace(new RegExp('%' + (i + 1) + '\\$[sd]'), a); });
    return s;
  }
  function pickLang() {
    /* The page hosting the game knows which language the visitor is reading and passes it as
       ?lang=, so the Arabic page opens an Arabic game. It outranks the saved choice and the
       browser's own language. */
    var q = (location.search.match(/[?&]lang=([A-Za-z-]{2,5})/) || [])[1];
    if (q) {
      q = q.toLowerCase().slice(0, 2);
      if (q === 'id') q = 'in';
      if (SUPPORTED.indexOf(q) >= 0) return q;
    }
    var want = (S.lang || '').toLowerCase();
    if (want && SUPPORTED.indexOf(want) >= 0) return want;
    var g = GPX.lang();
    if (g) {
      g = String(g).toLowerCase();
      if (g === 'id') g = 'in';
      if (SUPPORTED.indexOf(g) >= 0) return g;
    }
    var nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
    if (nav === 'id') nav = 'in';
    return SUPPORTED.indexOf(nav) >= 0 ? nav : 'en';
  }

  /* ============ GamePix SDK adapter (v3, verified against partners.gamepix.com/sdk/doc/javascript) ============ */
  var GPX = (function () {
    /* The network SDK only serves inside the network's own player. On our domain, and on
       local previews, the adapter is inert: no lifecycle, no ads, no pause handling. The
       package still ships the SDK tag exactly as the network requires it. */
    var host = (location.hostname || '').toLowerCase();
    var ours = /(^|\.)boxgames\.online$/.test(host) || host === 'localhost' || host === '127.0.0.1' || location.protocol === 'file:';
    var g = (!ours && typeof window.GamePix !== 'undefined' && window.GamePix) ? window.GamePix : null;
    function safe(fn) { try { return fn(); } catch (e) { return null; } }
    return {
      present: !!g,
      loading: function (p) { if (g && g.lifecycle && g.lifecycle.loading) safe(function () { g.lifecycle.loading(p); }); },
      loaded: function () {
        if (g && g.lifecycle && g.lifecycle.loaded) return Promise.resolve(safe(function () { return g.lifecycle.loaded(); })).catch(function () {});
        return Promise.resolve();
      },
      gameStart: function () { if (g && g.lifecycle && g.lifecycle.gameStart) safe(function () { g.lifecycle.gameStart(); }); },
      lang: function () { return (g && g.lang) ? safe(function () { return g.lang(); }) : null; },
      on: function (ev, cb) { if (g && g.events && g.events.on) safe(function () { g.events.on(ev, cb); }); },
      happy: function (ty) { if (g && g.happyMoment) safe(function () { g.happyMoment(ty); }); },
      sad: function (ty) { if (g && g.sadMoment) safe(function () { g.sadMoment(ty); }); },
      interstitial: function () {
        if (g && g.ads && g.ads.interstitial) return Promise.resolve(safe(function () { return g.ads.interstitial(); })).then(function (r) { return r || { success: false }; }).catch(function () { return { success: false }; });
        return Promise.resolve({ success: false });
      },
      reward: function () {
        if (g && g.ads && g.ads.reward) return Promise.resolve(safe(function () { return g.ads.reward(); })).then(function (r) { return r || { success: false }; }).catch(function () { return { success: false }; });
        return Promise.resolve({ success: false });
      }
    };
  })();

  /* One rule for every ad-backed control: anything that trades a view for a reward carries
     data-ad, and is removed outright whenever the network adapter is inert, so a dead
     "watch ad" button can never reach a player. A control added later only has to be tagged. */
  function stripAdUI(root) {
    if (GPX.present) return;
    var els = (root || document).querySelectorAll('[data-ad]');
    for (var i = els.length - 1; i >= 0; i--) { if (els[i].parentNode) els[i].parentNode.removeChild(els[i]); }
  }
  stripAdUI(document);

  /* ============ sound + haptics ============ */
  var Sfx = {
    ctx: null, buf: {}, muted: false,
    load: function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return Promise.resolve();
      try { this.ctx = new AC(); } catch (e) { return Promise.resolve(); }
      var self = this;
      return Promise.all(['move', 'block', 'win'].map(function (n) {
        return fetch(sfxURL(n)).then(function (r) { return r.arrayBuffer(); })
          .then(function (b) { return self.ctx.decodeAudioData(b); })
          .then(function (b) { self.buf[n] = b; }).catch(function () {});
      }));
    },
    play: function (n) {
      if (!this.ctx || this.muted || !this.buf[n]) return;
      try {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        var src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
        src.buffer = this.buf[n];
        gain.gain.value = n === 'win' ? 0.45 : 0.3;
        src.connect(gain); gain.connect(this.ctx.destination); src.start();
      } catch (e) {}
    },
    setMuted: function (m) { this.muted = !!m; }
  };
  function buzz(pattern) { if (S.haptics && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} } }

  /* ============ screens ============ */
  var cur = 'home';
  function show(name) {
    cur = name;
    $$('.screen').forEach(function (s) { s.classList.remove('on'); });
    var el = $('#s-' + name); if (el) el.classList.add('on');
    if (name === 'levels') renderLevels();
    if (name === 'shop') renderShop();
    if (name === 'settings') renderSettings();
    if (name !== 'game') setBackdrop(0);
    if (name === 'home') renderHome();
  }
  var PHOTOS = ['coral', 'reef', 'school', 'turtle'];
  function photoURL(name) {
    var e = window.EMBED && window.EMBED.uw && window.EMBED.uw[name];
    return e || ('assets/uw/' + name + '.webp');
  }
  function sfxURL(n) {
    var e = window.EMBED && window.EMBED.sfx && window.EMBED.sfx[n];
    return e || ('assets/sfx/sfx_' + n + '.wav');
  }
  function setBackdrop(levelId) {
    var bg = $('#bg');
    if (levelId && A.isSeaLevel(levelId)) {
      var p = PHOTOS[Math.floor((levelId - 1) / 100) % PHOTOS.length];
      bg.style.setProperty('--photo', 'url(' + photoURL(p) + ')');
      bg.classList.add('sea');
    } else bg.classList.remove('sea');
  }

  /* ============ home ============ */
  function renderHome() {
    $('#home-coins-n').textContent = S.coins;
    $('#btn-play').textContent = S.furthest > 1 ? t('continue_level', Math.min(S.furthest, Store.count)) : t('play');
    $('#home-progress').textContent = t('progress', doneCount(), Store.count);
  }

  /* ============ levels screen ============ */
  var PAGE = 50, page = 0;
  function renderLevels() {
    $('#lv-title').textContent = t('all_levels');
    var pages = Math.max(1, Math.ceil(Store.count / PAGE));
    page = Math.min(page, pages - 1);
    var from = page * PAGE + 1, to = Math.min(Store.count, from + PAGE - 1);
    var html = '';
    for (var id = from; id <= to; id++) {
      var st = starsOf(id), locked = id > S.furthest;
      var cls = 'lv' + (locked ? ' locked' : st > 0 ? ' done' : '') + (!locked && id === S.furthest ? ' now' : '');
      html += '<button class="' + cls + '" data-lv="' + id + '">' + id +
        (st > 0 ? '<span class="st">' + '★'.repeat(st) + '</span>' : '') + '</button>';
    }
    $('#lv-grid').innerHTML = html;
    $('#lv-page').textContent = (page + 1) + ' / ' + pages;
    $('#lv-prev').disabled = page === 0;
    $('#lv-next').disabled = page >= pages - 1;
    $$('#lv-grid .lv').forEach(function (b) {
      b.onclick = function () {
        var id = parseInt(b.dataset.lv, 10);
        if (id > S.furthest) return;
        startLevel(id);
      };
    });
  }

  /* ============ shop ============ */
  function renderShop() {
    $('#shop-title').textContent = t('shop');
    $('#shop-coins').textContent = S.coins;
    var tier = Eco.tier(Store.get(Math.min(S.furthest, Store.count)).paths.length);
    var sa = $('#shop-ad-t'), ss = $('#shop-ad-s');
    if (sa) sa.textContent = t('watch_for_coins', Eco.adCoins(tier));
    if (ss) ss.textContent = t('shop');
    $('#shop-prices').innerHTML =
      row(t('hint'), Eco.hintCost(tier)) + row(t('skip_level_short'), Eco.skipCost(tier)) + row(t('grid'), Eco.gridCost(tier));
    $('#shop-note').textContent = t('about_body');
    function row(a, b) { return '<div class="price-row"><span>' + a + '</span><b>' + b + ' <span class="coin" style="width:11px;height:11px"></span></b></div>'; }
  }
  if ($('#shop-ad')) $('#shop-ad').onclick = function () {
    raceAd(GPX.reward(), 15000, { success: false }).then(function (r) {
      if (!r || !r.success) { toast(t('ad_not_ready')); return; }
      var tier = Eco.tier(Store.get(Math.min(S.furthest, Store.count)).paths.length);
      S.coins += Eco.adCoins(tier); save(); renderShop(); renderHome(); hud();
      toast(t('coins_earned', Eco.adCoins(tier)));
    });
  };

  /* ============ settings ============ */
  function renderSettings() {
    $('#set-title').textContent = t('settings');
    $('#set-sound-l').textContent = t('sound');
    $('#set-haptics-l').textContent = t('haptics');
    $('#set-lang-l').textContent = t('language');
    $('#set-about-l').textContent = t('about');
    $('#set-about-b').textContent = t('about_body');
    $('#set-version').textContent = t('version_n', CFG.VERSION + ' (web)');
    $('#set-reset').textContent = t('reset_progress');
    $('#set-sound').classList.toggle('on', S.sound);
    $('#set-haptics').classList.toggle('on', S.haptics);
    $('#lang-list').innerHTML = window.LANG_NAMES.map(function (l) {
      return '<button data-lang="' + l[0] + '" class="' + (l[0] === S.lang ? 'on' : '') + '">' + l[1] + '</button>';
    }).join('');
    $$('#lang-list button').forEach(function (b) {
      b.onclick = function () { S.lang = b.dataset.lang; save(); applyLang(); renderSettings(); };
    });
  }
  $('#set-sound').onclick = function () { S.sound = !S.sound; save(); Sfx.setMuted(!S.sound); renderSettings(); if (S.sound) Sfx.play('move'); };
  $('#set-haptics').onclick = function () { S.haptics = !S.haptics; save(); renderSettings(); buzz(12); };
  $('#set-reset').onclick = function () {
    openSheet('<h3>' + t('reset_progress') + '</h3><p>' + t('reset_confirm') + '</p>' +
      '<button class="btn primary" data-act="yes">' + t('reset_yes') + '</button>' +
      '<button class="btn ghost" data-act="no">' + t('cancel') + '</button>', {
      yes: function () {
        S.coins = CFG.START_COINS; S.furthest = 1; S.stars = ''; save(); closeSheet(); applyLang(); renderSettings();
      },
      no: closeSheet
    });
  };

  /* ============ toast / sheet ============ */
  var toastTimer = 0;
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.classList.remove('hide');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hide'); }, 1900);
  }
  var modalOpen = false;
  function openSheet(html, acts) {
    var sheet = $('#sheet'); sheet.innerHTML = html;
    stripAdUI(sheet);
    $('#overlay').classList.remove('hide'); modalOpen = true;
    $$('#sheet [data-act]').forEach(function (b) {
      b.onclick = function () { var fn = acts && acts[b.dataset.act]; if (fn) fn(); };
    });
  }
  function closeSheet() { $('#overlay').classList.add('hide'); $('#sheet').innerHTML = ''; modalOpen = false; }

  /* ============ board rendering ============ */
  var canvas = $('#board'), ctx = canvas.getContext('2d');
  var view = { zoom: 1, panX: 0, panY: 0 };
  var G = null, paused = false, raf = 0, winTimer = 0, adInFlight = false;

  function cellSize(bw, bh) {
    var lv = G.level;
    return Math.min(bw / lv.cols, bh / lv.rows, CFG.MAX_CELL);
  }
  function geom() {
    var bw = canvas.clientWidth, bh = canvas.clientHeight, lv = G.level;
    var bc = cellSize(bw, bh);
    return { bw: bw, bh: bh, bc: bc, ox: (bw - bc * lv.cols) / 2, oy: (bh - bc * lv.rows) / 2 };
  }
  function posAt(p, x) {
    var a = [0, 0], b = [0, 0], i = Math.floor(x), fr = x - i;
    G.board.trackPoint(p, i, a); G.board.trackPoint(p, i + 1, b);
    return [a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr];
  }
  function headTri(p, s) {
    var sp = G.level.paths[p], n = sp.cells.length;
    var x = s + (n - 1), i = Math.floor(x), fr = x - i;
    var a = [0, 0], b = [0, 0];
    G.board.trackPoint(p, i, a); G.board.trackPoint(p, i + 1, b);
    var hx = a[1] + (b[1] - a[1]) * fr, hy = a[0] + (b[0] - a[0]) * fr;
    var dx = DC[sp.dir], dy = DR[sp.dir];
    var tx = hx + dx * 0.5, ty = hy + dy * 0.5;
    var bx = hx - dx * 0.02, by = hy - dy * 0.02;
    var wd = 0.36;
    return [[tx, ty], [bx - dy * wd, by + dx * wd], [bx + dy * wd, by - dx * wd]];
  }
  function strokeBody(p, s) {
    var sp = G.level.paths[p], n = sp.cells.length, a = [0, 0];
    if (s <= 0) {
      for (var i = 0; i < n; i++) {
        G.board.trackPoint(p, i, a);
        if (i === 0) ctx.moveTo(a[1], a[0]); else ctx.lineTo(a[1], a[0]);
      }
      return;
    }
    var start = posAt(p, s);
    ctx.moveTo(start[1], start[0]);
    var j = Math.ceil(s), end = s + n - 1, last = Math.floor(end);
    for (; j <= last; j++) { G.board.trackPoint(p, j, a); ctx.lineTo(a[1], a[0]); }
    var e = posAt(p, end);
    ctx.lineTo(e[1], e[0]);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function revealProgress() {
    if (!G || G.wonAt < 0) return 0;
    return Math.max(0, Math.min(1, (G.frame - G.wonAt) / 600));
  }

  function drawBoard(ts) {
    if (!G) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var bw = canvas.clientWidth, bh = canvas.clientHeight;
    if (canvas.width !== Math.round(bw * dpr) || canvas.height !== Math.round(bh * dpr)) {
      canvas.width = Math.round(bw * dpr); canvas.height = Math.round(bh * dpr);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var g = geom(), lv = G.level, W = lv.cols, H = lv.rows;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(view.panX, view.panY);
    ctx.scale(view.zoom, view.zoom);
    ctx.translate(g.ox, g.oy);
    ctx.scale(g.bc, g.bc);

    var sea = A.isSeaLevel(lv.id);
    // soft drop shadow + card
    ctx.fillStyle = 'rgba(66,27,134,0.10)';
    roundRect(0, 0.16, W, H, 0.4); ctx.fill();
    ctx.fillStyle = sea ? 'rgba(255,255,255,0.74)' : '#F9F8FE';
    roundRect(0, 0, W, H, 0.4); ctx.fill();
    ctx.lineWidth = 0.05; ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    roundRect(0.025, 0.025, W - 0.05, H - 0.05, 0.4); ctx.stroke();

    // dots / strong grid
    if (G.showGrid) {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.04;
      ctx.beginPath();
      for (var r0 = 0; r0 <= H; r0++) { ctx.moveTo(0, r0); ctx.lineTo(W, r0); }
      for (var c0 = 0; c0 <= W; c0++) { ctx.moveTo(c0, 0); ctx.lineTo(c0, H); }
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      for (var r1 = 0; r1 < H; r1++) for (var c1 = 0; c1 < W; c1++) { ctx.beginPath(); ctx.arc(c1 + 0.5, r1 + 0.5, 0.10, 0, 6.2832); ctx.fill(); }
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      for (var r2 = 0; r2 < H; r2++) for (var c2 = 0; c2 < W; c2++) { ctx.beginPath(); ctx.arc(c2 + 0.5, r2 + 0.5, 0.05, 0, 6.2832); ctx.fill(); }
    }

    // creature reveal on a win
    if (G.won && A.isCreatureLevel(lv.id)) {
      var pr = revealProgress(), e = 1 - (1 - pr) * (1 - pr);
      for (var pi = 0; pi < lv.paths.length; pi++) {
        var cells = lv.paths[pi].cells;
        for (var ki = 0; ki < cells.length; ki++) {
          var rr = Math.floor(cells[ki] / W), cc = cells[ki] % W;
          var f = (rr + 0.5) / H;
          var col = mix('#1ED3C0', '#7A4FE0', f);
          ctx.globalAlpha = 0.28 + 0.72 * e;
          var inset = (1 - e) * 0.34;
          ctx.fillStyle = col;
          roundRect(cc + 0.08 + inset, rr + 0.08 + inset, 0.84 - 2 * inset, 0.84 - 2 * inset, 0.22); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    var now = G.frame || 0;
    var pulse = (Math.sin(now / 1000 * 2 * Math.PI * 1.4) + 1) / 2;

    // static snakes
    for (var p = 0; p < lv.paths.length; p++) {
      if (!G.board.alive[p]) continue;
      if (lv.twist === 3 && !G.visible[p]) {
        ctx.fillStyle = '#D9D6FC';
        var cs = lv.paths[p].cells;
        for (var k2 = 0; k2 < cs.length; k2++) {
          var r3 = Math.floor(cs[k2] / W), c3 = cs[k2] % W;
          roundRect(c3 + 0.06, r3 + 0.06, 0.88, 0.88, 0.25); ctx.fill();
        }
        continue;
      }
      var color = COLORS[p % COLORS.length];
      var sh = G.shaking.get(p), dx = 0, dy = 0;
      if (sh != null) {
        var tt = (now - sh) / 1000 / CFG.SHAKE_SECONDS;
        var amp = Math.sin(tt * 2 * Math.PI * 3) * Math.max(0, 1 - tt) * 0.16;
        dx = DC[lv.paths[p].dir] * amp; dy = DR[lv.paths[p].dir] * amp;
      }
      ctx.save();
      if (dx || dy) ctx.translate(dx, dy);
      if (G.hinted === p) {
        ctx.beginPath(); strokeBody(p, 0);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(23,193,176,' + (0.25 + 0.35 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 0.42 * (1.9 + 0.5 * pulse); ctx.stroke();
      }
      ctx.beginPath(); strokeBody(p, 0);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = color; ctx.lineWidth = 0.42; ctx.stroke();
      var tri = headTri(p, 0);
      ctx.beginPath(); ctx.moveTo(tri[0][0], tri[0][1]); ctx.lineTo(tri[1][0], tri[1][1]); ctx.lineTo(tri[2][0], tri[2][1]); ctx.closePath();
      ctx.fillStyle = color; ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fill();
      ctx.restore();
    }

    // sliding snakes
    G.moving.forEach(function (start, p2) {
      var s = (now - start) / 1000 * speedOf(p2);
      ctx.beginPath(); strokeBody(p2, s);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = COLORS[p2 % COLORS.length]; ctx.lineWidth = 0.42; ctx.stroke();
      var tri2 = headTri(p2, s);
      ctx.beginPath(); ctx.moveTo(tri2[0][0], tri2[0][1]); ctx.lineTo(tri2[1][0], tri2[1][1]); ctx.lineTo(tri2[2][0], tri2[2][1]); ctx.closePath();
      ctx.fillStyle = COLORS[p2 % COLORS.length]; ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fill();
    });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function mix(a, b, f) {
    function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
    var A1 = hex(a), B1 = hex(b);
    return 'rgb(' + Math.round(A1[0] + (B1[0] - A1[0]) * f) + ',' + Math.round(A1[1] + (B1[1] - A1[1]) * f) + ',' + Math.round(A1[2] + (B1[2] - A1[2]) * f) + ')';
  }
  function speedOf(p) { return Math.max(CFG.SLIDE_CELLS_PER_SEC, G.board.exitLength(p) / CFG.SLIDE_MAX_SECONDS); }

  /* ============ game state ============ */
  function startLevel(id) {
    id = Math.min(Math.max(1, id), Store.count);
    var level = Store.get(id);
    G = {
      id: id, level: level, board: new Board(level),
      moving: new Map(), shaking: new Map(),
      lives: CFG.LIVES, mistakes: 0, hinted: -1,
      won: false, wonAt: -1, failed: false, failReason: 0,
      movesLeft: level.twist === 1 ? level.twistParam : 0,
      timeLeft: level.twist === 2 ? level.twistParam : 0,
      visible: level.paths.map(function () { return true; }),
      frame: 0, lastTs: 0, hintsUsed: 0, gridUses: 0, showGrid: false,
      lastBlocker: -1, reward: 0, stars: 0, doubled: false, adShown: false
    };
    refreshFog();
    var sess = S.session;
    if (sess && parseInt(sess.id, 10) === id && sess.removed && sess.removed.length && sess.removed.length < level.paths.length) {
      for (var si = 0; si < sess.removed.length; si++) {
        var sp = parseInt(sess.removed[si], 10);
        if (sp >= 0 && sp < level.paths.length && G.board.alive[sp]) G.board.remove(sp);
      }
      if (typeof sess.mistakes === 'number') { G.mistakes = sess.mistakes; G.lives = Math.max(1, CFG.LIVES - sess.mistakes); }
      if (level.twist === 1 && typeof sess.movesLeft === 'number') G.movesLeft = Math.max(0, sess.movesLeft);
      refreshFog();
    }
    view.zoom = 1; view.panX = 0; view.panY = 0;
    setBackdrop(id);
    closeSheet(); clearTimeout(winTimer);
    show('game');
    $('#g-level').textContent = t('level_n', id);
    var chip = $('#g-chip');
    if (level.twist === 1) { chip.className = 'chip moves'; chip.textContent = t('moves_chip', G.movesLeft); chip.classList.remove('hide'); }
    else if (level.twist === 3) { chip.className = 'chip fog'; chip.textContent = t('fog_chip'); chip.classList.remove('hide'); }
    else chip.classList.add('hide');
    var chip2 = $('#g-chip2');
    if (Eco.tier(level.paths.length) === 2) { chip2.textContent = t('peak_chip'); chip2.classList.remove('hide'); } else chip2.classList.add('hide');
    var intro = level.twist === 1 ? t('twist_moves', level.twistParam)
      : level.twist === 2 ? t('twist_time', level.twistParam)
        : level.twist === 3 ? t('twist_fog')
          : (id === 1 ? t('tutorial') : '');
    if (intro) toast(intro);
    hud();
    GPX.gameStart();
    requestFrame();
  }
  function refreshFog() {
    if (!G || G.level.twist !== 3) return;
    for (var p = 0; p < G.visible.length; p++) G.visible[p] = G.board.alive[p] && G.board.exposed(p);
  }
  function useMove() {
    if (G.level.twist !== 1) return;
    G.movesLeft--;
    if (G.movesLeft <= 0 && G.board.aliveCount > 0 && !G.failed) fail(1);
  }
  function tapAt(x, y) {
    if (!G || G.won || G.failed || modalOpen || paused) return;
    var p = G.board.pick(x, y);
    if (p < 0) return;
    if (G.level.twist === 3 && !G.visible[p]) return;
    if (G.hinted === p) G.hinted = -1;
    if (G.board.isFree(p)) {
      G.board.remove(p);
      G.moving.set(p, performance.now());
      refreshFog();
      Sfx.play('move'); buzz(8);
      useMove();
      recordSession();
    } else {
      G.shaking.set(p, performance.now());
      G.lastBlocker = G.board.blocker(p);
      G.mistakes++; G.lives--;
      Sfx.play('block'); buzz([18]);
      if (G.lives <= 0) fail(0);
      useMove();
    }
    hud(); requestFrame();
  }
  function tickGame() {
    var now = performance.now();
    var dt = G.lastTs ? Math.min(0.12, (now - G.lastTs) / 1000) : 0;
    G.lastTs = now; G.frame = now;
    var busy = false;
    G.moving.forEach(function (start, p) {
      if ((now - start) / 1000 * speedOf(p) >= G.board.exitLength(p)) G.moving.delete(p); else busy = true;
    });
    G.shaking.forEach(function (start, p) {
      if ((now - start) / 1000 >= CFG.SHAKE_SECONDS) G.shaking.delete(p); else busy = true;
    });
    if (G.level.twist === 2 && cur === 'game' && !G.won && !G.failed && !modalOpen && !paused) {
      G.timeLeft = Math.max(0, G.timeLeft - dt);
      updateTimer();
      if (G.timeLeft <= 0) fail(2); else busy = true;
    }
    if (G.hinted >= 0) busy = true;
    if (G.won && A.isCreatureLevel(G.id) && revealProgress() < 1) busy = true;
    if (G.board.aliveCount === 0 && G.moving.size === 0 && !G.failed && !G.won) win();
    return busy;
  }
  function loop() {
    raf = 0;
    if (!G || cur !== 'game') return;
    var busy = tickGame();
    drawBoard();
    if (busy && !modalOpen) requestFrame();
  }
  function requestFrame() { if (!raf) raf = requestAnimationFrame(loop); }

  function win() {
    G.won = true; G.wonAt = performance.now();
    G.stars = G.mistakes === 0 ? 3 : G.mistakes === 1 ? 2 : 1;
    var tier = Eco.tier(G.level.paths.length);
    var before = starsOf(G.id);
    var coins = Eco.replayReward(tier, before, G.stars);
    S.coins += coins; G.reward = coins;
    setStars(G.id, G.stars);
    if (G.id + 1 > S.furthest) S.furthest = Math.min(G.id + 1, Store.count);
    S.session = null;
    save();
    Sfx.play('win');
    GPX.happy('level_complete');
    hud();
    winTimer = setTimeout(showWin, A.isCreatureLevel(G.id) ? 1150 : 620);
  }
  function fail(reason) {
    if (!G || G.won || G.failed) return;
    G.failed = true; G.failReason = reason;
    S.session = null; save();
    GPX.sad(reason === 0 ? 'game_over' : 'level_failed');
    setTimeout(showFail, 420);
  }

  function starsHtml(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < n ? '<span>★</span>' : '<span class="off">★</span>';
    return s;
  }
  function showWin() {
    if (!G || !G.won || cur !== 'game') return;
    var nextId = G.id + 1;
    var canNext = nextId <= Store.count;
    openSheet(
      '<h3>' + t('win_title') + '</h3>' +
      '<div class="stars">' + starsHtml(G.stars) + '</div>' +
      '<div class="coins-line"><span class="coin"></span>' + t('coins_earned', G.reward) + '</div>' +
      (canNext ? '<button class="btn primary" data-act="next">' + t('next_level') + '</button>' : '') +
      '<button class="btn ghost" data-act="double" data-ad>' + t('double_coins') + '</button>' +
      '<button class="btn ghost" data-act="again">' + t('restart') + '</button>' +
      '<button class="btn ghost" data-act="home">' + t('home') + '</button>',
      {
        next: function () { closeSheet(); maybeInterstitial().then(function () { startLevel(nextId); }); },
        double: function () {
          raceAd(GPX.reward(), 15000, { success: false }).then(function (r) {
            if (!r || !r.success) { toast(t('ad_not_ready')); return; }
            S.coins += G.reward; save(); hud(); toast(t('coins_earned', G.reward));
            closeSheet(); if (canNext) startLevel(nextId); else show('home');
          });
        },
        again: function () { closeSheet(); startLevel(G.id); },
        home: function () { closeSheet(); maybeInterstitial().then(function () { show('home'); }); }
      }
    );
  }
  function showFail() {
    if (!G || !G.failed || cur !== 'game') return;
    var title = G.failReason === 1 ? t('fail_moves') : G.failReason === 2 ? t('fail_time') : t('fail_title');
    var tier = Eco.tier(G.level.paths.length);
    var skip = Eco.skipCost(tier);
    var nextId = Math.min(G.id + 1, Store.count);
    openSheet(
      '<h3>' + title + '</h3><p>' + t('fail_note') + '</p>' +
      (G.failReason === 0 ? '<button class="btn ghost" data-act="lives" data-ad>' + t('more_lives', CFG.MORE_LIVES_FROM_AD) + '</button>' : '') +
      '<button class="btn primary" data-act="retry">' + t('restart_level') + '</button>' +
      '<button class="btn ghost" data-act="skip">' + t('skip_coins', skip) + '</button>' +
      '<button class="btn ghost" data-act="home">' + t('home') + '</button>',
      {
        lives: function () {
          raceAd(GPX.reward(), 15000, { success: false }).then(function (r) {
            if (!r || !r.success) { toast(t('ad_not_ready')); return; }
            closeSheet();
            G.lives += CFG.MORE_LIVES_FROM_AD; G.failed = false; G.failReason = 0;
            if (G.level.twist === 1) G.movesLeft = Math.max(G.movesLeft, 1);
            hud(); requestFrame();
          });
        },
        retry: function () { closeSheet(); maybeInterstitial().then(function () { startLevel(G.id); }); },
        skip: function () {
          if (S.coins < skip) { toast(t('not_enough')); return; }
          S.coins -= skip; if (nextId > S.furthest) S.furthest = nextId; save();
          closeSheet(); startLevel(nextId);
        },
        home: function () { closeSheet(); show('home'); }
      }
    );
  }
  var winsSinceAd = 0;
  /* An ad call must never hold the game hostage: if the SDK does not answer, move on.
     The SDK pauses the game for an ad and resumes it afterwards; when no player answers the
     resume never arrives, so the call settling is what clears the pause. */
  function adOnScreen() {
    var f = document.querySelectorAll('iframe');
    for (var i = 0; i < f.length; i++) {
      var r = f[i].getBoundingClientRect();
      if (r.width > 120 && r.height > 120) return true;
    }
    return !!document.querySelector('[id*="gamepix" i], [class*="gamepix" i], [id*="gpx" i]');
  }
  function raceAd(p, ms, fallback) {
    adInFlight = true;
    var timedOut = false;
    var timer = new Promise(function (res) { setTimeout(function () { timedOut = true; res(fallback); }, ms); });
    return Promise.race([p, timer])
      .catch(function () { return fallback; })
      .then(function (r) {
        /* The call has not answered but an ad is still on screen: keep the pause and let the
           SDK's resume, or the ceiling, lift it. Clearing here would run the level behind the ad. */
        if (timedOut && adOnScreen()) return r;
        adInFlight = false;
        clearTimeout(pauseWatchdog); clearTimeout(pauseCeiling);
        clearPause();
        return r;
      });
  }
  function maybeInterstitial() {
    winsSinceAd++;
    if (winsSinceAd < 2 || !GPX.present) return Promise.resolve();
    winsSinceAd = 0;
    return raceAd(GPX.interstitial(), 4000, { success: false }).then(function () {});
  }

  /* ============ tools ============ */
  function tier() { return Eco.tier(G.level.paths.length); }
  function doHint() {
    if (!G || G.won || G.failed || modalOpen) return;
    var free = Eco.freeHints(G.id);
    if (G.hintsUsed >= free) {
      var cost = Eco.hintCost(tier());
      if (S.coins < cost) { toast(t('not_enough')); return; }
      S.coins -= cost; save(); hud();
    }
    var p = -1;
    for (var i = 0; i < G.board.alive.length; i++) {
      if (G.board.alive[i] && (G.level.twist !== 3 || G.visible[i]) && G.board.isFree(i)) { p = i; break; }
    }
    if (p < 0) return;
    G.hinted = p; G.hintsUsed++;
    buzz(10); requestFrame();
  }
  function doGrid() {
    if (!G || G.won || G.failed || modalOpen) return;
    if (G.showGrid) { G.showGrid = false; hud(); requestFrame(); return; }
    if (G.gridUses >= CFG.GRID_USES_PER_LEVEL) { toast(t('not_enough')); return; }
    var free = Eco.freeGrid(G.id);
    if (G.gridUses >= free) {
      var cost = Eco.gridCost(tier());
      if (S.coins < cost) { toast(t('not_enough')); return; }
      S.coins -= cost; save();
    }
    G.gridUses++; G.showGrid = true; hud(); requestFrame();
  }
  function hud() {
    if (!G) return;
    $('#g-arrows').textContent = G.board.aliveCount;
    var hearts = '';
    for (var i = 0; i < Math.max(0, G.lives); i++) hearts += '♥';
    for (var j = G.lives; j < CFG.LIVES; j++) if (j >= 0) hearts += '<span style="opacity:.22">♥</span>';
    $('#g-lives').innerHTML = '<span class="hearts">' + hearts + '</span>';
    $('#g-coins-n').textContent = S.coins;
    var chip = $('#g-chip');
    if (G.level.twist === 1) chip.textContent = t('moves_chip', Math.max(0, G.movesLeft));
    var timer = $('#g-timer');
    if (G.level.twist === 2) { timer.classList.remove('hide'); updateTimer(); } else timer.classList.add('hide');
    var freeHints = Eco.freeHints(G.id);
    $('#t-hint-n').textContent = G.hintsUsed < freeHints ? String(freeHints - G.hintsUsed) : String(Eco.hintCost(tier()));
    $('#t-restart-n').textContent = t('restart');
    var freeGrid = Eco.freeGrid(G.id);
    $('#t-grid-n').textContent = G.gridUses < freeGrid ? String(freeGrid - G.gridUses) : String(Eco.gridCost(tier()));
  }
  function updateTimer() {
    var el = $('#g-timer');
    var s = Math.max(0, Math.ceil(G.timeLeft));
    var m = Math.floor(s / 60), r = s % 60;
    el.innerHTML = '<svg class="sic" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg><b>' + (m > 0 ? m + ':' + (r < 10 ? '0' + r : r) : r + 's') + '</b>';
  }

  /* ============ input on the board ============ */
  var pointers = new Map(), dragStart = null, moved = false, pinch = null;
  function toCell(clientX, clientY) {
    var r = canvas.getBoundingClientRect(), g = geom();
    var x = (clientX - r.left - view.panX) / view.zoom;
    var y = (clientY - r.top - view.panY) / view.zoom;
    return [(x - g.ox) / g.bc, (y - g.oy) / g.bc];
  }
  canvas.addEventListener('pointerdown', function (e) {
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { dragStart = { x: e.clientX, y: e.clientY, px: view.panX, py: view.panY }; moved = false; }
    if (pointers.size === 2) {
      var pts = Array.from(pointers.values());
      pinch = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: view.zoom };
      moved = true;
    }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1 && dragStart) {
      var dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved) { view.panX = dragStart.px + dx; view.panY = dragStart.py + dy; clampPan(); requestFrame(); }
    } else if (pointers.size === 2 && pinch) {
      var pts = Array.from(pointers.values());
      var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      view.zoom = Math.max(1, Math.min(5, pinch.zoom * (d / Math.max(1, pinch.d))));
      clampPan(); requestFrame();
    }
  });
  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size === 0) {
      if (!moved && dragStart) { var c = toCell(e.clientX, e.clientY); tapAt(c[0], c[1]); }
      dragStart = null; pinch = null;
    }
    if (pointers.size < 2) pinch = null;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  function clampPan() {
    var g = geom();
    var mx = (view.zoom - 1) * g.bc * G.level.cols / 2 + 30;
    var my = (view.zoom - 1) * g.bc * G.level.rows / 2 + 30;
    view.panX = Math.max(-mx, Math.min(mx, view.panX));
    view.panY = Math.max(-my, Math.min(my, view.panY));
  }

  /* ============ nav wiring ============ */
  $$('[data-go]').forEach(function (b) { b.onclick = function () { show(b.dataset.go); }; });
  $('#btn-play').onclick = function () { startLevel(Math.min(S.furthest, Store.count)); };
  $('#btn-levels').onclick = function () { page = Math.floor((S.furthest - 1) / PAGE); show('levels'); };
  $('#btn-shop').onclick = function () { show('shop'); };
  $('#home-settings').onclick = function () { show('settings'); };
  $('#home-coins').onclick = function () { show('shop'); };
  $('#g-coins').onclick = function () { show('shop'); };
  $('#lv-prev').onclick = function () { page = Math.max(0, page - 1); renderLevels(); };
  $('#lv-next').onclick = function () { page = page + 1; renderLevels(); };
  $('#t-hint').onclick = doHint;
  $('#t-grid').onclick = doGrid;
  $('#t-restart').onclick = function () { if (G) { S.session = null; save(); startLevel(G.id); } };
  $('#g-back').onclick = function () {
    if (!G) { show('home'); return; }
    if (G.won || G.failed) { closeSheet(); show('home'); return; }
    openSheet('<h3>' + t('leave_title') + '</h3><p>' + t('leave_body') + '</p>' +
      '<button class="btn primary" data-act="stay">' + t('leave_no') + '</button>' +
      '<button class="btn ghost" data-act="go">' + t('leave_yes') + '</button>', {
      stay: closeSheet,
      go: function () { closeSheet(); show('home'); }
    });
  };

  /* ============ language ============ */
  function applyLang() {
    document.documentElement.lang = S.lang;
    document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    $('#home-title').textContent = t('app_name');
    $('#home-tagline').textContent = t('tagline');
    $('#home-coins-n').textContent = S.coins;
    $('#btn-levels').textContent = t('all_levels');
    $('#btn-shop').textContent = t('shop');
    $('#shop-title').textContent = t('shop');
    $('#lv-title').textContent = t('all_levels');
    renderHome();
    if (cur === 'levels') renderLevels();
    if (cur === 'shop') renderShop();
    if (cur === 'settings') renderSettings();
    if (cur === 'game' && G) { $('#g-level').textContent = t('level_n', G.id); hud(); }
  }

  /* ============ lifecycle ============ */
  var pauseWatchdog = 0, pauseCeiling = 0;
  function clearPause() { paused = false; Sfx.setMuted(!S.sound); requestFrame(); }
  function holdPause() {
    paused = true; Sfx.setMuted(true);
    clearTimeout(pauseWatchdog); clearTimeout(pauseCeiling);
    /* A pause with no ad behind it that never gets a resume would leave the board deaf for good. */
    pauseWatchdog = setTimeout(function () { if (!adInFlight) clearPause(); }, 10000);
    /* Last-resort ceiling, well past any real ad: no pause may outlive this, whatever the SDK does. */
    pauseCeiling = setTimeout(clearPause, 45000);
  }
  GPX.on('pause', holdPause);
  GPX.on('resume', function () { clearTimeout(pauseWatchdog); clearTimeout(pauseCeiling); clearPause(); });
  document.addEventListener('visibilitychange', function () {
    paused = document.hidden;
    if (!document.hidden) requestFrame();
  });
  window.addEventListener('resize', function () { requestFrame(); });
  if (window.ResizeObserver) new ResizeObserver(function () { requestFrame(); }).observe($('.boardwrap'));
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  /* ============ boot ============ */
  function b64buf(b64) {
    var bin = atob(b64), n = bin.length, out = new Uint8Array(n);
    for (var i = 0; i < n; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }
  function boot() {
    loadSave();
    S.lang = pickLang();
    Sfx.setMuted(!S.sound);
    GPX.loading(5);
    var dataP;
    if (window.EMBED && window.EMBED.levels) {
      dataP = Promise.resolve([b64buf(window.EMBED.levels), window.EMBED.twists || '']);
    } else {
      dataP = Promise.all([
        fetch('assets/levels.bin').then(function (r) {
          if (!r.ok) throw new Error('levels.bin ' + r.status);
          return r.arrayBuffer();
        }),
        fetch('assets/twists.txt').then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; })
      ]);
    }
    /* The durable save is read before the home screen is drawn, so Continue and the
       completed count are already the restored ones on the first frame. */
    dataP = Promise.all([dataP, restoreSave()]).then(function (r) {
      S.lang = pickLang();
      Sfx.setMuted(!S.sound);
      return r[0];
    });
    dataP.then(function (res) {
      GPX.loading(55);
      Store.init(res[0], res[1]);
      if (!Store.count) throw new Error('empty level data');
      return Sfx.load();
    }).then(function () {
      GPX.loading(90);
      return GPX.loaded();
    }).then(function () {
      GPX.loading(100);
      applyLang();
      show('home');
      $('#loader').classList.add('gone');
      setTimeout(function () { $('#loader').classList.add('hide'); }, 420);
    }).catch(function (err) {
      var l = $('#loader');
      l.innerHTML = '<div class="lwrap"><div class="lmark"></div><p class="tiny" style="max-width:260px;text-align:center">Could not load the game data.<br>' + String(err && err.message || err) + '</p></div>';
    });
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
