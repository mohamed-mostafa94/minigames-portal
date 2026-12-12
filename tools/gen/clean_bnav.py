#!/usr/bin/env python3
"""Replace the stacked bottom-bar rules with one clean definition.

The older pages carry the bottom bar through nineteen rule blocks written by successive
patch passes. They contradict each other: two different grid templates (three columns and
five columns with !important), two min-heights, three font sizes, five paddings and two
icon widths. The cascade settles on five columns for four links, an 8.6px label and a
17px icon, which is the cramped bar the owner is looking at.

This removes every .bnav rule that sets one of those layout properties and writes one
block with the values measured on the newer pages (four columns, 10.5px label, 20px icon,
48px tap target, 6px 4px padding). Visibility rules are kept: the bar still hides at
700px and while a game is playing. No !important anywhere.

    python3 tools/gen/clean_bnav.py                 # report only
    python3 tools/gen/clean_bnav.py --apply [paths]  # write; paths default to the three pilots
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PROPS = ("grid-template-columns", "min-height", "font-size", "padding", "gap", "width", "height")
CANON = ('<style data-fx="bnav-clean">'
         '.bnav{position:fixed;left:0;right:0;bottom:0;z-index:40;display:grid;'
         'grid-template-columns:repeat(4,minmax(0,1fr));background:var(--card);'
         'border-top:1px solid var(--line);backdrop-filter:blur(10px);'
         'padding:6px 4px calc(6px + env(safe-area-inset-bottom))}'
         '.bnav a,.bnav button{display:flex;flex-direction:column;align-items:center;'
         'justify-content:center;gap:3px;min-width:0;min-height:48px;padding:4px 0;'
         'font-size:10.5px;line-height:1.15;color:var(--dim);background:none;border:0;'
         'font-family:inherit;text-decoration:none;text-align:center}'
         '.bnav a svg,.bnav .ic svg{width:20px;height:20px;flex:0 0 20px;fill:none;'
         'stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}'
         '.bnav .on{color:var(--acc)}'
         '@media (min-width:700px){.bnav{display:none}}'
         'body.playing .bnav{display:none}'
         '/* the bar is 61px at 390 and 67px where the longest label wraps; 84px'
         ' leaves at least 17px of clear page under it at every width */'
         'body{padding-bottom:calc(84px + env(safe-area-inset-bottom))}'
         '@media (min-width:700px){body{padding-bottom:0}}'
         '</style>')
DEFAULT = ["game/portal/index.html", "ar/game/portal/index.html", "fr/game/portal/index.html"]
# The pages build_gm.py writes already carry one clean bar; they are not this script's business.
BUILT_NEW = {"arrowmiz", "grim-spell", "jungle-run", "pastel-swipe-trails",
             "stronghold-saladin-online", "table-tennis-rivals", "tiny-ball-2"}


def blocks(css):
    """Yield (start, end, selector, body) for every rule, @media blocks recursed into."""
    i = 0
    while i < len(css):
        brace = css.find("{", i)
        if brace < 0:
            return
        sel = css[i:brace].strip()
        depth, j = 0, brace
        while j < len(css):
            if css[j] == "{":
                depth += 1
            elif css[j] == "}":
                depth -= 1
                if depth == 0:
                    break
            j += 1
        body = css[brace + 1:j]
        if sel.startswith("@media"):
            yield (i, j + 1, sel, body, True)
        else:
            yield (i, j + 1, sel, body, False)
        i = j + 1


def clean_page(path, apply_):
    s = path.read_text(encoding="utf-8")
    # A page this script already wrote carries its own block; drop it first so a second run
    # produces the same file instead of stacking a second copy.
    s = re.sub(r'<style data-fx="bnav-clean">.*?</style>', "", s, flags=re.S)
    removed = 0
    out = s
    for m in reversed(list(re.finditer(r"<style[^>]*>(.*?)</style>", s, re.S))):
        css = m.group(1)
        if ".bnav" not in css:
            continue
        drop = []
        for (a, b, sel, body, is_media) in blocks(css):
            if is_media:
                inner_drop = []
                for (c, d, sel2, body2, _) in blocks(body):
                    if ".bnav" in sel2 and any(pr + ":" in body2 for pr in PROPS):
                        inner_drop.append((c, d, sel2, body2))
                if inner_drop:
                    new_body = body
                    for (c, d, sel2, body2) in reversed(inner_drop):
                        kept = ";".join(x for x in body2.split(";")
                                        if x.strip() and x.split(":")[0].strip() not in PROPS)
                        repl = (sel2 + "{" + kept + "}") if kept.strip() else ""
                        new_body = new_body[:c] + repl + new_body[d:]
                    removed += len(inner_drop)
                    drop.append((a, b, sel + "{" + new_body + "}"))
                continue
            if ".bnav" in sel and any(pr + ":" in body for pr in PROPS):
                kept = ";".join(d for d in body.split(";")
                                if d.strip() and d.split(":")[0].strip() not in PROPS)
                drop.append((a, b, (sel + "{" + kept + "}") if kept.strip() else ""))
                removed += 1
        if not drop:
            continue
        new_css = css
        for item in reversed(drop):
            a, b = item[0], item[1]
            repl = item[2] if len(item) > 2 else ""
            new_css = new_css[:a] + repl + new_css[b:]
        new_css = re.sub(r"@media[^{]*\{\s*\}", "", new_css)
        out = out[:m.start(1)] + new_css + out[m.end(1):]
    if apply_ and removed:
        i = out.index("</head>")
        out = out[:i] + CANON + out[i:]
        path.write_text(out, encoding="utf-8")
    return removed


def main(argv):
    apply_ = "--apply" in argv
    if "--all" in argv:
        paths = []
        for f in sorted(ROOT.rglob("*.html")):
            rel = f.relative_to(ROOT)
            if rel.parts[0] in ("dist", "tools", "node_modules"):
                continue
            try:
                if 'class="bnav"' not in f.read_text(encoding="utf-8", errors="ignore"):
                    continue
            except OSError:
                continue
            paths.append(str(rel))
    else:
        paths = [a for a in argv if not a.startswith("--")] or DEFAULT
    for rel in paths:
        p = ROOT / rel
        if not p.exists():
            print("MISSING", rel)
            continue
        n = clean_page(p, apply_)
        print("%-42s %2d stacked .bnav rules %s" % (rel, n, "removed, one clean block written" if apply_ else "to remove"))


if __name__ == "__main__":
    main(sys.argv[1:])
