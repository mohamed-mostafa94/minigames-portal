#!/usr/bin/env python3
"""Re-apply the Rocket Car Champion live-page fixes after a new game build.

The fixes live inside the build's own index.html, so every new Rocket build
push from the builder overwrites them. This script is idempotent: it does
nothing when the markers are already present, and it refuses to touch the
file when an anchor it needs has changed shape (so a Godot template change
never gets a half-applied patch).

It also refreshes the rocket-car-champion build stamp in app/manifest.json,
because the patched page changes the bytes the app bundles.

Run from the repository root: python3 tools/rcc-live-fix.py
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / 'from-box-games/rocket-car-champion/build/index.html'
MANIFEST = ROOT / 'app/manifest.json'
SLUG = 'rocket-car-champion'
BUNDLE = ROOT / 'from-box-games/rocket-car-champion/build'

RESET_HEAD = (
    "<script>/* ?reset=1 clears local game data (IndexedDB parts, storage, caches) then reloads clean */\n"
    "(function(){ if(!/[?&]reset=1/.test(location.search)) return;\n"
    "  try { indexedDB.deleteDatabase('rcc'); } catch(e) {}\n"
    "  try { localStorage.clear(); sessionStorage.clear(); } catch(e) {}\n"
    "  var go = function(){ location.replace(location.pathname + '?after=' + Date.now()); };\n"
    "  try { if (window.caches && caches.keys) { caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); }).then(go, go); return; } } catch(e) {}\n"
    "  go();\n"
    "})();</script>"
)

CACHE_GATE = """<script>/* version-gate + reset for stale local game data */
(function(){
  try{
    var cur = (window.__glv || '0') + '|' + (document.documentElement.getAttribute('data-build') || '');
    var K = 'rcc-cache-v';
    var prev = null; try { prev = localStorage.getItem(K); } catch(e) {}
    if (prev && prev !== cur) {
      try { indexedDB.deleteDatabase('rcc'); } catch(e) {}
      try { localStorage.removeItem(K); } catch(e) {}
      console.log('[rcc] build changed', prev, '->', cur, ': local part cache cleared');
    }
    try { localStorage.setItem(K, cur); } catch(e) {}
  } catch(e) {}
  window.__stageReset = function(){
    try { indexedDB.deleteDatabase('rcc'); } catch(e) {}
    try { localStorage.clear(); } catch(e) {}
    try { sessionStorage.clear(); } catch(e) {}
    var go = function(){ location.replace(location.pathname + '?reset=' + Date.now()); };
    if (window.caches && caches.keys) { caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); }).then(go, go); } else { go(); }
  };
})();
</script>
"""

LITE_OLD = "||/[?&]lite=1/.test(location.search)?1:0;"
LITE_NEW = "||(matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<860)||/[?&]lite=1/.test(location.search)?1:0;"

LOAD_OLD_RE = re.compile(
    r"tidy\(\); stage = 'open'; grab\('film\.mp4'.*?\$\(\s*'bxt'\s*\)\.textContent = T\([^;]*?\);",
    re.S)
LOAD_NEW = (
    "tidy(); stage = 'open'; window.__filmOn = /[?&]film=1/.test(location.search); "
    "if (window.__filmOn) { grab('film.mp4', M.film[0], M.film[1]).then(p => { if (!fst && !window.__go) { film = URL.createObjectURL(new Blob([p], { type: 'video/mp4' })); } }).catch(() => {}).finally(rest); } else { fst = 2; rest(); } "
    "$('bxt').textContent = T('\u0627\u0644\u0644\u0639\u0628\u0629 \u062c\u0627\u0647\u0632\u0629 \u2014 \u0628\u0646\u0643\u0645\u0651\u0644 \u0627\u0644\u0628\u0627\u0642\u064a \u0641\u064a \u0627\u0644\u062e\u0644\u0641\u064a\u0629','Ready to play \u2014 finishing extras in the background\u2026');"
)


def patch(text):
    """Return patched text, or None when the fixes are already in place."""
    if '__filmOn' in text and 'rcc-cache-v' in text:
        return None
    if text.count('<head>') != 1 or text.count('</body>') != 1:
        raise SystemExit('rcc-live-fix: head/body anchors not unique, refusing to patch')
    if LITE_OLD not in text:
        raise SystemExit('rcc-live-fix: lite-mode anchor not found, refusing to patch')
    if not LOAD_OLD_RE.search(text):
        raise SystemExit('rcc-live-fix: loader anchor not found, refusing to patch')
    text = text.replace('<head>', '<head>' + RESET_HEAD, 1)
    text = text.replace(LITE_OLD, LITE_NEW, 1)
    text = LOAD_OLD_RE.sub(lambda m: LOAD_NEW, text, count=1)
    text = text.replace('</body>', CACHE_GATE + '\n</body>', 1)
    return text


def stamp(directory):
    files = sorted((f for f in directory.rglob('*') if f.is_file()),
                   key=lambda f: f.relative_to(ROOT).as_posix().split('/'))
    h = hashlib.sha256()
    for f in files:
        h.update(f.relative_to(ROOT).as_posix().encode() + b'\0')
        h.update(str(f.stat().st_size).encode() + b'\0')
        h.update(f.read_bytes())
    return h.hexdigest()[:12]


def main():
    if not PAGE.exists():
        raise SystemExit('rcc-live-fix: %s missing' % PAGE)
    original = PAGE.read_text(encoding='utf-8')
    patched = patch(original)
    if patched is None:
        print('rcc-live-fix: fixes already present, nothing to do')
        return 0
    PAGE.write_text(patched, encoding='utf-8')
    print('rcc-live-fix: page patched (%d -> %d bytes)' % (len(original.encode()), len(patched.encode())))
    if MANIFEST.exists():
        data = json.loads(MANIFEST.read_text(encoding='utf-8'))
        new = stamp(BUNDLE)
        old = data.get('games', {}).get(SLUG, {}).get('build')
        if old != new:
            data['games'][SLUG]['build'] = new
            MANIFEST.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
            print('rcc-live-fix: manifest stamp %s -> %s' % (old, new))
    return 0


if __name__ == '__main__':
    sys.exit(main())
