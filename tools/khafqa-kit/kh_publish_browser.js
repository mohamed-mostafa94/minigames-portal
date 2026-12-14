/* kh_publish_browser.js  v1.3-2026-12-13  (Drive id 1Osn3NMjLY72DFcn3Lk4lyWX8lqStUl8c)
 *
 * The one publish path for khafqa desks that work inside the cloud browser.
 * Replaces the bare `fetch('/wp-json/wp/v2/posts', {X-WP-Nonce})` every desk wrote for itself.
 *
 * It does four things the raw fetch never did:
 *   1. reads the real queue (published + scheduled) before it sends anything,
 *   2. measures the gap in SECONDS against every neighbour - 14 minutes same language,
 *      11 between languages, and 14 when the neighbour's language is unknown,
 *   3. REFUSES without sending the POST when the gap is short, and says which post blocks it,
 *      how many minutes away it is, and the earliest minute that would pass,
 *   4. after a successful publish it sets kh_pub_ver on the cover media and measures the
 *      forward gap to the next post.
 *
 * Rule (Main, 13 Dec 2026): 14 same language / 11 other language, measured in seconds, language
 * from _kh_lang -> final permalink -> category, never guessed from a `?p=` link. Rounded minutes
 * (:00 :15 :30 :45) are refused.
 *
 * PAYLOAD CONTRACT (same fields as kh_publish.py, so a desk can switch between them):
 *   lang           'ar' | 'en' | 'fr'                      required
 *   title          plain text                              required
 *   content        HTML, the whole body: <p>, <h2>, tables  required
 *   excerpt        plain text, the lead (19-35 words)       -> template <p class="lead">
 *   categories     [int]                                   taxonomy ids
 *   tags           [int]
 *   kh_topic       [int]   TOP LEVEL, not inside meta (REST field, e.g. [23])
 *   meta           {_kh_title, _kh_desc, _kh_kw, _td_src, _td_credit, _kh_lang}
 *                  empty / null keys are STRIPPED before sending - never sent empty
 *   cover_media_id int -> sent as featured_media, and kh_pub_ver is written on it
 *   status         'future' (default) or 'publish'
 *   date           SITE LOCAL wall clock, 'YYYY-MM-DDTHH:MM:SS' (Cairo), never UTC
 *   slug           optional
 * Rounded minutes (:00 :15 :30 :45) are refused on purpose - the khafqa grid is not rounded.
 *
 * Usage inside a cloud browser tab already on khafqa.com:
 *
 *   tools cloud_browser execute-js --lease-id $L --tab-id 1 --script-stdin <<'JS'
 *   window.KH_PAYLOAD = {lang:'ar', title:'...', content:'...', excerpt:'...',
 *                        categories:[23], tags:[], cover_media_id:18779,
 *                        status:'future', date:'2026-12-13T17:45:00', meta:{_kh_topic:[23]}};
 *   <contents of this file>
 *   JS
 *
 * Returns one object:
 *   {ok:true,  post_id, link, date, lang, gap_before, gap_after, floor, prev, next, cover}
 *   {ok:false, refused:true, reason, floor, prev:{id,lang,date,gap_min}, suggest:'HH:MM:SS'}
 *   {ok:false, error:'...'}
 *
 * Read-only pre-check without publishing: window.KH.check({lang, date}) in the same tab.
 */
