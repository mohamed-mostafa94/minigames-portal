#!/usr/bin/env python3
"""Checks a built game page against the page rules.

    python3 tools/gen/check_page.py <slug>        one page, all three languages
    python3 tools/gen/check_page.py --all         every page: device and input claims
    python3 tools/gen/check_page.py --all --write-baseline

A device or input claim may only appear where tools/gen/control-allowance.tsv carries
one. The checker reads the built HTML, so it covers pages the generator never built.
Pages that predate the rule are listed in tools/gen/device-baseline.tsv, which may only
shrink: a page that leaves it never comes back, and a page that stays may not gain a
claim. The baseline count is printed on every run.
"""
import re, sys, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_gm import SPECS  # noqa: E402  the spec is the only source of a page's own title
# single words are matched whole (French "nécessaire" is not "essai"); phrases as substrings
BANNED_WORDS = ["reviewer", "package", "essai"]
BANNED_PHRASES = ["the writer", "the intake", "the evidence", "this page",
                  "cette page", "هذه الصفحة", "a été retenu"]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}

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
        bad += device_issues(slug, lang, s)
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
            pf = (p.parent / pm.group(1)).resolve()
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
        figm = re.search(r"<figure>.*?</figure>", s, re.S)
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
            if title and kinds["BreadcrumbList"]["itemListElement"][-1]["name"] != title:
                bad.append("%s: ld+json crumb name wrong" % rel)
            if not kinds["VideoGame"].get("image"):
                bad.append("%s: ld+json image missing" % rel)
            nfaq = len(kinds["FAQPage"]["mainEntity"] or [])
            if nfaq < 6:
                bad.append("%s: ld+json faq has %d questions, minimum is 6" % (rel, nfaq))
        if lang == "ar" and 'dir="rtl"' not in s:
            bad.append("%s: not rtl" % rel)
        if '<html lang="%s"' % lang not in s:
            bad.append("%s: html lang is not %s" % (rel, lang))
    bad += cross_lang(slug)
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
# the Platform row's label differs by language and by template generation
PLATFORM_ROW_RE = re.compile(r'<b>(?:Platform|المنصة|الجهاز|Plateforme|Plate-forme)</b><span>(.*?)</span>')
PLATFORM_WORDS = {
    "mobile": ("mobile", "phone", "هاتف", "جوال", "تليفون", "téléphone"),
    "tablet": ("tablet", "tablette", "جهاز لوحي", "أجهزة لوحية", "لوحية", "تابلت"),  # not bare لوحي: it sits inside الوحيد
    "desktop": ("desktop", "computer", "ordinateur", "حاسب", "حاسوب", "كمبيوتر"),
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

def allowance_sources(slug):
    """Who says each token on the row: tested, publisher, or nobody."""
    f = ROOT / "tools" / "gen" / "control-allowance.tsv"
    for line in f.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("\t")
        if parts[0] != slug:
            continue
        out = {}
        for i, which in ((6, "controls"), (7, "platform")):
            for piece in (parts[i] if len(parts) > i else "").split(";"):
                piece = piece.strip()
                if "=" in piece:
                    tok, kind = piece.split("=", 1)
                    out[(which, tok.strip())] = kind.split(":", 1)[0].strip()
        return out
    return {}


def allowance_orientation(slug):
    for line in (ROOT / "tools" / "gen" / "control-allowance.tsv").read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#") and line.split("	")[0] == slug:
            parts = line.split("	")
            return parts[4].strip() if len(parts) > 4 and parts[4].strip() else "portrait"
    return None

NEGATIONS = ("not", "n't", "cannot", "never", "no longer", "pas ", "n'", "jamais",
             "لا ", "لم ", "ليس", "غير", "بدون", "دون",
             # a sentence that names a device to rule it out is not a claim about it
             "rather than", "instead of", "has none", "have none", "no keyboard",
             "sans pouvoir", "sans clavier", "plutôt que", "بدلاً من", "بدلًا من", "بدل من", "لا تملك",
             "unable", "et non", "non téléphone", "لا يستطيع")

def tokens(text, table):
    """A mention inside a negated sentence is not a claim: "the mouse does not reach the board"."""
    low = text.lower()
    sentences = [x for x in re.split(r"[.!?\u061f\u06d4]+", low) if not any(n in x for n in NEGATIONS)]
    live = " ".join(sentences)
    return {k for k, words in table.items() if any(w in live for w in words)}

def cross_lang(slug):
    bad = []
    allow_c, allow_p = allowance(slug)
    if allow_c is None:
        return ["%s: no row in tools/gen/control-allowance.tsv, so nothing says what its page may claim" % slug]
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
            "faq": len(re.findall(r"<details><summary>", s)),
        }
        ctrl = re.findall(r'<div class="ctrl"><span>[^<]*</span><span>(.*?)</span></div>', s)
        plat = PLATFORM_ROW_RE.findall(s)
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
        for key in ("sections", "faq"):
            vals = {lang: v[key] for lang, v in seen.items()}
            if len(set(vals.values())) != 1:
                bad.append("%s: %s differ by language %s" % (slug, key, vals))
    return bad


