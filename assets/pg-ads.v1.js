/* Playgama page ads - two banners, space reserved in CSS before the ad arrives.
   Main, 15 Dec 2026: no refresh from our side (Playgama runs its own 45s cycle),
   nothing covers content, and a missing ad leaves the reserved box in place. */
(function () {
  var boxes = document.querySelectorAll('.pg-ad[data-ad]');
  if (!boxes.length) return;
  window.pgAdsCallbacks = window.pgAdsCallbacks || [];
  function requestAll() {
    if (!window.pgAds || typeof window.pgAds.requestPageAd !== 'function') return;
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var el = box.firstElementChild;
      if (!el || !el.id || box.getAttribute('data-done') === '1') continue;
      box.setAttribute('data-done', '1');
      try {
        window.pgAds.requestPageAd({ el: el.id, type: box.getAttribute('data-ad'),
                                     sizes: [[728, 90], [300, 250]] });
      } catch (e) { box.setAttribute('data-failed', '1'); }
    }
  }
  window.pgAdsCallbacks.push(async function () {
    try { await window.pgAds.init(); } catch (e) {}
    requestAll();
  });
  setTimeout(requestAll, 4000);
})();
