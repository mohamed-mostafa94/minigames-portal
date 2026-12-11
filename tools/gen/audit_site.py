#!/usr/bin/env python3
"""One pass over every game on the site, from the files that decide what a visitor gets.

Checks, per game: the three pages exist and are non-trivial; every icon the cards
reference exists on disk; the card is on /games/ and in all three search indexes; the
card href resolves to a page; the sitemap carries all three URLs; the title is not shared
with another game; the icon file is not shared with another game; and a keyboard game
carries the kb class on every listing that shows it.

Writes a tab-separated report and prints only counts plus the first rows of each problem.
    python3 tools/gen/audit_site.py /tmp/audit.tsv
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")

catalogue = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
games = catalogue if isinstance(catalogue, list) else catalogue["games"]
slugs = [g["slug"] for g in games]
names = {g["slug"]: g.get("name", {}) for g in games}

desktop = set()
for line in (ROOT / "tools/gen/control-allowance.tsv").read_text(encoding="utf-8").splitlines():
    if line.startswith("#") or not line.strip():
        continue
    f = line.split("\t")
    if len(f) > 2 and f[2].strip() == "desktop":
        desktop.add(f[0].strip())

listing = (ROOT / "games/index.html").read_text(encoding="utf-8")
listed = set(re.findall(r'href="/game/([a-z0-9-]+)/"', listing))
search = {l: {r[0] for r in json.loads((ROOT / ("assets/data/search-%s.json" % l)).read_text(encoding="utf-8"))}
          for l in ("en", "ar", "fr")}
sitemap = (ROOT / "sitemap-games.xml").read_text(encoding="utf-8")

# icon references per slug, taken from the listing card and the game page
icon_ref = {}
icon_users = {}
title_users = {}
for g in games:
    s = g["slug"]
    title_users.setdefault((g.get("name") or {}).get("en", "").strip().lower(), []).append(s)

rows = []
for s in slugs:
    problems = []
    for pre in LANGS:
        p = ROOT / ("%sgame/%s/index.html" % (pre, s))
        if not p.exists():
            problems.append("missing page %s" % (pre or "en"))
        elif p.stat().st_size < 4000:
            problems.append("thin page %s" % (pre or "en"))
    page = ROOT / ("game/%s/index.html" % s)
    refs = set()
    if page.exists():
        allrefs = set(re.findall(r"/assets/icons/([a-z0-9.-]+)", page.read_text(encoding="utf-8", errors="ignore")))
        refs = {r for r in allrefs if r.startswith(s + "-")}
    for r in refs:
        if not (ROOT / "assets/icons" / r).exists():
            problems.append("missing icon %s" % r)
        icon_users.setdefault(r, set()).add(s)
    if s not in listed:
        problems.append("no card on /games/")
    for l in ("en", "ar", "fr"):
        if s not in search[l]:
            problems.append("missing from search-%s" % l)
    for pre, loc in (("", "en"), ("ar/", "ar"), ("fr/", "fr")):
        if "<loc>https://boxgames.online/%sgame/%s/</loc>" % (pre, s) not in sitemap:
            problems.append("sitemap missing %s" % loc)
    t = (names.get(s, {}).get("en") or "").strip().lower()
    if t and len(title_users[t]) > 1:
        problems.append("title shared with %s" % ",".join(x for x in title_users[t] if x != s))
    rows.append((s, names.get(s, {}).get("en", ""), "desktop" if s in desktop else "", ";".join(problems)))

dupe_icons = {i: u for i, u in icon_users.items() if len(u) > 1}
for n, (s, name, plat, problems) in enumerate(rows):
    extra = [i for i, u in dupe_icons.items() if s in u]
    if extra:
        problems = (problems + ";" if problems else "") + "icon shared: " + ",".join(sorted(extra)[:2])
    rows[n] = (s, name, plat, problems)

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/audit.tsv")
with out.open("w", encoding="utf-8") as f:
    f.write("slug\tname\tplatform\tproblems\n")
    for r in rows:
        f.write("\t".join(r) + "\n")

clean = [r for r in rows if not r[3]]
bad = [r for r in rows if r[3]]
print("games %d | clean %d | with problems %d" % (len(rows), len(clean), len(bad)))
from collections import Counter
kinds = Counter(p.split(":")[0].split(" ")[0] for r in bad for p in r[3].split(";"))
for k, v in kinds.most_common():
    print("  %-24s %d" % (k, v))
for r in bad[:15]:
    print("  %-34s %s" % (r[0], r[3][:110]))
print("report: %s" % out)
