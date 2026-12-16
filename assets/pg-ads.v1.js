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
  if (!boot()) {
    var n = 0;
    var t = setInterval(function () { n++; if (boot() || n > 75) clearInterval(t); }, 200);
  }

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
  function khAdSweep() {
    var all = document.querySelectorAll('.pg-ad[data-ad]');
    for (var i = 0; i < all.length; i++) {
      var box = all[i];
      if (box.getAttribute('data-collapsed') === '1') continue;
      if (khAdEmpty(box)) {
        box.style.display = 'none';
        box.setAttribute('data-collapsed', '1');
      }
    }
  }
  function khAdArm() { setTimeout(khAdSweep, 3000); }
  if (document.readyState === 'complete') khAdArm();
  else window.addEventListener('load', khAdArm);

})();
