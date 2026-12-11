"""Put the shared page chrome into the three page templates.

build_gm.py copies its pages from tools/gen/template/{en,ar,fr}.tpl, and those templates
never carried the blocks the rest of the site runs on: the theme bootstrap and its menu,
the player controls, the desktop layout, the poster rules, the icon fill and the rating
star colours. Every new page therefore arrived without them and had to be repaired by
hand after generation.

The blocks are lifted verbatim from a finished page, so there is one copy of each and the
template output matches what the pipeline would have produced.

Idempotent: a block already in a template is left alone.
"""
import re

ROOT = "/downloads/mp"
REF = ROOT + "/ar/game/table-tennis-rivals/index.html"
TPLS = ["tools/gen/template/en.tpl", "tools/gen/template/ar.tpl", "tools/gen/template/fr.tpl"]

HEAD_EARLY = ["themeboot"]
HEAD_LATE = ["theme", "playerctl2", "dstage", "poster2", "owndesk", "icons", "sigfix"]
BODY_LATE = ["themesync"]


def block(html, name):
    m = re.search(r'<(style|script) data-fx="%s"[^>]*>.*?</\1>' % re.escape(name), html, re.S)
    if not m:
        raise SystemExit("reference page has no block named %s" % name)
    return m.group(0)


def main():
    ref = open(REF, encoding="utf-8").read()
    early = "".join(block(ref, n) for n in HEAD_EARLY)
    late = "".join(block(ref, n) for n in HEAD_LATE)
    body = "".join(block(ref, n) for n in BODY_LATE)
    for t in TPLS:
        path = ROOT + "/" + t
        s = old = open(path, encoding="utf-8").read()
        if 'data-fx="themeboot"' not in s:
            s = s.replace("<head>", "<head>" + early, 1)
        missing = "".join(block(ref, n) for n in HEAD_LATE if 'data-fx="%s"' % n not in s)
        if missing:
            s = s.replace("</head>", missing + "</head>", 1)
        if 'data-fx="themesync"' not in s:
            s = s.replace("</body>", body + "</body>", 1)
        if s != old:
            open(path, "w", encoding="utf-8").write(s)
            print("%-28s +%d bytes" % (t, len(s) - len(old)))
        else:
            print("%-28s unchanged" % t)


if __name__ == "__main__":
    main()
