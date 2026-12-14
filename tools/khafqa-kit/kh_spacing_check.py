#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kh_spacing_check.py - site-wide publish spacing gate (khafqa).  v5.9 (13 Dec 2026)

Rule (9 Dec 2026, main; floor lowered to 14 on 11 Dec 2026): ALL articles, ANY language,
site-wide, must be at least 14 minutes apart, counting EVERY desk, and a SCHEDULED post
holds its slot exactly like a published one. Rounded minutes (:00 :15 :30 :45) are refused.

v5.5 (11 Dec 2026, QA): "earliest allowed" now prints seconds and never a rounded minute.
  v5.4 printed %H:%M: a true earliest of 10:15:51 read as "10:15" (51s early, refused again)
  and 10:15 is a rounded minute the gate refuses on its own. Two slots lost to it today.
v5.4 (11 Dec 2026, Main): the site-wide gate and the per-language gate do not share a
floor. The server enforces 11 site-wide (kh-gate-global v3.0: KH_GATE_MIN 10, KH_GATE_PUSH 11),
so the site-wide floor here is 12 - one minute of safety above the server, and no longer the
14 that belongs to the same-language check. v5.3 refused posts the server accepts.
  SITE_MIN_GAP = 11  -> the floor for a post in ANOTHER language
  MIN_GAP      = 14  -> the floor for a post in the SAME language
  CLEAN_GAP    = 15  -> the same-language clean target (the desk-table gap)

v5.3 (11 Dec 2026, Main): the floor now reads 14, not 15 - the tool must quote the same
number the server walks by, or a desk sees one figure from the tool and another from the
gate (exactly the item-225 mismatch). MIN_GAP 15 -> 14 (hard floor, refuses below it),
CLEAN_GAP 17 -> 15 (the figure the desk table guarantees: a slot on the table is clean and
prints no NOTE, a 14:30 slot passes with a NOTE so the exception is marked, not the rule).

v5.2 (11 Dec 2026, Main): two holes closed after the match desk published 15657 08:31:37,
15660 08:32:14 and 15663 08:33:48 on 10 Dec with the tool answering ok between them.
  (a) a SCHEDULED post was only counted inside a fixed window [now-180min, when+60min]; a slot
      outside that window was invisible. The future side is now read the same way as the
      published side - nearest before `when` and nearest after `when`, no age window - so every
      post that carries a date is counted whether it is publish or future.
  (b) a status-agnostic probe now asks the API for ANY post (publish or future) whose date sits
      within MIN_GAP minutes of the target time, and a hit there forces WAIT even if the three
      bounded reads somehow missed it. Counting published posts only is exactly how the gate
      waved 15660 through.

v5.1 (10 Dec 2026 22:50, desk): hard minimum 11 -> 15 minutes and clean target 15 -> 17.
Measured on 16361: the tool passed at 12.2 min while the server gate refused the
transition to publish (REST POST answered HTTP 200, post stayed draft, twice). The
server enforces the clean figure. The cache-buster and the HTTP-400 fallback from
v5 (10 Dec 11:56 / 11:58) are KEPT - they were not part of this change.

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
import hashlib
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
SITE_WIDE = True      # v4: the server gate is site-wide across all languages (kh-gate-global v3.x)
VERSION = 'v5.13-2026-12-13'
SITE_MIN_GAP = 11     # v5.4 (11 Dec 2026, Main): floor for a post in ANOTHER language. The server
                      # enforces 11 site-wide (KH_GATE_MIN 10, KH_GATE_PUSH 11) - one minute of safety.
MIN_GAP = 14          # same-language hard floor, minutes - v5.3 (11 Dec 2026, Main)
CLEAN_GAP = 15        # same-language clean target = the desk-table gap (v5.3, 11 Dec 2026, Main)
ROUNDED = (0, 15, 30, 45)
UA = {"User-Agent": "khafqa-qa-spacing/3.0"}
FUTURE_AHEAD = 60     # minutes: how far ahead a scheduled slot still matters
SLEEP = 1.0           # seconds between API calls (server load rule)


def _identity():
    """v5.10 (Main, 13 Dec 13:47): every run says which copy it is. A desk on an old local
    copy shows it in the first line instead of us having to ask."""
    try:
        with open(__file__, "rb") as f:
            return hashlib.md5(f.read()).hexdigest()
    except OSError:
        return "md5-unavailable"


