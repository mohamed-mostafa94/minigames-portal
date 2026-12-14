#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kh_slot.py - can the sports desk take this slot, and if not, which minute can it take.

The v8.4 grid puts 6 fixed sports slots a day plus the 23:00 match slot. A fixed minute is
only usable when no other desk already holds it inside the spacing floor, so the desk asks
this tool before it reserves instead of publishing into a collision.

Floors (Main, 13 Dec 2026, measured in SECONDS):
  same language   14 min   (840 s)
  other language  11 min   (660 s)
  unknown language 14 min  (strict: a wrong 11 is a silent downgrade)

Usage
  python3 kh_slot.py --lang ar --at 18:01
  python3 kh_slot.py --lang ar --at 23:00 --window 90
  python3 kh_slot.py --lang ar --at 18:01 --json
  python3 kh_slot.py --lang ar --at 18:01 --claim        # prints the kh_reserve line to run

Exit codes
  0 the slot is free (or a passing minute was found with --window)
  1 the slot is taken and no passing minute was found inside the window
  2 no credentials / API unreadable
  3 the requested minute is a rounded minute (:00 :15 :30 :45)
"""
import argparse
import base64
import datetime as dt
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://khafqa.com/wp-json/wp/v2/posts"
UA = "khafqa-slot/1.0"          # without a UA the WAF answers 403
SAME, OTHER = 14, 11
ROUNDED = (0, 15, 30, 45)


def creds():
    u = (os.environ.get("KH_WP_USER") or "").strip()
    p = (os.environ.get("KH_WP_PASS") or "").strip()
    f = os.environ.get("KH_WP_PASS_FILE") or ""
    if not p and f:
        p = open(f, encoding="utf-8").read().strip()
    if not (u and p):
        print("ERROR: no WordPress credentials - set KH_WP_USER + KH_WP_PASS_FILE", file=sys.stderr)
        sys.exit(2)
    return u, p


def queue(lo, hi):
    u, p = creds()
    out, page = [], 1
    while True:
        q = urllib.parse.urlencode({"after": lo, "before": hi, "per_page": 100, "page": page,
                                    "orderby": "date", "order": "asc", "context": "edit",
                                    "_fields": "id,date,status,link,meta,title"})
        q += "&status%5B%5D=publish&status%5B%5D=future"
        req = urllib.request.Request(API + "?" + q)
        req.add_header("Authorization", "Basic " + base64.b64encode(("%s:%s" % (u, p)).encode()).decode())
        req.add_header("User-Agent", UA)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                batch = json.loads(r.read())
        except urllib.error.HTTPError as e:
            print("ERROR: API %s (%s)" % (e.code, e.read()[:200].decode("utf-8", "replace")), file=sys.stderr)
            sys.exit(2)
        except Exception as e:
            print("ERROR: API unreachable (%s)" % e, file=sys.stderr)
            sys.exit(2)
        out.extend(batch)
        if len(batch) < 100:
            break
        page += 1
        time.sleep(0.5)
    return out


def lang_of(p):
    m = p.get("meta") or {}
    l = m.get("_kh_lang") if isinstance(m, dict) else None
    if isinstance(l, list):
        l = l[0]
    if l in ("ar", "en", "fr"):
        return l
    link = str(p.get("link") or "")
    for c in ("ar", "en", "fr"):
        if "/%s/" % c in link:
            return c
    return ""


def floor_for(mine, theirs):
    return OTHER if (mine and theirs and mine != theirs) else SAME


def parse(s):
    return dt.datetime.fromisoformat(s[:19])


def at_minute(day, hhmm):
    h, m = hhmm.split(":")[:2]
    return dt.datetime(day.year, day.month, day.day, int(h), int(m), 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", required=True, choices=["ar", "en", "fr"])
    ap.add_argument("--at", required=True, help="HH:MM (site local) - the slot you want")
    ap.add_argument("--date", help="YYYY-MM-DD, default today")
    ap.add_argument("--window", type=int, default=60, help="minutes to search forward from --at")
    ap.add_argument("--claim", action="store_true", help="print the kh_reserve line for the answer")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()

    day = dt.date.fromisoformat(a.date) if a.date else dt.date.today()
    want = at_minute(day, a.at)
    if want.minute in ROUNDED:
        msg = ("REFUSED: %s is a rounded minute (:00 :15 :30 :45). The khafqa grid is not "
               "rounded - take the next minute." % a.at)
        print(msg if not a.json else json.dumps({"ok": False, "reason": msg, "code": 3}, ensure_ascii=False))
        return 3

    posts = queue((want - dt.timedelta(hours=12)).strftime("%Y-%m-%dT%H:%M:%S"),
                  (want + dt.timedelta(hours=12)).strftime("%Y-%m-%dT%H:%M:%S"))
    rows = [(parse(p["date"]), p) for p in posts]

    def blockers(t):
        bad = []
        for d, p in rows:
            gap = abs((t - d).total_seconds())
            fl = floor_for(a.lang, lang_of(p)) * 60
            if gap < fl:
                bad.append({"id": p.get("id"), "lang": lang_of(p) or "?", "date": p["date"],
                            "status": p.get("status"), "gap_s": int(gap), "floor_s": fl})
        return bad

    bad = blockers(want)
    free_minute = None
    if bad:
        for i in range(1, a.window + 1):
            t = want + dt.timedelta(minutes=i)
            if t.minute in ROUNDED:
                continue
            if not blockers(t):
                free_minute = t
                break

    result = {"ok": not bad, "lang": a.lang, "at": want.strftime("%Y-%m-%dT%H:%M:%S"),
              "queue": len(rows), "blockers": bad[:6],
              "free_minute": free_minute.strftime("%H:%M:%S") if free_minute else None}

    if not bad:
        msg = "OK: %s %s is free (%d posts in the window)." % (a.lang, a.at, len(rows))
    else:
        b = sorted(bad, key=lambda x: x["gap_s"])[0]
        msg = ("REFUSED: %s %s is held by post %s [%s] at %s - gap %ds, floor %ds. %s"
               % (a.lang, a.at, b["id"], b["lang"], b["date"][11:19], b["gap_s"], b["floor_s"],
                  ("Earliest passing minute: %s" % free_minute.strftime("%H:%M:%S")) if free_minute
                  else "No passing minute within %d min - widen --window or move the post." % a.window))
    result["message"] = msg

    if a.json:
        print(json.dumps(result, ensure_ascii=False, indent=1))
    else:
        print(msg)
        for b in sorted(bad, key=lambda x: x["gap_s"])[:4]:
            print("   blocks: %s [%s] %s  gap %ds < floor %ds"
                  % (b["id"], b["lang"], b["date"][11:19], b["gap_s"], b["floor_s"]))
    if a.claim:
        take = want if not bad else free_minute
        if take:
            print("\nreserve with:\n  python3 kh_reserve.py --post-id <DRAFT_ID> --at %s"
                  % take.strftime("%Y-%m-%dT%H:%M:%S"))
    return 0 if (not bad or free_minute) else 1


if __name__ == "__main__":
    sys.exit(main())
