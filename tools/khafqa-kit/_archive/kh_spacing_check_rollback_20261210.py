#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kh_spacing_check.py - site-wide publish spacing gate (khafqa).  v4 (9 Dec 2026, QA)

Rule (9 Dec 2026, main): ALL articles, ANY language, site-wide, must be at least 11 minutes
apart, counting EVERY desk, and a SCHEDULED post holds its slot exactly like a
published one. Rounded minutes (:00 :15 :30 :45) are refused.

v3 merges the three desk/builder attempts into one tool:
  * v1 read status=publish only, so a post the server gate had deferred to
    `future` was invisible: the 10070 case printed "OK: 16 min since 10034"
    while 10016 was already reserved for 11:30:30 - a real gap of 5.1 min.
  * A single `status=publish,future` query ordered by date is a trap: a dense
    future queue fills the page and hides everything behind it. v3 never mixes
    statuses in one query.
  * A post still `future` whose time has already passed (cron runs late) holds
    the slot NOW, not at its stale timestamp.

Data: three bounded queries, never a mixed one.
    A  published before `when`            -> nearest published slot behind
    B  published after  `when`            -> nearest published slot ahead
    C  future in [now-180min, when+60min] -> every scheduled slot in the window

Credentials are required (scheduled posts are invisible without them):
    export KH_WP_USER=...        # or --user
    export KH_WP_PASS_FILE=/path/to/app-password   # or KH_WP_PASS, or --password-file
Missing credentials = exit 2, never a silent pass.

Usage:
    python3 kh_spacing_check.py ar
    python3 kh_spacing_check.py fr --at 2026-12-08T11:35:35

Exit codes:
    0 = allowed to publish
    1 = wait; the earliest allowed time is printed
    2 = API down / no credentials / garbage answer - do NOT publish blind
    3 = data missing (no posts at all, or no post carries a language)
