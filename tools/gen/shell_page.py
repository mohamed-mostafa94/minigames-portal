#!/usr/bin/env python3
"""Build a game page on the new shell - one path for the page shape, whatever the source.

Called by build_gm (GameMonetize and hand-specced games) so a game from any provider lands on the
same shell build_pack_pages clones. A page that already exists keeps its prose word for word; a
brand-new game gets the shell without prose, because nobody wrote any.

Slots are filled from the old page; everything else comes from the shell. After each build the
result is asserted: no trace of the donor, and every referenced asset must exist on disk.
"""

import json, re, sys, pathlib, glob, html
import article_block
from category_display import category_label
from og_cards import fix as share_tags
from urllib.parse import quote, unquote

ROOT = pathlib.Path(__file__).resolve().parents[2]
SHELL = {l: ROOT / ('' if l == 'en' else l + '/') / 'game' / '1941-frozen-front' / 'index.html'
         for l in ('en', 'ar', 'fr')}
OUT = {'en': 'game', 'ar': 'ar/game', 'fr': 'fr/game'}
ORIENT = {'en': ('Landscape', 'Portrait'), 'ar': ('أفقي', 'عمودي'), 'fr': ('Paysage', 'Portrait')}
PUB = {'html5.gamemonetize.co': 'GameMonetize', 'play.gamepix.com': 'GamePix'}


def grab(pat, text, what):
    m = re.search(pat, text, re.S)
    if not m:
        raise SystemExit('missing %s' % what)
    return m


def _block_span(source, opener):
    """Start and end offsets of the first element that starts with `opener`, nested divs counted."""
    i = source.find(opener)
    if i < 0:
        return None
    m = re.match(r'<div\b[^>]*>', source[i:], re.I)
    if not m:
        return None
    depth = 1
    body = i + m.end()
    for t in re.finditer(r'<(/?)div\b[^>]*>', source[body:], re.I):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return i, body + t.end()
    return None


def _article_span(source):
    """Start and end offsets of the first <div class="article"> element, nested divs counted."""
    i = source.find('<div class="article"')
    if i < 0:
        return None
    m = re.match(r'<div\b[^>]*>', source[i:], re.I)
    if not m:
        return None
    depth = 1
    body = i + m.end()
    for t in re.finditer(r'<(/?)div\b[^>]*>', source[body:], re.I):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return i, body + t.end()
    return None

DUPES = []


