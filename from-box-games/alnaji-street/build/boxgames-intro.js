(function () {
  'use strict';
  var splash = document.getElementById('studio-splash');
  if (!splash) return;
  try {
    if (sessionStorage.getItem('boxgames.alnaji-street.v1.boxgames-alnaji-v1')) {
      splash.remove(); window.__boxgamesSplash = 'done'; document.body.classList.add('entered'); return;
    }
  } catch (_) {}
  var t0 = performance.now(), shown = 0;
  var bar = splash.querySelector('.studio-load i'), percent = splash.querySelector('.studio-pct');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.__boxgamesSplash = 'pending';
  function display(p) { shown = p; bar.style.width = p + '%'; percent.textContent = p + '%'; }
  function remove() {
    splash.remove();
    document.body.classList.add('entered');
    window.__boxgamesSplash = 'done';
    try { if (shown === 100) sessionStorage.setItem('boxgames.alnaji-street.v1.boxgames-alnaji-v1', '1'); } catch (_) {}
    document.dispatchEvent(new Event('boxgames-splash-done'));
  }
  function enter() {
    display(100);
    document.body.classList.add('entered');
    setTimeout(function () { splash.classList.add('leaving'); setTimeout(remove, reduced ? 0 : 260); }, 160);
  }
  function tick(now) {
    if (document.getElementById('failbox')) { remove(); return; }
    var elapsed = now - t0;
    if (elapsed >= 3000 && window.__alive && window.__boxgamesReady) { enter(); return; }
    // A broken optional street preload must not hide the working menu indefinitely.
    if (elapsed >= 30000 && window.__alive) { remove(); return; }
    var loaded = Math.max(.02, Math.min(.99, Number(window.__boxgamesProgress) || .02));
    var paced = Math.max(0, Math.min(.99, elapsed / 3000));
    display(Math.max(shown, Math.floor(Math.min(loaded, paced) * 100)));
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
