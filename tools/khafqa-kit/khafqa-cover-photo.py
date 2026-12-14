#!/usr/bin/env python3
"""Khafqa full-bleed photo cover; Pillow with libraqm. No uploads or network access."""
import argparse
import hashlib
import io
import json
import math
import os
import re
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image, ImageDraw, ImageFont, ImageOps, features

VERSION='v3.5.9'
W,H,M=1200,630,74
DEFAULT_ALT_MAX=125
ALT_TERMINALS=('.', '!', '?', '؟', '…')
FONTDIR=Path(os.environ.get('KHAFQA_FONT_DIR', str(Path(__file__).resolve().parent/'fonts')))

def font(style,size):
    return ImageFont.truetype(str(FONTDIR/f'IBMPlexSansArabic-{style}.ttf'),size,layout_engine=ImageFont.Layout.RAQM)

def span(d,s,f,direction):
    b=d.textbbox((0,0),s,font=f,anchor='lt',direction=direction)
    return b[2]-b[0],b[3]-b[1]

def write_ink(d,x,y,s,f,direction,fill,align='right'):
    b=d.textbbox((0,0),s,font=f,anchor='lt',direction=direction)
    xx=x-b[2] if align=='right' else x-b[0]
    d.text((xx,y-b[1]),s,font=f,anchor='lt',direction=direction,fill=fill)
    return y+b[3]-b[1]

def short_title(d,s,direction):
    words=s.split()
    for size in range(53,33,-1):
        f=font('Bold',size)
        if span(d,s,f,direction)[0]<=W-2*M:
            return f,[s]
        ok=[]
        for i in range(2,len(words)-1):
            a,b=' '.join(words[:i]),' '.join(words[i:]); w1,w2=(span(d,x,f,direction)[0] for x in (a,b))
            if max(w1,w2)<=W-2*M: ok.append((0 if a.endswith((":", "؟", ".")) else 1,abs(w1-w2),a,b))
        if ok:
            _,_,a,b=min(ok);return f,[a,b]
    raise ValueError('Headline does not fit two lines at a readable size; supply a shorter headline.')

NUM_RE = re.compile(r'\d[\d.,]*')
BOUNDARY = ('من', 'إلى', 'نحو', 'بين', 'فوق', 'تحت', 'عند')
SPELLED = ('عشرين', 'ثلاثين', 'أربعين', 'خمسين', 'ستين', 'سبعين', 'ثمانين', 'تسعين',
           'مائة', 'مئة', 'مائتين', 'مئتين', 'ألف', 'مليون', 'مليار', 'عشرة', 'اثنين', 'ثلاثة')


def check_headline(s):
    """Refuse a shortened headline that drops something a reader needs (v3.5.9).

    When the spec carries `article_title`, the cover headline must keep every
    number in it (as digits, never spelled out) and must not silently drop any
    word: each dropped word has to be declared in `dropped_ok`, and a dropped
    number or the word that gives a number its starting point is refused even
    when declared. That is how «عودة المستحقين المحذوفين» and «من 67%» survive.
    """
    art = s.get('article_title')
    if not isinstance(art, str) or not art.strip():
        return
    head = ' '.join(s['title'].split())
    aw, hw = art.split(), head.split()

    nums = NUM_RE.findall(art)
    missing = [n for n in nums if n not in head]
    if missing:
        raise ValueError('العنوان على الغلاف شال أرقام موجودة في عنوان المقال: ' + ' · '.join(missing) +
                         '. الاختصار اللي بيشيل رقم بيغيّر «كام» — اكتب الرقم على الغلاف.')

    for w, n in zip(aw, aw[1:]):
        if w in BOUNDARY and NUM_RE.fullmatch(n) and ('%s %s' % (w, n)) not in head:
            raise ValueError('الغلاف شال نقطة البداية «%s %s» — من غيرها الرقم مش خبر.' % (w, n))

    spelled = [w for w in hw if w in SPELLED]
    if nums and spelled:
        raise ValueError('الأرقام تتكتب رقمًا زي باقي الأغلفة، مش بالحروف: ' + ' · '.join(spelled))

    # headline must be a word-subsequence of the article title
    it = iter(aw)
    if not all(any(w == t for t in it) for w in hw):
        raise ValueError('كلمات الغلاف مش كلها من عنوان المقال وبنفس ترتيبها. عدّل العنوان من غير ما تخترع صياغة.')

    used = {}
    for w in hw:
        used[w] = used.get(w, 0) + 1
    dropped = []
    for w in aw:
        if used.get(w, 0):
            used[w] -= 1
        else:
            dropped.append(w)
    declared = s.get('dropped_ok') or []
    if not isinstance(declared, list):
        raise ValueError('dropped_ok لازم تكون ليستة كلمات.')
    undeclared = [w for w in dropped if w not in declared]
    if undeclared:
        raise ValueError('الغلاف شال كلمات من غير ما تعلنها في dropped_ok: ' + ' · '.join(undeclared) +
                         '. لو الشيل بيغيّر مين أو كام، متشيلهاش.')