"""
import argparse
import base64
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.error
import urllib.request

API = "https://khafqa.com/wp-json/wp/v2/posts"
MIN_GAP = 11          # hard minimum, minutes - Main 10 Dec 11:56: 11, not 10
SITE_WIDE = True      # v4: the server gate is site-wide across all languages (kh-gate-global v3.x)
CLEAN_GAP = 15        # clean target
ROUNDED = (0, 15, 30, 45)
UA = {"User-Agent": "khafqa-qa-spacing/3.0"}
FUTURE_BACK = 180     # minutes: a future post older than this is a stuck queue
FUTURE_AHEAD = 60     # minutes: how far ahead a scheduled slot still matters
SLEEP = 1.0           # seconds between API calls (server load rule)


def _auth(user, pw):
    tok = base64.b64encode(("%s:%s" % (user, pw)).encode()).decode()
    return "Basic " + tok


_CB_DISABLED = [False]


def _get(url, user, pw):
    """v5 (Main, 10 Dec 11:58): if the cache-buster itself is what the server refuses (400), the
    check retries the same read without it and says so, instead of turning into a blind stop for
    every desk. A desk never has to decide anything."""
    headers = dict(UA)
    if user and pw:
        headers["Authorization"] = _auth(user, pw)

    def one(u):
        req = urllib.request.Request(u, headers=headers)
        with urllib.request.urlopen(req, timeout=45) as r:
            return json.load(r)

    if "_cb=" in url and not _CB_DISABLED[0]:
        try:
            return one(url)
        except urllib.error.HTTPError as e:
            if e.code != 400:
                raise
            _CB_DISABLED[0] = True
            print("NOTE: the server refused the cache-buster (HTTP 400); reading without it "
                  "this run. The gap check still runs - but a cached listing is possible.", flush=True)
            url = re.sub(r"&_cb=[0-9]+", "", url)
    return one(url)


def lang_of(p):
    meta = p.get("meta") or {}
    for k in ("_kh_lang", "_kh_gate_lang"):
        v = (meta.get(k) or "").lower().strip()
        if v:
            return v
    link = p.get("link") or ""
    if "/en/" in link:
        return "en"
    if "/fr/" in link:
        return "fr"
    if link:
        return "ar"
    return ""


def _dt(s):
    try:
        return dt.datetime.fromisoformat(s)
    except (TypeError, ValueError):
        return None


def query(status, order, user, pw, param="", extra=""):
    # v5 (Main, 10 Dec 11:56): cache-buster. A cached listing is how the gate misses the post
    # published 3 minutes earlier (15902 11:49:37 -> 15915 11:52:48 passed with 3.2 min).
    _cb = str(int(time.time() * 1000))
    url = ("%s?per_page=100&orderby=date&order=%s&status=%s&context=edit"
           "&%s%s&_fields=id,date,status,meta,link&_cb=%s" % (API, order, status, param, extra, _cb))
    rows = _get(url, user, pw)
    if not isinstance(rows, list):
        raise ValueError("garbage answer")
    return rows


def nearest(rows, lang, want):
    """nearest row before/after, by date. v4: any language (site-wide gate)."""
    best = None
    for r in rows:
        if not SITE_WIDE and lang_of(r) != lang:
            continue
        d = _dt(r.get("date"))
        if d is None:
            continue
        if want == "before" and d >= _when_ref[0]:
            continue
        if want == "after" and d <= _when_ref[0]:
            continue
        if best is None or (want == "before" and d > best[0]) or (want == "after" and d < best[0]):
            best = (d, r)
    return best


_when_ref = [None]


def check(lang, when, user, pw, now=None):
    now = now or dt.datetime.now().replace(microsecond=0)
    lang = lang.lower()
    _when_ref[0] = when

    # A + B: published on either side (never mixed with `future` in one query)
    before = nearest(query("publish", "desc", user, pw,
                           param="before=%s&" % urllib.parse.quote(when.isoformat())),
                     lang, "before")
    time.sleep(SLEEP)
    after = nearest(query("publish", "asc", user, pw,
                          param="after=%s&" % urllib.parse.quote(when.isoformat())),
                    lang, "after")
    time.sleep(SLEEP)

    # C: the scheduled queue, one bounded window
    lo = min(now, when) - dt.timedelta(minutes=FUTURE_BACK)
    hi = max(now, when) + dt.timedelta(minutes=FUTURE_AHEAD)
    fut = query("future", "asc", user, pw,
                extra="after=%s&before=%s&" % (urllib.parse.quote(lo.isoformat()),
                                               urllib.parse.quote(hi.isoformat())))

    prev_c, next_c = [], []
    for r in fut:
        if not SITE_WIDE and lang_of(r) != lang:
            continue
        d = _dt(r.get("date"))
        if d is None:
            continue
        (prev_c if d < when else next_c).append((d, r))
    if before:
        prev_c.append(before)
    if after:
        next_c.append(after)

    # a scheduled slot whose time already passed (cron runs late) holds the slot NOW
    ref = min(now, when)
    prev = None
    for d, r in prev_c:
        overdue = r.get("status") == "future" and d < ref
        eff = ref if overdue else d
        if prev is None or eff > prev[0]:
            prev = (eff, r, d, overdue)
    nxt = None
    for d, r in next_c:
        if nxt is None or d < nxt[0]:
            nxt = (d, r)

    lines, verdict = [], "ok"
    if when.minute in ROUNDED:
        verdict = "wait"
        lines.append("WAIT: minute :%02d is a rounded minute - pick another one." % when.minute)

    if prev:
        eff, r, real, overdue = prev
        gap = (when - eff).total_seconds() / 60.0
        tag = "scheduled" if r.get("status") == "future" else "published"
        if overdue:
            head = ("WAIT: post %s in %s is still scheduled for %s and has not gone live yet, "
                    "so it holds the slot now" % (r.get("id"), lang, real.strftime("%H:%M:%S")))
            if gap < MIN_GAP:
                verdict = "wait"
                lines.append(head + " - earliest allowed %s, clean target %s."
                             % ((eff + dt.timedelta(minutes=MIN_GAP)).strftime("%H:%M"),
                                (eff + dt.timedelta(minutes=CLEAN_GAP)).strftime("%H:%M")))
            else:
                lines.append(head + " - OK, %.1f min already passed." % gap)
        elif gap < MIN_GAP:
            verdict = "wait"
            lines.append("WAIT: only %.1f min after %s post %s in %s (%s) - earliest allowed %s, "
                         "clean target %s." % (gap, tag, r.get("id"), lang,
                                               eff.strftime("%H:%M:%S"),
                                               (eff + dt.timedelta(minutes=MIN_GAP)).strftime("%H:%M"),
                                               (eff + dt.timedelta(minutes=CLEAN_GAP)).strftime("%H:%M")))
        else:
            lines.append("OK: %.1f min after %s post %s in %s (%s) - above the %d min minimum."
                         % (gap, tag, r.get("id"), lang, eff.strftime("%H:%M:%S"), MIN_GAP))
            if gap < CLEAN_GAP:
                lines.append("NOTE: under the %d min clean target; %s is cleaner."
                             % (CLEAN_GAP, (eff + dt.timedelta(minutes=CLEAN_GAP)).strftime("%H:%M")))
    else:
        lines.append("OK: no %s slot before this time." % lang)

    if nxt:
        d, r = nxt
        gap = (d - when).total_seconds() / 60.0
        tag = "scheduled" if r.get("status") == "future" else "published"
        if gap < MIN_GAP:
            verdict = "wait"
            lines.append("WAIT: %s post %s in %s is already reserved at %s - only %.1f min later. "
                         "Earliest free slot after it: %s."
                         % (tag, r.get("id"), lang, d.strftime("%H:%M:%S"), gap,
                            (d + dt.timedelta(minutes=MIN_GAP)).strftime("%H:%M")))
        else:
            lines.append("OK: next %s slot is %s post %s at %s (%.1f min later)."
                         % (lang, tag, r.get("id"), d.strftime("%H:%M:%S"), gap))

    if not prev and not nxt:
        probe = query("publish", "desc", user, pw)
        if not probe:
            return "nodata", ["ERROR: the API returned no posts at all."], []
        if not any(lang_of(p) for p in probe):
            return "nodata", ["ERROR: no post carries a language; the credentials or the "
                              "meta fields are wrong. Do NOT publish blind."], []
        lines.append("OK: nothing in %s around this time." % lang)
    return verdict, lines, [prev, nxt]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("lang", help="ar, en or fr")
    ap.add_argument("--at", help="publish time, ISO local, default now")
    ap.add_argument("--user", help="WP user (or env KH_WP_USER)")
    ap.add_argument("--password-file", help="file holding the app password (or env KH_WP_PASS_FILE)")
    ap.add_argument("--json", action="store_true", help="machine-readable output")
    a = ap.parse_args()
    if a.lang.lower() not in ("ar", "en", "fr"):
        print("ERROR: unknown language '%s' - use ar, en or fr." % a.lang)
        return 3
    try:
        when = dt.datetime.fromisoformat(a.at).replace(microsecond=0) if a.at else dt.datetime.now().replace(microsecond=0)
    except ValueError:
        print("ERROR: --at is not an ISO datetime (2026-12-08T11:35:35).")
        return 3

    user = (a.user or os.environ.get("KH_WP_USER") or "").strip()
    pw = (os.environ.get("KH_WP_PASS") or "").strip()
    path = a.password_file or os.environ.get("KH_WP_PASS_FILE") or ""
    if not pw and path:
        try:
            with open(path, encoding="utf-8") as f:
                pw = f.read().strip()
        except OSError:
            pw = ""
    if not (user and pw):
        print("ERROR: no WordPress credentials, so SCHEDULED posts are invisible and the "
              "check would be blind. Set KH_WP_USER + KH_WP_PASS_FILE (or --user/--password-file). "
              "Do NOT publish blind.")
        return 2

    try:
        verdict, lines, _ = check(a.lang, when, user, pw)
    except Exception as e:
        print("ERROR: could not read the API (%s). Do NOT publish blind." % e)
        return 2
    if a.json:
        print(json.dumps({"lang": a.lang, "at": when.isoformat(), "verdict": verdict,
                          "lines": lines}, ensure_ascii=False))
    else:
        for line in lines:
            print(line)
    if verdict == "nodata":
        return 3
    return 1 if verdict == "wait" else 0


if __name__ == "__main__":
    sys.exit(main())
