#!/usr/bin/env python3
"""Build a game page from its data block - the block is the only source.

Usage: build_from_block.py <slug> [--dest DIR]

Everything the page says about the game comes from tools/gen/games/<slug>.json:
title, description, category, og:image, icon, embed, article and FAQ. The donor
page supplies the shell only (header, stage, share, footer), and the build
refuses to write a page that fails the publish checks.
"""
import json, re, sys, pathlib, html
from urllib.parse import quote, urlencode, urlsplit, parse_qs, urljoin
from category_display import category_label
from embed_url import tagged
from retire_games import records as retirement_records
from og_cards import fix as share_tags, card_for
from make_cards import build as build_card
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
DONOR = {'en': ROOT / 'game' / '1941-frozen-front' / 'index.html',
         'ar': ROOT / 'ar' / 'game' / '1941-frozen-front' / 'index.html',
         'fr': ROOT / 'fr' / 'game' / '1941-frozen-front' / 'index.html'}
OUT = {'en': 'game', 'ar': 'ar/game', 'fr': 'fr/game'}
BASE = 'https://boxgames.online/'
PLAT = {'en': 'Phone and computer', 'ar': 'هاتف وحاسوب', 'fr': 'Téléphone et ordinateur'}
ORIENT = {'en': 'Landscape', 'ar': 'أفقي', 'fr': 'Paysage'}
PRICE = {'en': 'Free, no download', 'ar': 'مجاني', 'fr': 'Gratuit'}
RACING = {'en': 'Racing', 'ar': 'سباقات', 'fr': 'Course'}
LBL = {'en': {'category': 'Category', 'players': 'Players', 'platform': 'Platform', 'controls': 'Controls'},
       'ar': {'category': 'التصنيف', 'players': 'اللاعبون', 'platform': 'المنصة', 'controls': 'التحكم'},
       'fr': {'category': 'Catégorie', 'players': 'Joueurs', 'platform': 'Plateforme', 'controls': 'Commandes'}}
CATALOGUE = None
MORE_LABEL = {"en": "More in", "ar": "المزيد في", "fr": "Dans la catégorie"}
# The embed section heading names this page's own game. The donor shell carries its own
# old heading, and in Arabic that heading still opened with the retired war title, so a
# build from it inherited "ضمّن لعبة حرب 1941 — <name>" and the donor-trace scan refused it.
EMBED_SEC = {"en": "Embed %s on your site", "ar": "ضمّن %s في موقعك",
             "fr": "Intégrez %s sur votre site"}


def _players_label(b):
    """How many people can play, from the block - never the frame size.

    This used to read player_size and print it in the PLAYERS cell, so every page built from a
    block whose box was not square said "PLAYERS 1280-720" (found on the live GamePix pages,
    16 Dec 2026). A player count is a fact about the game; the box is a fact about the frame.
    """
    p = b.get('players')
    if isinstance(p, str) and p.strip():
        return p.strip()
    if isinstance(p, (list, tuple)) and len(p) == 2:
        return '%d\u2013%d' % (p[0], p[1])
    if isinstance(p, (list, tuple)) and len(p) == 1:
        return str(p[0])
    return '1'


def _display_name(slug, lang):
    global CATALOGUE
    if CATALOGUE is None:
        CATALOGUE = json.loads((ROOT / 'tools' / 'gen' / 'catalogue.json').read_text(encoding='utf-8'))['games']
    for g in CATALOGUE:
        if g['slug'] == slug:
            return g['name'][lang]
    return slug.replace('-', ' ').title()


def racing_label(lang):
    """Read the site's own label for the racing category in this language."""
    hits = re.findall(r'/category/racing/">([^<]*)</a>',
                      (ROOT / OUT[lang] / 'mudslide-mayhem' / 'index.html').read_text(encoding='utf-8')
                      if (ROOT / OUT[lang] / 'mudslide-mayhem' / 'index.html').exists() else '', re.S)
    if hits:
        return hits[0]
    for p in sorted((ROOT / OUT[lang]).glob('*/index.html')):
        s = p.read_text(encoding='utf-8')
        m = re.search(r'/category/racing/">([^<]*)</a>', s)
        if m:
            return m.group(1)
    return RACING[lang]



# The page opens like a book: three lines of the opening section, one control that opens it all.
# The text stays in the HTML and is only hidden with CSS, so the word gate reads every word.
KH_DESC_STYLE = """<style data-fx="kh-open">
.kh-open{max-width:70ch;margin:0 auto;padding:.4rem 1rem .2rem}
.kh-open h1{margin:.2rem 0 .45rem;font-size:1.55rem;line-height:1.25}
.article .kh-desc{display:-webkit-box!important;-webkit-line-clamp:3!important;-webkit-box-orient:vertical!important;overflow:hidden!important;margin:.35rem 0}
.article .kh-desc.rm-open{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}
.kh-more{margin:.35rem 0 0;background:none;border:0;padding:0;font:inherit;font-weight:700;color:#1a5fd0;cursor:pointer;text-decoration:underline}
.kh-more[hidden]{display:none}
@media (min-width:900px){.kh-open{padding:0 0 .2rem}}
</style>"""