def build(slug, lang, dest_root, row=None, source=None, orient=None):
    src_path = pathlib.Path(source) if source else (ROOT / OUT[lang] / slug / 'index.html')
    old = src_path.read_text(encoding='utf-8') if src_path.exists() else None
    s = SHELL[lang].read_text(encoding='utf-8')

    # ---------- from the old page ----------
    crumbs_old = grab(r'<nav class="crumbs".*?</nav>', old, 'crumbs').group(0)
    name = grab(r'<span>([^<]*)</span>', crumbs_old, 'name').group(1).strip()
    cat = (row or {}).get('cat') or grab(r'/category/([a-z-]+)/', crumbs_old, 'cat').group(1)
    category_name = category_label(lang, cat)
    catlab = html.escape(category_name)
    brand = 'بوكس جيمز' if lang == 'ar' else 'Box Games'
    h1 = grab(r'<h1[^>]*>(.*?)</h1>', old, 'h1').group(1)
    lede = grab(r'<p class="(?:lede|b2-glede)">(.*?)</p>', old, 'lede').group(1)
    article = article_block.extract(old)
    if article is None:
        raise SystemExit('no article block')
    faq = grab(r'<div class="faq">(.*?</details>)', old, 'faq').group(1)
    title = grab(r'<title>(.*?)</title>', old, 'title').group(1)
    desc = grab(r'<meta name="description" content="([^"]*)"', old, 'description').group(1)
    can = grab(r'<link rel="canonical" href="([^"]*)"', old, 'canonical').group(1)
    poster = grab(r'<img class="poster-bg" src="([^"]+)" width="(\d+)" height="(\d+)"', old, 'poster')
    psrc, pw, ph = poster.group(1), int(poster.group(2)), int(poster.group(3))
    logo = re.search(r'<img[^>]*class="poster-logo"[^>]*src="([^"]+)"', old)
    lsrc = logo.group(1) if logo else None
    embed = grab(r'<iframe[^>]*data-src="([^"]+)"', old, 'embed').group(1)
    host = unquote(grab(r'[?&]u=([^&"]+)', embed, 'embed url').group(1))
    host = re.sub(r'^https?://', '', host).split('/')[0]
    publisher = PUB.get(host) or ('Box Games' if host == 'boxgames.online' else None)
    if not publisher:
        raise SystemExit('%s: unknown publisher host %s' % (slug, host))
    rows = re.findall(r'<div class="info-row"><b>([^<]*)</b><span>(.*?)</span></div>', old, re.S)
    facts = {k.strip(): re.sub(r'\s+', ' ', v).strip() for k, v in rows}
    ctrls = re.findall(r'<div class="ctrl"><span>([^<]*)</span><span>(.*?)</span></div>', old, re.S)
    # The poster is always 1600x1200, so its pixel size says nothing about how the game
    # actually renders: every page built from it used to come out 'Landscape'. The row
    # carries the game's own declared size, which is the ratio the frame renders at.
    if orient not in ('portrait', 'landscape'):
        rw, rh = (row or {}).get('w'), (row or {}).get('h')
        if rw and rh:
            orient = 'portrait' if rw < rh else 'landscape'
        else:
            orient = 'portrait' if pw < ph else 'landscape'
    orient = ORIENT[lang][0 if orient == 'landscape' else 1]

    # ---------- poster, logo, embed ----------
    s = s.replace('/assets/posters/1941-frozen-front-l.webp', psrc)
    s = re.sub(r'(class="poster-bg[^"]*"[^>]*?)width="\d+" height="\d+"',
               lambda m: '%swidth="%d" height="%d"' % (m.group(1), pw, ph), s)
    if lsrc:
        s = re.sub(r'(class="poster-logo"[^>]*?)src="[^"]*"', lambda m: '%ssrc="%s"' % (m.group(1), lsrc), s)
    else:
        s = re.sub(r'<img[^>]*class="poster-logo"[^>]*>', '', s)
    s = re.sub(r'data-src="[^"]*play-ext[^"]*"', lambda m: 'data-src="%s"' % embed, s)
    s = re.sub(r'--posr:\d+/\d+', '--posr:%d/%d' % (pw, ph), s, count=1)

    # ---------- facts table: labels stay as the shell writes them, values come from the old page ----------
    labels = re.findall(r'<th scope="row"[^>]*>([^<]*)</th>', s)
    if len(labels) != 5:
        raise SystemExit('%s: %d fact rows, expected 5' % (lang, len(labels)))
    vals = []
    for lab in labels:
        low = lab.strip().lower()
        if low in ('genre', 'الفئة', 'category', 'catégorie'):
            vals.append(catlab)
        elif low in ('plays on', 'fonctionne sur', 'يعمل على', 'platform', 'plateforme'):
            vals.append(next((v for k, v in facts.items()
                              if k.lower() in ('platform', 'plateforme', 'الجهاز')), None))
        elif low in ('الشاشة', 'screen', 'écran'):
            vals.append(orient)
        elif low in ('السعر', 'price', 'prix'):
            vals.append(next((v for k, v in facts.items() if k.lower() in ('price', 'prix', 'السعر')), None))
        elif low in ('الناشر', 'publisher', 'éditeur'):
            vals.append(publisher)
        else:
            vals.append(None)
    # a page that is already on the new shell has no info-rows to read: fall back to the
    # same values every pack page carries, which are the provider's own, not invented
    PLAT = {'en': 'Browser - mobile and desktop', 'ar': 'المتصفّح - هاتف وحاسب',
            'fr': 'Navigateur - téléphone et ordinateur'}
    PRICE = {'en': 'Free, no download', 'ar': 'مجاني', 'fr': 'Gratuit'}
    vals = [v if v is not None else fallback for v, fallback in
            zip(vals, (catlab, PLAT[lang], orient, PRICE[lang], publisher))]
    if None in vals:
        raise SystemExit('%s/%s: unfilled fact row %s' % (slug, lang, vals))
    tds = list(re.finditer(r'(<td style="[^"]*">)(.*?)(</td>)', s))
    if len(tds) != 5:
        raise SystemExit('%s: %d fact cells, expected 5' % (lang, len(tds)))
    for m, v in zip(reversed(tds), reversed(vals)):
        s = s[:m.start(2)] + v + s[m.end(2):]

    # ---------- controls ----------
    if ctrls:
        new = ''.join('<div class="ctrl"><span>%s</span><span>%s</span></div>' % (a, b) for a, b in ctrls)
        s = re.sub(r'(<div class="b2-ctl"><h2>[^<]*</h2>).*?(</div>\s*(?=<div class="b2-nxhead"))',
                   lambda m: m.group(1) + new + m.group(2), s, count=1, flags=re.S)

    # ---------- the shell carries the writer block twice on 22 pages: keep one ----------
    def block_end(text, start):
        depth = 0
        for m in re.finditer(r'<div\b|</div>', text[start:]):
            if m.group(0) == '</div>':
                depth -= 1
                if depth == 0:
                    return start + m.end()
            else:
                depth += 1
        raise SystemExit('unbalanced div at %d' % start)

    for cls in ('article', 'faq'):
        starts = [m.start() for m in re.finditer(r'<div class="%s">' % cls, s)]
        if len(starts) > 1:
            DUPES.append((slug, lang, cls, len(starts)))
            for st in reversed(starts[1:]):
                s = s[:st] + s[block_end(s, st):]

    # ---------- prose ----------
    s = re.sub(r'<h1[^>]*>.*?</h1>', lambda m: '<h1>%s</h1>' % h1, s, count=1, flags=re.S)
    s = re.sub(r'<p class="b2-glede">.*?</p>', lambda m: '<p class="b2-glede">%s</p>' % lede, s, count=1, flags=re.S)
    # Main, 16 Dec 2026: the article was swapped with a regex that stopped at the first
    # </div>, so every section the donor carried after that point (its own "about", "tips",
    # "who it suits" blocks) survived into the new page and tripped the donor guard. Replace
    # the whole element, counting nested divs, the way article_block.extract already reads it.
    # Main, 16 Dec 2026: div.b2-nx is the page's own list of neighbouring games - internal links
    # a crawler walks. The shell carries the donor's list, and rebuilding without the old page's
    # block dropped up to 150 links from one page. Keep the old page's block whenever it has one.
    if old:
        old_nx = _block_span(old, '<div class="b2-nx">')
        new_nx = _block_span(s, '<div class="b2-nx">')
        if old_nx and new_nx:
            old_block = old[old_nx[0]:old_nx[1]]
            if old_block.count('<a ') > s[new_nx[0]:new_nx[1]].count('<a '):
                s = s[:new_nx[0]] + old_block + s[new_nx[1]:]
    span = _article_span(s)
    if span is None:
        raise SystemExit('shell has no article block')
    s = s[:span[0]] + '<div class="article">%s</div>' % article + s[span[1]:]
    s = re.sub(r'<div class="faq">.*?</details>', lambda m: '<div class="faq">%s' % faq, s, count=1, flags=re.S)

    # ---------- identity ----------
    s = re.sub(r'<div class="b2-k">[^<]*</div>', lambda m: '<div class="b2-k">%s</div>' % catlab, s, count=1)
    s = re.sub(r'<span class="chip">[^<]*</span>', lambda m: '<span class="chip">%s</span>' % catlab, s, count=1)
    s = re.sub(r'<div class="b2-gcard([^>]*?)data-name="[^"]*"',
               lambda m: '<div class="b2-gcard%sdata-name="%s"' % (m.group(1), name.replace('"', '&quot;')), s, count=1)
    sep = '‹' if lang == 'ar' else '›'
    s = re.sub(r'<nav class="crumbs".*?</nav>',
               lambda m: '<nav class="crumbs" aria-label="breadcrumb"><a href="%s">%s</a> %s '
                         '<a href="%s">%s</a> %s <span>%s</span></nav>'
                         % (grab(r'<a href="([^"]*)">', m.group(0), 'crumb home').group(1),
                            brand,
                            sep,
                            'https://boxgames.online%s/category/%s/' % ('' if lang == 'en' else '/' + lang, cat),
                            catlab, sep, name),
               s, count=1, flags=re.S)

    # ---------- head ----------
    s = re.sub(r'<title>.*?</title>', lambda m: '<title>%s</title>' % title, s, count=1, flags=re.S)
    s = re.sub(r'<meta name="description" content="[^"]*"(?=>)',
               lambda m: '<meta name="description" content="%s"' % desc.replace('"', '&quot;'), s, count=1)
    s = re.sub(r'<link rel="canonical" href="[^"]*"', lambda m: '<link rel="canonical" href="%s"' % can, s, count=1)
    for prop in ('og:title', 'twitter:title'):
        s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(")' % re.escape(prop),
                   lambda m: m.group(1) + title.replace('"', '&quot;') + m.group(2), s)
    for prop in ('og:description', 'twitter:description', 'twitter:image:alt'):
        s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(")' % re.escape(prop),
                   lambda m: m.group(1) + (desc if 'description' in prop else name).replace('"', '&quot;') + m.group(2), s)
    s = re.sub(r'(<meta (?:property|name)="(?:og:url|twitter:url)" content=")[^"]*(")',
               lambda m: m.group(1) + can + m.group(2), s)
    abs_poster = psrc if psrc.startswith('http') else 'https://boxgames.online/' + re.sub(r'^(\.\./)+', '', psrc).lstrip('/')
    for prop in ('og:image', 'twitter:image'):
        s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(")' % re.escape(prop),
                   lambda m: m.group(1) + abs_poster + m.group(2), s)
    s = re.sub(r'(<meta property="og:image:alt" content=")[^"]*(")',
               lambda m: m.group(1) + name.replace('"', '&quot;') + m.group(2), s)

    # ---------- share links ----------
    enc_url = quote(can, safe='')
    enc_txt = quote(re.sub(r'<[^>]+>', '', h1).strip(), safe='')
    s = re.sub(r'https%3A%2F%2Fboxgames\.online%2F[a-z%0-9-]*(?:%2F[a-z0-9-]+){2,}%2F', enc_url, s)
    s = re.sub(r'(?<=[?&]text=)[^"&]*(?=["&])', enc_txt, s)

    # ---------- JSON-LD ----------
    def fix_graph(mm):
        try:
            d = json.loads(mm.group(1))
        except Exception:
            return mm.group(0)
        for n in d.get('@graph', []):
            if n.get('@type') == 'VideoGame':
                n['name'] = name
                n['genre'] = category_name
                n['url'] = can
                n['image'] = [abs_poster]
                n.pop('alternateName', None)
                if 'applicationCategory' in n:
                    n['applicationCategory'] = catlab
            if n.get('@type') == 'BreadcrumbList':
                for it in n.get('itemListElement', []):
                    if it.get('position') in (1,2):
                        prefix = '' if lang == 'en' else '/' + lang
                        label = category_name if it['position'] == 2 else brand
                        link = f'https://boxgames.online{prefix}' + (f'/category/{cat}/' if it['position'] == 2 else '/')
                        it['name'] = label
                        if isinstance(it.get('item'), dict):
                            it['item']['name'] = label
                            it['item']['@id'] = link
                        else:
                            it['item'] = link
                    if it.get('position') == 3:
                        it['name'] = name
        return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>'
    s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', fix_graph, s, count=1, flags=re.S)

    # ---------- last: donor identity ----------
    s = s.replace('1941-frozen-front', slug).replace('1941 Frozen Front', name)
    s = s.replace('1941%20Frozen%20Front', quote(name, safe=''))
    # The donor's own art carries its title in other cases: alt="1941 frozen front" and the
    # poster figure's "1941 FROZEN FRONT" logo caption. Those three forms were not replaced, so
    # every build that uses this shell stopped at the donor-string guard (arrowmiz, 16 Dec 2026).
    s = s.replace('1941 FROZEN FRONT', name).replace('1941 frozen front', name)
    # Share links and the embed URL carry the title form-encoded with plus signs.
    s = s.replace('1941+Frozen+Front', name.replace(' ', '+'))
    # The localized donor title (Arabic, French) is not the English string above: it is the
    # shell's own <h1> and <title>, and it also appears in the iframe title, the share URLs and
    # the FAQ answers. Replace those exact strings with this page's own, in plain and
    # plus-encoded form, so nothing of the donor's language survives.
    _shell_src = SHELL[lang].read_text(encoding='utf-8')
    _m = re.search(r'<h1[^>]*>(.*?)</h1>', _shell_src, re.S)
    _t = re.search(r'<title>(.*?)</title>', _shell_src, re.S)
    for _donor in [x.strip() for x in ((_m.group(1) if _m else ''), (_t.group(1) if _t else '')) if x.strip()]:
        s = s.replace(_donor, h1.strip())
        s = s.replace(quote(_donor, safe=''), quote(h1.strip(), safe=''))
        s = s.replace(_donor.replace(' ', '+'), h1.strip().replace(' ', '+'))
    # From the production agent's patch (16 Dec 2026): the share links and the embed box
    # carry the donor's name in their own encodings, which the plain replaces never reach.
    # the ar shell carries the donor's own Arabic title inside its fallback FAQ answer
    s = s.replace('\u0644\u0639\u0628\u0629 \u062d\u0631\u0628 1941 \u2014 \u0627\u0644\u062c\u0628\u0647\u0629 \u0627\u0644\u0645\u062a\u062c\u0645\u062f\u0629', name)
    # the share links carry the donor's headline in text=, written as &amp;text=, so a
    # lookbehind on [?&]text= never matched it and every rebuilt page shared '1941 Frozen
    # Front online'. The same fix build_pack_pages.py already carries.
    s = re.sub(r'([?&](?:amp;)?text=)[^"&]*', lambda m: m.group(1) + quote(name, safe=''), s)
    # the "Embed this game" box quotes a whole iframe, escaped with &quot;, and its
    # title attribute still held the donor's own name in the ar and fr shells, which the
    # plain donor replaces never touch.
    s = re.sub(r'(<textarea[^>]*>(?:(?!</textarea>).)*?title=&quot;)[^&]*(&quot;)',
               lambda m: m.group(1) + name + ' - Box Games' + m.group(2), s, flags=re.S)

    s = share_tags(s, f"{OUT[lang]}/{slug}/index.html")

    # ---------- assertions ----------
    if s.count('<main') != 1 or s.count('</main>') != 1:
        raise SystemExit('%s/%s: %d <main> / %d </main>, expected 1 each'
                         % (slug, lang, s.count('<main'), s.count('</main>')))
    if s.count('class="article"') != 1 or s.count('class="faq"') != 1:
        raise SystemExit('%s/%s: %d article / %d faq blocks, expected 1 each'
                         % (slug, lang, s.count('class="article"'), s.count('class="faq"')))
    shell_art = article_block.extract(SHELL[lang].read_text(encoding='utf-8'))
    if shell_art is None:
        raise SystemExit('shell article missing')
    shell_words = re.findall(r'\S+', re.sub(r'<[^>]+>', ' ', shell_art))
    shingles = {' '.join(shell_words[i:i + 8]) for i in range(0, max(0, len(shell_words) - 8), 4)}
    plain = ' '.join(re.findall(r'\S+', re.sub(r'<[^>]+>', ' ', s)))
    for sh in shingles:
        if sh in plain:
            raise SystemExit('%s/%s: donor prose survived: %r' % (slug, lang, sh[:60]))
    for bad in ('1941', 'Frozen', 'frozen-front', 'gamepix.com%2F1941'):
        if bad in s:
            raise SystemExit('%s/%s: donor string survived: %r' % (slug, lang, bad))
    if can not in s:
        raise SystemExit('%s/%s: canonical missing' % (slug, lang))
    for ref in re.findall(r'(?:src|href)="((?:\.\./)+assets/[^"?]+)', s):
        p = ROOT / OUT[lang] / slug / ref
        if not p.exists():
            raise SystemExit('%s/%s: missing asset %s' % (slug, lang, ref))

    dest = pathlib.Path(dest_root) / OUT[lang] / slug / 'index.html'
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(s, encoding='utf-8')
    return dest


if __name__ == '__main__':
    out = sys.argv[1]
    for slug in sys.argv[2:]:
        for lang in ('en', 'ar', 'fr'):
            print('built', build(slug, lang, out))
    if DUPES:
        print('duplicate writer blocks collapsed:', DUPES)
