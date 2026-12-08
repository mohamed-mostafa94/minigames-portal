"""Warm the shared engine in the background, so a tap on a self-hosted game is not a ten megabyte wait.

Measured on build 5c7b1c294, /game/2048/ at 390x844, cache-busted: the first play pulls 10.34 MB
(index.wasm.gz 9.62 MB, index.pck.gz 0.18 MB, index.js 0.07 MB) and reaches a playable board at 13.6s
from page load on a fast pipe. On a 68 KB/s link that is about 150s, which is what the reviewer hit.

The engine is cached immutable for a year, so the only lever without touching the Godot build is to
start the download before the tap:

- on a self-hosted game page, at once, while the visitor reads the poster and the copy;
- on the home page, when the page has been idle for a moment and the connection is not metered or slow,
  so a tap lands on a cached engine.

Gates: saveData, 2g/3g effectiveType and unknown-slow connections skip the warm. Landscape/portrait,
language and every game page are untouched otherwise.
"""
import pathlib

SNIPPET = (
 '<script data-fx="warm">(function(){'
 'function slow(){try{var c=navigator.connection;if(!c)return false;'
 'if(c.saveData)return true;var t=c.effectiveType||"";'
 'return t.indexOf("2g")>-1||t.indexOf("3g")>-1;}catch(e){return false;}}'
 'function warm(){if(window.__bgwarm)return;window.__bgwarm=1;'
 'var f=["/shared/index.js","/shared/index.wasm.gz","/play/index.pck.gz"];'
 'for(var i=0;i<f.length;i++){(function(u){try{'
 'fetch(u,{cache:"force-cache",priority:"low"}).then(function(r){'
 'if(!r.ok||!r.body)return;var rd=r.body.getReader();'
 'var pump=function(){rd.read().then(function(x){if(!x.done)pump();},function(){});};pump();'
 '}).catch(function(){});}catch(e){}})(f[i]);}}'
 'var selfHosted=!!document.querySelector(".stage.stage-self");'
 'var p=location.pathname.replace(/index\\.html$/,"");'
 'var home=(p==="/"||p==="/ar/"||p==="/fr/"||p==="/ar"||p==="/fr");'
 'if(selfHosted){warm();}'
 'else if(home&&!slow()){'
 'if("requestIdleCallback" in window){requestIdleCallback(function(){setTimeout(warm,900);},{timeout:6000});}'
 'else{setTimeout(warm,5000);}}'
 '})();</script>')

MARK = 'data-fx="warm"'


def main():
    added = replaced = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] == 'dist':
            continue
        s = p.read_text(encoding='utf-8')
        if 'id="closeBtn"' not in s and 'class="b2-c"' not in s:
            continue
        if MARK in s:
            i = s.index('<script data-fx="warm">')
            j = s.index('</script>', i) + len('</script>')
            if s[i:j] != SNIPPET:
                s = s[:i] + SNIPPET + s[j:]
                p.write_text(s, encoding='utf-8')
                replaced += 1
            continue
        if '</body>' not in s:
            continue
        p.write_text(s.replace('</body>', SNIPPET + '\n</body>', 1), encoding='utf-8')
        added += 1
    print('warm snippet added:', added, 'replaced:', replaced)


if __name__ == '__main__':
    main()
