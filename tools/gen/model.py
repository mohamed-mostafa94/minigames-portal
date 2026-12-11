#!/usr/bin/env python3
"""Generate a game page from the tree: one shared skeleton plus one data row per page.

The old build read its pages out of a content commit that does not exist any more, so a
rebuild replaced the tree with a four-day-old shape. This reads the pages that are in the
tree instead, and proves it can reproduce them byte for byte.

How it works. The first page becomes the skeleton. Every later page is diffed against the
skeleton as it stands; each block of lines that differs becomes one placeholder, and that
page's own block becomes its value in the row. So the skeleton keeps everything the pages
share (head order, stylesheet, header, player script, footer, bar) and the row keeps
everything that is that page's own (title, description, copy, facts, neighbours, media).

    python3 tools/gen/model.py --build-template game/2048/index.html ...
    python3 tools/gen/model.py --check           # render every page, compare to the tree

A page that renders byte-identical from the skeleton and its row is a page the tree can
generate. A page that does not is a page whose shape is not shared, and the diff says where.
"""
import difflib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
TPL = ROOT / "tools" / "gen" / "templates" / "game-skeleton.html"
ROWS = ROOT / "data" / "games"

KEY = "@@K%03d@@"


def render(tpl, row):
    out = tpl
    for k, v in row.items():
        out = out.replace(k, v)
    return out


def placeholders(tpl):
    return re.findall(r"@@K\d{3}@@", tpl)


def merge(tpl, row, page):
    """Fold one page into the skeleton. Returns (new_tpl, new_row) or None if impossible."""
    cur = render(tpl, row)
    a = cur.splitlines(keepends=True)
    b = page.splitlines(keepends=True)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    new_row = dict(row)
    out = []
    n = 0
    used = set(row)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            out.extend(a[i1:i2])
            continue
        block_a = "".join(a[i1:i2])
        block_b = "".join(b[j1:j2])
        if op == "replace" and block_a in used:
            # The same block already has a placeholder: reuse it only if this page's value
            # is the same, otherwise the skeleton needs a finer split and we refuse.
            key = next(k for k in row if row[k] == block_a)
            if row[key] != block_b:
                return None
            out.append(key)
            continue
        while KEY % n in used:
            n += 1
        key = KEY % n
        new_row[key] = block_b
        used.add(key)
        out.append(key)
    return "".join(out), new_row


def main(argv):
    if "--check" in argv:
        tpl = TPL.read_text(encoding="utf-8")
        ok = bad = 0
        for p in sorted(ROWS.glob("*.json")):
            row = json.loads(p.read_text(encoding="utf-8"))
            page = (ROOT / row["_page"]).read_text(encoding="utf-8")
            got = render(tpl, row)
            if got == page:
                ok += 1
            else:
                bad += 1
                print("MISMATCH", row["_page"])
        print("identical %d / %d" % (ok, ok + bad))
        return 0 if not bad else 1

    pages = [a for a in argv[1:] if a.endswith(".html")]
    tpl = (ROOT / pages[0]).read_text(encoding="utf-8")
    refused = []
    for _pass in range(4):
        grew = False
        for p in pages:
            page = (ROOT / p).read_text(encoding="utf-8")
            got = merge(tpl, {}, page)
            if got is None:
                if p not in refused:
                    refused.append(p)
                continue
            new_tpl, _row = got
            if new_tpl != tpl:
                tpl = new_tpl
                grew = True
        if not grew:
            break
    rows = {}
    for p in pages:
        if p in refused:
            continue
        page = (ROOT / p).read_text(encoding="utf-8")
        got = merge(tpl, {}, page)
        if got is None or got[0] != tpl:
            refused.append(p)
            continue
        rows[p] = got[1]
    TPL.parent.mkdir(parents=True, exist_ok=True)
    TPL.write_text(tpl, encoding="utf-8")
    ROWS.mkdir(parents=True, exist_ok=True)
    for p, r in rows.items():
        r = dict(r)
        r["_page"] = p
        slug = p.split("/")[-2]
        lang = p.split("/")[0] if p.split("/")[0] in ("ar", "fr") else "en"
        (ROWS / ("%s.%s.json" % (slug, lang))).write_text(
            json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("skeleton %d bytes, %d placeholders, %d rows, %d refused"
          % (len(tpl), len(placeholders(tpl)), len(rows), len(refused)))
    for p in refused:
        print("REFUSED", p)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
