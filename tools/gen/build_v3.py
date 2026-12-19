#!/usr/bin/env python3
"""Render a game page in the review layout from the row data, one page per language.

Every value comes out of the page's own row in tools/gen/template-v2/pages-<lang>.json: nothing
is written by hand, and a field the row does not carry is left empty rather than invented.

    python3 tools/gen/build_v3.py <slug> [--out DIR]

The rail and the grid are bounded on purpose: a page that ships the whole catalogue to show 36
cards is heavy on the phone he tests on. Rail = 12 same-category games, grid = 24 more.
"""
import json, pathlib, re, sys, html, subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
TPL = GEN / "templates" / "game-v3.html"
RAIL_N, GRID_N = 12, 24
# until the replacement art lands, a card whose icon carries a third-party character is left out
# of the rail and the grid rather than shown (Mohamed flagged it twice).
HOLD = {"arrowmiz"}
SITE = {"en": "Box Games", "ar": "بوكس جيمز", "fr": "Box Games"}
PATHS = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
TAG = re.compile(r"<[^>]+>")


def strip(s):
    return html.unescape(TAG.sub("", s or "")).strip()


def attr(field, name):
    m = re.search(r'%s="([^"]*)"' % name, field or "")
    return html.unescape(m.group(1)) if m else ""


