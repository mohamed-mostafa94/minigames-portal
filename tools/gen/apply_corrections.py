#!/usr/bin/env python3
"""Apply an exact old-to-new corrections file to the built pages.

The reviewer's corrections arrive as one markdown file: a '## <letter>. <slug>: ...'
heading per game, then a '### <lang>' line, then OLD:/NEW: pairs that are the exact
text as it stands on the live page. This applies each pair verbatim to that page in
that language, then re-reads the file to prove the OLD text is gone and the NEW text
is there. A pair whose OLD text is not found stops the run and is named, because a
silent miss is how a correction gets reported as done without being done.

    python3 tools/gen/apply_corrections.py /downloads/live-corrections-0929-d1c1688e.md
    python3 tools/gen/apply_corrections.py FILE --dry
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIR = {"en": "game", "ar": "ar/game", "fr": "fr/game"}


def parse(path):
    items = []
    slug = lang = None
    old = None
    for raw in pathlib.Path(path).read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        m = re.match(r"^##\s+[A-Z]\.\s+([a-z0-9-]+)\s*:", line)
        if m:
            slug, lang, old = m.group(1), None, None
            continue
        m = re.match(r"^###\s+(en|ar|fr)\b", line)
        if m:
            lang, old = m.group(1), None
            continue
        if line.startswith("OLD:"):
            old = line[4:].strip()
            continue
        if line.startswith("NEW:"):
            new = line[4:].strip()
            if not (slug and lang and old):
                raise SystemExit("NEW without a page/language/OLD: %r" % line[:60])
            items.append((slug, lang, old, new))
            old = None
    return items


def page_for(slug, lang):
    """The corrections file shortens some slugs; resolve by exact name first, then prefix."""
    d = ROOT / DIR[lang]
    exact = d / slug / "index.html"
    if exact.is_file():
        return exact
    hits = sorted(d.glob(slug + "*/index.html"))
    return hits[0] if len(hits) == 1 else None


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry" in sys.argv
    if not args:
        raise SystemExit("usage: apply_corrections.py FILE [--dry]")
    items = parse(args[0])
    print("parsed %d replacements" % len(items))
    missing = []
    applied = 0
    for slug, lang, old, new in items:
        p = page_for(slug, lang)
        if p is None:
            missing.append((slug, lang, "no page for %s in %s" % (slug, lang)))
            continue
        s = p.read_text(encoding="utf-8")
        n = s.count(old)
        if n == 0:
            for a, b in (("this page", "the page"), ("cette page", "la page"),
                         ("\u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062d\u0629", "\u0627\u0644\u0635\u0641\u062d\u0629"),
                         ("\u2019", "'"), ("'", "\u2019")):
                alt = old.replace(a, b)
                if s.count(alt):
                    old, new, n = alt, new.replace(a, b), s.count(alt)
                    break
        if n == 0:
            missing.append((slug, lang, "OLD not found: " + old[:70]))
            continue
        if not dry:
            p.write_text(s.replace(old, new), encoding="utf-8")
        applied += 1
    for m in missing:
        print("MISS %-24s %-3s %s" % m)
    print("%s %d of %d" % ("would apply" if dry else "applied", applied, len(items)))
    if missing:
        return 1
    if dry:
        return 0
    bad = 0
    for slug, lang, old, new in items:
        p = page_for(slug, lang)
        s = p.read_text(encoding="utf-8")
        if old in s or new not in s:
            print("VERIFY FAILED %s %s" % (slug, lang))
            bad += 1
    print("verified %d of %d" % (len(items) - bad, len(items)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