KH_DESC_JS = """<script data-fx="kh-open">
(function(){var ps=document.querySelectorAll('.kh-desc'),b=document.querySelector('.kh-more');
if(!ps.length||!b)return;
function anyClamped(){for(var i=0;i<ps.length;i++){if(ps[i].scrollHeight-ps[i].clientHeight>2)return true}return false}
function sync(){if(ps[0].classList.contains('rm-open')){b.hidden=false;return}b.hidden=!anyClamped()}
b.addEventListener('click',function(){var open=!ps[0].classList.contains('rm-open');
for(var i=0;i<ps.length;i++){ps[i].classList.toggle('rm-open',open)}
b.textContent=open?%s:%s;b.setAttribute('aria-expanded',open?'true':'false');b.hidden=false});
if(document.readyState!=='loading'){sync()}else{document.addEventListener('DOMContentLoaded',sync)}
window.addEventListener('load',sync);setTimeout(sync,150);})();
</script>"""


TITLE_SUFFIXES = (" | Box Games", " | BoxGames", " | بوكس جيمز",
                  "| Box Games", "| BoxGames", "| بوكس جيمز")


def clean_title(t, lang):
    """The one separator rule (Main, 15 Dec 2026): no brand suffix, no dash, a comma instead."""
    out = (t or "").strip()
    for suf in TITLE_SUFFIXES:
        if out.endswith(suf):
            out = out[: -len(suf)].rstrip()
    sep = "، " if lang == "ar" else ", "
    out = re.sub(r"\s*[—–]\s*", sep, out)
    out = re.sub(r"\s*,\s*,\s*", sep, out)
    return re.sub(r"\s{2,}", " ", out).strip(" ،,")


def held(slug):
    """A slug a person held back, or a subject the owner excludes, stays out of the index."""
    import exclusions
    return exclusions.blocked(slug)[0]


FIGURE = {}


def article_html(secs):
    out = []
    for s in secs:
        out.append('<h2>%s</h2>' % s['h2'])
        out.extend('<p>%s</p>' % p for p in s['p'])
    return '\n'.join(out)


def dedupe_faq(pairs):
    """One question, one answer. A block can carry the same question twice - a base question the
    template also adds, or two writer passes - and two identical questions under each other read as
    a mistake to the visitor and as duplicate content to a search engine. Compared on the question,
    not on the answer: the same question asked twice with different answers is still one question,
    and the first one wins."""
    seen, out = set(), []
    for q, a in pairs:
        key = ' '.join(plain(q).lower().split()).rstrip('?!. ')
        if not key or key in seen:
            continue
        seen.add(key)
        out.append((q, a))
    return out


def faq_html(pairs):
    return '\n'.join('<details><summary>%s</summary><p>%s</p></details>' % (q, a)
                      for q, a in dedupe_faq(pairs))


def plain(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


def identity_errors(page, block, lang):
    """Validate the rendered markup, rather than the values used to generate it."""
    from html.parser import HTMLParser

    class Identity(HTMLParser):
        def __init__(self):
            super().__init__()
            self.frames, self.cards, self.panels = [], [], []
            self.depth = 0

        def handle_starttag(self, tag, pairs):
            attrs = dict(pairs)
            if tag == 'iframe' and attrs.get('id') == 'gameFrame':
                self.frames.append(attrs.get('data-src') or '')
            if tag == 'div':
                classes = (attrs.get('class') or '').split()
                if 'b2-gcard' in classes:
                    self.cards.append(attrs.get('data-name'))
                if self.depth:
                    self.depth += 1
                elif 'b2-ctl' in classes:
                    self.panels.append([])
                    self.depth = 1

        def handle_endtag(self, tag):
            if tag == 'div' and self.depth:
                self.depth -= 1

        def handle_data(self, text):
            if self.depth and text.strip():
                self.panels[-1].append(text.strip())

    page_data = Identity()
    page_data.feed(page)
    frame = urlsplit(page_data.frames[0]) if len(page_data.frames) == 1 else urlsplit('')
    params = parse_qs(frame.query)
    errs = []
    if frame.path.split('/')[-2:] != ['play-ext', ''] or params.get('u') != [tagged(block['embed'])]:
        errs.append('gameFrame embed disagrees with the block')
    if params.get('t') != [block['name']]:
        errs.append('gameFrame title disagrees with the block')
    if page_data.cards != [block['slug']]:
        errs.append('stage card data-name disagrees with the block')
    _ic = ('🖱', '👆')
    expected = [[LBL[lang]['controls']] + [x for i, c in enumerate(block['controls'][lang])
                                           for x in (_ic[i] if i < 2 else '•', c)]]
    if page_data.panels != expected:
        errs.append('controls panel text disagrees with the block')
    return errs


def category_errors(page, block, lang):
    cat = block['category'].strip().lower()
    expected = ('/' if lang == 'en' else '/' + lang + '/') + 'category/' + cat + '/'
    canon = BASE + ('' if lang == 'en' else lang + '/') + 'game/' + block['slug'] + '/'
    label = category_label(lang, cat)
    errors = []
    def links_ok(url):
        u = urlsplit(urljoin(canon, html.unescape(url)))
        return u.netloc == urlsplit(BASE).netloc and u.path == expected

    for kind, region in [('visible breadcrumb', r'<nav class="crumbs"[^>]*>(.*?)</nav>'),
                         ('More in', r'<div class="b2-nxhead">(.*?)</div>')]:
        section = re.search(region, page, re.S)
        links = re.findall(r'href="([^"]*category/[^"]*)"', section.group(1)) if section else []
        if len(links) != 1 or not links_ok(links[0]):
            errors.append(f'{kind} category href must target {expected}, got {links}')
    scripts = re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)
    try:
        nodes = [item for raw in scripts for data in [json.loads(raw)]
                 for item in (data if isinstance(data, list) else (data.get('@graph') or [data]))]
    except (AttributeError, ValueError):
        return errors + ['invalid JSON-LD']
    crumbs = [el for item in nodes if item.get('@type') == 'BreadcrumbList'
              for el in item.get('itemListElement', []) if el.get('position') == 2]
    if len(crumbs) != 1 or not links_ok(crumbs[0].get('item', '')) or crumbs[0].get('name') != label:
        errors.append(f'JSON-LD breadcrumb must target {expected} and name {label}')
    games = [item for item in nodes if item.get('@type') == 'VideoGame']
    if len(games) != 1 or games[0].get('genre') != label:
        errors.append(f'JSON-LD VideoGame genre must be {label}')
    faq = [item.get('mainEntity') for item in nodes if item.get('@type') == 'FAQPage']
    if faq != [faq_schema(block['faq'][lang])]:
        errors.append('JSON-LD FAQ disagrees with the block')
    frames = re.findall(r'<iframe id="gameFrame" data-src="([^"]*)"', page)
    p = parse_qs(urlsplit(html.unescape(frames[0])).query) if len(frames) == 1 else {}
    width, height = block.get('player_size', [800, 600])
    if p.get('w') != [str(width)] or p.get('h') != [str(height)]:
        errors.append(f'gameFrame dimensions must equal {width}x{height} from the block')
    return errors