def shipped_assets():
    """Only the icons that are committed: an untracked file is not on the site yet, and a card
    that points at it would be a broken image."""
    out = subprocess.run(["git", "ls-files", "assets/icons"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    return {"/" + p for p in out.split()}


def load_rows():
    out = {}
    for lang in ("en", "ar", "fr"):
        d = json.loads((GEN / "template-v2" / ("pages-%s.json" % lang)).read_text(encoding="utf-8"))
        out[lang] = d["rows"]
    return out


def sections_from(prose, h1):
    """The article's own <h2> blocks become sections; nothing is added that the page did not say."""
    body = re.sub(r"^.*?<div class=\"article\">", "", prose or "", flags=re.S)
    body = re.sub(r"</div>\s*$", "", body)
    parts = re.split(r"<h2[^>]*>(.*?)</h2>", body, flags=re.S)
    out = []
    if parts and strip(parts[0]):
        out.append({"kind": "section", "h": h1, "p": [strip(parts[0])]})
    for i in range(1, len(parts) - 1, 2):
        head = strip(parts[i])
        text = strip(parts[i + 1])
        if head or text:
            out.append({"kind": "section", "h": head, "p": [text] if text else []})
    return out



# The grey tile the site shows when a game has no picture is itself a file, and two of our own games
# pointed their cards at it: the card was not broken, it was correctly showing a placeholder. The
# placeholder is byte-identical wherever it sits, so its hash is the test.
PLACEHOLDER_MD5 = "ccf08f359b101fbbac90382d658341e6"

# Which file is a game's icon is a judgement about the picture, not about the version number.
# Main, 19 Dec 2026: a wordmark is a logo, not an icon - it reads as a text tile in a row of
# pictures and breaks the grid. So the rule is "the file that shows the object the game is played
# with", and newest only breaks the tie between two that both do. Our own two games are the cases
# where newest is wrong: jawahir's newest file is the Jawahir wordmark, and the game is played with
# gems; sudoku's is a 3D grid. Pinned here so the next person does not re-derive it the hard way.
ICON_PICK = {
    "box-games-jawahir": "/assets/icons/box-games-jawahir-240.v2.webp",
    "box-games-sudoku": "/assets/icons/box-games-sudoku-240.v2.webp",
}


def resolve_icon(slug, shipped, icons):
    """The icon a card shows: the icon set's file if it shipped, else the newest real file.

    A filename is not evidence of ownership (that is how a v15 filter once counted publisher art as
    house icons), but it is evidence of which file holds this game's art - and the alternative here
    is a grey placeholder. Files identical to the placeholder are skipped, then the newest version
    wins. Returns "" when there is nothing real, so the card can be left out instead of drawn blank.
    """
    pinned = ICON_PICK.get(slug)
    if pinned and pinned in shipped:
        return pinned
    ic = (icons.get(slug) or [""])[0]
    if ic and ic in shipped:
        try:
            if not _is_placeholder(ROOT / ic.lstrip("/")):
                return ic
        except OSError:
            pass
    cands = []
    for d in ("assets/icons", "assets/icons/v2"):
        for f in (ROOT / d).glob("%s-240*" % slug):
            if f.suffix.lower() not in (".webp", ".png", ".jpg"):
                continue
            rel = "/" + str(f.relative_to(ROOT))
            if rel not in shipped:
                continue
            if _is_placeholder(f):
                continue
            m = re.search(r"\.v(\d+)", f.name) or re.search(r"-(\d+)\.", f.name)
            cands.append((int(m.group(1)) if m else 0, f.stat().st_mtime, rel))
    if not cands:
        return ""
    return sorted(cands)[-1][2]


def _md5(p):
    import hashlib
    return hashlib.md5(pathlib.Path(p).read_bytes()).hexdigest()


_PH_REF = ROOT / "assets/icons/v2/box-games-jawahir-240.webp"


def _is_placeholder(path):
    """True when a file is the grey "no picture" tile, however it was re-encoded.

    The tile exists in several versions that are not byte-identical - a hash test missed two of
    them and a card stayed blank - so the test is the picture: a 16x16 thumbnail within a few
    levels of the reference tile.
    """
    try:
        from PIL import Image
    except ImportError:
        return _md5(path) == PLACEHOLDER_MD5
    try:
        a = Image.open(path).convert("RGB").resize((16, 16))
        b = Image.open(_PH_REF).convert("RGB").resize((16, 16))
    except Exception:
        return False
    pa, pb = list(a.getdata()), list(b.getdata())
    diff = sum(abs(x[0] - y[0]) + abs(x[1] - y[1]) + abs(x[2] - y[2]) for x, y in zip(pa, pb)) / (16 * 16 * 3)
    return diff < 6


def build(slug, out_dir):
    rows = load_rows()
    SHIPPED = shipped_assets()
    ICONS = json.loads(pathlib.Path("/tmp/iconmap.json").read_text()) if pathlib.Path("/tmp/iconmap.json").exists() else {}
    # the 4:3 card image and which icons cannot be extended that way (tools/gen/make_43_icons.py).
    # Absent file = every card falls back to the square icon, so the page is never wrong, only square.
    I43 = json.loads((GEN / "icon43.json").read_text()) if (GEN / "icon43.json").exists() else {}
    cat = {g["slug"]: g for g in json.loads((GEN / "catalogue.json").read_text(encoding="utf-8"))["games"]}
    me = cat.get(slug, {})
    same = [g for g in cat.values() if g.get("cat") == me.get("cat") and g["slug"] != slug and g["slug"] not in HOLD]
    other = [g for g in cat.values() if g.get("cat") != me.get("cat") and g["slug"] not in HOLD]
    rail = same[:RAIL_N]
    grid = (same[RAIL_N:] + other)[:GRID_N]

    def cards(items):
        # the card shows the game's own name in the language of the page, never its slug, and its
        # icon comes from the icon set - the same field a new batch fills - not from a path pattern
        out = []
        for g in items:
            if g["slug"] in HOLD:
                continue
            nm = g.get("name") or {}
            if not isinstance(nm, dict):
                nm = {}
            title = g.get("title") or {}
            if not isinstance(title, dict):
                title = {}
            label = {l: (nm.get(l) or title.get(l) or g["slug"]) for l in ("en", "ar", "fr")}
            # the icon field: the house-style 240 when that file is actually in the tree, the
            # current path otherwise, so a card never points at an asset that has not shipped
            icon = resolve_icon(g["slug"], SHIPPED, ICONS)
            if not icon:
                continue  # a card with no picture is worse than one fewer card
            e43 = I43.get(g["slug"]) or {}
            f43 = e43.get("file") or ""
            if f43 and f43 not in SHIPPED:
                f43 = ""
            out.append([label, g["slug"], icon, f43, 1 if e43.get("edge") else 0])
        return json.dumps(out, ensure_ascii=False)

    data = {}
    cover = embed = canonical = hreflang = icon240 = ""
    for lang, pat in PATHS.items():
        row = rows[lang].get(pat % slug)
        if not row:
            continue
        h1 = strip(row.get("H1"))
        data[lang] = {
            "title": strip(row.get("TITLE")),
            "h1": h1,
            "desc": attr(row.get("DESC"), "content"),
            "name": strip(row.get("CRUMB")),
            "crumb": strip(row.get("CRUMB")),
            "crumb_site": SITE[lang],
            "crumb_cat": strip(row.get("CHIP")) or (me.get("cat") or ""),
            "crumb_cat_slug": (me.get("cat") or ""),
            "sections": sections_from(row.get("PROSE"), h1),
        }
        if lang == "en":
            canonical = attr(row.get("CANONICAL"), "href")
            hreflang = (row.get("HREFLANG") or "").strip()
            m = re.search(r"--pb:url\('([^']*)'\)", row.get("STAGE_POSTER") or "")
            cover = m.group(1) if m else ""
            f = re.search(r"<iframe[^>]*>", row.get("STAGE") or "")
            embed = f.group(0) if f else ""
            # the player bar's icon: the house-style 240 if the icon set has one, else the page's own
            icon_map = json.loads(pathlib.Path("/tmp/iconmap.json").read_text()) if pathlib.Path("/tmp/iconmap.json").exists() else {}
            icon240 = (icon_map.get(slug) or ["", ""])[0]
            if not icon240:
                lg = re.search(r'class="poster-logo" src="([^"]+)"', row.get("STAGE") or "")
                icon240 = lg.group(1) if lg else ""
    if not data:
        raise SystemExit("no rows for %s" % slug)

    tpl = TPL.read_text(encoding="utf-8")
    written = []
    for lang, sub in (("en", ""), ("ar", "ar/"), ("fr", "fr/")):
        if lang not in data:
            continue
        page = (tpl.replace("{{LANG}}", lang).replace("{{DIR}}", "rtl" if lang == "ar" else "ltr")
                   .replace("{{INIT_LANG}}", lang)
                   .replace("{{TITLE}}", data[lang]["title"])
                   .replace("{{CANONICAL}}", canonical).replace("{{HREFLANG}}", hreflang)
                   .replace("{{DATA_JSON}}", json.dumps(data, ensure_ascii=False))
                   .replace("{{GAMES}}", cards(rail)).replace("{{GRID}}", cards(grid))
                   .replace("{{COVER}}", cover).replace("{{EMBED}}", embed).replace("{{ICON240}}", icon240))
        left = set(re.findall(r"\{\{[A-Z_]+\}\}", page))
        if left:
            raise SystemExit("unfilled: %s" % left)
        out = pathlib.Path(out_dir) / sub / "game" / slug / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page, encoding="utf-8")
        written.append((str(out), len(page)))
    out = written[0][0]
    page = written[0][1]
    return out, page, {l: len(d["sections"]) for l, d in data.items()}, len(rail), len(grid)


if __name__ == "__main__":
    slug = sys.argv[1]
    out_dir = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else str(ROOT / "dist-v3")
    out, n, secs, r, g = build(slug, out_dir)
    print("wrote %s (%d bytes) sections %s rail %d grid %d" % (out, n, secs, r, g))
