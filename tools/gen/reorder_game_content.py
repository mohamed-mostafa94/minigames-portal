import argparse
from html.parser import HTMLParser
from pathlib import Path
import re

VOID=set('area base br col embed hr img input link meta param source track wbr'.split())
ORDER=('b2-gh','b2-glede','article','b2-ctl','faq')
TARGET=set(ORDER)|{'b2-play'}
SUMMARY_MARK='<section class="b2-summary">'
class MainChildren(HTMLParser):
    def __init__(self,s):
        super().__init__(convert_charrefs=False)
        self.s=s; self.offsets=[0]; self.offsets.extend(m.end() for m in re.finditer('\n',s)); self.stack=[]; self.ranges={}
        self.feed(s); self.close()
    def pos(self):
        line,col=self.getpos(); return self.offsets[line-1]+col
    def handle_starttag(self,tag,attrs):
        if tag not in VOID:
            key=None
            if self.stack and self.stack[-1][0]=='main':
                hits=TARGET.intersection((dict(attrs).get('class') or '').split())
                if len(hits)==1:key=next(iter(hits))
            self.stack.append((tag,self.pos(),key))
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,-1,-1):
            name,start,key=self.stack[i]
            if name==tag:
                self.stack=self.stack[:i]
                if key:self.ranges.setdefault(key,[]).append((start,self.s.index('>',self.pos())+1))
                break

def rewrite(src,slug):
    if SUMMARY_MARK in src:return src
    blocks=MainChildren(src).ranges
    if any(len(v)!=1 for v in blocks.values()) or not all(x in blocks for x in ('b2-play','b2-gh','article')):return None
    anchor=blocks['b2-play'][0][1]
    fragments=[]; cuts=[]
    for key in ORDER:
        if key not in blocks:continue
        a,b=blocks[key][0]; chunk=src[a:b]
        if key=='article' and slug=='hazmob-fps-online-shooter':
            chunk=re.sub(r'<figcaption>\s*Hazmob FPS: Online Shooter, cover image from the publisher\s*</figcaption>', '', chunk, count=1, flags=re.I)
        fragments.append(chunk); cuts.append((a,b))
    if any(a<anchor for a,b in cuts):return None
    pos=anchor; tail=[]
    for a,b in sorted(cuts):tail.append(src[pos:a]);pos=b
    tail.append(src[pos:]);
    close=src.rfind('</div',blocks['b2-play'][0][0],anchor)
    if close<0:return None
    return src[:close]+'\n'+SUMMARY_MARK+'\n'+'\n'.join(fragments)+'\n</section>\n'+src[close:anchor]+''.join(tail)

def main():
    p=argparse.ArgumentParser();p.add_argument('pages',nargs='+',type=Path);p.add_argument('--write',action='store_true');args=p.parse_args();n=0; skipped=[]
    for path in args.pages:
        orig=path.read_text(); new=rewrite(orig,path.parent.name)
        if new is None:skipped.append(str(path));continue
        if new!=orig:
            if args.write:path.write_text(new)
            n+=1
    print('would change' if not args.write else 'changed',n,'skipped',len(skipped),skipped[:16])
if __name__=='__main__':main()
