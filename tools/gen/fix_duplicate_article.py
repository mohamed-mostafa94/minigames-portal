#!/usr/bin/env python3
"""One article container per page, holding the writer's copy.

14 Dec 2026: apply_writer_copy.py used to insert the writer block before </main> when a page
had no writer markers, so the page kept its own <div class="article"> and gained a second one.
The publish gate reads the first article, so it counted the old copy while the page showed two.
53 pages were built that way. The generator is fixed; this repairs the pages it built.

The container kept is the one inside the writer markers when they exist, because that holds the
writer's copy. Pages that end up under 550 words are listed in needs-expansion.json - the answer
is more copy, never putting the old text back to make a number.

Usage: fix_duplicate_article.py [--check]
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ARTICLE = '<div class="article"'
START, END = "<!-- writer:start -->", "<!-- writer:end -->"
FLOOR = 550
OUT = ROOT / "tools" / "gen" / "needs-expansion.json"


def article_span(s, start=0):
    i = s.find(ARTICLE, start)
    if i < 0:
        return None
    depth = 0
    for m in re.finditer(r"<div\b|</div>", s[i:]):
        if m.group(0) == "</div>":
            depth -= 1
            if depth == 0:
                return i, i + m.end()
        else:
            depth += 1
    return None


def words(html):
    return len(re.sub(r"<[^>]+>", " ", html).split())


def main():
    check = "--check" in sys.argv
    fixed, short, done = [], [], []
    for p in sorted(ROOT.rglob("index.html")):
        s = p.read_text(encoding="utf-8")
        if s.count(ARTICLE) < 2:
            continue
        keep = None
        if START in s and END in s:
            a = s.find(START)
            keep = s.find(ARTICLE, a, s.find(END, a))
        if keep is None:
            keep = s.find(ARTICLE)
        # a writer block that carries its own <div class="article"> inside the page's one
        # nests the two; the inner one is the content, so the outer wrapper is unwrapped
        while True:
            opens = [m.start() for m in re.finditer(re.escape(ARTICLE), s)]
            nested = None
            for k in range(len(opens) - 1):
                sp1 = article_span(s, opens[k])
                sp2 = article_span(s, opens[k + 1])
                if sp2 is None:
                    break
                # the outer tag is closed (sp1 swallows the inner) or it is not closed at all
                if sp1 is None or sp2[0] < sp1[1]:
                    nested = (opens[k], sp1)
                    break
            if nested is None:
                break
            o, sp = nested
            gt = s.find(">", o) + 1
            if sp is None:                 # only the outer open tag is stray
                s = s[:o] + s[gt:]
            else:                          # the outer tag has its own close to drop too
                a, b = sp
                s = s[:o] + s[gt:a] + s[a:b - 6] + s[b:]
        out, pos = [], 0
        while True:
            i = s.find(ARTICLE, pos)
            if i < 0:
                break
            span = article_span(s, i)
            if span is None:
                break
            a, b = span
            if i != keep:          # i and keep are both original-file indices
                out.append(s[pos:a]); pos = b      # drop this one
            else:
                out.append(s[pos:b]); pos = b      # keep this one, gap included
        out.append(s[pos:])
        new = "".join(out)
        span = article_span(new)
        w = words(new[span[0]:span[1]]) if span else 0
        rel = str(p.relative_to(ROOT))
        done.append({"page": rel, "words": w})
        if w < FLOOR:
            short.append({"page": rel, "words": w})
        fixed.append(rel)
        if not check:
            p.write_text(new, encoding="utf-8")
    left = sum(1 for p in ROOT.rglob("index.html")
               if p.read_text(encoding="utf-8").count(ARTICLE) > 1)
    if not check:
        OUT.write_text(json.dumps(sorted(short, key=lambda d: d["words"]),
                                  ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("fix_duplicate_article: %d page(s) %s, %d still with two containers, %d under %d words"
          % (len(fixed), "would change" if check else "changed", left, len(short), FLOOR))
    for d in sorted(short, key=lambda d: d["words"])[:6]:
        print("   needs-expansion %-52s %d" % (d["page"], d["words"]))
    return 0 if left == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