(function () {
  'use strict';

  var VER = 'v1.3-2026-12-13';
  var SAME_FLOOR = 14;      // minutes, same language
  var OTHER_FLOOR = 11;     // minutes, another language
  var ROUNDED = [0, 15, 30, 45];
  var API = '/wp-json/wp/v2';

  if (window.KH && window.KH.ver === VER) {
    // already installed on this page
  } else {

    function nonce() {
      var n = (window.wpApiSettings && window.wpApiSettings.nonce) || window.__khNonce || '';
      if (!n) {
        var el = document.querySelector('input[name="_wpnonce"], #_wpnonce');
        if (el) { n = el.value; }
      }
      return n;
    }

    function headers() {
      return { 'X-WP-Nonce': nonce(), 'Content-Type': 'application/json' };
    }

    function call(path, opts) {
      var o = opts || {};
      return fetch(API + path, {
        method: o.method || 'GET',
        credentials: 'same-origin',
        headers: headers(),
        body: o.body ? JSON.stringify(o.body) : undefined
      }).then(function (r) {
        return r.text().then(function (t) {
          var j = null;
          try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
          if (!r.ok) {
            var msg = (j && (j.message || j.code)) || t.slice(0, 200) || ('HTTP ' + r.status);
            throw new Error('HTTP ' + r.status + ' ' + msg);
          }
          return j;
        });
      });
    }

    // ---- queue -------------------------------------------------------------
    function queue(fromISO, toISO) {
      var q = '?per_page=100&orderby=date&order=asc&context=edit' +
              '&_fields=id,date,date_gmt,status,link,meta' +
              '&status%5B%5D=publish&status%5B%5D=future' +
              '&after=' + encodeURIComponent(fromISO) +
              '&before=' + encodeURIComponent(toISO);
      return call('/posts' + q);
    }

    // site offset in ms: WP returns both date (site local) and date_gmt (UTC)
    function siteOffset(posts) {
      for (var i = 0; i < posts.length; i++) {
        var p = posts[i];
        if (p.date && p.date_gmt) {
          return new Date(p.date + 'Z').getTime() - new Date(p.date_gmt + 'Z').getTime();
        }
      }
      return 0;
    }

    function abs(localISO, offsetMs) {
      // a site-local wall clock time, as an absolute instant
      return new Date(String(localISO).slice(0, 19) + 'Z').getTime() + offsetMs;
    }

    // ---- language ----------------------------------------------------------
    function langOf(p) {
      var m = (p && p.meta) || {};
      var l = m._kh_lang;
      if (Array.isArray(l)) { l = l[0]; }
      if (l === 'ar' || l === 'en' || l === 'fr') { return l; }
      var link = String((p && p.link) || '');
      var m2 = link.match(/\/(ar|en|fr)\//);
      if (m2) { return m2[1]; }
      // ?p=1234 carries no language: unknown, and unknown takes the strict floor
      return '';
    }

    function floorFor(mine, theirs) {
      if (!mine || !theirs || mine === theirs) { return SAME_FLOOR; }
      return OTHER_FLOOR;
    }

    // ---- the check ---------------------------------------------------------
    function check(payload) {
      var lang = payload.lang;
      var wantLocal = payload.date || nowLocal();
      var from = shift(wantLocal, -12 * 60);
      var to = shift(wantLocal, 12 * 60);
      return queue(from, to).then(function (posts) {
        var off = siteOffset(posts);
        var want = abs(wantLocal, off);
        var self = payload.post_id || payload.exclude_id || null;
        var prev = null, next = null, worst = null;
        posts.forEach(function (p) {
          if (self && p.id === self) { return; }
          var t = abs(p.date, off);
          var gapMin = Math.abs(want - t) / 60000;
          var floor = floorFor(lang, langOf(p));
          var row = { id: p.id, lang: langOf(p) || '?', date: p.date, gap_min: Math.round(gapMin * 100) / 100, floor: floor };
          if (t <= want) {
            if (!prev || t > abs(prev.date, off)) { prev = row; }
          } else {
            if (!next || t < abs(next.date, off)) { next = row; }
          }
          if (gapMin < floor && (!worst || gapMin < worst.gap_min)) { worst = row; }
        });
        var verdict = {
          ok: !worst,
          floor: floorFor(lang, prev ? prev.lang : '') ,
          prev: prev, next: next, blocked_by: worst || null,
          at: wantLocal, lang: lang, queue_size: posts.length
        };
        if (worst) {
          // the earliest minute that clears EVERY neighbour, not just the nearest one:
          // a suggestion that lands next to another post sends the desk straight into a
          // second refusal (13:56 cleared 18959 and still sat 1 min from 19142).
          verdict.suggest = firstFree(posts, off, lang, wantLocal, self);
          verdict.reason = 'REFUSED: ' + worst.floor + '-minute floor (' +
            (worst.floor === SAME_FLOOR ? 'same language' : 'other language') + '). ' +
            'Nearest is #' + worst.id + ' [' + worst.lang + '] at ' + worst.date +
            ', gap ' + worst.gap_min.toFixed(2) + ' min. Earliest that passes: ' + verdict.suggest + '.';
        }
        return verdict;
      });
    }

    function fmt(d) {
      return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds());
    }

    // earliest whole minute from `wantLocal` that clears every neighbour, never a rounded minute
    function firstFree(posts, offsetMs, lang, wantLocal, self) {
      var t0 = abs(wantLocal, offsetMs);
      for (var i = 1; i <= 360; i++) {
        var t = t0 + i * 60000;
        var clear = true;
        for (var j = 0; j < posts.length; j++) {
          var p = posts[j];
          if (self && p.id === self) { continue; }
          var gap = Math.abs(t - abs(p.date, offsetMs)) / 60000;
          if (gap < floorFor(lang, langOf(p))) { clear = false; break; }
        }
        if (!clear) { continue; }
        var d = new Date(t - offsetMs);
        if (ROUNDED.indexOf(d.getUTCMinutes()) >= 0) { continue; }
        return fmt(d);
      }
      return null;
    }

    // earliest whole minute that clears a post by `floor` minutes, never a rounded minute
    function earliestAfter(localISO, offsetMs, floor) {
      var t = abs(localISO, offsetMs) + floor * 60000;
      var d = new Date(t);
      d.setUTCSeconds(0, 0);
      if (d.getTime() < t) { d = new Date(d.getTime() + 60000); }
      while (ROUNDED.indexOf(d.getUTCMinutes()) >= 0) { d = new Date(d.getTime() + 60000); }
      // back to site-local wall clock
      var local = new Date(d.getTime() - offsetMs);
      return pad(local.getUTCHours()) + ':' + pad(local.getUTCMinutes()) + ':' + pad(local.getUTCSeconds());
    }

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function nowLocal() {
      var d = new Date();
      return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' +
             pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds());
    }

    function shift(localISO, minutes) {
      var d = new Date(String(localISO).slice(0, 19) + 'Z');
      return new Date(d.getTime() + minutes * 60000).toISOString().slice(0, 19);
    }

    function rounded(localISO) {
      var m = parseInt(String(localISO).slice(14, 16), 10);
      return ROUNDED.indexOf(m) >= 0;
    }

    // ---- publish -----------------------------------------------------------
    function publish(payload) {
      if (!payload || !payload.lang || !payload.title || !payload.content) {
        return Promise.resolve({ ok: false, error: 'lang, title and content are required' });
      }
      if (['ar', 'en', 'fr'].indexOf(payload.lang) < 0) {
        return Promise.resolve({ ok: false, error: 'lang must be ar, en or fr' });
      }
      var when = payload.date || nowLocal();
      if (rounded(when)) {
        return Promise.resolve({
          ok: false, refused: true,
          reason: 'REFUSED: ' + when.slice(11, 16) + ' is a rounded minute (:00 :15 :30 :45). Take the minute after.'
        });
      }
      return check({ lang: payload.lang, date: when, post_id: payload.post_id })
        .then(function (v) {
          if (!v.ok) {
            return { ok: false, refused: true, reason: v.reason, blocked_by: v.blocked_by,
                     prev: v.prev, next: v.next, suggest: v.suggest, at: v.at };
          }
          var meta = {};
          var src = payload.meta || {};
          Object.keys(src).forEach(function (k) {
            var v = src[k];
            // v1.3: an empty key is not sent at all. Sending '' or null wiped _kh_kw/_kh_desc
            // on five posts before this rule existed.
            if (v === '' || v === null || v === undefined) { return; }
            if (Array.isArray(v) && v.length === 0) { return; }
            meta[k] = v;
          });
          if (meta._kh_lang === undefined) { meta._kh_lang = payload.lang; }
          var body = {
            title: payload.title,
            content: payload.content,
            status: payload.status || 'future',
            date: when,
            meta: meta
          };
          if (payload.cover_media_id) { body.featured_media = payload.cover_media_id; }
          if (payload.kh_topic) { body.kh_topic = payload.kh_topic; }
          if (payload.country) { body.country = payload.country; }
          if (payload.excerpt) { body.excerpt = payload.excerpt; }
          if (payload.categories) { body.categories = payload.categories; }
          if (payload.tags) { body.tags = payload.tags; }
          if (payload.slug) { body.slug = payload.slug; }
          return call('/posts', { method: 'POST', body: body }).then(function (post) {
            var out = {
              ok: true, post_id: post.id, link: post.link, date: post.date, status: post.status,
              lang: payload.lang, gap_before: v.prev ? v.prev.gap_min : null,
              prev: v.prev, next: v.next, cover: null, gap_after: null
            };
            var cover = payload.cover_media_id
              ? call('/media/' + payload.cover_media_id, {
                  method: 'POST',
                  body: { description: 'kh_pub_ver=' + VER + ' post=' + post.id + ' at=' + post.date }
                }).then(function () { out.cover = payload.cover_media_id; })
              : Promise.resolve();
            return cover.then(function () {
              // forward gap: what the next desk now has to clear
              return check({ lang: payload.lang, date: post.date, post_id: post.id })
                .then(function (after) {
                  out.gap_after = after.next ? after.next.gap_min : null;
                  out.next = after.next || out.next;
                  return out;
                })
                .catch(function () { return out; });   // the post is published; never fail on the measure
            });
          });
        })
        .catch(function (e) {
          return { ok: false, error: String(e && e.message || e) };
        });
    }

    // identity line, like kh_spacing_check: a desk on an old copy sees it at once
    try {
      console.log('KH_PUBLISH ' + VER + ' | floors ' + SAME_FLOOR + '/' + OTHER_FLOOR +
                  ' | refuses before POST | Drive 1Osn3NMjLY72DFcn3Lk4lyWX8lqStUl8c');
    } catch (e) { /* console absent: ignore */ }

    window.KH = { ver: VER, check: check, publish: publish, queue: queue, langOf: langOf,
                  floors: { same: SAME_FLOOR, other: OTHER_FLOOR } };
  }

  if (window.KH_PAYLOAD) {
    return window.KH.publish(window.KH_PAYLOAD);
  }
  return { installed: true, ver: window.KH.ver, floors: window.KH.floors };
})();
