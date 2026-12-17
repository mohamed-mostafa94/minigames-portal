"""Social-meta gate: no page may share another page's og:description, and no page may carry
another game's copy. Run: python3 tools/gen/check_social_meta.py

Owner's rule (17 Dec): og:title and og:description are the first thing Google and Facebook
show about a page. A page whose social copy names a different game is a defect, not cosmetics.
"""
import glob
import pathlib
import re
import sys
from collections import defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[2]

# phrases that belong to one specific game and must never appear on another page
DONOR_PHRASES = [
    "ساحة معركة شتوية على شبكة سداسية",
    "a snowy hex battlefield",
    "champ de bataille enneigé",
    "World War II strategy",
    "لعبة استراتيجية من الحرب العالمية الثانية",
]
OWNERS = {"1941-frozen-front", "world-war-2-strategy-games"}
PROPS = ("og:title", "og:description", "twitter:title", "twitter:description", "description")


def pages():
    return (sorted(glob.glob(str(ROOT / "game/*/index.html")))
            + sorted(glob.glob(str(ROOT / "ar/game/*/index.html")))
            + sorted(glob.glob(str(ROOT / "fr/game/*/index.html"))))


def meta(html, prop):
    m = re.search(r'<meta (?:property|name)="%s" content="([^"]*)"' % re.escape(prop), html)
    return m.group(1) if m else None


def slug_of(path):
    return path.replace("\\", "/").split("/")[-2]


def main():
    problems = []
    seen = defaultdict(list)
    for path in pages():
        slug = slug_of(path)
        try:
            html = open(path, encoding="utf-8").read()
        except OSError as exc:
            problems.append(f"{slug}: unreadable ({exc})")
            continue
        desc = meta(html, "og:description")
        if not desc:
            problems.append(f"{slug}: no og:description")
        else:
            seen[desc.strip()].append(slug)
        for prop in PROPS:
            value = meta(html, prop)
            if not value:
                continue
            for phrase in DONOR_PHRASES:
                if phrase in value and slug not in OWNERS:
                    problems.append(f"{slug}: {prop} carries another game's copy: {phrase!r}")
    for desc, slugs in seen.items():
        if len(slugs) > 1:
            problems.append("duplicate og:description %r on %d pages: %s"
                            % (desc[:60], len(slugs), ", ".join(slugs)))
    if problems:
        print("\n".join(problems))
        print("\nFAIL: %d social-meta problem(s)" % len(problems))
        return 1
    print("ok: social meta is unique and no page carries another game's copy")
    return 0


if __name__ == "__main__":
    sys.exit(main())
