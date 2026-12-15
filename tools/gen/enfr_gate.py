#!/usr/bin/env python3
"""The EN/FR desk's own pre-push checks, run for every desk by push.sh.

The desk wrote this check for its own 84 files and ran it by hand before pushing. A check one
desk remembers is a check the other desks do not have, so it lives in the repo and push.sh runs
it on every push. (Main, 15 Dec 2026: "so duplication in the source files is closed on all the
desks, not at one of them".)

Checks, per file:
  * exactly these 11 keys, in this order: no `ar`, nothing extra
  * body words inside MIN..MAX (measured: all 82 files sit in 573..700)
  * exactly 6 FAQ pairs, meta description 120..155 characters
  * a title with no "|" and no " - " separator
  * at least one control line
  * no `static.playgama.com` asset URL
And across files: no sentence of 6+ words repeated on two pages of the same language, and none
repeated inside one page.

  python3 tools/gen/enfr_gate.py              # every file
  python3 tools/gen/enfr_gate.py --changed    # report every file, fail only on the changed ones
"""
import collections
import glob
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIR = ROOT / "tools" / "gen" / "enfr_playgama"
KEYS = ["slug", "name", "publisher", "category", "platform", "lede", "controls",
        "meta", "article", "faq", "notes"]
MIN_WORDS, MAX_WORDS = 550, 720


def words(s):
    return re.findall(r"[0-9A-Za-zÀ-ÖØ-öø-ÿ']+", s)


def sents(s):
    return [x for x in re.split(r"(?<=[.!?])\s+", s) if x.strip()]


def body(d, lang):
    return " ".join(p for sec in d["article"][lang] for p in sec["p"])


def sentences_of(d, lang):
    """Every sentence a reader meets, except the FAQ questions.

    A question is structural wording - "what kind of game is it", "is the interface Arabic" - and
    the same question on every page is what a reader expects, not duplicate content (Main, 15 Dec
    2026). The ANSWER is the content, so only answers are compared.
    """
    out = sents(body(d, lang)) + sents(d["lede"][lang])
    for q, a in d["faq"][lang]:
        out += sents(a)
    return out


def sh(s):
    return tuple(w for w in (x.strip('.,،؛:!?"()\'').lower() for x in words(s)) if w)


def changed_paths():
    try:
        out = subprocess.run(["git", "diff", "--name-only", "origin/main", "--",
                              "tools/gen/enfr_playgama"],
                             cwd=ROOT, capture_output=True, text=True).stdout
    except Exception:
        return None
    return {ROOT / p for p in out.split()}


def main():
    only = "--changed" in sys.argv
    changed = changed_paths() if only else None
    files = sorted(glob.glob(str(DIR / "*.enfr.json")))
    if not files:
        print("ENFR-GATE: no files under %s" % DIR)
        return 0
    data, hard = {}, 0
    for f in files:
        p = pathlib.Path(f)
        try:
            data[p] = json.loads(p.read_text(encoding="utf-8"))
        except Exception as e:
            print("FAIL %s: not JSON (%s)" % (p.name, e))
            hard += 1
    for p, d in data.items():
        problems = []
        if list(d.keys()) != KEYS:
            problems.append("keys %s" % list(d.keys()))
        if "ar" in d:
            problems.append("has an ar key")
        for lang in ("en", "fr"):
            n = len(body(d, lang).split())
            if not (MIN_WORDS <= n <= MAX_WORDS):
                problems.append("%s body %d" % (lang, n))
            if len(d["faq"][lang]) != 6:
                problems.append("%s faq %d" % (lang, len(d["faq"][lang])))
            dl = len(d["meta"][lang]["description"])
            if not (120 <= dl <= 155):
                problems.append("%s desc %d" % (lang, dl))
            t = d["meta"][lang]["title"]
            # A dash inside the game's own name is part of the name ("3D Chess - Arcane Edition").
            # The separator this gate refuses is the one a writer adds between the name and a
            # description, so the name itself is removed before the dash is looked for.
            rest = t[len(d["name"]):] if t.startswith(d["name"]) else t
            if "|" in rest or " - " in rest:
                problems.append("%s title separator" % lang)
            if len(d["controls"][lang]) < 1:
                problems.append("%s controls" % lang)
        if "static.playgama.com" in json.dumps(d):
            problems.append("static.playgama url")
        if problems:
            hit = changed is None or p in changed
            print(("FAIL " if hit else "warn ") + d["slug"] + ": " + "; ".join(problems))
            hard += 1 if hit else 0

    owners = collections.defaultdict(set)
    for p, d in data.items():
        for lang in ("en", "fr"):
            seen = set()
            for s in sentences_of(d, lang):
                t = sh(s)
                if len(t) >= 6:
                    owners[(lang, t)].add(d["slug"])
                    if t in seen:
                        hit = changed is None or p in changed
                        print(("REPEAT-WITHIN " if hit else "warn-within ")
                              + d["slug"] + " " + lang + ": " + " ".join(t))
                        hard += 1 if hit else 0
                    seen.add(t)
    for (lang, t), slugs in sorted(owners.items()):
        if len(slugs) < 2:
            continue
        hit = True
        if changed is not None:
            hit = any((DIR / (s + ".enfr.json")) in changed for s in slugs)
        print(("REPEAT-ACROSS " if hit else "warn-across ") + lang + ": " + " ".join(t)
              + " -> " + ", ".join(sorted(slugs)))
        hard += 1 if hit else 0
    print("ENFR-GATE: %d files, %d problems" % (len(data), hard))
    return 1 if hard else 0


if __name__ == "__main__":
    sys.exit(main())
