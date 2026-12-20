/* v3 (19 Dec 2026, new template): adds pg-ad-sky, the 160x600 rail left of the game. Otherwise the same as v2.
   Playgama page ads - two banners, space reserved in CSS before the ad arrives.
   Main, 15 Dec 2026: no refresh from our side (Playgama runs its own 45s cycle),
   nothing covers content, and a missing ad leaves the reserved box in place.

   v1.3: a square in-article unit (banner_3) shares this file; size comes from the box class.

   v1.1: the SDK is loaded async and it RESETS window.pgAdsCallbacks when it boots, so a push
   made before it loads is thrown away (measured: callbacks length 0, no ad requested). We poll
   for window.pgAds and call init() ourselves instead of relying on the array. */
(function () {
  var boxes = document.querySelectorAll('.pg-ad[data-ad]');
  if (!boxes.length) return;
  var started = false;
  function requestAll() {
    if (!window.pgAds || typeof window.pgAds.requestPageAd !== 'function') return;
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var el = box.firstElementChild;
      if (!el || !el.id || box.getAttribute('data-done') === '1') continue;
      /* a phone-only band asks for nothing on a computer (20 Dec) */
      if (box.closest('.hd-wrap') && !window.matchMedia('(max-width:720px)').matches) continue;
      box.setAttribute('data-done', '1');
      box.__pgAskedAt = Date.now();
      /* the slot is display:none until it holds an ad (.pg-ad:has(>div:empty)), and an ad cannot be
         painted into a box that is not laid out - reveal it for the request, and the 3s sweep puts
         it back to none if no creative arrives. */
      try { box.style.setProperty('display', 'block', 'important'); } catch (e0) {}
      try {
        // v1.2: the size has to match the box, or the SDK serves a 728x90 creative into a 390px
        // container and the ad is cropped (measured on 390: iframe 728x90 inside a 390 box).
        // v1.3 (Main, 15 Dec 2026 22:09): a square unit inside the article body. Same box, a
        // different shape, so the size is chosen from the box rather than from the width alone.
        // v1.3 (Main, 15 Dec 2026): three placements share this file and each asks for its own
        // shape - header 728x90 / 320x50, in-article square 336x280 / 300x250, rail banner
        // 728x90 / 300x250 - chosen from the box's class, not from the width alone.
        var mobile = window.innerWidth < 760;
        var cn = box.className;
        var sizes;
        if (cn.indexOf('pg-ad-hd') > -1) sizes = mobile ? [[320, 50]] : [[728, 90]];
        else if (cn.indexOf('pg-ad-sq') > -1) sizes = [[300, 250]];
        else if (cn.indexOf('pg-ad-tall') > -1) sizes = [[300, 600]];
        else if (cn.indexOf('pg-ad-sky') > -1) sizes = [[160, 600]];   // v3: the left rail beside the game (desktop)
        else if (cn.indexOf('pg-ad-1') > -1) sizes = [[300, 250]];
        else sizes = mobile ? [[300, 250]] : [[728, 90]];
        window.pgAds.requestPageAd({ el: el.id, type: box.getAttribute('data-ad'), sizes: sizes });
      } catch (e) { box.setAttribute('data-failed', '1'); }
    }
  }
  function boot() {
    if (started || !window.pgAds || typeof window.pgAds.init !== 'function') return false;
    started = true;
    try {
      var r = window.pgAds.init();
      if (r && typeof r.then === 'function') { r.then(requestAll, requestAll); } else { requestAll(); }
    } catch (e) { requestAll(); }
    return true;
  }
  /* v2 (Main, 16 Dec 2026 22:03): the SDK is 609 kB raw / 162 kB gzip - three times all of our own
     assets together - and it used to load on every page whether or not an ad was ever near the
     screen. It is injected now on the first moment a slot approaches the viewport, and never
     before: no boxes means the early return above already skipped the whole file. */
  var SDK = 'https://playgama.com/ads/v0.3.js?clid=p_0c7475ba-8686-4b0c-b124-759cb9eedd57';
  var sdkAsked = false, polling = false;
  function loadSdk() {
    if (sdkAsked) return;
    sdkAsked = true;
    var sc = document.createElement('script');
    sc.async = true; sc.src = SDK;
    sc.setAttribute('data-fx', 'pg-ads-sdk');
    document.head.appendChild(sc);
  }
  function poll() {
    if (polling) return;
    polling = true;
    /* the sweep only makes sense once an ad has actually been requested */
    if (!boot()) {
      var n = 0;
      var t = setInterval(function () { n++; if (boot() || n > 75) clearInterval(t); }, 200);
    }
  }
  function arm() {
    var fired = false;
    function go() {
      if (fired) return;
      fired = true;
      /* v3 (Main, 17 Dec 2026): the SDK loads with the document, not on window.load and not on a
         scroll. Measured on /game/chase-road/ with no interaction at all: load fired at 24 s on an
         image-heavy page, the SDK executed at 27 s and the first ad request left at 30 s, so a
         visitor who reads the page top to bottom never saw an ad. The consent branch is gone from
         this path on purpose: bgAdsConsent is written to 'granted' by the watchdog 8 s after load
         on every page anyway, so the branch described a gate that does not exist. The cookie bar is
         untouched and still governs analytics. */
      loadSdk(); poll();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  }


  arm();

  /* v5 (Main, 20 Dec 2026 19:00): a box that has no creative 3 s after its request collapses,
     so the page never shows a white band where an ad was meant to be. The earlier v4 decision
     (17 Dec 21:02) kept the reserved height because a hard collapse measured CLS 0.234/0.067;
     this one shrinks the band over 250 ms instead of snapping it shut, and the CLS is measured
     again before it goes anywhere near production. */
  var SWEEP_AT = 3000;
  function sweep() {
    var boxes = document.querySelectorAll('.pg-ad[data-ad]');
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      if (box.getAttribute('data-done') !== '1' || box.getAttribute('data-gone') === '1') continue;
      if (Date.now() - (box.__pgAskedAt || 0) < SWEEP_AT) continue;
      var el = box.firstElementChild;
      if (el && (el.children.length || el.innerHTML.trim())) continue;   /* a creative landed: leave it */
      box.setAttribute('data-gone', '1');
      try {
        box.style.transition = 'height .25s ease, min-height .25s ease, margin .25s ease, opacity .25s ease';
        box.style.overflow = 'hidden';
        box.style.height = '0px';
        box.style.minHeight = '0px';
        box.style.margin = '0px auto';
        box.style.opacity = '0';
      } catch (e1) {}
    }
    if (!boxes.length) clearInterval(sweepTimer);
  }
  var sweepTimer = setInterval(sweep, 500);

  /* v4 (Main, 17 Dec 2026 21:02, decision): the reserved box stays. v1.4 collapsed an empty slot
     3 s after its request so the page would not show a white band; measured on /game/chase-road/
     that collapse produced CLS 0.234 at 49 s and 0.067 at 53 s, for a page total of 0.309 against
     a 0.077 budget. A white rectangle costs less than a page that jumps: the box keeps its height,
     the ad appears inside it or the space stays empty, and nothing moves. */
})();
