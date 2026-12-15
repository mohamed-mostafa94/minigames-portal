#!/usr/bin/env python3
"""One separator in a page title: nothing but the colon after the game's name.

The owner's rule (15 Dec 2026): a title carries no "| Box Games" suffix and no em dash or
en dash. Where a title joins a game's name to a description, the join is a comma - the Arabic
comma on an Arabic title, a plain comma otherwise - and the colon after the game's name stays
where it is. Slugs, URLs and headings are not touched.

The title a page shows is written from the catalogue's per-language title, so cleaning the pages
alone would be undone by the next rebuild. This cleans the sources first, then the pages.

  python3 tools/gen/title_cleanup.py --dry-run
  python3 tools/gen/title_cleanup.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
TITLE = re.compile(r"<title>(.*?)</title>", re.S)
OG = re.compile(r'(<meta property="og:title" content=")([^"]*)(")')
TW = re.compile(r'(<meta name="twitter:title" content=")([^"]*)(")')
SUFFIXES = (" | Box Games", " | BoxGames", " | بوكس جيمز",
            "| Box Games", "| BoxGames", "| بوكس جيمز")
ARABIC = re.compile(r"[\u0600-\u06FF]")
DASH = re.compile(r"\s*[—–]\s*")


def clean(t):
    """The same title with the suffix gone and every dash turned into a comma."""
    out = t.strip()
    for suf in SUFFIXES:
        if out.endswith(suf):
            out = out[: -len(suf)].rstrip()
    sep = "، " if ARABIC.search(out) else ", "
    out = DASH.sub(sep, out)
    out = re.sub(r"\s*,\s*,\s*", sep, out)          # a dash next to a comma makes one comma
    out = re.sub(r"\s{2,}", " ", out).strip(" ،,")
    return out


def clean_json_sources(report, apply):
    changed = 0
    for path in [GEN / "catalogue.json"] + sorted(GEN.glob("games/*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        hits = []

        def walk(node, where=""):
            if isinstance(node, dict):
                for k, v in node.items():
                    if k == "title" and isinstance(v, dict):
                        for lang, val in list(v.items()):
                            if isinstance(val, str) and clean(val) != val:
                                hits.append((where + "/title/" + lang, val))
                                if apply:
                                    v[lang] = clean(val)
                    elif k == "title" and isinstance(v, str) and where.endswith("meta"):
                        if clean(v) != v:
                            hits.append((where + "/title", v))
                            if apply:
                                node[k] = clean(v)
                    else:
                        walk(v, where + "/" + str(k))
            elif isinstance(node, list):
                for i, v in enumerate(node):
                    walk(v, "%s[%d]" % (where, i))

        walk(data)
        if hits:
            changed += len(hits)
            if apply:
                path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            report.append("%s: %d title(s)%s" % (path.relative_to(ROOT), len(hits), "" if apply else " (dry run)"))
    return changed


def clean_generators(report, apply):
    """The listing and legal pages write their titles in Python, not in the catalogue."""
    changed = 0
    for path in sorted(GEN.glob("*.py")):
        if path.name == "title_cleanup.py":
            continue
        text = path.read_text(encoding="utf-8")
        new = text
        for suf in SUFFIXES:
            new = new.replace(suf, "")
        if new != text:
            changed += 1
            report.append("%s: title suffix removed" % path.relative_to(ROOT))
            if apply:
                path.write_text(new, encoding="utf-8")
    return changed


def clean_pages(report, apply):
    changed = 0
    by_dir = {}
    for path in sorted(ROOT.rglob("*.html")):
        if any(part in ("tools", "node_modules", ".git", "tmpcopy") for part in path.parts):
            continue
        html = path.read_text(encoding="utf-8", errors="ignore")
        m = TITLE.search(html)
        if not m:
            continue
        old = m.group(1)
        new = clean(old)
        if new == old:
            continue
        changed += 1
        by_dir[path.parts[0]] = by_dir.get(path.parts[0], 0) + 1
        if not apply:
            continue
        html = html[: m.start(1)] + new + html[m.end(1):]
        for rx in (OG, TW):
            def swap(mm):
                return mm.group(1) + (new if mm.group(2) == old else clean(mm.group(2))) + mm.group(3)
            html = rx.sub(swap, html)
        path.write_text(html, encoding="utf-8")
    report.append("pages: %d title(s) changed%s" % (changed, "" if apply else " (dry run)"))
    for d, n in sorted(by_dir.items()):
        report.append("   %-16s %d" % (d, n))
    return changed


def main():
    apply = "--dry-run" not in sys.argv
    report = []
    n_json = clean_json_sources(report, apply)
    n_gen = clean_generators(report, apply)
    n_pages = clean_pages(report, apply)
    print("\n".join(report))
    print("total: %d source title(s), %d generator file(s), %d page(s)%s"
          % (n_json, n_gen, n_pages, "" if apply else "  [dry run, nothing written]"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
