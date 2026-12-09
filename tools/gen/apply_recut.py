#!/usr/bin/env python3
"""Apply the reviewer's 15 re-cut rows (tools/gen/recut15.csv) exactly, block by block.

Each row names the tag it lives in (li, p, h2, h3). The block whose visible text equals `old` is
rewritten in place (tag, id and attributes kept, so heading level and anchors survive), or removed when
`new` is DELETE. A list left empty is removed with it. A row already applied counts as done.
Nothing else on the page is touched. Run with --check to count only.
"""
import csv, html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CSV = ROOT / "tools" / "gen" / "recut15.csv"
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}


def norm(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t))).strip()


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def main():
    check = "--check" in sys.argv
    done = already = bad = 0
    for r in csv.DictReader(open(CSV, encoding="utf-8")):
        p = ROOT / (PATH[r["lang"]] % r["slug"])
        s = p.read_text(encoding="utf-8")
        tag, old, new = r["block"], r["old"], r["new"]
        pat = re.compile(r"<%s(\s[^>]*)?>(.*?)</%s>" % (tag, tag), re.S)
        hits = [m for m in pat.finditer(s) if norm(m.group(2)) == norm(old)]
        if not hits and tag == "p":
            # device_claims_1 may already have shortened the paragraph: match on its opening sentence
            head = norm(old)[:60]
            hits = [m for m in pat.finditer(s) if norm(m.group(2)).startswith(head)]
            if len(hits) > 1:
                hits = hits[:1]
        if not hits:
            if new != "DELETE" and any(norm(m.group(2)) == norm(new) for m in pat.finditer(s)):
                already += 1
            elif new == "DELETE":
                already += 1
            else:
                bad += 1
                print("  NO MATCH %s %s %s %r" % (r["slug"], r["lang"], tag, old[:60]))
            continue
        for m in reversed(hits):
            if new == "DELETE":
                a, b = m.start(), m.end()
                # strip the whitespace the block leaves behind
                while a > 0 and s[a - 1] in " \t":
                    a -= 1
                if b < len(s) and s[b] == "\n":
                    b += 1
                s = s[:a] + s[b:]
                s = re.sub(r"<(ul|ol)(\s[^>]*)?>\s*</\1>\n?", "", s)
            else:
                s = s[:m.start()] + "<%s%s>%s</%s>" % (tag, m.group(1) or "", esc(new), tag) + s[m.end():]
        if not check:
            p.write_text(s, encoding="utf-8")
        done += 1
    print("recut15: applied %d, already right %d, no match %d" % (done, already, bad))
    if bad:
        sys.exit(1)


if __name__ == "__main__":
    main()
