#!/usr/bin/env python3
"""Take the "Read more" button off the game pages and stop clamping the description.

Mohamed, 16 Dec 2026: the description must not sit behind a button. The button only existed to
release a three-line clamp, so the clamp goes with it - otherwise the text stays cut with nothing
left to open it. The `.kh-open` layout rules in the same style block stay.

    python3 tools/gen/remove_kh_more.py [--check]
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BUTTON = re.compile(r'<button class="kh-more"[^>]*>[^<]*</button>')
SCRIPT = re.compile(r'<script data-fx="kh-open">[\s\S]*?</script>')
CLAMP = re.compile(r'\.article \.kh-desc\{[^}]*\}|\.article \.kh-desc\.rm-open\{[^}]*\}'
                   r'|\.kh-more\{[^}]*\}|\.kh-more\[hidden\]\{[^}]*\}')


def clean(text):
    out = BUTTON.sub('', text)
    out = SCRIPT.sub('', out)
    out = CLAMP.sub('', out)
    return out


def main():
    check = '--check' in sys.argv
    files = [f for f in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True)
             if 'kh-more' in open(f, encoding='utf-8', errors='ignore').read()]
    buttons = scripts = clamps = 0
    touched = []
    for f in files:
        text = open(f, encoding='utf-8', errors='ignore').read()
        new = clean(text)
        if new == text:
            continue
        buttons += len(BUTTON.findall(text))
        scripts += len(SCRIPT.findall(text))
        clamps += len(CLAMP.findall(text))
        touched.append(os.path.relpath(f, ROOT))
        if not check:
            open(f, 'w', encoding='utf-8').write(new)
    print('files: %d   buttons removed: %d   scripts removed: %d   clamp rules removed: %d'
          % (len(touched), buttons, scripts, clamps))
    if check and touched:
        print('FAIL: the Read more button is still on the game pages')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
