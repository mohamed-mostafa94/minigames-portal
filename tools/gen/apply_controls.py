#!/usr/bin/env python3
"""Put the controls writer's card on the game pages, exactly as written.

One TSV per batch, tab separated, one row per game:

    slug | desktop_only (y/n) | en | ar | fr | evidence

A language cell holds one or more rows separated by " || ", each row "label: description" - the
same two parts the existing cards show. Rows keep the order they are written in.

The card replaces .b2-ctl if the page has one and is created where the page has none, in the same
place the builder puts it: after the info strip, before the next-up rail. The article and the FAQ
are not touched.

One refusal, because it is the one place a wrong card does real damage: a row marked desktop_only
must actually say it needs a keyboard or a mouse, in at least one of the three languages, or the
whole row is refused and nothing is written for that game.

    python3 tools/gen/apply_controls.py [--file PATH ...] [--check]
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "tools" / "gen" / "controls"
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
H2 = {"en": "Controls", "ar": "التحكم", "fr": "Commandes"}
ICON_DESK = "\u2328\ufe0f"
ICON_TOUCH = "\U0001F446"
DESK_WORDS = ("keyboard", "mouse", "clavier", "souris", "لوحة المفاتيح", "الفأرة", "فأرة")


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def rows_of(cell):
    out = []
    for chunk in cell.split("||"):
        chunk = chunk.strip()
        if not chunk:
            continue
        label, _, desc = chunk.partition(":")
        out.append((label.strip(), desc.strip()))
    return out


def block(lang, pairs, desktop):
    icon = ICON_DESK if desktop else ICON_TOUCH
    lines = ['<div class="b2-ctl"><h2>%s</h2>' % H2[lang]]
    for label, desc in pairs:
        text = esc(label) + (": " + esc(desc) if desc else "")
        lines.append('      <div class="ctrl"><span>%s</span><span>%s</span></div>' % (icon, text))
    lines.append("</div>")
    return "\n".join(lines)


def place(s, new_block):
    start = s.find('<div class="b2-ctl">')
    anchor = s.find('<div class="b2-nxhead"')
    if start >= 0:
        end = anchor if anchor > start else s.find('<div class="b2-article"')
        if end < 0:
            return None
        return s[:start] + new_block + s[end:]
    if anchor < 0:
        return None
    return s[:anchor] + new_block + s[anchor:]


def main() -> int:
    check = "--check" in sys.argv
    files = []
    if "--file" in sys.argv:
        i = sys.argv.index("--file")
        files = [pathlib.Path(x) for x in sys.argv[i + 1:] if not x.startswith("--")]
    else:
        files = sorted(SRC.glob("controls-*.tsv"))
    written = refused = 0
    for f in files:
        for line in f.read_text(encoding="utf-8").splitlines():
            if not line.strip() or line.lower().startswith("slug\t"):
                continue
            cells = line.split("\t")
            if len(cells) < 6:
                print("  SKIP short row: %s" % line[:60])
                continue
            slug, desk, en, ar, fr, _ev = cells[:6]
            slug, desk = slug.strip(), desk.strip().lower()
            langs = {"en": en, "ar": ar, "fr": fr}
            if desk == "y":
                blob = " ".join(langs.values()).lower()
                if not any(w in blob for w in DESK_WORDS):
                    print("  REFUSED %s: desktop_only but the card never says keyboard or mouse" % slug)
                    refused += 1
                    continue
            for lang, cell in langs.items():
                p = ROOT / (PATH[lang] % slug)
                if not p.exists():
                    print("  SKIP %s: no %s page" % (slug, lang))
                    break
                pairs = rows_of(cell)
                if not pairs:
                    print("  SKIP %s/%s: empty card" % (slug, lang))
                    break
                s = p.read_text(encoding="utf-8")
                out = place(s, block(lang, pairs, desk == "y"))
                if out is None:
                    print("  SKIP %s/%s: no place to put the card" % (slug, lang))
                    break
                if not check:
                    p.write_text(out, encoding="utf-8")
            else:
                written += 1
    print("apply_controls: %d games %s, %d refused" % (written, "checked" if check else "written", refused))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
