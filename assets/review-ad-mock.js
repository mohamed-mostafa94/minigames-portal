/* Hosting preview only: never load an ad network. Use ?ads=off to inspect no-fill. */
(function () {
  var noFill = new URLSearchParams(location.search).get('ads') === 'off';
  window.pgAds = {
    init: function () { return Promise.resolve(); },
    requestPageAd: function (slot) {
      var response = new EventTarget();
      response.state = 'loading';
      setTimeout(function () {
        var el = document.getElementById(slot.el);
        if (!el || noFill) { response.state = 'empty'; return; }
        var sample = document.createElement('div');
        sample.textContent = 'Test ad / إعلان تجريبي';
        sample.style.cssText = 'height:100%;width:100%;max-width:'+slot.sizes[0][0]+'px;display:grid;place-items:center;margin:auto;background:#293949;color:#fff;font:600 14px system-ui;pointer-events:none';
        el.replaceChildren(sample);
        response.state = 'showing';
        response.dispatchEvent(new Event('rendered'));
      }, 400);
      return Promise.resolve(response);
    }
  };
})();