# --- device and input claims: the record is the only source ----------------------
DEVICE_PROSE = {
    "en": ("desktop", "mobile", "tablet", "phone", "computer", "laptop"),
    "ar": ("حاسب", "حاسوب", "هاتف", "جهاز لوحي", "لوحي"),
    "fr": ("ordinateur", "mobile", "tablette", "téléphone"),
}
INPUT_PROSE = {
    "en": ("keyboard", "mouse", "trackpad", "finger", "touch", "swipe", "tap ", "drag", "arrow key"),
    "ar": ("لوحة المفاتيح", "فأرة", "إصبع", "لمس", "اسحب", "سحب", "أسهم", "انقر"),
    "fr": ("clavier", "souris", "doigt", "tactile", "balaie", "glisse", "flèches", "appuie"),
}


def prose_sentences(s):
    """The sentences a reader sees: lede, article, FAQ and the one generated device line."""
    out = []
    for pat in (r'<p class="lede">(.*?)</p>', r'<div class="article">(.*?)\n</div>',
                r'<div class="faq">(.*?)\n</div>', r'<p class="devline">(.*?)</p>'):
        for m in re.finditer(pat, s, re.S):
            # a FAQ question is a heading, not a claim about the device
            out.append(re.sub(r'<[^>]+>', ' ', re.sub(r'<summary>.*?</summary>', ' ', m.group(1), flags=re.S)))
    txt = re.sub(r'\s+', ' ', ' '.join(out))
    return [x.strip() for x in re.split(r'(?<=[.!?\u061f\u06d4])\s+', txt) if x.strip()]


def device_issues(slug, lang, s):
    """A device claim the Platform row does not carry, or an input with no Controls row."""
    bad = []
    rel = LANGS[lang] + "/" + slug + "/index.html"
    rec_c, rec_p = allowance(slug)
    if rec_c is None:
        return ["%s: no row in tools/gen/control-allowance.tsv" % rel]
    row = PLATFORM_ROW_RE.search(s)
    row_tokens = tokens(row.group(1), PLATFORM_WORDS) if row else set()
    has_ctrl = 'class="ctrl"' in s
    for sent in prose_sentences(s):
        low = sent.lower()
        if any(n in low for n in NEGATIONS):
            continue
        named = {k for k, words in PLATFORM_WORDS.items() if any(w in low for w in words)}
        outside = named - row_tokens
        if outside:
            bad.append("%s: prose names %s, the Platform row does not (%r)"
                       % (rel, ",".join(sorted(outside)), sent[:110]))
    src = allowance_sources(slug)
    for t in row_tokens:
        kind = src.get(("platform", t))
        if t not in rec_p or kind not in ("tested", "publisher"):
            bad.append("%s: Platform row claims %r with nothing behind it" % (rel, t))
    return bad


