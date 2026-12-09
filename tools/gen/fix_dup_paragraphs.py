#!/usr/bin/env python3
"""Keep one copy of a paragraph that an earlier build inserted more than once.

An insert row keeps its anchor and adds its blocks after it, so a build that ran the same insert
row again stacked another copy: two Arabic pages ended up carrying fourteen copies of the same
seven paragraphs. The runner is idempotent now, and this step clears what was already stacked by
dropping any paragraph whose text repeats an earlier paragraph in the same article.

    python3 tools/gen/fix_dup_paragraphs.py
"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def main():
    changed = 0
    for p in sorted((ROOT / "ar" / "game").glob("*/index.html")) + sorted((ROOT / "game").glob("*/index.html")) + sorted((ROOT / "fr" / "game").glob("*/index.html")):
        s = p.read_text(encoding="utf-8")
        m = re.search(r'(<div class="article">)(.*?)(\n</div>)', s, re.S)
        if not m:
            continue
        seen, out, dropped = set(), [], 0
        pos = 0
        for pm in re.finditer(r'[ \t]*<p(\s[^>]*)?>(.*?)</p>[ \t]*\n?', m.group(2), re.S):
            out.append(m.group(2)[pos:pm.start()])
            text = html.unescape(re.sub(r"<[^>]+>", " ", pm.group(2)))
            key = " ".join(text.split())
            if len(key) > 40 and key in seen:
                dropped += 1
            else:
                seen.add(key)
                out.append(pm.group(0))
            pos = pm.end()
        out.append(m.group(2)[pos:])
        if dropped:
            s = s[:m.start(2)] + "".join(out) + s[m.end(2):]
            p.write_text(s, encoding="utf-8")
            changed += 1
    print("dup paragraphs: %d pages cleaned" % changed)


if __name__ == "__main__":
    main()
