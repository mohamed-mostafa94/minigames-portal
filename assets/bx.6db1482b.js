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
    setTimeout(function () { t.remove(); }, 1800);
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

  // ---- pictures inside the game texts load when they come near the screen
  var lazy = doc.querySelectorAll('img[data-src]');
  if (lazy.length) {
    var put = function (i) { i.src = i.getAttribute('data-src'); i.removeAttribute('data-src'); };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { put(e.target); io.unobserve(e.target); } }); }, { rootMargin: '300px 0px' });
      lazy.forEach(function (i) { io.observe(i); });
    } else lazy.forEach(put);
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

  // ---- the player
  var stage = $('stage');
  if (!stage) return;
  var frame = $('gf'), play = $('play');
  var small = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  function load() {
    if (!frame.src) frame.src = frame.dataset.src;
    stage.classList.add('on');
  }
  function full(on) {
    if (on) {
      var el = stage, req = el.requestFullscreen || el.webkitRequestFullscreen;
      var go = function () { stage.classList.add('full'); root.classList.add('lock'); };
      if (req) {
        try {
          var p = req.call(el, { navigationUI: 'hide' });
          if (p && p.then) p.then(function () {
            if (stage.dataset.portrait !== '1' && screen.orientation && screen.orientation.lock && small) screen.orientation.lock('landscape').catch(function () {});
          }).catch(go);
        } catch (e) { go(); }
      } else go();
    } else {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      stage.classList.remove('full'); root.classList.remove('lock');
    }
  }
  play.addEventListener('click', function () {
    load();
    if (small) full(true);   // on a phone the game opens over the whole screen
  });
  $('fs').addEventListener('click', function () { load(); full(true); });
  $('fsx').addEventListener('click', function () { full(false); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stage.classList.contains('full')) full(false); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    doc.addEventListener(ev, function () { if (!(doc.fullscreenElement || doc.webkitFullscreenElement)) { stage.classList.remove('full'); root.classList.remove('lock'); } });
  });
  $('shr').addEventListener('click', function () {
    var u = location.href.split('#')[0], t = doc.title;
    if (navigator.share) navigator.share({ title: t, url: u }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { toast(TXT.copied); });
  });
})();
