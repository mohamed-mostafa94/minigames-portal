#!/usr/bin/env python3
"""Checks one built game page in all three languages against the page rules."""
import collections, re, sys, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_gm import SPECS  # noqa: E402  the spec is the only source of a page's own title
# single words are matched whole (French "nécessaire" is not "essai"); phrases as substrings
BANNED_WORDS = ["reviewer", "package", "essai"]
BANNED_PHRASES = ["the writer", "the intake", "the evidence", "this page",
                  "cette page", "هذه الصفحة", "a été retenu"]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}

def resolve_asset(page_dir, src):
    """The file a page's src points at, with the browser's own rule for excess "..".

    A browser clamps a relative path at the site root: /ar/game/x/../../../../assets/a.webp is
    /assets/a.webp, not an error. Resolving it as a filesystem path walks above the repository
    and reports a file that the visitor's browser loads without complaint (148 pages, 14 Dec).
    """
    src = src.split("?")[0]
    if src.startswith("/"):
        return (ROOT / src.lstrip("/")).resolve()
    stack = []
    for part in list(page_dir.relative_to(ROOT).parts) + src.split("/"):
        if part in ("", "."):
            continue
        if part == "..":
            if stack:
                stack.pop()
            continue
        stack.append(part)
    return ROOT.joinpath(*stack).resolve()


def img_px(path):
    """A poster's real pixel size: the file, not the spec and not the img attributes."""
    try:
        from PIL import Image
    except ImportError:
        raise SystemExit("Pillow is needed to read a poster's real pixel size")
    with Image.open(path) as im:
        return im.size