IDENTITY = "%s md5=%s" % (VERSION, _identity())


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
    """v5.9 (Main, 13 Dec 13:32): never assume Arabic.

    v5.8 and earlier ended with `if link: return "ar"`, so a SCHEDULED post whose link is still
    `?p=NNN` (no permalink yet) answered "ar" whatever language it was - an English or French
    neighbour then got the 11-minute cross-language floor instead of 14. A silent lowering of
    the floor is worse than an unknown language: unknown now returns "" and the caller uses the
    STRICT floor.
    """
    meta = p.get("meta") or {}
    for k in ("_kh_lang", "_kh_gate_lang"):
        v = (meta.get(k) or "").lower().strip()
        if v in ("ar", "en", "fr"):
            return v
    link = p.get("link") or ""
    if re.search(r"[?&]p=\d+", link):
        return ""            # permalink not resolved: the language is unknown, not Arabic
    path = re.sub(r"^https?://[^/]+", "", link)
    if "/en/" in path:
        return "en"
    if "/fr/" in path:
        return "fr"
    if path.startswith("/") and path not in ("/", ""):
        return "ar"
    return ""


def _floors(r, lang):
    """v5.4 (Main, 11 Dec): two floors. A post in the same language answers to the 14/15 desk
    rule; a post in another language answers to the 12 site-wide floor the server walks by."""
    other = lang_of(r)
    if other == lang:
        return MIN_GAP, CLEAN_GAP
    if not other:
        # v5.9 (Main, 13 Dec 13:32): unknown language takes the STRICT floor, never the
        # cross-language one. A wrong 11 is a silent downgrade; a wrong 14 only asks for a
        # later slot.
        return MIN_GAP, CLEAN_GAP
    return SITE_MIN_GAP, SITE_MIN_GAP


def gap_verdict(when, other, other_lang, lang):
    """v5.8 (Main, 13 Dec 13:28): one comparison, in SECONDS, for every neighbour.

    Returns (ok, minutes, floor). The floor is 14 for a post in the same language and 11 for
    another language. Seconds matter: 11:30:40 -> 11:44:20 is 13.67 minutes, which is under
    the 14-minute same-language floor and must be refused even though both read as "13 min".
    """
    secs = abs((when - other).total_seconds())
    minutes = secs / 60.0
    floor = MIN_GAP if (not other_lang or other_lang == lang) else SITE_MIN_GAP
    return (minutes >= floor), minutes, floor


def _selftest():
    """v5.8 (Main, 13 Dec 13:28): the four cases from the standards, offline, in seconds."""
    base = dt.datetime(2026, 12, 13, 11, 30, 40)
    cases = [
        ('11:44:20 same language (13:40 gap)', dt.datetime(2026, 12, 13, 11, 44, 20), 'ar', False, 14),
        ('11:44:45 same language (14:05 gap)', dt.datetime(2026, 12, 13, 11, 44, 45), 'ar', True, 14),
        ('11:42:10 other language (11.5 min)', dt.datetime(2026, 12, 13, 11, 42, 10), 'en', True, 11),
        ('11:41:25 other language (10:45 gap)', dt.datetime(2026, 12, 13, 11, 41, 25), 'en', False, 11),
        ('11:45:00 same language (14:20 gap)', dt.datetime(2026, 12, 13, 11, 45, 0), 'ar', True, 14),
        ('11:41:30 other language (10:50 gap)', dt.datetime(2026, 12, 13, 11, 41, 30), 'fr', False, 11),
        # v5.9: a scheduled neighbour with an unresolved ?p= link has NO language -> strict floor.
        ('11:42:40 unknown language (12:00 gap)', dt.datetime(2026, 12, 13, 11, 42, 40), '', False, 14),
        ('11:45:10 unknown language (14:30 gap)', dt.datetime(2026, 12, 13, 11, 45, 10), '', True, 14),
        # v5.12: the boundary in SECONDS. 14:00 exactly passes; 13:59 does not.
        ('11:44:40 same language (840s = 14:00)', dt.datetime(2026, 12, 13, 11, 44, 40), 'ar', True, 14),
        ('11:44:39 same language (839s = 13:59)', dt.datetime(2026, 12, 13, 11, 44, 39), 'ar', False, 14),
        ('11:41:40 other language (660s = 11:00)', dt.datetime(2026, 12, 13, 11, 41, 40), 'en', True, 11),
        ('11:41:39 other language (659s = 10:59)', dt.datetime(2026, 12, 13, 11, 41, 39), 'en', False, 11),
    ]
    bad = 0
    self_cases = [
        ('own post on the same second is dropped', [(None, {'id': 19234})], 19234, None),
        ('another post on the same second is kept', [(None, {'id': 19235})], 19234, 19235),
        ('no --post-id keeps everything', [(None, {'id': 19234})], None, 19234),
    ]
    for label, pair, self_id, want in self_cases:
        got = _drop_self(pair[0], self_id)
        got_id = None if got is None else got[1].get('id')
        good = (got_id == want)
        bad += 0 if good else 1
        print('  %-38s kept %-7s -> %s' % (label, got_id, 'PASS' if good else 'FAIL'))
    for label, other, olang, want_ok, want_floor in cases:
        ok, minutes, floor = gap_verdict(base, other, olang, 'ar')
        good = (ok == want_ok and floor == want_floor)
        bad += 0 if good else 1
        print('  %-38s gap %5.2f min  floor %2d  -> %s  %s'
              % (label, minutes, floor, 'ok' if ok else 'WAIT', 'PASS' if good else 'FAIL'))
    total = len(cases) + 3
    print('%s | selftest: %d/%d passed' % (IDENTITY, total - bad, total))
    return 0 if bad == 0 else 1


