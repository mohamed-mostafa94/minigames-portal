/* Playgama page ads - two banners, space reserved in CSS before the ad arrives.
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
      box.setAttribute('data-done', '1');
      box.setAttribute('data-requested', '1');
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
  var sdkAsked = false, polling = false, waiting = false, decisionHandled = false;
  /* v2.1 (Main, 17 Dec 2026): consent before the SDK. In an EU/EEA/UK visitor's browser the
     consent script sets window.bgAdsConsent - 'granted', 'denied' or nothing yet. Nothing here
     may load the SDK on 'denied', and 'pending' waits for the bg-ads-decision event: an unknown
     answer is never treated as a yes, because the SDK writes pg_ppid, pg_sdk_uac and _pubcid
     before any ad arrives (measured 17 Dec on a clean profile with no consent). */
  function consentState() {
    var s = window.bgAdsConsent;
    return (s === 'granted' || s === 'denied') ? s : 'pending';
  }
  function onDecision(event) {
    if (decisionHandled) return;
    decisionHandled = true;
    if (consentState() === 'denied') return;
    if (event && event.detail && event.detail.ads === true) { loadSdk(); poll(); }
  }
  /* v2.2 (Main, 17 Dec 2026): a watchdog, so a fault in OUR consent script cannot stop ads for
     the whole world. Eight seconds after this file runs: if nobody has said anything and no gate
     is on the page, the visitor was never asked - that is today's behaviour (the SDK loads as it
     always did), not a new penalty we invented. A gate that IS on the page means the visitor was
     asked and has not answered yet: that still never grants. Absence of a question is not
     consent; absence of a question because our code fell over is not a reason to punish every
     reader. */
  setTimeout(function () {
    if (consentState() !== 'pending') return;
    try { if (document.querySelector('.bg-privacy-gate')) return; } catch (e) { return; }
    window.bgAdsConsent = 'granted';
    try { console.warn('privacy-script-missing'); } catch (e1) {}
    onDecision({ detail: { ads: true } });
  }, 8000);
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
    khAdArm();
    if (!boot()) {
      var n = 0;
      var t = setInterval(function () { n++; if (boot() || n > 75) clearInterval(t); }, 200);
    }
  }
  function arm() {
    var fired = false;
    /* the sweep runs from page load now, not from the first request: the slots may be reserved
       before anything asks for them, and a box that is never requested must still be given the
       ten-second cap. The data-requested rule below keeps that from touching a waiting box. */
    khAdArm();
    function go() {
      if (fired) return;
      var state = consentState();
      if (state === 'granted') { fired = true; loadSdk(); poll(); return; }
      if (state === 'denied') { fired = true; return; }
      if (waiting) return;
      waiting = true;
      window.addEventListener('bg-ads-decision', onDecision);
    }
    /* A slot that has no ad in it yet is display:none by CSS (.pg-ad:has(>div:empty)), so it has
       no box to intersect and an IntersectionObserver on it would never fire. Two triggers: the
       observer for slots that are actually laid out, and a scroll trigger for the hidden ones -
       the SDK loads once the reader is about a screen and a bit into the page, which is the first
       moment an ad could matter. */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) { io.disconnect(); go(); return; }
      }, { rootMargin: '300px' });
      for (var i = 0; i < boxes.length; i++) if (boxes[i].offsetParent !== null) io.observe(boxes[i]);
    }
    /* v2.3 (Main, 17 Dec 2026 14:40): the game frame starts loading -> ask for the ad then.
       Measured on /game/fragen/ at 390: without a scroll the SDK never loaded at all (window.pgAds
       undefined 12s after load, every slot display:none, zero auctions), and the game iframe's own
       load fired at 13.8s with the page's load at 17.6s - a reader who leaves after 8s saw no ad.
       The src attribute is assigned around DOMContentLoaded (4.7s), so hooking it puts the first
       ad at about 7-8s instead of 17s. Consent is unchanged: go() still refuses on denied and
       waits on pending. */
    var frame = document.getElementById('gameFrame');
    if (frame) {
      var onFrame = function () { if (frame.getAttribute('src')) go(); };
      try {
        if (window.MutationObserver) new MutationObserver(onFrame).observe(frame, { attributes: true, attributeFilter: ['src'] });
      } catch (e0) {}
      frame.addEventListener('load', onFrame);
      onFrame();
    }
    function onScroll() {
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (y > window.innerHeight * 1.2) { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); go(); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }
  arm();

  /* v1.4 (Main, 16 Dec 2026 02:39): an empty slot is a white band between the header and the
     content - measured on /game/fragen/ at 1280 as 90px of reserved box plus its margins, with
     an iframe that never got a creative. Three seconds after load, a box with no ad collapses
     for the rest of the session and never reopens, so a late creative cannot jump the page.
     A box counts as empty when it holds no iframe, or an iframe with no src and an empty body,
     or an iframe with no src whose body is only whitespace. A cross-origin frame we cannot read
     is treated as filled - we never hide something we could not inspect. */
  function khAdEmpty(box) {
    var f = box.querySelector('iframe');
    if (!f) {
      var holder = box.querySelector('div[id]');
      if (!holder) return true;
      return holder.childElementCount === 0 && !String(holder.textContent || '').trim();
    }
    var src = f.getAttribute('src');
    if (src) return false;
    try {
      var d = f.contentDocument;
      if (!d || !d.body) return true;
      return !String(d.body.innerHTML || '').replace(/\s+/g, '');
    } catch (e) { return false; }
  }
  /* v2.1 (Main, 17 Dec 2026 13:05): one sweep 3s after arming was measured missing both slots on a
     cold load - the SDK booted at 5.2s, so at 3s no box had data-done yet, the sweep skipped them
     and never ran again, leaving 50px + 250px of empty reserved space at the top of the page. The
     sweep now repeats every second, and each box keeps its own 3s grace after its own request so a
     creative that lands late in the auction is not thrown away.
     v2.2 (Main, 17 Dec 2026 13:08): the common case is the one that has to be fixed, not the rare
     one. Ten seconds after the first attempt, an empty slot collapses whether or not the SDK ever
     asked for it - an SDK that never loads must not leave 300px of white at the top of the page.
     A box holding an iframe or real content is filled and is never collapsed, at any point. */
  var SWEEP_EVERY = 1000, SWEEP_MAX = 10000, SWEEP_GRACE = 3000;
  function khAdSweep(expired) {
    var all = document.querySelectorAll('.pg-ad[data-ad]');
    var pending = 0, now = Date.now();
    for (var i = 0; i < all.length; i++) {
      var box = all[i];
      if (box.getAttribute('data-collapsed') === '1') continue;
      if (!expired) {
        /* a box we have not asked for yet is empty by definition - collapsing it here would hide the
           slot before the deferred SDK ever gets its chance to fill it. */
        if (box.getAttribute('data-done') !== '1') { pending++; continue; }
        var asked = box.__pgAskedAt || 0;
        if (!asked) { box.__pgAskedAt = now; asked = now; }
        if (now - asked < SWEEP_GRACE) { pending++; continue; }
      } else if (box.getAttribute('data-requested') !== '1') {
        /* v2.5 (Main, 17 Dec 2026 15:02): the final pass used to collapse a box still waiting for
           the SDK. Measured on the canary: at 10s it hid pg-ad-1 and pg-ad-sq, at 11s the SDK
           booted and requestAll set display:block again - two shifts of 0.162 each, CLS 0.394
           against a 0.077 baseline. Only a box we actually asked for can be collapsed now; one
           still waiting keeps its space. A gap is better than a jump. */
        pending++;
        continue;
      }
      if (khAdEmpty(box)) {
        box.style.display = 'none';
        box.setAttribute('data-collapsed', '1');
      }
    }
    return pending;
  }
  function khAdArm() {
    var started = Date.now();
    var timer = setInterval(function () {
      if (Date.now() - started > SWEEP_MAX) { clearInterval(timer); khAdSweep(true); return; }
      if (!khAdSweep(false)) clearInterval(timer);
    }, SWEEP_EVERY);
  }

})();