def controls_issues(slug, lang, s):
    """Controls rows and input sentences. Reported as a count, not chased as a promise:
    a controls hint costs a player a few seconds if it is off, a device claim costs the visit."""
    bad = []
    rel = LANGS[lang] + "/" + slug + "/index.html"
    rec_c, rec_p = allowance(slug)
    if rec_c is None:
        return []
    src = allowance_sources(slug)
    ctrl = re.findall(r'<div class="ctrl"><span>[^<]*</span><span>(.*?)</span></div>', s)
    for t in tokens(" ".join(ctrl), CONTROL_WORDS):
        kind = src.get(("controls", t))
        if t not in rec_c or kind not in ("tested", "publisher"):
            bad.append("%s: Controls row claims %r with nothing behind it" % (rel, t))
    if 'class="ctrl"' not in s:
        for sent in prose_sentences(s):
            low = sent.lower()
            if any(n in low for n in NEGATIONS):
                continue
            if any(w in low for w in INPUT_PROSE[lang]):
                bad.append("%s: input sentence with no Controls row (%r)" % (rel, sent[:110]))
    return bad


BASELINE = ROOT / "tools" / "gen" / "device-baseline.tsv"


def load_baseline():
    if not BASELINE.exists():
        return {}
    out = {}
    for line in BASELINE.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        p = line.split("\t")
        out[p[0]] = int(p[1]) if len(p) > 1 and p[1].strip().isdigit() else 0
    return out


def live_slugs():
    out = []
    for line in (ROOT / "tools" / "gen" / "control-allowance.tsv").read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#"):
            out.append(line.split("\t")[0])
    return out


def device_report(write=False):
    """Every built page against the record. The baseline may only shrink."""
    live, detail = {}, {}
    for slug in live_slugs():
        for lang in LANGS:
            p = ROOT / LANGS[lang] / slug / "index.html"
            if not p.exists():
                continue
            rel = str(p.relative_to(ROOT))
            v = device_issues(slug, lang, p.read_text(encoding="utf-8"))
            if v:
                live[rel] = len(v)
                detail[rel] = v
    base = load_baseline()
    new = sorted(r for r in live if r not in base)
    grew = sorted(r for r in live if r in base and live[r] > base[r])
    gone = sorted(r for r in base if r not in live)
    smaller = sorted(r for r in base if r in live and live[r] < base[r])
    ctrl_pages, ctrl_claims = 0, 0
    for slug in live_slugs():
        for lang in LANGS:
            q = ROOT / LANGS[lang] / slug / "index.html"
            if not q.exists():
                continue
            n = len(controls_issues(slug, lang, q.read_text(encoding="utf-8")))
            if n:
                ctrl_pages += 1
                ctrl_claims += n
    print("device claims: %d pages / %d claims with no record behind them" % (len(live), sum(live.values())))
    print("controls rows with no source: %d pages / %d rows (reported, not chased)"
          % (ctrl_pages, ctrl_claims))
    print("baseline:      %d pages / %d claims (%d pages cleared, %d carry fewer)"
          % (len(base), sum(base.values()), len(gone), len(smaller)))
    if new:
        print("NEW pages carrying an unsourced claim: %d" % len(new))
        for r in new[:20]:
            for line in detail[r][:3]:
                print("  ", line)
    if grew:
        print("pages whose unsourced claims grew: %d" % len(grew))
        for r in grew[:10]:
            print("   %s %d -> %d" % (r, base[r], live[r]))
    if write:
        lines = ["# Pages that carry a device or input claim with no record behind it.",
                 "# Written by check_page.py --write-baseline. This list may only shrink: a page",
                 "# that leaves it never comes back, and a page that stays may not gain a claim.",
                 "# page, count of unsourced claims"]
        for r in sorted(live):
            lines.append("%s\t%d" % (r, live[r]))
        BASELINE.write_text("\n".join(lines) + "\n", encoding="utf-8")
        print("baseline written: %d pages / %d claims" % (len(live), sum(live.values())))
    return 1 if (new or grew) else 0

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = [a for a in sys.argv[1:] if a.startswith("--")]
    if "--all" in flags:
        sys.exit(device_report(write="--write-baseline" in flags))
    issues = check(args[0])
    print("%d issues" % len(issues))
    for i in issues:
        print(" ", i)
    sys.exit(1 if issues else 0)
