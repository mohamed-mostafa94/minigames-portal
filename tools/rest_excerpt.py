"""excerpt-only REST writer (English desk, 15 Dec 2026).

Why it exists: the sanctioned patch tool writes post_content and meta, but it cannot write the
WordPress `excerpt` field (its --desc flag fills the `_kh_desc` meta key, a different field).
Main ruled that the excerpt is written by the desk: "اكتبه بنفسك للـ15 المجدول".

What it does, and nothing else:
  1. GET the post (context=edit) and keep a backup of content/title/excerpt/meta in
     tools/patchsafe-backups/excerptsafe-<id>-<stamp>.json. No backup, no write.
  2. Send ONE PATCH body: {"excerpt": "..."} - no content, no meta, no status, no date.
  3. Read the post back and report whether the excerpt took, and whether post_date moved.

Usage:
  python3 tools/rest_excerpt.py <id> --text-file FILE [--dry]
  python3 tools/rest_excerpt.py <id> --show
  python3 tools/rest_excerpt.py --self-check

Exit: 0 ok / 1 refused / 2 usage / 3 wrote-but-readback-mismatch
"""
import json
import os
import re
import subprocess
import sys
import datetime

V = "/home/sandbox/.vault/khafqa-app-password-en-writer-kh-en-77ab53"
B = "https://khafqa.com/wp-json/wp/v2"
BACKUPS = "/workspace/en-desk/tools/patchsafe-backups"
FIELDS = "id,status,date,modified,title,excerpt,content,meta"


def creds():
    try:
        u = open(V + "/username").read().strip()
        p = open(V + "/password").read().strip()
    except OSError:
        return None, None
    return u or None, p or None


def words(text):
    return len(re.sub(r"<[^>]+>", " ", text or "").split())


def rest(method, path, user, pw, payload=None):
    cmd = ["curl", "-s", "--max-time", "30", "-u", user + ":" + pw, "-X", method,
           B + path, "-H", "Content-Type: application/json"]
    if payload is not None:
        cmd += ["--data-binary", json.dumps(payload)]
    out = subprocess.run(cmd, capture_output=True, text=True).stdout
    try:
        return json.loads(out)
    except Exception:
        return {"_unparsed": out[:400]}


def clean_excerpt(text):
    """The excerpt field is plain text: collapse whitespace, strip tags, no wrapping quotes."""
    t = re.sub(r"<[^>]+>", " ", text or "")
    t = re.sub(r"\s+", " ", t).strip()
    return t


def check(text):
    """Local validation, used by --self-check and before any write."""
    t = clean_excerpt(text)
    problems = []
    if not t:
        return t, ["empty"]
    if len(t) > 400:
        problems.append("too_long_%d_chars" % len(t))
    if t.count(".") == 0:
        problems.append("no_full_stop")
    if re.search(r"\b(AI|A\.I\.)\b", t):
        problems.append("ai_mention")
    if "\u2014" in t or "\u2013" in t:
        problems.append("dash")
    return t, problems


def self_check():
    cases = [
        ("A Kuwait visit extension costs 1 KD for every month plus a 1 KD fixed fee.", []),
        ("", ["empty"]),
        ("Text with a \u2014 dash inside it.", ["dash"]),
        ("This piece was AI-assisted and written quickly.", ["ai_mention"]),
        ("No full stop here", ["no_full_stop"]),
    ]
    ok = True
    for text, want in cases:
        _, got = check(text)
        if got != want:
            ok = False
            print("FAIL", repr(text), "want", want, "got", got)
    long_text = "word " * 200 + "."
    _, got = check(long_text)
    if not any(p.startswith("too_long") for p in got):
        ok = False
        print("FAIL long text not flagged", got)
    print("self-check:", "ok" if ok else "FAILED")
    return 0 if ok else 1


def show(pid):
    u, p = creds()
    if not u:
        print("no credentials in vault"); return 1
    d = rest("GET", "/posts/%s?context=edit&_fields=%s" % (pid, FIELDS), u, p)
    if "id" not in d:
        print("read failed", d); return 1
    ex = (d.get("excerpt") or {}).get("raw", "")
    print(json.dumps({"id": pid, "status": d.get("status"), "date": d.get("date"),
                      "excerpt_words": words(ex), "excerpt": clean_excerpt(ex)}, ensure_ascii=False, indent=1))
    return 0


def main():
    args = sys.argv[1:]
    if "--self-check" in args:
        return self_check()
    ids = [a for a in args if a.isdigit()]
    if not ids:
        print(__doc__); return 2
    pid = int(ids[0])
    if "--show" in args:
        return show(pid)
    text_file = None
    for i, a in enumerate(args):
        if a == "--text-file":
            text_file = args[i + 1]
    if not text_file:
        print("need --text-file"); return 2
    dry = "--dry" in args
    raw = open(text_file, encoding="utf-8").read()
    new, problems = check(raw)
    if problems:
        print(json.dumps({"post": pid, "verdict": "refused", "problems": problems})); return 1

    u, p = creds()
    if not u:
        print(json.dumps({"post": pid, "verdict": "refused", "why": "no_credentials"})); return 1
    d = rest("GET", "/posts/%s?context=edit&_fields=%s" % (pid, FIELDS), u, p)
    if "id" not in d:
        print(json.dumps({"post": pid, "verdict": "refused", "why": "read_failed", "detail": d})); return 1
    old = (d.get("excerpt") or {}).get("raw", "")
    date_before, status_before = d.get("date"), d.get("status")
    if clean_excerpt(old) == new:
        print(json.dumps({"post": pid, "verdict": "no_change", "excerpt": new}, ensure_ascii=False)); return 0

    os.makedirs(BACKUPS, exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    path = os.path.join(BACKUPS, "excerptsafe-%d-%s.json" % (pid, stamp))
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"post": pid, "status": d.get("status"), "date": d.get("date"),
                   "modified": d.get("modified"),
                   "title": (d.get("title") or {}).get("raw"),
                   "excerpt": old,
                   "content": (d.get("content") or {}).get("raw"),
                   "meta": d.get("meta")}, f, ensure_ascii=False)
    if not os.path.exists(path):
        print(json.dumps({"post": pid, "verdict": "refused", "why": "backup_failed"})); return 1

    out = {"post": pid, "status_before": status_before, "date_before": date_before,
           "words_before": words(old), "words_after": words(new),
           "excerpt_before": clean_excerpt(old), "excerpt_planned": new, "backup": path}
    if dry:
        out["verdict"] = "dry_ok"
        print(json.dumps(out, ensure_ascii=False, indent=1)); return 0

    r = rest("POST", "/posts/%s" % pid, u, p, {"excerpt": new})
    if "id" not in r:
        out["verdict"] = "refused"; out["why"] = "patch_failed"; out["detail"] = r
        print(json.dumps(out, ensure_ascii=False)); return 1
    back = rest("GET", "/posts/%s?context=edit&_fields=id,status,date,excerpt" % pid, u, p)
    got = clean_excerpt((back.get("excerpt") or {}).get("raw", ""))
    out.update({"verdict": "patched" if got == new else "readback_mismatch",
                "excerpt_after": got,
                "date_after": back.get("date"),
                "date_moved": (back.get("date") != date_before),
                "status_after": back.get("status")})
    print(json.dumps(out, ensure_ascii=False, indent=1))
    return 0 if got == new else 3


if __name__ == "__main__":
    sys.exit(main())