def check(slug):
    bad = []
    spec = SPECS.get(slug)
    title = spec["title"] if spec else None
    if spec is None:
        print("  note: no SPEC for %s, template checks skipped (geometry and prose still checked)" % slug)
    for lang, base in LANGS.items():
        p = ROOT / base / slug / "index.html"
        s = p.read_text(encoding="utf-8")
        rel = p.relative_to(ROOT)
        low = s.lower()
        for b in BANNED_WORDS:
            m = re.search(r"\b%s\b" % re.escape(b), low)
            if m:
                bad.append("%s: banned %r near %r" % (rel, b, s[max(0, m.start()-60):m.start()+40].replace("\n", " ")))
        for b in BANNED_PHRASES:
            if b in low:
                i = low.index(b)
                bad.append("%s: banned %r near %r" % (rel, b, s[max(0, i-60):i+40].replace("\n", " ")))
        # the poster this page actually loads, and its real pixels
        pw = ph = None
        pm = re.search(r'<img class="poster-bg"[^>]*src="([^"]+)"', s)
        if not pm:
            bad.append("%s: no poster-bg img" % rel)
        else:
            # A root-absolute src is resolved from the site root, and a relative one the way a
            # browser resolves it - excess ".." clamps at the root instead of walking above the
            # repository. Resolving either as a plain filesystem path put 1,140 pages into
            # "poster file missing" while the file was there (14 December 2026).
            pf = resolve_asset(p.parent, pm.group(1))
            if not pf.exists():
                bad.append("%s: poster file %s missing" % (rel, pf))
            else:
                pw, ph = img_px(pf)
                m2 = re.search(r'<img class="poster-bg"[^>]*width="(\d+)" height="(\d+)"', s)
                if not m2 or (int(m2.group(1)), int(m2.group(2))) != (pw, ph):
                    bad.append("%s: poster img attributes %s do not match the file %dx%d"
                               % (rel, m2.groups() if m2 else "missing", pw, ph))
        gar = re.findall(r"--gar:(\d+/\d+)", s); gpos = re.findall(r"--gpos:(\d+/\d+)", s)
        garp = re.findall(r"--garp:([\d.]+)", s); gposr = re.findall(r"--gposr:([\d.]+)", s)
        if not (len(gar) == len(gpos) == len(garp) == len(gposr) == 1):
            bad.append("%s: geometry declarations not single" % rel)
        else:
            # .stage-frame renders at aspect-ratio:var(--gpos), so --gpos must be the
            # poster file's own pixel pair: any other pair crops or letterboxes it.
            # --gar is the embed's declared size and may differ (snake: --gar 800/700
            # against --gpos 800/600, and that page is correct).
            gr = gpos[0].split("/")
            if pw and ph and (abs(int(gr[0]) / int(gr[1]) - pw / ph) > 0.00002
                              or abs(float(gposr[0]) - pw / ph) > 0.00002):
                bad.append("%s: frame renders at --gpos %s / --gposr %s but the poster file is "
                           "%dx%d (%.5f); --gar %s / --garp %s"
                           % (rel, gpos[0], gposr[0], pw, ph, pw / ph, gar[0], garp[0]))
            if spec and spec.get("w") and spec.get("h"):
                ar = gar[0].split("/")
                if (abs(int(ar[0]) / int(ar[1]) - spec["w"] / spec["h"]) > 0.00002
                        or abs(float(garp[0]) - spec["w"] / spec["h"]) > 0.00002):
                    bad.append("%s: --gar %s / --garp %s is not the embed's declared %dx%d"
                               % (rel, gar[0], garp[0], spec["w"], spec["h"]))
        if "namespace=" in s:
            bad.append("%s: namespace= in an embed url" % rel)
        if spec:
            host = spec["embed"].split("/")[2]
            if host not in s:
                bad.append("%s: stored embed host %s missing" % (rel, host))
            if "play.gamepix.com" in spec["embed"]:
                if ("play.gamepix.com%%2F%s%%2Fembed" % slug) not in s:
                    bad.append("%s: gamepix embed path missing" % rel)
                if "sid=99N79" not in s and "sid%%3D99N79" not in s:
                    bad.append("%s: gamepix sid missing" % rel)
        pre = "../../../" if lang in ("ar", "fr") else "../../"
        if spec and 'data-src="%splay-ext/' % pre not in s:
            bad.append("%s: play-ext path is not %s" % (rel, pre))
        if spec:
            want = spec.get("crumb_href") or "../../category/puzzle/"
            if 'href="%s"' % want not in s:
                bad.append("%s: breadcrumb crumb is not %s" % (rel, want))
        if spec and 'src="%sassets/shots/%s-1-v1.webp"' % (pre, slug) not in s:
            bad.append("%s: figure/poster asset path is not %sassets" % (rel, pre))
        figm = re.search(r"<figure[^>]*>.*?</figure>", s, re.S)
        if not figm or 'alt=""' in figm.group(0):
            bad.append("%s: figure missing or empty alt" % rel)
        pm = re.search(r'<img class="poster-bg"[^>]*>', s)
        if not pm or 'loading="lazy"' in pm.group(0):
            bad.append("%s: poster is lazy or missing" % rel)
        m = re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
        if not m:
            bad.append("%s: no ld+json" % rel)
        else:
            js = json.loads(m.group(1))
            kinds = {n.get("@type"): n for n in js["@graph"]}
            crumbs = (kinds.get("BreadcrumbList") or {}).get("itemListElement") or []
            if title and crumbs and crumbs[-1].get("name") != title:
                bad.append("%s: ld+json crumb name wrong" % rel)
            if "VideoGame" in kinds and not kinds["VideoGame"].get("image"):
                bad.append("%s: ld+json image missing" % rel)
            # A missing node is a finding, not a crash: this tool has to finish its other checks
            # on a page whose graph is short (alnaji, 14 December 2026).
            if "FAQPage" not in kinds:
                if '<div class="faq">' in s or "<details><summary>" in s:
                    bad.append("%s: the page shows a FAQ and its ld+json has no FAQPage" % rel)
            else:
                nfaq = len(kinds["FAQPage"].get("mainEntity") or [])
                if nfaq < 6:
                    bad.append("%s: ld+json faq has %d questions, minimum is 6" % (rel, nfaq))
        if lang == "ar" and 'dir="rtl"' not in s:
            bad.append("%s: not rtl" % rel)
        if '<html lang="%s"' % lang not in s:
            bad.append("%s: html lang is not %s" % (rel, lang))
    extra = cross_lang(slug)
    bad += [x for x in extra if not x.startswith(NOT_MEASURED)]
    NOT_MEASURED_LIST.extend(x[len(NOT_MEASURED):] for x in extra if x.startswith(NOT_MEASURED))
    return bad


# --- rules that need more than one language, or the verdict file -----------------

CONTROL_WORDS = {
    "finger": ("finger", "doigt", "إصبع"),
    "mouse": ("mouse", "souris", "فأرة"),
    # keyboard arrows only: "tap an arrow" is a game piece and "a double arrow" is a
    # button, so the bare word is not a control claim in any of the three languages
    "arrows": ("arrow key", "arrow keys", "flèche du clavier", "flèches du clavier",
               "أسهم لوحة المفاتيح", "سهم لوحة المفاتيح"),
    "keyboard": ("keyboard", "clavier", "لوحة مفاتيح"),
}
PLATFORM_WORDS = {
    "mobile": ("mobile", "phone", "هاتف", "téléphone"),
    "tablet": ("tablet", "tablette", "جهاز لوحي", "لوحي"),
    "desktop": ("desktop", "computer", "ordinateur", "حاسب"),
}

