#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""logmove.py — سطر واحد في سجل الحركات لأي ديسك بيحجز أو ينقل خانة مباشرة.

قاعدة Main 08:09: الديسك اللي بيحجز/ينقل مباشرة على ووردبريس بيكتب سطر واحد هنا:
  من → إلى · السبب · الديسك.

  python3 logmove.py --id 23479 --from 2027-01-09T19:36 --to 2026-12-15T10:30 \
      --desk fr --reason "فجوة كندا" [--dry-run]

exit: 0 اتكتب · 1 مدخلات ناقصة/غلط · 2 usage
"""
import datetime
import json
import os
import re
import sys

MOVES = os.environ.get("KH_SLOT_MOVES", "/workspace/night/slot-moves.jsonl")
ISO = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$")
DESKS = {"ar", "en", "fr", "eg", "gulf", "kh", "coordinator", "main"}


def arg(argv, name):
    return argv[argv.index(name) + 1] if name in argv else None


def main(argv):
    if len(argv) < 2 or "--id" not in argv:
        print(__doc__)
        return 2
    pid, frm, to = arg(argv, "--id"), arg(argv, "--from"), arg(argv, "--to")
    desk, reason = arg(argv, "--desk"), arg(argv, "--reason")
    missing = [k for k, v in (("--id", pid), ("--to", to), ("--desk", desk), ("--reason", reason)) if not v]
    if missing:
        print(json.dumps({"verdict": "missing", "fields": missing}, ensure_ascii=False))
        return 1
    if not str(pid).isdigit():
        print(json.dumps({"verdict": "bad_id", "id": pid}, ensure_ascii=False))
        return 1
    if not ISO.match(to) or (frm and not ISO.match(frm)):
        print(json.dumps({"verdict": "bad_time", "from": frm, "to": to,
                          "expected": "YYYY-MM-DDTHH:MM[:SS]"}, ensure_ascii=False))
        return 1
    if len(reason.strip()) < 4:
        print(json.dumps({"verdict": "reason_too_short", "reason": reason}, ensure_ascii=False))
        return 1
    rec = {"ts": datetime.datetime.now().strftime("%Y-%m-%dT%H:%M:%S"),
           "id": int(pid), "from": (frm + ":00" if frm and len(frm) == 16 else frm),
           "to": (to + ":00" if len(to) == 16 else to),
           "mover": desk, "tool": "desk-direct", "reason": reason.strip()}
    if "--dry-run" in argv:
        print(json.dumps({"verdict": "dry-run", "record": rec}, ensure_ascii=False, indent=1))
        return 0
    with open(MOVES, "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(json.dumps({"verdict": "logged", "record": rec}, ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