PCT_WORD=' بالمئة'

def pct_to_word(v):
    """Arabic covers only (v3.5.8): '%'/'٪' -> ' بالمئة' before drawing.

    A sign and its digits used to sit in one RTL run, so '3.01%' printed as '%3.01'.
    ':' and ';' are untouched."""
    v=v.replace('٪','%')
    v=re.sub(r'%(\d[\d.,]*)', r'\1 %', v)   # sign-first input: «%4» -> «4 %»
    v=v.replace('%',PCT_WORD)
    return re.sub(r'[ \t]+',' ', v).strip()


def build_alt(s,alt_max):
    if alt_max<1: raise ValueError('--alt-max لازم يكون أكبر من صفر.')
    desc=' '.join(s['alt'].split())
    label={'ar':'تصوير: ', 'fr':'Photo : '}.get(s.get('lang','ar'),'Photo: ')
    credit=' '.join(s['credit'].split())+' · '+' '.join(s['license'].split())
    suffix=(' ' if desc.endswith(ALT_TERMINALS) else '. ')+label+credit
    alt=desc+suffix
    available=alt_max-len(suffix)
    if available<1:
        raise ValueError(f'الكريدت والفاصل {len(suffix)} حرف، ومفيش مساحة لوصف تحت الحد {alt_max}. الطول الحالي {len(alt)} حرف. راجع صيغة الكريدت من غير حذف المصور أو الرخصة.')
    if len(alt)>alt_max:
        raise ValueError(f'الوصف لازم يبقى ≤ {available} حرف عشان الوصف والكريدت يدخلوا في حد {alt_max}. الوصف الحالي {len(desc)} حرف، والإجمالي {len(alt)} حرف. اختصر الوصف بنفسك؛ الأداة ما بتقصّوش.')
    return desc,credit,alt


