"""The engine's wasm lives at /shared/, one copy for the whole site, never per locale.

Some Arabic and French game pages carried a preload pointing at /ar/shared/index.wasm.br or
/fr/shared/index.wasm.br, which do not exist: the only copy is /shared/index.wasm.br. A preload
that 404s is worse than none, because it spends the connection on a miss.

Exact path fix, idempotent.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BAD = re.compile(r'"(/(?:ar|fr)/shared/)')


def main():
    changed = 0
    for p in sorted(ROOT.glob("**/index.html")):
        if p.parts[0] in ("dist", "proto", ".git"):
            continue
        s = p.read_text(encoding="utf-8")
        n = BAD.sub('"/shared/', s)
        if n != s:
            p.write_text(n, encoding="utf-8")
            changed += 1
    print("shared path: %d pages repointed to /shared/" % changed)


if __name__ == "__main__":
    main()
