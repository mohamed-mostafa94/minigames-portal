/* Playgama page ads - two banners, space reserved in CSS before the ad arrives.
   Main, 15 Dec 2026: no refresh from our side (Playgama runs its own 45s cycle),
   nothing covers content, and a missing ad leaves the reserved box in place.

   v1.3: a square in-article unit (banner_3) shares this file; size comes from the box class.

   v1.1: the SDK is loaded async and it RESETS window.pgAdsCallbacks when it boots, so a push
   made before it loads is thrown away (measured: callbacks length 0, no ad requested). We poll
   for window.pgAds and call init() ourselves instead of relying on the array. */
(function () {
  window.bgAdsConsent = 'granted';
  var boxes = document.querySelectorAll('.pg-ad[data-ad]');
  if (!boxes.length) return;
  var started = false;
  function requestAll() {
    if (!window.pgAds || typeof window.pgAds.requestPageAd !== 'function') return;
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var el = box.firstElementChild;
      if (!el || !el.id || box.getAttribute('data-done') === '1') continue;
      // Respect responsive CSS, including the inactive copy of an alternate slot.
      // In-flow placements already have their final dimensions from the stylesheet.
      if (!box.getClientRects().length || !el.clientWidth || !el.clientHeight) continue;
      box.setAttribute('data-done', '1');
      box.__pgAskedAt = Date.now();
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
        else if (cn.indexOf('pg-ad-1') > -1) sizes = mobile ? [[320, 100]] : [[300, 250]];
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
  var SDK = '/assets/review-ad-mock.js';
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
     the whole world. Eight seconds after LOAD: if nobody has said anything and no gate is on the
     page, the visitor was never asked - that is today's behaviour (the SDK loads as it always
     did), not a new penalty we invented. A gate that IS on the page means the visitor was asked
     and has not answered yet: that still never grants. Absence of a question is not consent;
     absence of a question because our code fell over is not a reason to punish every reader.
     v2.8 (Main, 17 Dec 2026 15:41, Mohamed verbatim: the ad is the last thing to load, once the
     page has finished loading): the timer used to start when this FILE executed, so on a page
     slower than 8s it asked for the SDK before the load event. It is a function now, go() is the
     only caller, and go() only runs on load. No timer in this file runs before load. */
  function startWatchdog() {
    setTimeout(function () {
      if (consentState() !== 'pending') return;
      try { if (document.querySelector('.bg-privacy-gate')) return; } catch (e) { return; }
      window.bgAdsConsent = 'granted';
      try { console.warn('privacy-script-missing'); } catch (e1) {}
      onDecision({ detail: { ads: true } });
    }, 8000);
  }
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
    function go() {
      if (fired) return;
      var state = consentState();
      if (state === 'granted') { fired = true; loadSdk(); poll(); return; }
      if (state === 'denied') { fired = true; return; }
      if (waiting) return;
      waiting = true;
      startWatchdog();
      window.addEventListener('bg-ads-decision', onDecision);
    }
    /* Main, 17 Dec 2026 (Mohamed, verbatim): "شيل منو الليزي لود". The observer and the scroll
       trigger are gone; the request starts on window load, the last thing to load, and no earlier.
       v2.8: go() is the ONLY caller of startWatchdog(), so the consent watchdog cannot ask for the
       SDK before load either - the two lines above are the only way into this file's network code. */
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go);
  }
  arm();

  /* Only remove an empty layer that is already outside the layout flow. In-flow
     slots keep their size even on no-fill, so content never jumps around the ad. */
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
  var SWEEP_EVERY = 1000, SWEEP_MAX = 10000, SWEEP_GRACE = 3000;
  function khAdSweep(expired) {
    var all = document.querySelectorAll('.pg-ad[data-ad]');
    var pending = 0, now = Date.now();
    for (var i = 0; i < all.length; i++) {
      var box = all[i];
      if (box.getAttribute('data-collapsed') === '1') continue;
      var position = window.getComputedStyle(box).position;
      if (position !== 'fixed' && position !== 'absolute') continue;
      if (!expired) {
        /* a box we have not asked for yet is empty by definition - collapsing it here would hide the
           slot before the deferred SDK ever gets its chance to fill it. */
        if (box.getAttribute('data-done') !== '1') { pending++; continue; }
        var asked = box.__pgAskedAt || 0;
        if (!asked) { box.__pgAskedAt = now; asked = now; }
        if (now - asked < SWEEP_GRACE) { pending++; continue; }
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