def render(s,src,out,alt_max=DEFAULT_ALT_MAX):
    if not features.check('raqm'): raise RuntimeError('Pillow with libraqm is required for correct text shaping.')
    for key in ('title','badge','credit','alt','photo_source','license','license_url','photo_sha256'):
        if not isinstance(s.get(key),str) or not s[key].strip(): raise ValueError('Missing '+key)
    check_headline(s)
    # v3.5.8: Arabic only - LTR titles keep their '%'.
    if s.get('lang','ar')=='ar':
        s['title']=pct_to_word(s['title']); s['badge']=pct_to_word(s['badge'])
    alt_desc,credit,alt=build_alt(s,alt_max)
    for key in ('photo_source','license_url'):
        u=urlparse(s[key]);
        if u.scheme!='https' or not u.netloc: raise ValueError(key+' must be a source HTTPS link')
    if s.get('photo_reviewed') is not True:
        raise ValueError('The editor must open the photo and check the people, credit and license before attesting.')
    src_hash=s['photo_sha256'].strip().lower()
    if not re.fullmatch(r'[0-9a-f]{64}',src_hash): raise ValueError('photo_sha256 must be a 64-character hexadecimal fingerprint')
    if src.resolve()==out.resolve(): raise ValueError('Output must not replace the original photo')
    source_bytes=src.read_bytes()
    if hashlib.sha256(source_bytes).hexdigest()!=src_hash:
        raise ValueError('The input photo does not match the reviewed photo fingerprint. Open and recheck the source and credit before updating the spec.')
    direction='rtl' if s.get('lang','ar')=='ar' else 'ltr'
    fx,fy=s.get('focal_point',[.5,.5]);
    if not 0<=fx<=1 or not 0<=fy<=1: raise ValueError('Focal point coordinates must be between 0 and 1')
    with Image.open(io.BytesIO(source_bytes)) as raw: photo=ImageOps.exif_transpose(raw).convert('RGB')
    if photo.width<W or photo.height<H: raise ValueError('Photo must have at least 1200 × 630 usable pixels')
    photo=ImageOps.fit(photo,(W,H),Image.Resampling.LANCZOS,centering=(fx,fy))
    # Transparent for the top 55%. A smooth rise darkens the title area while retaining the photo.
    start=.55*(H-1)
    mask=Image.new('L',(1,H))
    curve=lambda d: 1-math.exp(-(max(0,d)/42)**1.2)
    mask.putdata([round(242*curve(y-start)/curve(H-1-start)) for y in range(H)])
    image=Image.composite(Image.new('RGB',(W,H),(8,11,17)),photo,mask.resize((W,H)))
    d=ImageDraw.Draw(image)
    badge=font('SemiBold',28); bw,bh=span(d,s['badge'],badge,direction)
    if bw>W-2*M-34:raise ValueError('Country badge does not fit')
    xx=W-M if direction=='rtl' else M
    left=xx-bw-34 if direction=='rtl' else xx
    d.rounded_rectangle((left,M,left+bw+34,M+bh+24),radius=(bh+24)//2,fill=(16,20,28),outline=(243,198,98),width=1)
    write_ink(d,left+17,M+12,s['badge'],badge,direction,(252,217,149),align='left')
    fcredit=font('Regular',20)
    cw,ch=span(d,credit,fcredit,'ltr')
    if cw>W-2*M: raise ValueError('Credit does not fit')
    credit_y=H-M-ch
    write_ink(d,M,credit_y,credit,fcredit,'ltr',(238,239,244),align='left')
    f,lines=short_title(d,' '.join(s['title'].split()),direction)
    line_heights=[span(d,z,f,direction)[1] for z in lines]
    yy=credit_y-18-sum(line_heights)-8*(len(lines)-1)
    for line in lines: yy=write_ink(d,xx,yy,line,f,direction,(255,255,255),align='right' if direction=='rtl' else 'left')+8
    fmt=out.suffix.lower();
    if fmt not in ('.jpg','.jpeg','.png','.webp'): raise ValueError('Output must be PNG, JPEG or WebP')
    image.save(out,quality=94,optimize=True)
    out.with_suffix(out.suffix+'.alt').write_text(alt+'\n',encoding='utf-8')
    manifest={k:s[k] for k in ('credit','photo_source','license','license_url')}
    manifest.update(schema_version=3,source_photo_path=src.name,source_photo_sha256=src_hash,
                    output_path=out.name,output_sha256=hashlib.sha256(out.read_bytes()).hexdigest(),
                    alt=alt,alt_description=alt_desc,alt_length=len(alt),alt_max=alt_max,
                    review='Editor attestation only. No automatic identity, people, or licensing verification.',
                    changes='Cropped to 1200 × 630; bottom gradient, headline, country and credit added.')
    out.with_suffix(out.suffix+'.credit.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return {'headline_lines':lines,'alt_length':len(alt),'alt_max':alt_max}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--version',action='version',version='khafqa-cover-photo '+VERSION)
    p.add_argument('--alt-max',type=int,default=DEFAULT_ALT_MAX,help='Maximum final alt length (default: 125 characters)')
    p.add_argument('--fingerprint',type=Path,metavar='PHOTO',help='Print the SHA-256 for the exact file you manually reviewed')
    p.add_argument('spec',type=Path,nargs='?');p.add_argument('source_photo',type=Path,nargs='?');p.add_argument('output',type=Path,nargs='?')
    a=p.parse_args()
    if a.fingerprint:
        if a.spec or a.source_photo or a.output: p.error('--fingerprint is a standalone command')
        print(hashlib.sha256(a.fingerprint.read_bytes()).hexdigest())
        return
    if not (a.spec and a.source_photo and a.output): p.error('Expected SPEC SOURCE_PHOTO OUTPUT')
    try:
        result=render(json.loads(a.spec.read_text(encoding='utf-8')),a.source_photo,a.output,a.alt_max)
    except (ValueError, OSError, RuntimeError) as e:
        p.exit(2,f'{e}\n')
    print(json.dumps(result,ensure_ascii=False))

if __name__=='__main__':main()
