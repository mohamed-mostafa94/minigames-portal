#!/usr/bin/env python3
"""Convert the writer's six-block copy into the HTML build_gm.py parses.

The writer delivers ==ARTICLE as markdown sections and ==FAQ as question lines
followed by answer lines. build_gm.py wants <h2 class="sec"> plus <p>, and
<details><summary> plus <p>. Everything else passes through untouched.

    python3 tools/gen/md_to_tmpcopy.py tmpcopy/<slug>/en.txt [...]
"""
import re
import sys


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def inline(t):
    t = re.sub(r"\*\*(.+?)\*\*", r"\1", t)
    t = re.sub(r"(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)", r"\1", t)
    return t


def article(md):
    out, buf = [], []

    def flush():
        if buf:
            out.append("<p>%s</p>" % inline(" ".join(buf)).strip())
            buf.clear()

    for line in md.splitlines():
        if line.startswith("## "):
            flush()
            out.append('<h2 class="sec">%s</h2>' % inline(line[3:]).strip())
        elif line.startswith("# "):
            flush()
            out.append('<h2 class="sec">%s</h2>' % inline(line[2:]).strip())
        elif not line.strip():
            flush()
        else:
            buf.append(line.strip())
    flush()
    return "\n".join(out)


def faq(raw):
    blocks = [b.strip() for b in raw.split("\n\n") if b.strip()]
    out = []
    for b in blocks:
        lines = [l.strip() for l in b.splitlines() if l.strip()]
        if len(lines) < 2:
            continue
        q = inline(lines[0]).rstrip("?") if False else inline(lines[0])
        a = inline(" ".join(lines[1:]))
        out.append("<details><summary>%s</summary><p>%s</p></details>" % (q, a))
    return "\n".join(out)


def convert(path):
    s = open(path, encoding="utf-8").read()
    parts, order = {}, []
    for b in s.split("==")[1:]:
        head, _, body = b.partition("\n")
        k = head.strip()
        order.append(k)
        parts[k] = body.strip()
    if "ARTICLE" in parts and "<h2" not in parts["ARTICLE"]:
        parts["ARTICLE"] = article(parts["ARTICLE"])
    if "FAQ" in parts and "<details" not in parts["FAQ"]:
        parts["FAQ"] = faq(parts["FAQ"])
    out = "".join("==%s\n%s\n" % (k, parts[k]) for k in order)
    open(path, "w", encoding="utf-8").write(out)
    return parts


if __name__ == "__main__":
    for p in sys.argv[1:]:
        r = convert(p)
        print("%s: %d sections, %d faq" % (p, r["ARTICLE"].count("<h2"), r["FAQ"].count("<details>")))
