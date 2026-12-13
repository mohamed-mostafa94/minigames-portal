/* The visitor rating control on a game page.
 *
 * The page carries one hidden placeholder and nothing else:
 *     <div class="rt-sig" id="rate" data-g="<slug>" hidden></div>
 * Everything the visitor sees - the styles, the five stars, the counts, the copy in each
 * language - is built here, so no page carries a second copy of it.
 *
 * The control stays invisible until /api/sig answers with real numbers. A page whose store
 * is down shows nothing at all rather than a dead control or a row of empty stars.
 *
 * One star per visitor per game and one like/dislike, stored server-side by
 * functions/api/sig.js against a visitor cookie. The visitor's own choice is mirrored in
 * localStorage only so the control can show what they picked.
 */
(function () {
  'use strict';

  var box = document.getElementById('rate');
  if (!box) return;
  var slug = box.getAttribute('data-g');
  if (!slug) return;

  // One vote is enough to show an average: the owner's rule (14 Dec) is that the rating
  // works from the first vote. A game nobody has rated still shows the invitation instead.
  var MIN_VOTES = 1;

  var lang = (document.documentElement.getAttribute('lang') || 'en').slice(0, 2);
  var T = {
    en: {
      q: 'Rate this game',
      first: 'Be the first to rate',
      like: 'Like',
      dislike: 'Dislike',
      star: function (n) { return n + ' of 5'; },
      unit: function (n) { return n === 1 ? '1 rating' : n + ' ratings'; },
      err: 'Could not save that. Try again in a moment.'
    },
    ar: {
      q: 'قيّم هذه اللعبة',
      first: 'كن أول من يقيّم',
      like: 'أعجبني',
      dislike: 'لم يعجبني',
      star: function (n) { return n + ' من 5'; },
      unit: function (n) {
        return n === 1 ? 'تقييم واحد' : n === 2 ? 'تقييمان' : n <= 10 ? n + ' تقييمات' : n + ' تقييماً';
      },
      err: 'تعذّر حفظ التقييم. أعد المحاولة بعد قليل.'
    },
    fr: {
      q: 'Notez ce jeu',
      first: 'Soyez le premier à noter',
      like: "J'aime",
      dislike: "Je n'aime pas",
      star: function (n) { return n + ' sur 5'; },
      unit: function (n) { return n === 1 ? '1 note' : n + ' notes'; },
      err: "Impossible d'enregistrer. Réessayez dans un instant."
    }
  };
  var t = T[lang] || T.en;

  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M12 2.6l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.6l-5.88 3.1 1.12-6.55L2.48 9.52l6.58-.96z"/></svg>';
  var UP = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M2 11h3v10H2zM7 21h9.6a3 3 0 0 0 2.9-2.3l1.4-6A2 2 0 0 0 19 10h-4.6l.7-3.6A2.5 2.5 0 0 0 12.7 3L7 11z"/></svg>';
  var DN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M22 13h-3V3h3zM17 3H7.4a3 3 0 0 0-2.9 2.3l-1.4 6A2 2 0 0 0 5 14h4.6l-.7 3.6A2.5 2.5 0 0 0 11.3 21L17 13z"/></svg>';

  // The styles ride with the script: the placeholder is inert until this runs, so nothing
  // is ever painted unstyled. [hidden] must beat the flex display below.
  var CSS = '.rt-sig{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;margin:12px 12px 0;' +
    'padding:9px 12px;border:1px solid var(--line);border-radius:14px;background:var(--card);' +
    'font-size:13px;line-height:1.45}' +
    '.rt-sig[hidden]{display:none!important}' +
    '.rt-q{color:var(--dim);font-weight:600;font-size:12.5px}' +
    '.rt-stars{display:flex;align-items:center;gap:1px;margin-inline-start:-2px}' +
    '.rt-star{background:none;border:0;padding:3px 2px;line-height:0;cursor:pointer;' +
    'color:var(--mut);opacity:.42;border-radius:6px;touch-action:manipulation}' +
    '.rt-star svg{width:23px;height:23px;display:block;fill:currentColor;transition:transform .12s}' +
    '.rt-star:hover{opacity:.75}' +
    '.rt-star:hover svg{transform:scale(1.14)}' +
    '.rt-star.on,.rt-star.mine{color:#eda93b;opacity:1}' +
    '.rt-star:focus-visible{outline:2px solid var(--acc);outline-offset:1px}' +
    '.rt-n{display:flex;align-items:baseline;gap:6px}' +
    '.rt-n b{font-size:14px;font-weight:800;font-variant-numeric:tabular-nums}' +
    '.rt-n i{font-style:normal;color:var(--mut);font-size:11.5px}' +
    '.rt-n b:empty,.rt-n i:empty{display:none}' +
    '.rt-react{display:flex;gap:8px;margin-inline-start:auto}' +
    '.rt-v{display:inline-flex;align-items:center;gap:6px;background:var(--glass);' +
    'border:1px solid var(--line);color:var(--txt);font:inherit;font-size:12.5px;' +
    'padding:6px 11px;border-radius:999px;cursor:pointer;touch-action:manipulation}' +
    '.rt-v svg{width:15px;height:15px;fill:currentColor}' +
    '.rt-v b{font-weight:600;font-variant-numeric:tabular-nums;opacity:.85}' +
    '.rt-v[aria-pressed="true"]{border-color:var(--acc);color:var(--acc)}' +
    '.rt-v:focus-visible{outline:2px solid var(--acc);outline-offset:2px}' +
    '.rt-msg{flex:1 0 100%;color:var(--dim);font-size:11.5px}' +
    '.rt-msg:empty{display:none}' +
    '@media (max-width:430px){.rt-react{margin-inline-start:0}}';

  var st = document.createElement('style');
  st.setAttribute('data-fx', 'rate');
  st.appendChild(document.createTextNode(CSS));
  document.head.appendChild(st);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  box.textContent = '';
  box.appendChild(el('span', 'rt-q', t.q));

  var group = el('div', 'rt-stars');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', t.q);
  var stars = [];
  for (var i = 1; i <= 5; i++) {
    var b = el('button', 'rt-star');
    b.type = 'button';
    b.setAttribute('data-v', String(i));
    b.setAttribute('aria-label', t.star(i));
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = STAR;
    group.appendChild(b);
    stars.push(b);
  }
  box.appendChild(group);

  var nums = el('div', 'rt-n');
  var avgEl = el('b'), cntEl = el('i');
  nums.appendChild(avgEl);
  nums.appendChild(cntEl);
  box.appendChild(nums);

  var react = el('div', 'rt-react');
  var votes = [];
  [[1, UP, t.like, 'like'], [-1, DN, t.dislike, 'dislike']].forEach(function (spec) {
    var v = el('button', 'rt-v');
    v.type = 'button';
    v.setAttribute('data-v', String(spec[0]));
    v.setAttribute('aria-label', spec[2]);
    v.setAttribute('aria-pressed', 'false');
    v.innerHTML = spec[1] + '<b data-' + spec[3] + '>0</b>';
    react.appendChild(v);
    votes.push(v);
  });
  box.appendChild(react);
  var likeEl = react.querySelector('[data-like]');
  var disEl = react.querySelector('[data-dislike]');
  var msg = el('span', 'rt-msg');
  msg.setAttribute('role', 'status');
  msg.setAttribute('aria-live', 'polite');
  box.appendChild(msg);

  var mine = {};
  try { mine = JSON.parse(localStorage.getItem('bgr:' + slug) || '{}') || {}; } catch (e) { mine = {}; }

  var last = null;
  function paint(d) {
    if (d) last = d;
    var data = last || {};
    var stars_ = data.stars || {}, rc = data.react || {};
    var n = +stars_.count || 0, avg = +stars_.avg || 0;
    // One or two votes is not a rating, it is one or two people. Below MIN_VOTES the block
    // shows the five stars and nothing else, the same as a game nobody has rated.
    var shown = n >= MIN_VOTES;
    // The visitor's own vote lights the stars up to the star they gave, even on a game with
    // too few votes for an average. MIN_VOTES still governs the average and the count, so the
    // general rule does not move: below it nobody is shown a number.
    var myStar = +mine.star || 0;
    // An unrated game says so instead of five dead stars and nothing else.
    if (!shown) { msg.textContent = myStar ? '' : t.first; } else if (msg.textContent === t.first) { msg.textContent = ''; }
    avgEl.textContent = shown ? avg.toFixed(1) : '';
    cntEl.textContent = shown ? t.unit(n) : '';
    stars.forEach(function (s) {
      var v = +s.getAttribute('data-v');
      s.classList.toggle('on', (shown && avg >= v - 0.5) || myStar >= v);
      s.classList.toggle('mine', +mine.star === v);
      s.setAttribute('aria-pressed', +mine.star === v ? 'true' : 'false');
    });
    likeEl.textContent = +rc.like || 0;
    disEl.textContent = +rc.dislike || 0;
    votes.forEach(function (v) {
      v.setAttribute('aria-pressed', +mine.react === +v.getAttribute('data-v') ? 'true' : 'false');
    });
  }

  function send(kind, value) {
    if (box.getAttribute('data-busy')) return;
    box.setAttribute('data-busy', '1');
    msg.textContent = '';
    fetch('/api/sig', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ g: slug, kind: kind, value: value })
    }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).then(function (d) {
      if (kind === 'star') mine.star = value || 0; else mine.react = value || 0;
      try { localStorage.setItem('bgr:' + slug, JSON.stringify(mine)); } catch (e) {}
      paint(d);
    }).catch(function () {
      msg.textContent = t.err;
      paint(null);
    }).then(function () {
      box.removeAttribute('data-busy');
    });
  }

  stars.forEach(function (s) {
    s.addEventListener('click', function () {
      var v = +s.getAttribute('data-v');
      send('star', +mine.star === v ? 0 : v);
    });
  });
  votes.forEach(function (v) {
    v.addEventListener('click', function () {
      var w = +v.getAttribute('data-v');
      send('react', +mine.react === w ? 0 : w);
    });
  });

  fetch('/api/sig?g=' + encodeURIComponent(slug), { credentials: 'same-origin' })
    .then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then(function (d) {
      paint(d);
      box.hidden = false;
    })
    .catch(function () { /* no store: the placeholder stays hidden */ });
})();
