#!/usr/bin/env python3
"""Every row in the manifest, checked against the served page it targets.

Three outcomes per row, and they are not the same thing:
  ok        the row's new text is on the served page, exactly or with entities decoded and
            whitespace collapsed
  missing   it is not on the page in either form
  disagree  the ledger and the page tell different stories: the applier recorded the row as
            applied (or skipped it as spanning) and the page does not carry it, or the applier
            recorded it as doing nothing and the page carries it

The ledger is written by apply_content_batches.py on every run, so this script never has to infer
from the page what the applier did. A disagreement is a finding, not something to re-apply.
"""
import html
import json
import pathlib
import re
import sys
import time
import urllib.request
import concurrent.futures

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import apply_content_batches as A

LEDGER = A.ROOT / "tools" / "gen" / "ledger.json"


def flat(t):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", t)).split())


def main():
    rows = A.rows()
    led = {}
    if LEDGER.exists():
        led = {x["id"]: x["outcome"] for x in json.loads(LEDGER.read_text(encoding="utf-8"))}
    jobs = {}
    for r in rows:
        jobs.setdefault((r["slug"], r["lang"]), []).append(r)

    def get(key):
        slug, lang = key
        url = ("https://boxgames.online/" + ("" if lang == "en" else lang + "/")
               + "game/%s/?cb=%d" % (slug, int(time.time() * 1000) % 100000))
        for _ in range(3):
            try:
                return key, urllib.request.urlopen(
                    urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}),
                    timeout=30).read().decode("utf-8", "replace")
            except Exception:
                time.sleep(3)
        return key, None

    pages = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=20) as ex:
        for k, s in ex.map(get, list(jobs)):
            pages[k] = s

    ok = missing = disagree = 0
    findings = []
    for (slug, lang), rs in jobs.items():
        s = pages.get((slug, lang))
        if not s:
            findings.append((slug, lang, "unfetched", "", ""))
            disagree += len(rs)
            continue
        fs = flat(s)
        for r in rs:
            new = r.get("new") or ""
            if not new:
                if r.get("old") and (r["old"] in s or flat(r["old"]) in fs):
                    missing += 1
                    findings.append((slug, lang, "delete-not-done", r.get("_file"), ""))
                else:
                    ok += 1
                continue
            present = new in s or flat(new) in fs
            told = led.get(A.row_id(r), "no-entry")
            if present and told in ("already", "applied"):
                ok += 1
            elif present and told in ("spans", "no-entry"):
                ok += 1
                findings.append((slug, lang, "ledger-%s-page-has-it" % told, r.get("_file"), new[:50]))
            elif not present and told in ("spans", "missing", "no-page"):
                missing += 1
                findings.append((slug, lang, "missing (ledger %s)" % told, r.get("_file"), new[:50]))
            else:
                disagree += 1
                findings.append((slug, lang, "DISAGREE ledger=%s page=%s" % (told, "has" if present else "lacks"),
                                 r.get("_file"), new[:50]))
    print("rows checked: %d, pages fetched: %d/%d" % (len(rows), len([v for v in pages.values() if v]), len(jobs)))
    print("ok: %d, missing: %d, disagreements: %d" % (ok, missing, disagree))
    for f in findings:
        print("  %-30s %-3s %-34s %-34s %r" % f)


if __name__ == "__main__":
    main()