def allowance(slug):
    """The verdict file's own answer for this game: what its page may claim."""
    f = ROOT / "tools" / "gen" / "control-allowance.tsv"
    for line in f.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("	")
        if parts[0] == slug:
            return set(x.strip() for x in parts[1].split(",")), set(x.strip() for x in parts[2].split(","))
    return None, None

def allowance_orientation(slug):
    for line in (ROOT / "tools" / "gen" / "control-allowance.tsv").read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#") and line.split("	")[0] == slug:
            parts = line.split("	")
            return parts[4].strip() if len(parts) > 4 and parts[4].strip() else "portrait"
    return None

NEGATIONS = ("not", "n't", "cannot", "never", "no longer", "pas ", "n'", "jamais",
             "لا ", "لم ", "ليس", "غير", "بدون", "دون")

def tokens(text, table):
    """A mention inside a negated sentence is not a claim: "the mouse does not reach the board"."""
    low = text.lower()
    sentences = [x for x in re.split(r"[.!?\u061f\u06d4]+", low) if not any(n in x for n in NEGATIONS)]
    live = " ".join(sentences)
    return {k for k, words in table.items() if any(w in live for w in words)}

NOT_MEASURED = "__NOT_MEASURED__: "
NOT_MEASURED_LIST = []


def cross_lang(slug):
    bad = []
    allow_c, allow_p = allowance(slug)
    if allow_c is None:
        # A missing row is missing DATA, not a broken page (Main, 16 Dec 09:29). It used to come
        # back as an issue, so 440 of 515 pages read as "broken" and nobody trusted the gate.
        # The marker is carried separately: not measured is neither a pass nor a fail.
        return [NOT_MEASURED + "%s: no row in tools/gen/control-allowance.tsv, so nothing says "
                               "what its page may claim" % slug]
    seen = {}
    for lang, base in LANGS.items():
        p = ROOT / base / slug / "index.html"
        if not p.exists():
            bad.append("%s: %s page missing" % (slug, lang))
            continue
        s = p.read_text(encoding="utf-8")
        rel = p.relative_to(ROOT)
        seen[lang] = {
            "sections": len(re.findall(r'<h2 class="sec">', s)),
            "words": len(re.sub(r"<[^>]+>", " ", s).split()),
            "dup_headings": [h for h, n in collections.Counter(
                re.sub(r"<[^>]+>", "", m).strip().lower()
                for m in re.findall(r'<h2 class="sec">(.*?)</h2>', s, re.S)).items() if n > 1],
            "faq": len(re.findall(r"<details><summary>", s)),
        }
        ctrl = re.findall(r'<div class="ctrl"><span>[^<]*</span><span>(.*?)</span></div>', s)
        plat = re.findall(r'<b>(?:Platform|الجهاز|المنصة|Plateforme)</b><span>(.*?)</span>', s)
        if not plat:
            # a page that carries the platform claim only in its info table (the standalone
            # Platform line duplicated the "Plays on" row and was removed, 16 December 2026)
            plat = re.findall(
                r'<th scope="row"[^>]*>(?:Plays on|Fonctionne sur|يعمل على|المنصة)</th><td[^>]*>(.*?)</td>', s)
        if not ctrl or not plat:
            bad.append("%s: could not read the Controls or Platform line" % rel)
            continue
        cap = "phone"
        for line in (ROOT / "tools" / "gen" / "control-allowance.tsv").read_text(encoding="utf-8").splitlines():
            if line and not line.startswith("#") and line.split("\t")[0] == slug:
                parts = line.split("\t")
                cap = parts[3].strip() if len(parts) > 3 else "phone"
        # a landscape game carries the turn-the-phone cue while it plays; a portrait one must not
        orient = allowance_orientation(slug)
        # A markdown heading marker that reached the page. The converter turns #, ## and ### into
        # real headings and strips anything it cannot convert, so a marker here means a file shape
        # it did not cover - and the visitor reads "### أسئلة" as body text (ar/game/alnaji,
        # 14 December 2026). Checked inside the article only: the head and the CSS are not prose.
        art_at = s.find('<div class="article"')
        art_end = s.find('</main>', art_at) if art_at >= 0 else -1
        art = s[art_at:art_end] if art_at >= 0 and art_end > art_at else ""
        for mm in re.finditer(r"^#{1,6}\s*\S.*$", art, re.M):
            bad.append("%s: a markdown marker reached the page: %r"
                       % (rel, mm.group(0)[:60]))
        has_cue = '<p class="turn-cue"' in s
        if orient == "landscape" and not has_cue:
            bad.append("%s: allowance says landscape but the stage carries no turn-the-phone cue" % rel)
        if orient == "portrait" and has_cue:
            bad.append("%s: allowance says portrait but the stage carries a turn-the-phone cue" % rel)
        # a computer-only game must not offer a phone a button that starts it
        has_gate = 'class="gate"' in s
        if allow_p == {"desktop"}:
            if not has_gate:
                bad.append("%s: allowance says desktop only but the poster has no phone gate" % rel)
            if 'aria-disabled' not in s or 'matchMedia("(max-width:820px)")' not in s:
                bad.append("%s: the phone gate has no guard script, so a tap could still start the game" % rel)
            if '.poster .gate{display:none}' not in s:
                bad.append("%s: the phone gate has no css" % rel)
        elif has_gate:
            bad.append("%s: the poster carries a phone gate but the allowance allows a phone" % rel)
        has_req = 'class="play-req"' in s
        sub = re.search(r'<span class="play-sub">([^<]*)</span>', s)
        sub_text = sub.group(1) if sub else ""
        if cap == "computer":
            if not has_req:
                bad.append("%s: allowance says computer but the stage card carries no keyboard requirement" % rel)
            if any(w in sub_text for w in ("right here", "مباشرة", "directement")):
                bad.append("%s: allowance says computer but the caption still says it plays right here" % rel)
        else:
            if has_req:
                bad.append("%s: allowance says phone but the stage card asks for a keyboard" % rel)
        for t in tokens(" ".join(ctrl), CONTROL_WORDS) - allow_c:
            bad.append("%s: Controls claims %r, which the verdict file does not allow (%s)"
                       % (rel, t, ",".join(sorted(allow_c))))
        for t in tokens(" ".join(plat), PLATFORM_WORDS) - allow_p:
            bad.append("%s: Platform claims %r, which the verdict file does not allow (%s)"
                       % (rel, t, ",".join(sorted(allow_p))))
        m = re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
        if m:
            js = json.loads(m.group(1))
            faq = {n.get("@type"): n for n in js["@graph"]}.get("FAQPage", {})
            answers = " ".join(e["acceptedAnswer"]["text"] for e in (faq.get("mainEntity") or []))
            for t in tokens(answers, CONTROL_WORDS) - allow_c:
                bad.append("%s: a FAQ answer claims %r, which the Controls line and the verdict do not allow"
                           % (rel, t))
    if len(seen) == len(LANGS):
        # 16 Dec 2026 (Main): equal section counts assumed every language is a copy of the English
        # article. It is not: fragen's Arabic piece is 4,542 words in 23 Arabic sections against 11
        # in English and French. What matters is that no language is a stub and none is a copy:
        # word counts within 15% of each other, at least 8 sections each, no repeated heading.
        words = {lang: v["words"] for lang, v in seen.items()}
        hi, lo = max(words.values()), min(words.values())
        if lo and (hi - lo) / lo > 0.15:
            bad.append("%s: word counts differ by more than 15%% %s" % (slug, words))
        for lang, v in seen.items():
            if v["sections"] < 8:
                bad.append("%s: %s has %d sections, minimum is 8" % (slug, lang, v["sections"]))
            if v["dup_headings"]:
                bad.append("%s: %s repeats a heading %s" % (slug, lang, v["dup_headings"][:3]))
        faq = {lang: v["faq"] for lang, v in seen.items()}
        if len(set(faq.values())) != 1:
            bad.append("%s: faq differ by language %s" % (slug, faq))
    return bad

if __name__ == "__main__":
    issues = check(sys.argv[1])
    # Three states, not two (Main, 16 Dec 09:29): wrong / not measured / clean.
    print("%d issues" % len(issues))
    for i in issues:
        print(" ", i)
    if NOT_MEASURED_LIST:
        print("%d not measured" % len(NOT_MEASURED_LIST))
        for i in NOT_MEASURED_LIST:
            print("  NOT MEASURED:", i)
    if not issues and not NOT_MEASURED_LIST:
        print("clean")
    sys.exit(1 if issues else 0)
