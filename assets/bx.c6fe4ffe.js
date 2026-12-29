/* Box Games: the one script. Theme, search, random game, rows, read more, the player. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, L = root.lang || 'en';
  var PRE = L === 'en' ? '/' : '/' + L + '/';
  var TXT = {
    en: { copied: 'Link copied', none: 'No game found' },
    ar: { copied: 'تم نسخ الرابط', none: 'لا توجد لعبة بهذا الاسم' },
    fr: { copied: 'Lien copié', none: 'Aucun jeu trouvé' }
  }[L] || { copied: 'Link copied', none: 'No game found' };
  var $ = function (id) { return doc.getElementById(id); };
  function toast(s) {
    var t = doc.createElement('div'); t.className = 'toast'; t.textContent = s; doc.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800 + Math.min(4000, s.length * 40));
  }

  // ---- install: the site (or, on a game page, that game) as an app, with its own icon
  var deferred = null, ins = $('ins');
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  var standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; offer(); });
  window.addEventListener('appinstalled', function () { try { localStorage.setItem('bg_inst_' + location.pathname, '1'); localStorage.setItem('bg_ins', '1'); } catch (e) {} });
  function seen() { try { return +localStorage.getItem('bg_ins') || 0; } catch (e) { return 0; } }
  function offer() {
    // once, on the first visit, a few seconds in; never again after "later" or after installing
    if (!ins || standalone || seen()) return;
    if (!deferred && !isIOS) return;
    setTimeout(function () {
      if (isIOS && !deferred) { var p = ins.querySelector('p'); p.textContent = p.dataset.ios; $('insy').hidden = true; }
      ins.hidden = false;
    }, 6000);
  }
  function ask() {
    if (deferred) { deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; }); return true; }
    return false;
  }
  if (ins) {
    $('insy').addEventListener('click', function () { ask(); ins.hidden = true; try { localStorage.setItem('bg_ins', '1'); } catch (e) {} });
    $('insn').addEventListener('click', function () { ins.hidden = true; try { localStorage.setItem('bg_ins', '1'); } catch (e) {} });
    if (isIOS) offer();
  }

  // ---- day / night: the visitor's choice wins, otherwise the device's
  var thm = $('thm');
  if (thm) thm.addEventListener('click', function () {
    var cur = root.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    var next = cur === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('bg_theme', next); } catch (e) {}
  });

  // ---- the game list, loaded once when search or random needs it
  var list = null, wait = [];
  function games(cb) {
    if (list) return cb(list);
    wait.push(cb);
    if (wait.length > 1) return;
    fetch('/assets/bx-index-' + L + '.json').then(function (r) { return r.json(); }).then(function (j) {
      list = j; wait.forEach(function (f) { f(list); }); wait = [];
    }).catch(function () { wait = []; });
  }
  var rnd = $('rnd');
  if (rnd) rnd.addEventListener('click', function () {
    games(function (g) { var x = g[Math.floor(Math.random() * g.length)]; location.href = PRE + 'game/' + x[0] + '/'; });
  });

  // ---- search: by name, as you type
  var q = $('q'), res = $('qres'), sel = -1;
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function show(v) {
    if (!v) { res.hidden = true; return; }
    games(function (g) {
      var n = norm(v), hits = g.filter(function (x) { return norm(x[1] + ' ' + (x[4] || '')).indexOf(n) >= 0 || x[0].indexOf(n.replace(/\s+/g, '-')) >= 0; }).slice(0, 12);
      res.innerHTML = hits.length ? hits.map(function (x) {
        return '<a href="' + PRE + 'game/' + x[0] + '/"><img src="' + x[2] + '" alt="" loading="lazy"><span></span></a>';
      }).join('') : '<p></p>';
      var as = res.querySelectorAll('a span');
      hits.forEach(function (x, i) { as[i].textContent = x[1]; });
      if (!hits.length) res.querySelector('p').textContent = TXT.none;
      res.hidden = false; sel = -1;
    });
  }
  if (q) {
    q.addEventListener('input', function () { show(q.value.trim()); });
    q.addEventListener('focus', function () { games(function () {}); if (q.value.trim()) show(q.value.trim()); });
    q.addEventListener('keydown', function (e) {
      var as = res.querySelectorAll('a');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); sel = Math.max(0, Math.min(as.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)));
        as.forEach(function (a, i) { a.classList.toggle('on', i === sel); });
      } else if (e.key === 'Enter' && as.length) { location.href = as[Math.max(0, sel)].href; }
      else if (e.key === 'Escape') { res.hidden = true; q.blur(); }
    });
    doc.addEventListener('click', function (e) { if (!e.target.closest('.srch')) res.hidden = true; });
  }

  // ---- a picture that fails leaves the site's mark behind it
  function broke(i) { if (i.tagName === 'IMG' && !i.hasAttribute('data-src')) i.classList.add('broken'); }
  doc.addEventListener('error', function (e) { broke(e.target); }, true);
  doc.querySelectorAll('img').forEach(function (i) { if (i.complete && i.getAttribute('src') && !i.naturalWidth) broke(i); });

  // ---- pictures inside the game texts load when they come near the screen
  var lazy = doc.querySelectorAll('img[data-src]');
  if (lazy.length) {
    var put = function (i) { i.src = i.getAttribute('data-src'); i.removeAttribute('data-src'); };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { put(e.target); io.unobserve(e.target); } }); }, { rootMargin: '300px 0px' });
      lazy.forEach(function (i) { io.observe(i); });
    } else lazy.forEach(put);
  }

  // ---- long lists (24 Dec 2026): the next 100 games come in by themselves as the visitor nears the end
  // (twice), then the «show more» button does it; every page also has its own address for Google
  var pgr = doc.querySelector('.pgr');
  if (pgr) {
    var grid = pgr.previousElementSibling, auto = 2, busy = false, total = +pgr.dataset.total;
    var more = pgr.querySelector('.pgr-more'), cnt = pgr.querySelector('.pgr-n');
    var next = function () {
      if (busy || !more) return;
      busy = true; var label = more.textContent; more.textContent = pgr.dataset.loading; more.classList.add('busy');
      fetch(more.href, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
        var d = new DOMParser().parseFromString(t, 'text/html');
        var g2 = d.querySelector('.pgr') && d.querySelector('.pgr').previousElementSibling;
        if (!g2) throw 0;
        Array.prototype.slice.call(g2.children).forEach(function (c) { grid.appendChild(doc.importNode(c, true)); });
        var m2 = d.querySelector('.pgr-more');
        cnt.textContent = pgr.dataset.of.replace('{a}', grid.children.length).replace('{b}', total);
        if (m2) { more.href = m2.getAttribute('href'); more.textContent = label; more.classList.remove('busy'); }
        else { more.remove(); more = null; }
        busy = false;
      }).catch(function () { busy = false; if (more) { more.classList.remove('busy'); more.textContent = label; } });
    };
    if (more) more.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); next(); });
    if ('IntersectionObserver' in window) {
      var po = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && auto > 0 && more && !busy) { auto--; next(); }
        if (auto <= 0 || !more) po.disconnect();
      }, { rootMargin: '600px 0px' });
      po.observe(pgr);
    }
    var top = doc.querySelector('.totop');
    if (top) {
      var showTop = function () { top.hidden = window.scrollY < 1200; };
      window.addEventListener('scroll', showTop, { passive: true }); showTop();
      top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }
  }

  // ---- the search page: results as cards, as you type
  var q2 = $('q2');
  if (q2) {
    var box = $('q2res'), pop = $('q2pop');
    var esc = function (x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var run = function () {
      var v = q2.value.trim();
      if (!v) { box.innerHTML = ''; pop.hidden = false; return; }
      games(function (g) {
        var n = norm(v), hits = g.filter(function (x) { return norm(x[1] + ' ' + (x[4] || '')).indexOf(n) >= 0; }).slice(0, 60);
        pop.hidden = true;
        box.innerHTML = hits.length ? hits.map(function (x) {
          return '<a class="cd" href="' + PRE + 'game/' + x[0] + '/"><span class="cd-im"><img src="' + esc(x[5] || x[2]) + '" alt="" width="480" height="360" loading="lazy"></span><span class="cd-t">' + esc(x[1]) + '</span></a>';
        }).join('') : '<p class="none">' + esc(box.dataset.none) + '</p>';
      });
    };
    q2.addEventListener('input', run);
    var qs = new URLSearchParams(location.search).get('q');
    if (qs) { q2.value = qs; run(); }
  }

  // ---- rows: arrows on a computer
  doc.querySelectorAll('.rw').forEach(function (r) {
    var s = r.querySelector('.rw-s'), rtl = root.dir === 'rtl';
    r.querySelectorAll('.rw-l,.rw-r').forEach(function (b) {
      b.addEventListener('click', function () {
        var dir = b.classList.contains('rw-r') ? 1 : -1;
        s.scrollBy({ left: dir * (rtl ? -1 : 1) * s.clientWidth * 0.85, behavior: 'smooth' });
      });
    });
  });

  // ---- read more: the text is always in the page, the button only unfolds it
  doc.querySelectorAll('.bx-more').forEach(function (b) {
    var box = b.closest('.bx-fold');
    if (!box) return;
    if (box.scrollHeight <= box.clientHeight + 40) { box.classList.add('open'); b.hidden = true; return; }
    b.addEventListener('click', function () {
      var open = box.classList.toggle('open');
      b.textContent = open ? b.dataset.less : b.dataset.more;
      if (!open) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  });

  // ---- continue playing: the games this visitor opened, kept in this browser only, shown first on the home page
  (function () {
    var KEY = 'bx_recent', got = [];
    try { got = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { got = []; }
    var m = location.pathname.match(/\/game\/([a-z0-9-]+)\/?$/);
    if (doc.body.classList.contains('pg-game') && m) {
      got = [m[1]].concat(got.filter(function (x) { return x !== m[1]; })).slice(0, 12);
      try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) {}
      return;
    }
    var box = $('recent');
    if (!box || !got.length) return;
    games(function (all) {
      var by = {}; all.forEach(function (x) { by[x[0]] = x; });
      var html = got.filter(function (s) { return by[s]; }).map(function (s) {
        var x = by[s], name = String(x[1]).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
        return '<a class="cd" href="' + PRE + 'game/' + s + '/" title="' + name + '"><span class="cd-im"><img src="' + (x[5] || x[2]) +
          '" alt="' + name + '" width="480" height="360" decoding="async"></span><span class="cd-t" dir="auto">' + name + '</span></a>';
      }).join('');
      if (!html) return;
      box.querySelector('.rw-s').innerHTML = html;
      box.hidden = false;
    });
  })();

  // ---- the player
  var stage = $('stage');
  if (!stage) return;
  var frame = $('gf'), play = $('play');
  var small = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  var ld = $('ld'), ldb = $('ldb'), tick = null;
  function load() {
    if (!frame.src) {
      // the loading screen: the site's name and a bar that fills while the game loads
      var p = 0, t0 = Date.now(), loaded = false;
      ld.hidden = false;
      tick = setInterval(function () { p += (92 - p) * 0.06; ldb.style.width = p.toFixed(1) + '%'; }, 120);
      frame.addEventListener('load', function () {
        if (loaded) return; loaded = true;
        var wait = Math.max(0, 900 - (Date.now() - t0));   // never a flash: the screen shows for a moment at least
        setTimeout(function () {
          clearInterval(tick); ldb.style.width = '100%';
          setTimeout(function () { ld.classList.add('done'); setTimeout(function () { ld.hidden = true; }, 400); }, 250);
        }, wait);
      });
      frame.src = frame.dataset.src;
    }
    stage.classList.add('on');
    awake();
  }
  // the screen stays on while a game is open (23 Dec 2026): taken when the game starts, taken again whenever the
  // visitor comes back to the tab (the browser lets it go when the tab is hidden), let go when the page closes
  var lock = null;
  function awake() {
    if (!('wakeLock' in navigator) || lock || doc.visibilityState !== 'visible' || !stage.classList.contains('on')) return;
    navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }).catch(function () {});
  }
  doc.addEventListener('visibilitychange', awake);
  ['click', 'touchstart'].forEach(function (ev) { stage.addEventListener(ev, awake, { passive: true }); });
  // 28 Dec 2026 (Mohamed): leaving full screen always brings the bar back (it stayed hidden after «hide the bar»),
  // and on a phone the page stops where the bar is in view
  function unhide() {
    stage.classList.remove('nobar'); wide(false);
    if (small) setTimeout(function () { stage.scrollIntoView({ block: stage.offsetHeight > innerHeight * 0.7 ? 'end' : 'center' }); }, 250);
  }
  function full(on) {
    if (on) {
      var el = stage, req = el.requestFullscreen || el.webkitRequestFullscreen;
      var go = function () { stage.classList.add('full'); root.classList.add('lock'); tilt(); };
      if (req) {
        try {
          var p = req.call(el, { navigationUI: 'hide' });
          if (p && p.then) p.then(function () {
            tilt();
          }).catch(go);
        } catch (e) { go(); }
      } else go();
    } else {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
      stage.classList.remove('full', 'rot'); root.classList.remove('lock');
      unhide();   // the game stays in view, ready to play
    }
  }
  // 29 Dec 2026 (Mohamed): a landscape game on a phone held upright turns itself, with no «turn your phone» prompt.
  // The system turns the screen where it can (orientation lock inside full screen). iOS Safari has neither an
  // element full screen nor an orientation lock, so there the picture takes a quarter turn instead and the game
  // fills the screen the visitor is already holding.
  var rotOn = false;
  function rotStyle() {
    if (rotOn) return; rotOn = true;
    var s = doc.createElement('style'); s.id = 'st-rot';
    s.textContent = 'html body .stage.rot{position:fixed!important;inset:auto!important;top:50%!important;left:50%!important;' +
      'width:100vh!important;height:100vw!important;max-height:none!important;border-radius:0!important;overflow:hidden!important;' +
      'transform:translate(-50%,-50%) rotate(90deg)!important;transform-origin:center center!important}';
    doc.head.appendChild(s);
  }
  function turn() {
    if (!isFull() || !small || stage.dataset.portrait === '1' || innerWidth > innerHeight) { stage.classList.remove('rot'); return; }
    rotStyle(); stage.classList.add('rot');
  }
  function tilt() {
    if (!small || stage.dataset.portrait === '1') { stage.classList.remove('rot'); return; }
    var lock = screen.orientation && screen.orientation.lock;
    if (lock) { try { var p = lock.call(screen.orientation, 'landscape'); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    setTimeout(turn, 400);   // the system's turn is not instant; where it happened, turn() leaves the picture alone
  }
  window.addEventListener('resize', turn);
  window.addEventListener('orientationchange', function () { setTimeout(turn, 300); });
  play.addEventListener('click', function () {
    load();
    full(true);   // every game opens over the whole screen; the visitor can come back to the page
    setTimeout(label, 150);
  });
  // 28 Dec 2026 (Mohamed): a controller opens the game too — any button on it presses «play» once
  (function () {
    if (!navigator.getGamepads) return;
    var up = {}, tm = 0;
    function look() {
      if (stage.classList.contains('on')) { clearInterval(tm); return; }
      var L = []; try { L = navigator.getGamepads(); } catch (e) { clearInterval(tm); return; }
      for (var i = 0; i < L.length; i++) {
        var g = L[i]; if (!g) continue;
        var d = false; for (var b = 0; b < g.buttons.length && b < 17; b++) if (g.buttons[b].pressed) d = true;
        if (!d) up[i] = 1; else if (up[i]) { clearInterval(tm); play.click(); frame.addEventListener('load', function () { try { frame.focus(); } catch (e) {} }); return; }
      }
    }
    function begin() { if (!tm) tm = setInterval(look, 80); }
    window.addEventListener('gamepadconnected', begin);
    try { if ([].some.call(navigator.getGamepads(), Boolean)) begin(); } catch (e) {}
  })();
  function isFull() { return !!(doc.fullscreenElement || doc.webkitFullscreenElement) || stage.classList.contains('full'); }
  function label() { var b = $('fs'); b.querySelector('span').textContent = isFull() ? b.dataset.off : b.dataset.on; }
  $('fs').addEventListener('click', function () { if (isFull()) full(false); else { load(); full(true); } setTimeout(label, 120); });
  $('fsx').addEventListener('click', function () { full(false); });
  // the back tab on a phone: shown when the game opens, slides away after 3 s, comes back when the edge is touched
  var tab = $('fsx'), tabT;
  function peek() { tab.classList.remove('away'); clearTimeout(tabT); tabT = setTimeout(function () { tab.classList.add('away'); }, 3000); }
  $('sedge').addEventListener('touchstart', peek, { passive: true });
  $('sedge').addEventListener('mousedown', peek);
  play.addEventListener('click', peek);
  $('fs').addEventListener('click', peek);
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stage.classList.contains('full')) full(false); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    doc.addEventListener(ev, function () { if (!(doc.fullscreenElement || doc.webkitFullscreenElement)) { stage.classList.remove('full'); root.classList.remove('lock'); try { screen.orientation.unlock(); } catch (e) {} unhide(); } label(); });
  });
  // ---- like / dislike: stored by /api/sig (one vote per visitor per game); the visitor's own pick shows at once
  var rt = $('rt');
  if (rt) {
    var gs = rt.dataset.g, key = 'bg_rt_' + gs, mine = 0, likes = null;
    try { mine = +localStorage.getItem(key) || 0; } catch (e) {}
    var paint = function () {
      rt.querySelectorAll('.rt-b').forEach(function (b) { b.classList.toggle('on', +b.dataset.v === mine); });
      var n = rt.querySelector('.rt-n'); n.textContent = likes === null ? '' : String(likes);
    };
    fetch('/api/sig?g=' + encodeURIComponent(gs), { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.react) { likes = j.react.like; paint(); } }).catch(function () {});
    rt.addEventListener('click', function (e) {
      var b = e.target.closest('.rt-b'); if (!b) return;
      var v = +b.dataset.v, nv = mine === v ? 0 : v;
      if (likes !== null) likes += (nv === 1 ? 1 : 0) - (mine === 1 ? 1 : 0);
      mine = nv; try { localStorage.setItem(key, String(mine)); } catch (e2) {}
      paint();
      fetch('/api/sig', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ g: gs, kind: 'react', value: mine }) }).catch(function () {});
    });
    paint();
  }

  var dl = $('dl');
  if (dl) {
    if (standalone) dl.hidden = true;
    dl.addEventListener('click', function () {
      if (ask()) return;
      var L = doc.documentElement.lang;
      // no install prompt: either it is installed already (Chrome then shows "Open in app" in the address bar) or the browser has none
      var done = false; try { done = !!localStorage.getItem('bg_inst_' + location.pathname); } catch (e) {}
      var msg = isIOS ? ($('ins') ? $('ins').querySelector('p').dataset.ios : '') :
        (L === 'ar' ? (done ? 'اللعبة مثبتة بالفعل: افتحها من زر «فتح في التطبيق» في شريط العنوان أو من تطبيقاتك.' : 'لو اللعبة مثبتة بالفعل هتلاقي زر «فتح في التطبيق» في شريط العنوان. لو مش مثبتة: قائمة المتصفح ← «تثبيت».')
         : L === 'fr' ? (done ? "Le jeu est déjà installé : ouvrez-le avec « Ouvrir dans l'application » dans la barre d'adresse." : "Déjà installé ? Utilisez « Ouvrir dans l'application » dans la barre d'adresse. Sinon : menu du navigateur → Installer.")
         : (done ? 'Already installed: open it from “Open in app” in the address bar or from your apps.' : 'Already installed? Use “Open in app” in the address bar. If not: browser menu → Install.'));
      toast(msg);
    });
  }
  var hb = $('hb'), sb = $('sb');
  if (hb) hb.addEventListener('click', function () { stage.classList.add('nobar'); });
  if (sb) sb.addEventListener('click', function () { stage.classList.remove('nobar'); });
  // 29 Dec 2026 (Mohamed): full screen on a computer keeps a column for the ads; this button (only in the games of WIDE in build.py) gives the game the whole screen.
  // The bar goes too (the small tab at the bottom brings it back), and leaving full screen puts everything back
  var wd = $('wide');
  function wide(on) {
    if (!wd) return;
    stage.classList.toggle('wide', on); wd.querySelector('span').textContent = on ? wd.dataset.off : wd.dataset.on;
    if (on) { stage.classList.add('nobar'); try { frame.focus(); } catch (e) {} }
  }
  if (wd) wd.addEventListener('click', function () { wide(!stage.classList.contains('wide')); });
  // opened as an installed game: start it at once
  if (/[?&]app=1/.test(location.search) || standalone) { load(); stage.classList.add('full'); root.classList.add('lock'); setTimeout(label, 100); }

  // ---- a keyboard game on a phone: say so, offer to send it to the computer
  var touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  var pcn = $('pcn');
  if (pcn && touch) {
    pcn.hidden = false;
    $('pcp').addEventListener('click', function () { pcn.hidden = true; });
    $('pcs').addEventListener('click', function () {
      var u = location.href.split('#')[0].split('?')[0];
      if (navigator.share) navigator.share({ title: doc.title, url: u }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { toast(TXT.copied); });
    });
  }
  // ---- a QR code to open the game on a phone (computer only); the small QR library loads on the first click
  var qrb = $('qrb'), qr = $('qr');
  if (qrb) {
    if (touch) qrb.hidden = true;
    var drawn = false;
    var draw = function () {
      var q = window.qrcode(0, 'M'); q.addData(location.href.split('#')[0].split('?')[0]); q.make();
      $('qrc').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); drawn = true;
    };
    qrb.addEventListener('click', function () {
      qr.hidden = false;
      if (drawn) return;
      if (window.qrcode) return draw();
      var sc = doc.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
      sc.onload = draw; doc.head.appendChild(sc);
    });
    $('qrx').addEventListener('click', function () { qr.hidden = true; });
    qr.addEventListener('click', function (e) { if (e.target === qr) qr.hidden = true; });
  }

  $('shr').addEventListener('click', function () {
    var u = location.href.split('#')[0], t = doc.title;
    if (navigator.share) navigator.share({ title: t, url: u }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { toast(TXT.copied); });
  });
})();

// 26 Dec 2026: our own games that are on Google Play: the store button shows on Android phones only
(function () {
  try {
    if (!/Android/i.test(navigator.userAgent)) return;
    document.querySelectorAll('[data-gp]').forEach(function (a) { a.hidden = false; });
  } catch (e) {}
})();
