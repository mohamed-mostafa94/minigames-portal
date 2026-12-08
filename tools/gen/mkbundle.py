import re, pathlib, zipfile, shutil, sys
ROOT = pathlib.Path(".")
ICONS = ["2048-x2-merge-blocks","draw-save-puzzle","jewel-legend","kobadoo-shapes","lipuzz-water-sort-puzzle",
         "minesweeper","my-parking-lot","petdoku","prism-match-3d","rope-bowing-puzzle","rotative-pipes-puzzle",
         "save-the-planet"]
FONTS = ["assets/fonts/cairo-arabic.woff2", "assets/fonts/cairo-latin.woff2"]
def build(slug):
    files = {}
    for lang, base in (("en","game"),("ar","ar/game"),("fr","fr/game")):
        s = (ROOT/base/slug/"index.html").read_text(encoding="utf-8")
        s = re.sub(r'<script async src="https://www\.googletagmanager\.com/gtag/js\?id=[^"]*"[^>]*></script>\s*', "", s)
        s = re.sub(r'<script>\s*window\.dataLayer[^<]*</script>\s*', "", s)
        s = s.replace('<meta name="build" content="', '<meta name="build-bundle" content="')
        files["%s/%s/index.html" % (base, slug)] = s
    assets = ["assets/favicon.svg", "assets/site.afc942a484.js",
              "assets/shots/%s-1-v1.webp" % slug] + ["assets/icons/%s-120.v2.webp" % i for i in ICONS] + FONTS
    for a in assets: files[a] = (ROOT/a).read_bytes()
    files["play-ext/index.html"] = (ROOT/"play-ext/index.html").read_bytes()
    files["START-HERE.html"] = ("""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>%s - bundle</title><style>body{font-family:system-ui,sans-serif;margin:40px;line-height:1.6}
a{color:#c2410c}code{background:#f4f4f5;padding:2px 5px;border-radius:4px}</style></head><body>
<h1>%s</h1><p>Self-contained copy of the three language pages, exactly as the site renders them.</p><ul>
<li><a href="game/%s/index.html">English</a> - <code>game/%s/index.html</code></li>
<li><a href="ar/game/%s/index.html">Arabic</a> - <code>ar/game/%s/index.html</code></li>
<li><a href="fr/game/%s/index.html">French</a> - <code>fr/game/%s/index.html</code></li></ul>
<p>The poster, the page script, both webfonts, the favicon, the twelve card icons and the frame shim
(<code>play-ext/index.html</code>) are in the zip. The analytics tag was removed so the copy runs offline.
The game itself still loads from its provider inside the frame, so that part needs a network connection.
Links to other games and categories are kept as on the live site and will not resolve inside the zip.</p>
</body></html>""" % ((slug,)*8)).encode()
    zpath = pathlib.Path("/downloads/bundle-%s.zip" % slug)
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name, data in files.items(): z.writestr(name, data)
    d = pathlib.Path("/tmp/render-%s" % slug)
    if d.exists(): shutil.rmtree(d)
    with zipfile.ZipFile(zpath) as z: z.extractall(d)
    print(zpath, "%.2f MB" % (zpath.stat().st_size/1048576), len(files), "entries")
if __name__ == "__main__":
    for slug in sys.argv[1:]: build(slug)
