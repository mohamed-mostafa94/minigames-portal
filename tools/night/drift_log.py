#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""drift_log.py — مطابقة سجل الحركات مع الواقع.

قرار Main 08:08: أي بوست تاريخه اتغيّر من غير سطر في `slot-moves.jsonl` يتسجّل
بأثر رجعي ويتبلّغ بالـid والفرق. مرة كل دورة، وسطر واحد في التقرير.

  python3 drift_log.py --init     # يبني خط أساس من غير بلاغات
  python3 drift_log.py            # فحص عادي: يرجّع 0 لو مفيش جديد، 1 لو فيه
"""
import datetime
import json
import sys

import base64
import os
import urllib.error
import urllib.request

API = "https://khafqa.com/wp-json/wp/v2"
V = os.path.expanduser("~/.vault/khafqa-app-password-eg-writer-753b65")


def req(method, path, body=None):
    u = open(V + "/username").read().strip()
    p = open(V + "/password").read().strip()
    hdr = {"User-Agent": "kh-drift/1.0",
           "Authorization": "Basic " + base64.b64encode((u + ":" + p).encode()).decode()}
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(API + path, data=data, headers=hdr, method=method)
    if data:
        r.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(r, timeout=90) as f:
            return f.status, json.load(f)
    except urllib.error.HTTPError as e:
        return e.code, {"error": e.read().decode("utf-8", "replace")[:300]}

MOVES = os.environ.get("KH_SLOT_MOVES", "/workspace/night/slot-moves.jsonl")
STATE = "/workspace/night/slot-state.json"


def load_moves():
    out = []
    try:
        for ln in open(MOVES, encoding="utf-8"):
            ln = ln.strip()
            if ln:
                try:
                    out.append(json.loads(ln))
                except ValueError:
                    pass
    except FileNotFoundError:
        pass
    return out


def logged_to(moves):
    """آخر «to» مسجّل لكل بوست."""
    last = {}
    for m in moves:
        if m.get("to"):
            last[int(m["id"])] = (m["to"], m.get("ts"))
    return last


def fetch_future():
    rows, page = [], 1
    while page <= 4:
        st, r = req("GET", "/posts?status=future&per_page=100&page=%d&context=edit"
                    "&_fields=id,date,modified,author,title" % page)
        if st != 200 or not r:
            break
        rows += r
        if len(r) < 100:
            break
        page += 1
    return rows


def main():
    init = "--init" in sys.argv
    rows = fetch_future()
    now = datetime.datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
    moves = load_moves()
    last_logged = logged_to(moves)
    try:
        state = json.load(open(STATE, encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        state = {}

    new_state = {str(p["id"]): p["date"] for p in rows}
    changed, unlogged_booking = [], []
    for p in rows:
        pid, date = str(p["id"]), p["date"]
        prev = state.get(pid)
        lt = last_logged.get(int(p["id"]), (None, None))[0]
        if prev and prev != date:
            if lt != date:
                changed.append({"id": p["id"], "from": prev, "to": date,
                                "last_logged": lt, "modified": p["modified"],
                                "author": p["author"], "title": (p["title"]["raw"] or "")[:60]})
        elif not prev and not init and lt != date:
            unlogged_booking.append({"id": p["id"], "to": date, "last_logged": lt,
                                     "modified": p["modified"], "author": p["author"],
                                     "title": (p["title"]["raw"] or "")[:60]})

    if not init:
        with open(MOVES, "a", encoding="utf-8") as f:
            for c in changed:
                f.write(json.dumps({"ts": now, "id": c["id"], "from": c["from"], "to": c["to"],
                                    "mover": "غير مسجّل (نقل مباشر على ووردبريس)",
                                    "tool": "unknown", "logged_retroactively": True,
                                    "reason": "تاريخ اتغيّر من غير سطر في اللوج — اتسجّل بأثر رجعي (فحص drift_log)"},
                                   ensure_ascii=False) + "\n")
            for c in unlogged_booking:
                f.write(json.dumps({"ts": now, "id": c["id"], "from": None, "to": c["to"],
                                    "mover": "غير مسجّل (ديسك)",
                                    "tool": "unknown", "logged_retroactively": True,
                                    "reason": "بوست ظهر future من غير سطر حجز في اللوج — اتسجّل بأثر رجعي"},
                                   ensure_ascii=False) + "\n")
    json.dump(new_state, open(STATE, "w", encoding="utf-8"), ensure_ascii=False)

    print("مطابقة: %d بوست future · تغييرات مش مسجّلة: %d · حجوزات مش مسجّلة (جديدة): %d"
          % (len(rows), len(changed), len(unlogged_booking)))
    for c in changed[:10]:
        print("  تغيير %s: %s → %s (آخر مسجّل %s · mod %s · a%s) %s"
              % (c["id"], c["from"], c["to"], c["last_logged"], c["modified"][:16], c["author"], c["title"]))
    for c in unlogged_booking[:10]:
        print("  حجز %s على %s (مش في اللوج · mod %s · a%s) %s"
              % (c["id"], c["to"], c["modified"][:16], c["author"], c["title"]))
    return 1 if (changed or unlogged_booking) else 0


if __name__ == "__main__":
    sys.exit(main())