def faq_schema(pairs):
    return [{'@type': 'Question', 'name': plain(q),
             'acceptedAnswer': {'@type': 'Answer', 'text': plain(a)}} for q, a in pairs]



def short_controls(block, lang):
    """A cell the fact strip can hold: about ten words, never a paragraph."""
    explicit = (block.get("controls_short") or {}).get(lang)
    if explicit:
        return explicit
    rows = block["controls"][lang]
    text = rows[0] if isinstance(rows, list) and rows else (rows if isinstance(rows, str) else "")
    for sep in (":", ";", "·", ".", ","):
        if sep in text:
            head = text.split(sep)[0].strip()
            if len(head.split()) >= 4:
                text = head
                break
    words = text.split()
    return " ".join(words[:10]) + ("…" if len(words) > 10 else "")


def build(slug, lang, dest_root):
    if slug in retirement_records():
        raise SystemExit(f"RETIRED: will not build {slug}")
    b = json.loads((ROOT / 'tools' / 'gen' / 'games' / (slug + '.json')).read_text(encoding='utf-8'))
    s = DONOR[lang].read_text(encoding='utf-8')
    meta = b['meta'][lang]
    name = b['name']
    controls = tuple(html.escape(x) for x in b['controls'][lang])
    cat_slug = (b.get('category') or 'Racing').strip().lower()
    cat = category_label(lang, cat_slug)
    cat_html = html.escape(cat)
    brand = 'بوكس جيمز' if lang == 'ar' else 'Box Games'
    sep = ' ‹ ' if lang == 'ar' else ' › '
    prefix = '' if lang == 'en' else lang + '/'
    canon = '%s%sgame/%s/' % (BASE, prefix, slug)
    cat_url = '%s%scategory/%s/' % (BASE, prefix, cat_slug)
    player_w, player_h = b.get('player_size', [800, 600])
    if not all(type(i) is int and i > 0 for i in (player_w, player_h)):
        raise SystemExit(f'REFUSED {slug}/{lang}: invalid player_size')

    # ---- identity: every slot from the block
    _title = clean_title(meta['title'], lang)
    s = re.sub(r'<title>.*?</title>', lambda m: '<title>%s</title>' % html.escape(_title), s, count=1, flags=re.S)
    s = re.sub(r'(<meta name="description" content=")[^"]*(")', lambda m: m.group(1) + html.escape(meta['description']) + m.group(2), s, count=1)
    s = re.sub(r'(<link rel="canonical" href=")[^"]*(")', lambda m: m.group(1) + canon + m.group(2), s, count=1)
    meta = dict(meta, title=_title)
    for prop in ('og:title', 'twitter:title'):
        s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(")' % prop,
                   lambda m: m.group(1) + html.escape(meta['title']) + m.group(2), s, count=1)
    for prop in ('og:description', 'twitter:description'):
        s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(")' % prop,
                   lambda m: m.group(1) + html.escape(meta['description']) + m.group(2), s, count=1)
    # 14 Dec 2026 (Main 12:37): the key must be explicit. `None` is a data error that stops the
    # build; a missing key is computed from the content gate, never assumed to be "index" - the
    # old default True is how a page nobody had measured became indexable.
    if 'indexable' in b and b['indexable'] is None:
        raise SystemExit('STOP: block %s has indexable=null - write true or false'
                         % (b.get('slug') or '?'))
    if 'indexable' in b:
        _idx = bool(b['indexable'])
    else:
        from block_from_page import _earned_index
        _idx = _earned_index(b.get('slug') or '')
    s = re.sub(r'<meta name="robots"[^>]*>',
               '<meta name="robots" content="%s,follow,max-image-preview:large,max-snippet:-1">'
               % ('index' if _idx else 'noindex'), s, count=1)

    # ---- breadcrumb: shared name, direction and category with JSON-LD
    trail = sep.join((f'<a href="{BASE}{prefix}">{brand}</a>',
                      f'<a href="{cat_url}">{cat_html}</a>', f'<span>{html.escape(name)}</span>'))
    s = re.sub(r'(?s)<nav class="crumbs".*?</nav>',
               lambda _: f'<nav class="crumbs" aria-label="breadcrumb">{trail}</nav>', s, count=1)

    # ---- stage: h1, lede, embed, poster, logo
    s = re.sub(r'<h1[^>]*>.*?</h1>', lambda m: '<h1>%s</h1>' % html.escape(name), s, count=1, flags=re.S)
    # ---- the embed section names this page's game, not the donor's own heading.
    # The donor shell carries an old long heading (in Arabic it still opened with the retired war
    # title, "لعبة حرب 1941 — ..."), and that same string is repeated in the code box's aria-label
    # and twice inside the copy-paste snippet. The donor's own name is therefore replaced across
    # the whole section and the heading is rebuilt from this page's name.
    _em = s.find('id="embed-block"')
    if _em != -1:
        _em_end = s.find('</section>', _em)
        _em_end = _em_end if _em_end != -1 else len(s)
        _em_sec = s[_em:_em_end]
        _em_pre, _em_suf = EMBED_SEC[lang].split('%s')
        _em_donor = re.search(r'id="embed-block".*?<h2 class="sec">(.*?)</h2>',
                              DONOR[lang].read_text(encoding='utf-8'), re.S)
        if _em_donor:
            _em_dname = html.unescape(re.sub(r'<[^>]+>', '', _em_donor.group(1))).strip()
            if _em_dname.startswith(_em_pre) and _em_dname.endswith(_em_suf):
                _em_dname = _em_dname[len(_em_pre):len(_em_dname) - len(_em_suf)].strip()
            if _em_dname and _em_dname != name:
                _em_sec = _em_sec.replace(html.escape(_em_dname), html.escape(name))
                _em_sec = _em_sec.replace(_em_dname, name)
        _em_head = html.escape(EMBED_SEC[lang] % name, quote=True)
        _em_sec = re.sub(r'(<h2 class="sec">)[^<]*(</h2>)',
                         lambda m: m.group(1) + _em_head + m.group(2), _em_sec, count=1)
        _em_sec = re.sub(r'(<textarea id="embed-code"[^>]*aria-label=")[^"]*(")',
                         lambda m: m.group(1) + _em_head + m.group(2), _em_sec, count=1)
        s = s[:_em] + _em_sec + s[_em_end:]
    s = re.sub(r'<p class="b2-glede">.*?</p>', lambda m: '<p class="b2-glede">%s</p>' % html.escape(b['lede'][lang]), s, count=1, flags=re.S)
    # The copy-paste code must show the frame the page really plays. The donor shell hard-codes
    # 480x320, so anyone who pasted our snippet put a 16:9 game into a squashed 3:2 box on their own
    # site (Main, 16 Dec 2026: "width=480 height=320 on a 16:9 game = a distorted frame on the
    # copier's site"). Size it from the block and make it responsive at the same ratio.
    def _snippet(m):
        t = m.group(2)
        t = re.sub(r'(width=&quot;)\d+(&quot;)',
                   lambda x: x.group(1) + str(player_w) + x.group(2), t, count=1)
        t = re.sub(r'(height=&quot;)\d+(&quot;)',
                   lambda x: x.group(1) + str(player_h) + x.group(2), t, count=1)
        t = re.sub(r'(style=&quot;)[^&]*(&quot;)',
                   lambda x: x.group(1) + ('width:100%%;max-width:%dpx;aspect-ratio:%d/%d;border:0;'
                                           'border-radius:14px' % (player_w, player_w, player_h))
                   + x.group(2), t, count=1)
        return m.group(1) + t + m.group(3)
    s = re.sub(r'(<textarea[^>]*>)(.*?)(</textarea>)', _snippet, s, flags=re.S)
    # The player comes first and the heading sits under it (Mohamed, 15 Dec 2026: "the content
    # is under the player, not above it"). The opening block that was tried here is gone.
    depth = '../../' if lang == 'en' else '../../../'
    embed = depth + 'play-ext/?' + urlencode({'u': tagged(b['embed']), 't': name, 'w': player_w, 'h': player_h, 'l': lang, 'nr': 1})
    s = re.sub(r'(<iframe id="gameFrame" data-src=")[^"]*(")', lambda m: m.group(1) + embed + m.group(2), s, count=1)
    s = re.sub(r'(<iframe[^>]*title=")[^"]*(")', lambda m: m.group(1) + html.escape(name) + m.group(2), s, count=1)
    # A game's own fullscreen button needs the permissions policy, not only the legacy attribute:
    # without allow="fullscreen" the nested frame cannot go fullscreen (Main, 15 Dec 2026).
    s = re.sub(r'(<iframe id="gameFrame"[^>]*?)>',
               lambda m: m.group(1) + ' allow="fullscreen; autoplay; gamepad; clipboard-write" allowfullscreen>'
               if 'allow=' not in m.group(1) else m.group(1) + '>', s, count=1)
    from PIL import Image as _Im
    # A page may carry no picture at all: Mohamed's rule keeps art with a female character off the
    # site, and the page then ships without og:image, without a JSON-LD image and without the shot
    # (Main, 15 Dec 2026, candy-bounce first). Every use of og_image below is guarded on that.
    _og = b.get('og_image') or ''
    _shot = ROOT / _og.replace(BASE, '') if _og else None
    _w, _h = _Im.open(_shot).size if (_shot is not None and _shot.exists()) else (1600, 1200)
    def poster_image(m):
        return ('<img class="%s" src="%s" width="%d" height="%d" alt="" aria-hidden="true" decoding="async">'
                % (m.group(1), _og.replace(BASE, depth), _w, _h))

    # CSS supplies the blur; reuse the verified art for both layers instead of emitting a missing donor path.
    # With no picture the poster layers are dropped rather than left pointing at a file that is gone.
    if _og:
        s = re.sub(r'<img class="(poster-bg(?: poster-bg-blur)?)"[^>]*>', poster_image, s)
    else:
        s = re.sub(r'\n?[ \t]*<img class="poster-bg(?: poster-bg-blur)?"[^>]*>', '', s)
    if _og:
        s = re.sub(r'(<img[^>]*class="poster-logo"[^>]*src=")[^"]*(")', lambda m: m.group(1) + b['icon']['240'].lstrip('/').replace('assets', depth + 'assets', 1) + m.group(2), s, count=1)
    else:
        # The stage icon is art too: on a page that ships no picture it goes with the rest.
        s = re.sub(r'\n?[ \t]*<img[^>]*class="poster-logo"[^>]*>', '', s)

    # ---- the article carries the game's own picture as a figure: an alt a screen reader can read
    # and a caption a person can read. The poster behind the play button stays as it is.
    _alt_tail = (b.get('lede') or {}).get(lang) or ''
    _alt_tail = re.split(r'(?<=[.!؟])\s', _alt_tail.strip())[0][:120].strip()
    _shot_rel = _og.replace(BASE, depth) if _og else ''
    if (b.get('figure') or {}).get('path'):
        _shot_rel = depth + b['figure']['path'].lstrip('/')
    _capmap = {'en': '%s, cover image from the publisher', 'ar': '%s، صورة الغلاف من الناشر',
               'fr': '%s, image de couverture de l\'éditeur'}
    _cap = (b.get('figure_caption') or {}).get(lang) or (_capmap[lang] % name)
    # FIGURE is module state that survives page to page, so a page with no picture must clear it
    # explicitly or it inherits the previous page's figure.
    if _og:
        FIGURE[lang] = ('<figure class="kh-shot"><img src="%s" width="%d" height="%d" alt="%s" loading="lazy" decoding="async">'
                        '<figcaption>%s</figcaption></figure>'
                        % (_shot_rel, _w, _h, html.escape((name + ': ' + _alt_tail).strip(' :')), html.escape(_cap)))
    else:
        FIGURE[lang] = ''

    # ---- the search description: the owner's ceiling is 160 characters, and a page that carries
    # a longer one is not built. The words are the desks' own; this only refuses to ship them long.
    _desc = ((b.get('meta') or {}).get(lang) or {}).get('description') or ''
    if len(_desc) > 160:
        raise SystemExit('%s [%s]: meta description is %d characters, the ceiling is 160 - '
                         'the desk has to shorten it' % (slug, lang, len(_desc)))

    # ---- the article and the FAQ
    # The page opens like a book (Main, 15 Dec 2026): the heading and the article's first
    # section sit above the player, the rest of the article stays below it. The opening
    # section is moved, not copied - the same words are on the page once.
    # The article opens with its first section clamped to three lines and a Read more control
    # (Main, 15 Dec 2026). The text stays in the HTML; only the CSS hides it.
    _secs = b['article'][lang]
    _more = {'en': 'Read more', 'ar': 'اقرأ المزيد', 'fr': 'Lire la suite'}[lang]
    _less = {'en': 'Read less', 'ar': 'اقرأ أقل', 'fr': 'Réduire'}[lang]
    if _secs:
        _first = ['<h2>%s</h2>' % _secs[0]['h2']] + ['<p class="kh-desc">%s</p>' % _p for _p in _secs[0]['p']]
        _first.append('<button class="kh-more" type="button" aria-expanded="false" hidden>%s</button>' % _more)
        art = FIGURE.get(lang, '') + '\n'.join(_first) + '\n' + article_html(_secs[1:])
    else:
        art = FIGURE.get(lang, '')
    s = re.sub(r'(?s)(<div class="article">).*?(</div>\s*(?=<div class="faq"))',
               lambda m: m.group(1) + art + '</div>\n', s, count=1)
    s = s.replace('</head>', KH_DESC_STYLE + '\n</head>', 1)
    s = s.replace('</body>', KH_DESC_JS % ('"%s"' % _less, '"%s"' % _more) + '\n</body>', 1)
    # The visible FAQ is the one a visitor reads, and the donor's own questions were
    # surviving here whenever the trailing anchor did not match (it can be a comment
    # or </main> instead of the next block). Every anchor a built page can show is
    # listed, and a page that still carries the donor's questions is refused below.
    s = re.sub(r'(?s)(<div class="faq">).*?(</div>\s*(?=<div class="b2-nxhead"|<nav class="bnav"|<footer|</main>|<!-- writer:start -->|<div class="dw-scrim"))',
               lambda m: m.group(1) + faq_html(b['faq'][lang]) + '</div>\n', s, count=1)

    # The visible FAQ must be this block's, not the donor's.
    _fi = s.find('<div class="faq">')
    _fj = s.find('</div>', s.find('</details>', _fi)) if _fi >= 0 else -1
    _visible = s[_fi:_fj] if _fi >= 0 and _fj > _fi else ''
    for _donor in ('Which side should I start with', 'What is 1941 Frozen Front'):
        if _donor in _visible:
            raise SystemExit('%s/%s: donor FAQ survived in the visible FAQ' % (slug, lang))

    # ---- the five fact cells: category, platform, orientation, price, publisher
    plat = b.get('platform') or ''
    _platmap = {'en': {'computer': 'Desktop', 'Computer': 'Desktop', 'Phone and computer': 'Desktop and mobile'},
                'ar': {'computer': 'سطح المكتب', 'Computer': 'سطح المكتب', 'Phone and computer': 'سطح المكتب والهاتف'},
                'fr': {'computer': 'Ordinateur de bureau', 'Computer': 'Ordinateur de bureau', 'Phone and computer': 'Ordinateur et téléphone'}}
    plat_cell = _platmap[lang].get(plat, plat) if plat else PLAT[lang]
    cells = [cat, plat_cell, ORIENT[lang], PRICE[lang], b.get('developer') or b['publisher']]
    tds = list(re.finditer(r'(<td style="[^"]*">)(.*?)(</td>)', s))
    if len(tds) != 5:
        raise SystemExit('%s/%s: %d fact cells, expected 5' % (slug, lang, len(tds)))
    for m, v in zip(reversed(tds), reversed(cells)):
        s = s[:m.start(2)] + v + s[m.end(2):]


    # ---- the fact strip (category, players, platform, controls)
    # The strip cell holds a label, not a paragraph: on a phone a long value turns the
    # column into one word per line. The full lines live in the controls panel below.
    _short = short_controls(b, lang)
    _wide = ' style="grid-column:1/-1"' if len(_short.split()) > 10 else ''
    strip = ('<div class="b2-fx" style="grid-template-columns:repeat(4,minmax(0,1fr))">'
             '<div><b>%s</b><span>%s</span></div>'
             '<div><b>%s</b><span>%s</span></div>'
             '<div><b>%s</b><span>%s</span></div>'
             '<div%s><b>%s</b><span>%s</span></div></div>'
             % (LBL[lang]['category'], cat, LBL[lang]['players'], _players_label(b), LBL[lang]['platform'], plat_cell,
                _wide, LBL[lang]['controls'], _short))
    s = re.sub(r'(?s)<div class="b2-fx"[^>]*>.*?</div></div>', lambda m: strip, s, count=1)

    # ---- the controls panel
    # Every line the block writes is rendered. The old shape took controls[0] and
    # controls[1] and silently dropped the rest, which cost a live page its
    # "open the game in landscape" line with nothing in the HTML to notice.
    _icon = ('&#128433;', '&#128070;')
    ctl = ('<div class="b2-ctl"><h2>%s</h2>%s</div>'
           % (LBL[lang]['controls'],
              ''.join('<div class="ctrl"><span>%s</span><span>%s</span></div>'
                      % (_icon[i] if i < 2 else '&#8226;', c) for i, c in enumerate(controls))))
    s = re.sub(r'(?s)<div class="b2-ctl">.*?</div></div>', lambda m: ctl, s, count=1)

    # ---- related cards from this page's own category, or no related block at all
    cat_slugs = [g['slug'] for g in json.loads((ROOT / 'tools' / 'gen' / 'catalogue.json').read_text(encoding='utf-8'))['games']
                 if g.get('cat') == cat_slug and g['slug'] != slug][:5]
    if cat_slugs:
        cards = ''.join('<a href="%sgame/%s/"><img loading="lazy" src="%sassets/icons/v2/%s-120.webp" alt="" '
                        'width="38" height="38" decoding="async"><span><b>%s</b><i>%s</i></span></a>'
                        % ('/' if lang == 'en' else '/' + lang + '/', sl, depth, sl, _display_name(sl, lang), cat)
                        for sl in cat_slugs)
        s = re.sub(r'(?s)<div class="b2-nx">.*?</div>', lambda m: '<div class="b2-nx">' + cards + '</div>', s, count=1)
    else:
        s = re.sub(r'(?s)<div class="b2-nxhead">.*?</div>\s*<div class="b2-nx">.*?</div>', '', s, count=1)

    # ---- related block: same category only
    s = re.sub(r'(?s)(<div class="b2-nxhead">)(.*?)(</div>)',
               lambda m: m.group(1) + '<h2>%s <a href="%s">%s</a></h2>' % (MORE_LABEL[lang], cat_url, cat) + m.group(3), s, count=1)

    # ---- structured data
    m = re.search(r'(?s)<script type="application/ld\+json">(.*?)</script>', s)
    data = json.loads(m.group(1))
    items = data if isinstance(data, list) else (data.get('@graph') or [data])
    for it in items:
        if it.get('@type') == 'VideoGame':
            it['name'] = name
            it['description'] = meta['description']
            it['url'] = canon
            if b.get('og_image'):
                it['image'] = [b['og_image']]
            else:
                it.pop('image', None)
            it['alternateName'] = [name.lower()]
            it['genre'] = cat
        if it.get('@type') == 'BreadcrumbList':
            for el in it.get('itemListElement', []):
                if el.get('position') == 1:
                    el['name'] = brand
                    el['item'] = BASE + prefix
                if el.get('position') == 2:
                    el['name'] = cat
                    el['item'] = cat_url
                if el.get('position') == 3:
                    el['name'] = name
        if it.get('@type') == 'FAQPage':
            it['mainEntity'] = faq_schema(b['faq'][lang])
    s = s[:m.start(1)] + json.dumps(data, ensure_ascii=False) + s[m.end(1):]

    # ---- share links say this game's name, in every language
    def fix_share(m):
        u = m.group(0)
        if 'text=' in u:
            u = re.sub(r'text=[^&"]*', 'text=' + quote(name + ' \u2014 Box Games', safe=''), u)
        return u

    s = re.sub(r'href="https://(?:wa\.me|www\.facebook\.com|twitter\.com|t\.me)/[^"]*"', fix_share, s)

    # ---- the shell carries a second article+faq pair: keep the one we filled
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
        for st in reversed(starts[1:]):
            s = s[:st] + s[block_end(s, st):]

    # ---- every remaining donor reference becomes this game's own
    s = s.replace('1941-frozen-front', slug)
    s = s.replace('1941%20Frozen%20Front', quote(name, safe=''))
    s = s.replace('1941 Frozen Front', name)
    s = s.replace('1941 FROZEN FRONT', name.upper())
    # The donor also carries a localized display name that its breadcrumb never shows: the Arabic
    # copy-paste snippet title read "لعبة حرب 1941 — الجبهة المتجمدة - Box Games" while the crumb
    # said "1941 Frozen Front", so the replacement above missed it and the donor-trace scan refused
    # every Arabic page built from this shell (found 16 Dec 2026 building the GamePix batch).
    _sn = re.search(r'title=&quot;(.*?) - Box Games&quot;',
                    DONOR[lang].read_text(encoding='utf-8'))
    if _sn:
        _sname = _sn.group(1).strip()
        if _sname and _sname != name:
            s = s.replace(_sname, name)
    # the donor's own name in this language (the Arabic/French share text carries it)
    dm = re.search(r'<span>([^<]*)</span>\s*</nav>', DONOR[lang].read_text(encoding='utf-8'))
    if dm:
        dname = dm.group(1).strip()
        if dname:
            s = s.replace(dname, name)
            s = s.replace(quote(dname, safe=''), quote(name, safe=''))
    s = re.sub(r'(<span class="chip">)[^<]*(</span>)', lambda m: m.group(1) + cat + m.group(2), s, count=1)
    s = re.sub(r'(<div class="b2-k">)[^<]*(</div>)', lambda m: m.group(1) + cat + m.group(2), s, count=1)

    # the stage card must name this page's own game, not the donor's
    s = re.sub(r'(<div class="b2-gcard[^"]*"[^>]*data-name=")[^"]*(")',
               lambda m: m.group(1) + slug + m.group(2), s, count=1)
    host = re.sub(r'^https?://', '', b['embed']).split('/')[0]
    s = s.replace('https://play.gamepix.com', 'https://' + host)
    s = s.replace('play.gamepix.com', host)

    # The controls panel is rebuilt from the block above, so every line in it must be a line the
    # block wrote. This used to test the whole page for the donor's own two words, "Pass & Play"
    # and "Campaigns", which are ordinary prose in a game that really has a story mode: it refused
    # epic-battle-simulator-2 for its own <h2>Campaigns and free battles</h2> and
    # your-billiards-eight-ball for "Pass & Play hands the device between two players". What it is
    # meant to catch is a panel that did not get rebuilt, so it compares the panel's own lines with
    # the block's list, and names the line it could not account for.
    _written = list(controls)  # already escaped when the panel was written
    for _ctl in re.findall(r'<div class="ctrl">(.*?)</div>', s, re.S):
        _spans = re.findall(r'<span>(.*?)</span>', _ctl, re.S)
        _txt = (_spans[-1] if _spans else re.sub(r'<[^>]+>', '', _ctl)).strip()
        if _txt not in _written:
            _i = s.index(_ctl)
            _line = s.count('\n', 0, _i) + 1
            raise SystemExit(
                '%s/%s: a controls line is not from the block - %r at line %d: %s'
                % (slug, lang, _txt[:120], _line, s.splitlines()[_line - 1].strip()[:180]))

    # ---- no trace of the donor
    scan = re.sub(r'(?s)<!--.*?-->|/\*.*?\*/', ' ', s)
    # this page's own embed host and publisher are not donor traces: when the game
    # is a GamePix game the host swap above is a no-op and the scan would trip on
    # the template's preconnect and on the publisher row it just wrote.
    scan = scan.replace(host, ' ').replace(b.get('publisher', '') or '', ' ')
    for bad in ('1941', 'Frozen', 'frozen-front', 'gamepix.com', 'GamePix'):
        if bad in scan:
            i = scan.find(bad)
            raise SystemExit('%s/%s: donor string survived: %r at ...%s...'
                             % (slug, lang, bad, scan[max(0, i - 70):i + 50].replace('\n', ' ')))

    # Share art is a 1200x630 card, separate from the gameplay poster. A page with no picture in
    # its block gets no share card either: the card is cut from the same art, so shipping one would
    # put the excluded picture back into the page's share preview.
    rel_page = f'{OUT[lang]}/{slug}/index.html'
    if _og:
        card_path = ROOT / card_for(rel_page)
        if card_path.name == 'default.jpg' or not card_path.is_file():
            build_card(slug, ROOT / 'assets/og')
            card_path = ROOT / card_for(rel_page)
        with Image.open(card_path) as card:
            if card.size != (1200, 630):
                raise SystemExit(f'REFUSED {slug}/{lang}: share card dimensions {card.size}')
        s = share_tags(s, rel_page)
    else:
        s = re.sub(r'\n?[ \t]*<meta property="(?:og|twitter):image(?::width|:height|:alt)?"[^>]*>', '', s)
        s = re.sub(r'\n?[ \t]*<meta name="twitter:image(?::[a-z]+)?"[^>]*>', '', s)

    # ---- publish checks: refuse rather than emit a bad page
    errs = identity_errors(s, b, lang) + category_errors(s, b, lang)
    mm = re.search(r'(?s)<main\b.*?</main>', s)
    if not mm:
        errs.append('no balanced <main>')
    else:
        inner = mm.group(0)
        nh2 = len(re.findall(r'(?i)<h2\b', inner))
        words = len(plain(inner).split())
        if nh2 < 6:
            errs.append('%d <h2> in <main>, need 6' % nh2)
        if words < 600:
            errs.append('%d words in <main>, need 600' % words)
    t = re.search(r'<title>(.*?)</title>', s, re.S)
    if t and plain(t.group(1)).strip().lower() == name.lower():
        errs.append('title is the game name')
    d = re.search(r'<meta name="description" content="([^"]*)"', s)
    if not d or plain(d.group(1)).strip().lower() == name.lower():
        errs.append('description is the game name')
    og = re.search(r'<meta property="og:image" content="([^"]*)"', s)
    if not og:
        # A page with no picture in its block carries no og:image at all; that is valid, not a fault.
        if b.get('og_image'):
            errs.append('og:image not absolute')
    elif not og.group(1).startswith('http'):
        errs.append('og:image not absolute')
    elif not (ROOT / og.group(1).replace(BASE, '')).exists():
        errs.append('og:image file missing: %s' % og.group(1))
    for ref in set(re.findall(r'(?:src|srcset|href)="((?:\.\./)+assets/[^"?\s]+)', s)):
        if not (ROOT / OUT[lang] / slug / ref).resolve().exists():
            errs.append('missing asset %s' % ref)
    if errs:
        raise SystemExit('REFUSED %s/%s:\n  - %s' % (slug, lang, '\n  - '.join(errs)))

    dest = pathlib.Path(dest_root) / OUT[lang] / slug / 'index.html'
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(s, encoding='utf-8')
    return dest


if __name__ == '__main__':
    slug = sys.argv[1]
    dest = sys.argv[3] if len(sys.argv) > 3 and sys.argv[2] == '--dest' else str(ROOT)
    for lang in ('en', 'ar', 'fr'):
        print('built', build(slug, lang, dest))
    # The block carries the player at its default 480x320, so a page built here ships in the wrong
    # frame unless the fit runs now. Leaving it to a script someone remembers to run afterwards is
    # how 21 pages shipped in a box their own link contradicted, and why a rebuilt game came back
    # mismatched after being fixed.
    import player_fit
    player_fit.apply([slug])
