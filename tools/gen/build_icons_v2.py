import json, re, io, sys, urllib.request, urllib.parse, pathlib, hashlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0,'tools/gen')
import make_tiles as MT
cat=json.load(open('tools/gen/catalogue.json'))['games']
OUT=pathlib.Path('assets/icons/v2')
OWN={'alnaji','arrowmiz','curve-free-kick','neo-traffic-rider-championship','nitrovenant-2','roll-rush-ice-cream-tycoon','stronghold-saladin-online'}
def embed(slug):
    p=pathlib.Path('game')/slug/'index.html'
    if not p.exists(): return ''
    m=re.search(r'data-src="[^"]*?u=([^&"]+)',p.read_text(encoding='utf-8',errors='replace'))
    return urllib.parse.unquote(m.group(1)) if m else ''
def source(slug):
    if slug in OWN: return ('own',None)
    e=embed(slug)
    m=re.search(r'gamemonetize\.(?:co|games)/([a-z0-9]+)/',e)
    if m: return ('gm','https://img.gamemonetize.com/%s/512x512.jpg'%m.group(1))
    return ('gp','https://img.gamepix.com/games/%s/icon/%s.png'%(slug,slug))
PLACEHOLDER_MD5 = '284714fd67e21a24f6124c17eec91090'


def own_art(slug):
    # A newest version file can still be the publisher's placeholder: 43 files in assets/icons were
    # exactly that on 18 Dec 2026, so the newest is only taken when it is not the placeholder.
    for pat in ('%s-480.v*.webp','%s-240.v*.webp','%s-240.v*.png','%s-120.v*.webp'):
        for p in sorted(pathlib.Path('assets/icons').glob(pat%slug), reverse=True):
            if hashlib.md5(p.read_bytes()).hexdigest() == PLACEHOLDER_MD5:
                continue
            return Image.open(p)
    return None

def square_fit(im):
    """Official art is square. When it is not, a centre crop can cut the game's own
    title off the edge (Wiggly Whirl's 512x384 cover lost its final L), so anything
    more than 2% off square is padded on a blurred fill instead of cropped."""
    from PIL import ImageFilter
    w, h = im.size
    if abs(w - h) / max(w, h) <= 0.02:
        s = min(w, h)
        return im.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2))
    S = max(w, h)
    bg = im.resize((S, int(S * h / w)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(18))
    canvas = Image.new('RGB', (S, S), 'white')
    canvas.paste(bg, ((S - bg.size[0]) // 2, (S - bg.size[1]) // 2))
    fg = im.resize((S, int(S * h / w)), Image.LANCZOS)
    canvas.paste(fg, (0, (S - fg.size[1]) // 2))
    return canvas


def valid_icon(path, n):
    # A zero-byte WebP can survive an interrupted write and still be served as HTTP 200.
    if not path.is_file() or path.stat().st_size == 0:
        return False
    try:
        with Image.open(path) as im:
            if im.format != 'WEBP' or im.size != (n, n): return False
            im.load()
        return True
    except OSError:
        return False


def write_icon(im, path, n):
    tmp = path.with_suffix('.tmp.webp')
    try:
        im.save(tmp, 'WEBP', quality=88, method=6)
        if not valid_icon(tmp, n): raise OSError('invalid WebP output')
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def one(slug):
    missing = [n for n in (512, 240, 120) if not valid_icon(OUT/('%s-%d.webp'%(slug,n)), n)]
    if not missing:
        return (slug,None)
    kind,url=source(slug)
    try:
        if kind=='own':
            im=own_art(slug)
            if im is None: return (slug,'no own art')
        else:
            r=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=20)
            ct=r.headers.get('content-type','') or ''
            b=r.read()
            if not ct.startswith('image/'): return (slug,'content-type %s'%ct)
            if len(b)<2000: return (slug,'tiny %d B'%len(b))
            im=Image.open(io.BytesIO(b)); im.load()
        w,h=im.size
        if min(w,h)<100: return (slug,'too small %dx%d'%(w,h))
        im=square_fit(im)
        for n in missing:
            write_icon(MT.framed(im,n), OUT/('%s-%d.webp'%(slug,n)), n)
        return (slug,None)
    except Exception as e:
        return (slug,type(e).__name__+': '+str(e)[:50])
if __name__ == '__main__':
    slugs=[g['slug'] for g in cat]
    fails=[]
    with ThreadPoolExecutor(max_workers=24) as ex:
        for slug,err in ex.map(one,slugs):
            if err: fails.append((slug,err))
    print('slugs',len(slugs),'| ok',len(slugs)-len(fails),'| failed',len(fails))
    for s,e in fails[:15]: print('  FAIL',s,'|',e)
    json.dump(fails,open('/tmp/icon_fails.json','w'))
    print('files on disk',len(list(OUT.glob('*.webp'))))
