"""The game URL inside the play-ext iframe is one encoded value.

The embed URL carries its own query (?sid=99N79). When only : and / are encoded, the ? and
everything after it belong to play-ext instead of to u, so play-ext gets a truncated game URL
and the rest of the game's parameters are read as its own. 107 pages in each language carried
that shape.

This re-encodes the whole game URL wherever the unencoded tail is still there. Idempotent: a
page whose u is already fully encoded does not match.
"""
import pathlib
import re
from urllib.parse import quote, unquote

# u=<encoded up to the game's own ?><raw query tail>&t=...
PAT = re.compile(r'u=(https?%3A[^&"]*?)\?([^&"]*)&t=')


def fix(s):
    def one(m):
        whole = unquote(m.group(1)) + "?" + m.group(2)
        return "u=%s&t=" % quote(whole, safe="")
    return PAT.sub(one, s)


def main():
    changed = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] in ('dist', 'proto', 'play-ext'):
            continue
        s = p.read_text(encoding='utf-8')
        if 'play-ext/?u=' not in s:
            continue
        new = fix(s)
        if new != s:
            p.write_text(new, encoding='utf-8')
            changed += 1
    print('embed urls re-encoded:', changed)


if __name__ == '__main__':
    main()
