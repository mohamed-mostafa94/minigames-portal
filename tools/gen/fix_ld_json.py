"""Every ld+json block must parse.

Six pages shipped a block that is not JSON: a Python dict repr had been pasted
into the description string, and its double quotes ended the string early, so
Google read none of the structured data on those pages.

This repairs the defect at its shape - the dict repr - and then parses every
block on every page, so a page that is still broken stops the build instead of
being published quietly.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BLOCK = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
DICT_REPR = re.compile(r"\{'en':\s*\"([^\"]*)\",\s*'ar':\s*\"([^\"]*)\",\s*'fr':\s*\"([^\"]*)\"\}")


DOUBLE = "https://boxgames.online//"


def repair(raw: str) -> str:
    """Replace a pasted dict repr with the English name it was holding."""
    return DICT_REPR.sub(lambda m: m.group(1), raw)


def unlink_double(raw: str) -> str:
    """One slash, not two: a doubled path indexes as a second copy of the page."""
    return raw.replace(DOUBLE, DOUBLE[:-1])


def main() -> int:
    fixed, broken, blocks = [], [], 0
    for p in sorted(ROOT.rglob("index.html")):
        if ".git" in p.parts:
            continue
        text = old = p.read_text(encoding="utf-8", errors="replace")
        def sub(m):
            nonlocal blocks
            blocks += 1
            raw = unlink_double(m.group(2))
            try:
                json.loads(raw)
                if raw != m.group(2):
                    return m.group(1) + raw + m.group(3)
                return m.group(0)
            except ValueError:
                pass
            try:
                obj = json.loads(repair(raw))
            except ValueError as e:
                broken.append((str(p.relative_to(ROOT)), str(e)[:60]))
                return m.group(0)
            fixed.append(str(p.relative_to(ROOT)))
            return m.group(1) + json.dumps(obj, ensure_ascii=False) + m.group(3)
        text = BLOCK.sub(sub, text)
        if text != old:
            p.write_text(text, encoding="utf-8")
    print("ld+json: %d blocks parsed, %d repaired, %d still broken" % (blocks, len(fixed), len(broken)))
    for f in fixed:
        print("  repaired", f)
    for f, e in broken:
        print("  BROKEN  ", f, e)
    return 1 if broken else 0


if __name__ == "__main__":
    raise SystemExit(main())
