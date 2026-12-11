#!/usr/bin/env python3
"""Every link a visitor or a crawler can follow, resolved against the page it sits on.

A relative href is not wrong by itself: on /game/2048/ the value "game/2048/" resolves
somewhere else entirely, and nothing in the page says so. This walks every html file,
resolves each internal href/src the way a browser would, and reports the ones that do not
land on a file. It also reports any relative game/category link inside <noscript>, the
pattern that put a 404 in front of a crawler on category/puzzle.

    python3 tools/gen/audit_links.py [/tmp/links.tsv]
"""
import pathlib, re, sys
from urllib.parse import urljoin, urlparse

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "https://boxgames.online/"
ATTR = re.compile(r'(?:href|src)="([^"]+)"')
SKIP_PREFIX = ("mailto:", "tel:", "javascript:", "data:", "#")

pages = [p for p in ROOT.rglob("*.html") if not any(x in p.parts for x in (".git", "tmpcopy", "node_modules"))]
broken, relative_in_noscript, checked = [], [], 0
for p in pages:
    rel = p.relative_to(ROOT).as_posix()
    url = BASE + rel.replace("index.html", "")
    s = p.read_text(encoding="utf-8", errors="ignore")
    noscript = "".join(re.findall(r"<noscript>.*?</noscript>", s, re.S))
    for href in ATTR.findall(s):
        if href.startswith(SKIP_PREFIX):
            continue
        if urlparse(href).netloc:
            if "boxgames.online" not in urlparse(href).netloc:
                continue
            target = urlparse(href).path
        else:
            target = urlparse(urljoin(url, href)).path
        checked += 1
        if not href.startswith(("/", "http")) and re.search(r"(^|/)(game|category)/", href) and href in noscript:
            relative_in_noscript.append((rel, href))
        fs = ROOT / target.lstrip("/")
        if target.endswith("/"):
            fs = fs / "index.html"
        if not fs.exists():
            broken.append((rel, href, target))
print("pages %d | links checked %d | broken %d | relative game links in noscript %d"
      % (len(pages), checked, len(broken), len(relative_in_noscript)))
for b in broken[:20]:
    print("  BROKEN %-40s %-34s -> %s" % b)
for r in relative_in_noscript[:10]:
    print("  NOSCRIPT %-38s %s" % r)
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/links.tsv")
with out.open("w", encoding="utf-8") as f:
    f.write("page\thref\tresolved\n")
    for b in broken:
        f.write("\t".join(b) + "\n")
print("report:", out)
