"""The brand is a proper name, so it stays in Latin script on every locale.

The Arabic pages carried a transliteration of Box Games in the header, the footer, the about
copy, the page titles, the meta descriptions and the publisher row. A proper name keeps its own
script, the same rule the game names already follow, so every Arabic page reads "Box Games".

Exact-string pass, granted by the owner: the only thing it touches is that one name.
Idempotent: a page with no transliteration left is not rewritten.
"""
import pathlib

OLD = "بوكس جيمز"
NEW = "Box Games"


def main():
    changed = 0
    for p in sorted(pathlib.Path("ar").rglob("index.html")):
        s = p.read_text(encoding="utf-8")
        if OLD not in s:
            continue
        p.write_text(s.replace(OLD, NEW), encoding="utf-8")
        changed += 1
    print("brand in Latin script: %d arabic pages" % changed)


if __name__ == "__main__":
    main()
