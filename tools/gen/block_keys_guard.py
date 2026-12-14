#!/usr/bin/env python3
"""Refuse a block that lost a language on the way.

Main, 14 Dec 2026: fe5cc1e56c rewrote tools/gen/games/_partial/color-block-jam-3d.json
whole to add English and French, and the Arabic fields that were already pushed
disappeared with it. The path has no merge, only replace, so a writer adding one
language can delete another without noticing.

This reads every block that exists in both HEAD and the working tree and compares
the set of (field, language) keys. A key that was there and is gone now is a
regression, and the check fails. Adding keys, or writing a brand-new block, is
fine.

    python3 tools/gen/block_keys_guard.py [--base REV]

Exit 0 when nothing was lost, 1 when something was, with the exact keys named.
"""
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIRS = ("tools/gen/games", "tools/gen/games/_partial")
FIELDS = ("lede", "controls", "meta", "article", "faq")


def keys(doc):
    out = set()
    for f in FIELDS:
        v = doc.get(f)
        if isinstance(v, dict):
            for lang in v:
                out.add((f, lang))
    return out


def head_json(rev, rel):
    r = subprocess.run(["git", "show", "%s:%s" % (rev, rel)], cwd=ROOT,
                       capture_output=True, text=True)
    if r.returncode != 0:
        return None
    try:
        return json.loads(r.stdout)
    except Exception:
        return None


def main(argv):
    rev = "HEAD"
    if "--base" in argv:
        rev = argv[argv.index("--base") + 1]
    lost = []
    checked = 0
    for d in DIRS:
        for p in sorted((ROOT / d).glob("*.json")):
            rel = str(p.relative_to(ROOT))
            old = head_json(rev, rel)
            if old is None:
                continue
            checked += 1
            try:
                new = json.loads(p.read_text(encoding="utf-8"))
            except Exception as e:
                lost.append((rel, ["unreadable: %s" % e]))
                continue
            gone = sorted(keys(old) - keys(new))
            if gone:
                lost.append((rel, ["%s.%s" % k for k in gone]))
    print("block keys: %d block(s) compared against %s" % (checked, rev))
    if lost:
        print("LOST LANGUAGE KEYS:")
        for rel, ks in lost:
            print("   %s: %s" % (rel, ", ".join(ks)))
        print("block keys: REFUSED - restore the missing keys before pushing")
        return 1
    print("block keys: no language lost")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
