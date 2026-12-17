#!/usr/bin/env python3
"""Refuse Egyptian-colloquial Arabic before a batch ships.

Mohamed's rule (17 Dec): the Arabic copy is Modern Standard Arabic, always.

The word list is split in two on purpose. HARD words cannot appear in correct MSA
in the sense this site writes, so one of them stops the build. WARN words are
legitimate MSA ("الخطأ فيه", "زي مدرسي", "الحاجة") that colloquial Arabic also uses,
so a regex cannot tell the two apart: they are printed for a human to read and
never stop a batch. A word we are unsure about must not hold up the site.

  python3 tools/gen/arabic_msa_gate.py tools/gen/games/_partial/<slug>.json
  python3 tools/gen/arabic_msa_gate.py ar/game/<slug>/index.html
  python3 tools/gen/arabic_msa_gate.py https://boxgames.online/ar/game/<slug>/
"""
import html
import json
import pathlib
import re
import sys
import urllib.request

HARD = ["مش", "اللي", "يعني", "بقى", "لسه", "كده", "بقت", "إيه", "هيبقى", "مينفعش",
        "دلوقتي", "عشان", "إزاي", "ليه", "مفيش", "ده", "عايز", "بتدوس", "بيبقى",
        "بتشتغل", "بيخلي", "بتتعامل", "بتبدأ"]
WARN = ["فيه", "زي", "كمان", "خلي", "شوف", "حاجة"]
AR = "\u0621-\u064A"


def _rx(terms):
    return [(t, re.compile(r"(?<![%s])%s(?![%s])" % (AR, re.escape(t), AR))) for t in terms]


HARD_RX, WARN_RX = _rx(HARD), _rx(WARN)


def _scan(text, patterns):
    out = []
    for term, rx in patterns:
        n = len(rx.findall(text))
        if n:
            out.append((term, n))
    return out


def hits(text):
    return _scan(text, HARD_RX)


def warns(text):
    return _scan(text, WARN_RX)


def strip_tags(h):
    h = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", h)
    return html.unescape(re.sub(r"(?s)<[^>]+>", " ", h))


def scan_page(h):
    """(hard hits in title/description, hard hits in the body, warn hits in the whole page)."""
    title = re.search(r"(?is)<title[^>]*>(.*?)</title>", h)
    desc = re.search(r'(?is)<meta\s+name="description"\s+content="([^"]*)"', h)
    head = " ".join(x.group(1) for x in (title, desc) if x)
    body = strip_tags(h)
    return hits(head), hits(body), warns(body)


def _block_text(b):
    head = " ".join([b["meta"]["ar"]["title"], b["meta"]["ar"]["description"]])
    body = " ".join([b["lede"]["ar"]] + [s["h2"] + " " + " ".join(s["p"]) for s in b["article"]["ar"]]
                    + [(" ".join(f.values()) if isinstance(f, dict) else " ".join(f))
                       for f in b.get("faq", {}).get("ar", [])])
    return head, body


def scan_block(b):
    head, body = _block_text(b)
    return hits(head), hits(body), warns(body)


def block_problems(block):
    """What build_playgama refuses on: a HARD word in the Arabic title or description."""
    head, _ = _block_text(block)
    return ["%s x%d" % (t, n) for t, n in hits(head)]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    bad = 0
    for a in args:
        if a.startswith("http"):
            h = urllib.request.urlopen(urllib.request.Request(a, headers={"User-Agent": "Mozilla/5.0"}),
                                       timeout=60).read().decode("utf-8", "replace")
            head, body, warn = scan_page(h)
            label = a.rstrip("/").split("/")[-1]
        elif a.endswith(".json"):
            head, body, warn = scan_block(json.loads(pathlib.Path(a).read_text(encoding="utf-8")))
            label = pathlib.Path(a).stem
        else:
            head, body, warn = scan_page(pathlib.Path(a).read_text(encoding="utf-8"))
            label = pathlib.Path(a).parent.name
        total = sum(n for _, n in head) + sum(n for _, n in body)
        bad += 1 if total else 0
        line = "%-44s %s" % (label, "HARD HEAD %s | BODY %s" % (head or "-", body or "-") if total else "hard clean")
        if warn:
            line += " | warn %s" % (warn,)
        print(line)
    print("pages with HARD colloquial Arabic: %d of %d" % (bad, len(args)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