def _earliest(eff, minutes):
    """The first instant that is actually legal: eff + minutes, then rolled forward past a
    rounded minute (:00 :15 :30 :45) because the gate refuses those too.
    v5.5 (QA, 11 Dec 10:19): v5.4 printed this as %H:%M, so a true earliest of 10:15:51
    reached the desk as "10:15" - 51 seconds early, refused again - and 10:15 is a rounded
    minute the gate refuses anyway. Two desks lost slots to a printed time that was never
    legal. Print the seconds, and never print a rounded minute."""
    t = eff + dt.timedelta(minutes=minutes)
    guard = 0
    while t.minute in ROUNDED and guard < 90:
        t = t.replace(second=0, microsecond=0) + dt.timedelta(minutes=1)
        guard += 1
    return t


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


def window_probe(when, user, pw):
    """v5.2 (Main, 11 Dec): status-agnostic guard. Ask for EVERY post - publish or future - whose
    date sits inside MIN_GAP minutes of the target, in one bounded query. The three reads above
    split by status; this one does not, so a slot cannot slip through because of its status."""
    # v5.4: radius = the WIDER of the two floors, so a same-language post inside 14 min is
    # still caught even when the nearest site-wide neighbour is another language at 12.
    _radius = max(MIN_GAP, SITE_MIN_GAP)
    lo = when - dt.timedelta(minutes=_radius)
    hi = when + dt.timedelta(minutes=_radius)
    _cb = str(int(time.time() * 1000))
    url = ("%s?per_page=100&orderby=date&order=asc&status=publish,future&context=edit"
           "&after=%s&before=%s&_fields=id,date,status,meta,link&_cb=%s"
           % (API, urllib.parse.quote(lo.isoformat()), urllib.parse.quote(hi.isoformat()), _cb))
    rows = _get(url, user, pw)
    if not isinstance(rows, list):
        raise ValueError("garbage answer")
    out = []
    for r in rows:
        d = _dt(r.get("date"))
        if d is None:
            continue
        # v5.7 (QA, 12 Dec 08:38): a post on the IDENTICAL second is the collision this check
        # exists to catch. v5.6 skipped it (`or d == when`), so two desks picking the same
        # minute both got OK - 10987 and 17451 both held 09:01:00.
        if abs((when - d).total_seconds()) / 60.0 < _radius:
            out.append((d, r))
    return out


def _drop_self(pair, self_id):
    """v5.11 (Main, 13 Dec 13:52): the post being checked is never its own neighbour.

    v5.10 excluded it from the scheduled-queue path and the window probe, but not from the
    two published neighbours, so a desk re-checking a slot its own post already holds got
    'WAIT: COLLISION - post <its own id> on the identical second'. Two desks reported it.
    """
    if self_id is None or not pair:
        return pair
    return None if pair[1].get("id") == self_id else pair


