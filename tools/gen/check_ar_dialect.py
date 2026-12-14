#!/usr/bin/env python3
"""Find Egyptian-colloquial words in the Arabic pages, and say which are certain.

A word list alone is noise: «فيه» and «فيها» are good فصحى in «ملعب فيه ثلاث
مجموعات», and a scan that flags them buries the three real hits under 1,600 false
ones. So this tool splits its answers in two:

  confirmed   function words and negators that are never فصحى in this site's copy
              (اللي، كانش، مش، مفيش، عشان، إزاي، بتاع، دقايق، بيحدد ...)
  needs a read  words that are فصحى in one sense and dialect in another
              (حاجة، خلاص، بكرة، زي، طيب، يعني، كمان، قوي)

Every hit is printed inside the sentence it came from, because the sentence is
the evidence: «اللي عطّلنا» is dialect, «ملعب فيه ثلاث مجموعات» is not.

    python3 tools/gen/check_ar_dialect.py                 # every Arabic game page
    python3 tools/gen/check_ar_dialect.py --slug hop-ball
    python3 tools/gen/check_ar_dialect.py --confirmed-only
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]

CONFIRMED = ['اللي', 'كانش', 'مكنش', 'ماكانش', 'مش', 'مفيش', 'ده', 'دي', 'كده',
             'عشان', 'إيه', 'لسه', 'بص', 'عايز', 'عاوز', 'إزاي', 'ازاي', 'بتاع',
             'بتاعة', 'دقايق', 'ثواني', 'بيحدد', 'بتحدد', 'بيتحدد', 'بيقول', 'بتقول',
             'بيعمل', 'بتعمل', 'بيلعب', 'بتلعب', 'بياخد', 'بتاخد', 'بيروح', 'بتروح',
             'هقول', 'هتعمل', 'هتضغط', 'هتلاقي', 'هتاخد', 'أوي', 'شوية', 'دلوقتي',
             'برضه', 'أهو', 'مالوش', 'يلا', 'أيوه', 'بقه', 'بقى', 'إمتى', 'امتى']
# «يعني» and «حاجة» were in this list and are فصحى in almost every hit («يعني أن»،
# «ولا حاجة لأي منهما»), so they moved out: a list that cries wolf is not a list.
REVIEW = ['خلاص', 'بكرة', 'زي', 'طيب', 'كمان', 'بس', 'قوي']

# Place names, product names and ordinary فصحى words that a prefix turns into a
# false hit: «مكسيكو دي إف» is a city, «دي دي» is the game DD Blocky, «ليلا» is ليلًا.
IGNORE = ['دي إف', 'دي دي', 'ليلا', 'بزي ', 'بكرة مرتدة', 'بكرة واحدة']

SPLIT = re.compile(r'(?<=[.!؟:؛])\s+|\n+')
DIACRITICS = re.compile(r'[\u064B-\u0652\u0670\u0640]')


def hits(text, words):
    """Yield (word, sentence) for each whole-word hit, diacritics ignored."""
    flat = DIACRITICS.sub('', text)
    for phrase in IGNORE:
        flat = flat.replace(phrase, ' ')
    for sentence in SPLIT.split(flat):
        s = sentence.strip()
        if not s:
            continue
        for w in words:
            # «لديّ» becomes «لدي» once the shadda is stripped, so a two-letter word
            # never takes the ل prefix: that is what turned «لدي» into a hit for «دي».
            pre = r'(?:و|ف|ب|ك|ل)?' if len(w) > 2 else r'(?:و|ف|ب|ك)?'
            if re.search(r'(?<![\u0621-\u064A])' + pre + w + r'(?![\u0621-\u064A])', s):
                yield w, s


def page_text(path):
    """Only the article and its FAQ: the nav, share bar and drawer are shared chrome.

    The chrome is checked once for the whole site by chrome_hits(), because
    «انسخ اللينك» and «اتنسخ» sit on every page and would otherwise report 500
    times for one defect.
    """
    s = path.read_text(encoding='utf-8')
    s = re.sub(r'<script.*?</script>|<style.*?</style>|<svg.*?</svg>', ' ', s, flags=re.S)
    i = s.find('<div class="article"')
    if i < 0:
        i = s.find('<main')
    j = s.find('</main>', i if i > 0 else 0)
    body = s[i:j] if i > 0 else s
    labels = ' '.join(re.findall(r'(?:aria-label|title|data-t)="([^"]+)"', body))
    return ' '.join(re.sub(r'<[^>]+>', ' ', body).split()) + '\n' + labels


HEAD_PAT = [
    r'<title>([^<]*)</title>',
    r'<meta[^>]+name="description"[^>]+content="([^"]*)"',
    r'<meta[^>]+property="og:(?:title|description)"[^>]+content="([^"]*)"',
    r'<meta[^>]+name="twitter:(?:title|description)"[^>]+content="([^"]*)"',
    r'"headline"\s*:\s*"([^"]*)"',
    r'"description"\s*:\s*"([^"]*)"',
    r'"name"\s*:\s*"([^"]*)"',
    r'alt="([^"]*)"',
]


def head_text(path):
    """Titles, meta descriptions, structured data and alt text.

    A published page's title is read by people and by Google, and it is where the
    Saladin page carried its Egyptian copy while <main> was clean. Checking only the
    article is what let that one sit there.
    """
    s = path.read_text(encoding='utf-8')
    out = []
    for pat in HEAD_PAT:
        out += re.findall(pat, s, flags=re.S)
    return '\n'.join(out)


def chrome_hits(path):
    s = path.read_text(encoding='utf-8')
    return [w for w in ('انسخ اللينك', 'اتنسخ') if w in s]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--slug', action='append')
    ap.add_argument('--confirmed-only', action='store_true')
    a = ap.parse_args()
    paths = ([ROOT / 'ar' / 'game' / s / 'index.html' for s in a.slug] if a.slug
             else sorted((ROOT / 'ar').rglob('*.html')))
    total_c = total_r = pages_c = chrome_pages = 0
    for p in paths:
        if not p.exists():
            print('MISSING %s' % p)
            continue
        if chrome_hits(p):
            chrome_pages += 1
        text = page_text(p) + '\n' + head_text(p)
        conf = list(hits(text, CONFIRMED))
        rev = [] if a.confirmed_only else list(hits(text, REVIEW))
        if not conf and not rev:
            continue
        if conf:
            pages_c += 1
        total_c += len(conf)
        total_r += len(rev)
        print('\n== %s  (%d confirmed, %d needs a read)' % (str(p.relative_to(ROOT)), len(conf), len(rev)))
        for w, s in conf:
            print('   CONFIRMED  %-8s | %s' % (w, s[:220]))
        for w, s in rev:
            print('   read       %-8s | %s' % (w, s[:220]))
    print('\n%d confirmed on %d page(s); %d more need a read' % (total_c, pages_c, total_r))
    print('shared chrome: «انسخ اللينك» / «اتنسخ» on %d page(s) - one UI string, not per-page copy'
          % chrome_pages)
    return 0


if __name__ == '__main__':
    sys.exit(main())
