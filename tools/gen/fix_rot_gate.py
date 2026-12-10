"""One rotate cue, one gate, in every language and on every page.

Two page builders produce game pages. One emitted the cue inside a style block that also
carries the fail-safe rule ("a rotate instruction is only for a game we have confirmed needs
it: data-rot on <html>"), the other emitted the cue and no rule at all, so 39 landscape pages
showed the instruction while 123 identical-looking pages hid it. Which pages told the visitor
to turn the phone depended on which script wrote them.

This pass makes the rule present on every page that carries a cue, and sets data-rot on <html>
for the games already confirmed to need it. The confirmed list is a file, not a guess:
tools/gen/rot-confirmed.tsv, one slug per line, filled by the pages that were showing the cue
in production and by the writers' verdicts as they play. A game that is not in it stays
silent, which is what the rule was written to do: a missing instruction beats a wrong one.

Idempotent: the rule is added only where it is absent, data-rot only where it is missing.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
CONFIRMED = ROOT / 'tools' / 'gen' / 'rot-confirmed.tsv'
RULE = ('<style data-fx="rotgate">'
        '/* a rotate instruction is only for a game we have confirmed needs it: data-rot on <html>. */'
        'html:not([data-rot]) .turn-cue,html:not([data-rot]) .up-cue{display:none!important}'
        '</style>')
HAS_RULE = 'html:not([data-rot]) .turn-cue'
HAS_CUE = re.compile(r'class="(?:turn|up)-cue"')


def confirmed():
    if not CONFIRMED.exists():
        return set()
    out = set()
    for line in CONFIRMED.read_text(encoding='utf-8').splitlines()[1:]:
        slug = line.split('\t')[0].strip()
        if slug:
            out.add(slug)
    return out


def main():
    want = confirmed()
    gated = flagged = 0
    for p in sorted(ROOT.rglob('index.html')):
        parts = p.relative_to(ROOT).parts
        if parts[0] in ('dist', 'proto', '.git') or 'game' not in parts:
            continue
        slug = parts[-2]
        s = p.read_text(encoding='utf-8', errors='ignore')
        if not HAS_CUE.search(s):
            continue
        new = s
        if HAS_RULE not in new:
            new = new.replace('</head>', RULE + '</head>', 1)
            gated += 1
        if slug in want and 'data-rot' not in re.search(r'<html[^>]*>', new).group(0):
            new = re.sub(r'<html(\s)', r'<html data-rot\1', new, count=1)
            flagged += 1
        if new != s:
            p.write_text(new, encoding='utf-8')
    print('fix_rot_gate: %d pages gained the gate, %d pages marked data-rot, %d games confirmed'
          % (gated, flagged, len(want)))


if __name__ == '__main__':
    main()