def check(lang, when, user, pw, now=None, self_id=None):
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
    # v5.11: on every path, not just some of them
    before = _drop_self(before, self_id)
    after = _drop_self(after, self_id)

    # C1 + C2 (v5.2): the scheduled queue, read like the published side - nearest before and
    # nearest after `when`, with no age window. A scheduled post is a slot whether its time is
    # ahead of us or already passed (cron runs late), and no fixed window may hide it.
    fut_before = query("future", "desc", user, pw,
                       param="before=%s&" % urllib.parse.quote(when.isoformat()))
    time.sleep(SLEEP)
    hi = max(now, when) + dt.timedelta(minutes=FUTURE_AHEAD)
    fut_after = query("future", "asc", user, pw,
                      extra="after=%s&before=%s&" % (urllib.parse.quote(when.isoformat()),
                                                     urllib.parse.quote(hi.isoformat())))

    prev_c, next_c = [], []
    for r in fut_before + fut_after:
        # v5.7: the post being published is not its own neighbour - it would otherwise be read
        # as "already reserved at this second" and the real collider would never be named.
        if self_id is not None and r.get("id") == self_id:
            continue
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

    # v5.13 (Main, 13 Dec 15:06): the post being checked must never be its own neighbour.
    # It already sits in the queue as status=future on the identical second, and counting it
    # made the tool answer "WAIT: COLLISION" against itself. --post-id now removes it here too,
    # not only in the final window probe.
    if self_id:
        prev_c = [(d, r) for (d, r) in prev_c if r.get("id") != self_id]
        next_c = [(d, r) for (d, r) in next_c if r.get("id") != self_id]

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
    for _d, _r in (list(prev_c) + list(next_c)):
        if not lang_of(_r):
            lines.append("NOTE: لغة البوست %s مش معروفة (رابطه مش محلول، غالبًا ?p=) — "
                         "استخدمت الأرضية الأشد %d دقيقة." % (_r.get("id"), MIN_GAP))
            break
    if when.minute in ROUNDED:
        verdict = "wait"
        lines.append("WAIT: minute :%02d is a rounded minute - pick another one." % when.minute)

    if prev:
        eff, r, real, overdue = prev
        gmin, gclean = _floors(r, lang)
        _ok, gap, _f = gap_verdict(when, eff, lang_of(r) or lang, lang)
        nlang = lang_of(r) or lang
        tag = "scheduled" if r.get("status") == "future" else "published"
        if overdue:
            head = ("WAIT: post %s in %s is still scheduled for %s and has not gone live yet, "
                    "so it holds the slot now" % (r.get("id"), nlang, real.strftime("%H:%M:%S")))
            if gap < gmin:
                verdict = "wait"
                lines.append(head + " - earliest allowed %s, clean target %s."
                             % (_earliest(eff, gmin).strftime("%H:%M:%S"),
                                _earliest(eff, gclean).strftime("%H:%M:%S")))
            else:
                lines.append(head + " - OK, %.1f min already passed." % gap)
        elif gap < gmin:
            verdict = "wait"
            # v5.12 (Main, 13 Dec 13:59): the gap is printed in SECONDS next to the minutes.
            # "only 14.0 min later" was a real 13.99 and read like a broken floor: the number
            # was rounded for display, not for the verdict.
            lines.append("WAIT: only %.2f min (%ds) after %s post %s in %s (%s) - floor %ds. "
                         "earliest allowed %s, clean target %s."
                         % (gap, int(round(gap * 60)), tag, r.get("id"), nlang,
                            eff.strftime("%H:%M:%S"), int(gmin * 60),
                            _earliest(eff, gmin).strftime("%H:%M:%S"),
                            _earliest(eff, gclean).strftime("%H:%M:%S")))
        else:
            lines.append("OK: %.1f min after %s post %s in %s (%s) - above the %d min minimum."
                         % (gap, tag, r.get("id"), nlang, eff.strftime("%H:%M:%S"), gmin))
            if gap < gclean:
                lines.append("NOTE: under the %d min clean target; %s is cleaner."
                             % (gclean, (eff + dt.timedelta(minutes=gclean)).strftime("%H:%M")))
    else:
        lines.append("OK: no %s slot before this time." % lang)

    if nxt:
        d, r = nxt
        gmin, gclean = _floors(r, lang)
        _ok2, gap, _f2 = gap_verdict(when, d, lang_of(r) or lang, lang)
        nlang = lang_of(r) or lang
        tag = "scheduled" if r.get("status") == "future" else "published"
        if abs(gap) < 1e-9:
            # v5.7: the nearest neighbour IS on the identical second. A gap message would print
            # "0.0 min later" and read like a rounding artefact; name the collision.
            verdict = "wait"
            lines.append("WAIT: COLLISION - %s post %s in %s holds the identical second %s. "
                         "Two posts on one second collide and the gate pushes the loser back; "
                         "pick another minute."
                         % (tag, r.get("id"), nlang, d.strftime("%H:%M:%S")))
        elif gap < gmin:
            verdict = "wait"
            lines.append("WAIT: %s post %s in %s is already reserved at %s - only %.2f min (%ds) "
                         "later, floor %ds. Earliest free slot after it: %s."
                         % (tag, r.get("id"), nlang, d.strftime("%H:%M:%S"), gap,
                            int(round(gap * 60)), int(gmin * 60),
                            _earliest(d, gmin).strftime("%H:%M:%S")))
        else:
            lines.append("OK: next %s slot is %s post %s at %s (%.1f min later)."
                         % (nlang, tag, r.get("id"), d.strftime("%H:%M:%S"), gap))

    # v5.2 (Main, 11 Dec): final guard - any post, any status, inside the minimum gap.
    try:
        close = window_probe(when, user, pw)
    except Exception as e:
        verdict = "nodata"
        lines.append("ERROR: the %d-minute window probe failed (%s). Do NOT publish blind."
                     % (MIN_GAP, e))
        return verdict, lines, [prev, nxt]
    reported = set()
    if prev:
        reported.add(prev[1].get("id"))
    if nxt:
        reported.add(nxt[1].get("id"))
    for d, r in close:
        if r.get("id") in reported:
            continue
        if self_id is not None and r.get("id") == self_id:
            continue
        gap = (when - d).total_seconds() / 60.0
        if abs(gap) < 1e-9:
            # v5.7: the identical second. With --post-id the post itself is excluded above, so
            # anything left here is another post on the same second: a real collision.
            verdict = "wait"
            lines.append("WAIT: COLLISION - post %s (%s) in %s is scheduled on the identical "
                         "second %s. Two posts on one second collide and the gate pushes the "
                         "loser back; pick another minute."
                         % (r.get("id"), r.get("status"), lang_of(r) or lang,
                            d.strftime("%H:%M:%S")))
            continue
        gmin, gclean = _floors(r, lang)
        if abs(gap) >= gmin:
            continue
        verdict = "wait"
        lines.append("WAIT: post %s (%s) in %s sits at %s - %.1f min away, inside the %d min "
                     "minimum. Earliest allowed %s, clean target %s."
                     % (r.get("id"), r.get("status"), lang_of(r) or lang, d.strftime("%H:%M:%S"),
                        abs(gap), gmin,
                        (d + dt.timedelta(minutes=gmin)).strftime("%H:%M"),
                        (d + dt.timedelta(minutes=gclean)).strftime("%H:%M")))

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
    ap.add_argument("lang", nargs="?", help="ar, en or fr")
    ap.add_argument("--at", help="publish time, ISO local, default now")
    ap.add_argument("--user", help="WP user (or env KH_WP_USER)")
    ap.add_argument("--password-file", help="file holding the app password (or env KH_WP_PASS_FILE)")
    ap.add_argument("--json", action="store_true", help="machine-readable output")
    ap.add_argument("--post-id", type=int, required=False,
                    help="REQUIRED for a pre-publish check: the post being published, so it is not counted as its own collision (pass 0 when the post does not exist yet)")
    ap.add_argument("--selftest", action="store_true", help="offline gap check in seconds; no network, no credentials")
    ap.add_argument("--version", action="store_true", help="print the version")
    a = ap.parse_args()
    # first line of every run: which copy is this
    print(IDENTITY, file=sys.stderr)
    if getattr(a, "version", False):
        print(IDENTITY)
        return 0
    if getattr(a, "selftest", False):
        return _selftest()
    if a.lang.lower() not in ("ar", "en", "fr"):
        print("ERROR: unknown language '%s' - use ar, en or fr." % a.lang)
        return 3
    # v5.13 (Main, 13 Dec 15:06): --post-id is mandatory for a real check. Without it the post
    # being published is read back from the queue as its own neighbour and the tool answers
    # "WAIT: COLLISION" on a slot that is actually free. Refuse instead of misleading.
    if getattr(a, "post_id", None) is None:
        print("ERROR: --post-id is required. Pass the id of the post you are about to publish "
              "so it is not counted as its own collision (pass --post-id 0 if the post does "
              "not exist yet). Without it this check cannot tell your own scheduled post from "
              "another desk's.")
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
        verdict, lines, _ = check(a.lang, when, user, pw, self_id=getattr(a, 'post_id', None))
    except Exception as e:
        print("ERROR: could not read the API (%s). Do NOT publish blind." % e)
        return 2
    if a.json:
        print(json.dumps({"ver": VERSION, "md5": IDENTITY.split("md5=")[-1],
                          "lang": a.lang, "at": when.isoformat(), "verdict": verdict,
                          "lines": lines}, ensure_ascii=False))
    else:
        for line in lines:
            print(line)
    if verdict == "nodata":
        return 3
    return 1 if verdict == "wait" else 0


if __name__ == "__main__":
    sys.exit(main())
