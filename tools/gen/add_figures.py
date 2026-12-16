#!/usr/bin/env python3
"""Insert real play captures into a game page's article, after chosen sections.

build_from_block.py emits text only, so a page built from a data block ships without
screenshots. This reads tools/gen/games/<slug>.figures.json and inserts one <figure>
per entry at the end of the section with that index (0 = first <h2> of the article).

    {"ar": {"1": {"tag": "level1", "alt": "...", "cap": "..."}}, "en": {...}, "fr": {...}}

Images are /assets/play/<slug>-<tag>-v1.webp, width 800 height 600 unless the entry
carries its own "w"/"h" - a portrait capture is not 800x600. Idempotent: a figure
whose src is already in the page is skipped, so a rerun never doubles a capture.
"""
import json, pathlib, re, sys
import article_block

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = {'en': 'game', 'ar': 'ar/game', 'fr': 'fr/game'}


def figure(slug, tag, alt, cap, w=800, h=600):
    return ('<figure style="max-width:%dpx"><img src="/assets/play/%s-%s-v1.webp" width="%d" height="%d" '
            'style="max-width:100%%;height:auto" loading="lazy" alt="%s"><figcaption>%s</figcaption></figure>'
            % (w, slug, tag, w, h, alt, cap))


def main():
    slug = sys.argv[1]
    spec = json.loads((ROOT / 'tools' / 'gen' / 'games' / (slug + '.figures.json')).read_text(encoding='utf-8'))
    missing = []
    for lang, entries in spec.items():
        p = ROOT / OUT[lang] / slug / 'index.html'
        s = p.read_text(encoding='utf-8')
        art = article_block.extract(s)
        if not art:
            sys.exit('%s/%s: no article block' % (slug, lang))
        # the section headings on these pages are <h2 class="sec">, not a bare <h2>, so a
        # split on '<h2>' found no section at all and every figure was silently skipped.
        parts = re.split(r'(?=<h2[\s>])', art)
        out = parts[0]
        added = 0
        for i, chunk in enumerate(parts[1:]):
            out += chunk.rstrip()
            e = entries.get(str(i))
            if e:
                src = '/assets/play/%s-%s-v1.webp' % (slug, e['tag'])
                # A figure whose capture was never produced is dropped, never replaced by
                # another screenshot and never repeated: a page with two real figures is
                # cleaner than one with three where one is a duplicate.
                if not (ROOT / 'assets' / 'play' / ('%s-%s-v1.webp' % (slug, e['tag']))).exists():
                    print('MISSING %s/%s section %s tag %s: %s does not exist - figure dropped'
                          % (slug, lang, i, e['tag'], src))
                    missing.append((lang, i, src))
                elif src in s:
                    pass
                else:
                    out += figure(slug, e['tag'], e['alt'], e['cap'],
                                    int(e.get('w', 800)), int(e.get('h', 600)))
                    added += 1
            out += '\n'
        # article_block returns the inner HTML only, so the write is a splice around that
        # exact substring: the block a regex cannot balance is never re-parsed here.
        body = art
        at = s.find(body)
        if at < 0:
            sys.exit('%s/%s: article block not found verbatim in the page' % (slug, lang))
        p.write_text(s[:at] + out + s[at + len(body):], encoding='utf-8')
        print('%s/%s: +%d figures, %d now' % (slug, lang, added, p.read_text(encoding='utf-8').count('<figure')))
    return missing


if __name__ == '__main__':
    missing = main()
    # A dropped figure is a content hole, not a style choice: the page looks finished with one
    # picture fewer, and the only trace used to be a line of output nobody read. Fail instead, so
    # the build stops where the missing capture is, and name the tag in the message.
    if missing:
        sys.exit('%d figure(s) dropped: the tag has no capture on disk - see MISSING lines above'
                 % len(missing))
