#!/usr/bin/env python3
"""Every served page switches theme, and every served page remembers the choice at load.

Two holes were left after the theme sweep. The static pages kept a dark :root and never got a
[data-theme="light"] block, so choosing light changed nothing on them and a visitor who picked
light on the home page landed on a dark About page. And the category and tag pages carried no
bootstrap at all, so they never read the stored choice and rendered in the default.

The light palette is copied from the home page, which is the one the sweep got right, so there
is a single source of truth for those values rather than a second copy invented here.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP = ("proto", "tools", "node_modules", "assets")
PRE = "<script>try{var bgT=localStorage.getItem('bg_theme');if(bgT!=='light'&&bgT!=='dark'){bgT=(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';}document.documentElement.setAttribute('data-theme',bgT);}catch(e){}</script>"
OLD_PRE = "<script>try{var bgT=localStorage.getItem('bg_theme');if(bgT==='light'||bgT==='dark')document.documentElement.setAttribute('data-theme',bgT);}catch(e){}</script>"


def main() -> int:
    home = (ROOT / "index.html").read_text(encoding="utf-8")
    m = re.search(r'\[data-theme="light"\]\{[^}]*\}', home)
    if not m:
        print("fix_theme_blocks: no light palette on the home page to copy")
        return 1
    LIGHT = m.group(0)
    added_palette = added_boot = 0
    for f in sorted(ROOT.rglob("*.html")):
        rel = f.relative_to(ROOT)
        if any(part in SKIP for part in rel.parts):
            continue
        s = f.read_text(encoding="utf-8")
        orig = s
        # the palette block has to land after the page's own :root, not after the first one:
        # a page can carry a small :root near the top and its real palette further down, and
        # both selectors weigh the same, so the later rule is the one that wins
        if '[data-theme="light"]' not in s.replace(LIGHT, ""):
            s = s.replace(LIGHT, "")
            roots = list(re.finditer(r":root\{[^}]*\}", s))
            if roots:
                at = roots[-1].end()
                s = s[:at] + LIGHT + s[at:]
                added_palette += 1
        # the static pages paint their own page background with the dark literal baked in,
        # so the palette switched but the ground under it did not
        s = s.replace("html,body{background:#0A0A0B}", "html,body{background:var(--bg)}")
        s = re.sub(r'(background:radial-gradient\([^;{}]*\)),#0A0A0B\}', r'\1,var(--bg)}', s)
        s = s.replace("background:#0A0A0B}", "background:var(--bg)}")
        s = s.replace(OLD_PRE, PRE)
        if "bgT" not in s and "<head>" in s:
            s = s.replace("<head>", "<head>\n" + PRE, 1)
            added_boot += 1
        if s != orig:
            f.write_text(s, encoding="utf-8")
    print("fix_theme_blocks: light palette on %d pages, bootstrap on %d pages" % (added_palette, added_boot))
    return 0


if __name__ == "__main__":
    sys.exit(main())
