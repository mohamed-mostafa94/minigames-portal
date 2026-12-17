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
import subprocess
import sys
import urllib.request
from git_blobs import read_text

HARD = ["مش", "اللي", "بقى", "لسه", "كده", "بقت", "إيه", "هيبقى", "مينفعش",
        "دلوقتي", "عشان", "إزاي", "ليه", "مفيش", "ده", "عايز", "بتدوس", "بيبقى",
        "بتشتغل", "بيخلي", "بتتعامل", "بتبدأ"]
WARN = ["فيه", "زي", "كمان", "خلي", "شوف", "حاجة", "يعني"]
# "يعني" moved to WARN on 17 Dec: "وهذا يعني أن" is the MSA verb, and no regex separates it
# from the colloquial filler. Same reasoning as فيه and زي (Main, 17 Dec 18:30).
# Arabic letters plus the diacritics that sit inside a word: a shadda or a tanween between
# the letters would otherwise break the boundary test and match "ده" inside "تحدّده", or
# "مش" inside "مشّى" - both correct MSA, both wrongly flagged before 17 Dec.
AR = "\u0621-\u064A\u064B-\u0652\u0670\u06D6-\u06ED\u0640"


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


def page_text(h):
    title = re.search(r"(?is)<title[^>]*>(.*?)</title>", h)
    desc = re.search(r'(?is)<meta\s+name="description"\s+content="([^"]*)"', h)
    head = tuple(" ".join(html.unescape(x.group(1)).split()) if x else "" for x in (title, desc))
    body = re.search(r"(?is)<body\b[^>]*>(.*?)</body>", h)
    return head, strip_tags(body.group(1) if body else "")


def scan_page(h):
    """Hard title/description hits, hard body hits and ambiguous words in the body."""
    head, body = page_text(h)
    return hits(" ".join(head)), hits(body), warns(body)


def changed_pages(base="origin/main", write=True):
    def git(*args):
        return subprocess.check_output(["git", *args])

    def paths(data):
        return {p for p in data.decode().split("\0") if re.fullmatch(r"ar/game/[a-z0-9-]+/index\.html", p)}

    known = paths(git("ls-tree", "-r", "-z", "--name-only", base, "--", "ar/game"))
    candidates = paths(git("diff", "--name-only", "-z", base, "--", "ar/game"))
    candidates |= paths(git("ls-files", "--others", "--exclude-standard", "-z", "--", "ar/game"))
    pending = pathlib.Path("tools/gen/arabic_msa_backlog.json")
    previous = pending.read_bytes() if pending.exists() else b"{}\n"
    backlog = json.loads(previous)
    bad = body_reports = checked = 0
    for path in sorted(candidates):
        file = pathlib.Path(path)
        if not file.exists():
            backlog.pop(path, None)
            continue
        current = file.read_text(encoding="utf-8")
        current_head, _ = page_text(current)
        head, body, warn = scan_page(current)
        if path in known:
            before = read_text(pathlib.Path.cwd(), base, path)
            if before is None:
                raise RuntimeError(f"could not read baseline {path}")
            old_head, _ = page_text(before)
            _, old_body, old_warn = scan_page(before)
            if (old_head, old_body, old_warn) == (current_head, body, warn):
                # Asset URLs, build stamps and layout-only changes do not change the copy.
                continue
        checked += 1
        if head:
            print(f"HARD title/description: {path} {head}")
            bad += 1
        if body or warn:
            backlog[path] = {"hard": dict(body), "warn": dict(warn)}
            print(f"Body report: {path} HARD {body or '-'} WARN {warn or '-'}")
            body_reports += 1
        else:
            backlog.pop(path, None)
    fresh = (json.dumps(backlog, ensure_ascii=False, sort_keys=True, indent=2) + "\n").encode()
    if fresh != previous:
        if write:
            tmp = pending.with_suffix(".tmp")
            tmp.write_bytes(fresh)
            tmp.replace(pending)
        else:
            print("Arabic body backlog changed after the pre-push check; run the push again.")
            bad += 1
    print(f"Arabic gate: {len(candidates)} changed paths, {checked} changed copy profiles, "
          f"{bad} blocking results, {body_reports} body reports")
    return int(bool(bad))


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
    if "--changed" in sys.argv[1:]:
        return changed_pages(write="--check" not in sys.argv[1:])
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
        bad += 1 if head else 0
        line = "%-44s %s" % (label, "HARD HEAD %s | BODY %s" % (head or "-", body or "-") if total else "hard clean")
        if warn:
            line += " | warn %s" % (warn,)
        print(line)
    print("pages with HARD colloquial Arabic in title/description: %d of %d" % (bad, len(args)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
