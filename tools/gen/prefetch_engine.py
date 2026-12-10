"""Start the Godot engine download while the visitor is still looking at the poster.

A self-hosted game is a Godot export: the play frame downloads shared/index.wasm.gz (10.08 MB) plus
play/index.pck.gz (0.18 MB) the moment Play is tapped, so on a phone the first play is 20 seconds of
nothing. Nothing can be trimmed from that payload without rebuilding the engine, and the raw 38 MB wasm
cannot be hosted (the host caps a file at 25 MB), which is why the frame fetches the gzip and unpacks it
in JavaScript.

What can move is when the download starts. The engine and the pack are the same two URLs for every
self-hosted game and they are served immutable for a year, so warming them from the game page while the
poster is on screen puts them in the HTTP cache before the tap. A visitor who reads the poster for a few
seconds then gets the frame's own requests out of cache, and only the unpack and compile are left.

Gated so it costs nothing on a metered or slow connection: skipped when the browser reports save-data or
a 2G-class connection. Self-hosted pages only (.stage-self), so the GamePix pages never warm it.

Idempotent: it replaces its own script block.
"""
import pathlib
import re
import subprocess

MARK = 'data-fx="prefetch"'

JS = (
    '<script data-fx="prefetch">'
    '(function(){'
    'if(!document.querySelector(".stage-self"))return;'
    'var c=navigator.connection||{};'
    'if(c.saveData)return;'
    'if(c.effectiveType&&/(^|-)2g$/.test(c.effectiveType))return;'
    'var done=false;'
    'function warm(){if(done)return;done=true;'
    '["/play/index.pck.br","/shared/index.wasm.br"].forEach(function(u){'
    'try{fetch(u,{credentials:"same-origin",priority:"low"}).catch(function(){});}catch(e){}'
    '});}'
    'function arm(){'
    'var p=document.getElementById("poster")||document.querySelector(".poster");'
    'if(p){p.addEventListener("pointerdown",warm,{once:true});p.addEventListener("touchstart",warm,{once:true,passive:true});}'
    'if(window.requestIdleCallback){requestIdleCallback(warm,{timeout:2500});}else{setTimeout(warm,1500);}'
    '}'
    'if(document.readyState==="complete")arm();else window.addEventListener("load",arm);'
    '})();'
    '</script>'
)

BLOCK = re.compile(r'<script data-fx="prefetch">.*?</script>', re.S)


def html_files():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True, check=True).stdout
    return [f for f in out.split() if not f.startswith(("tools/", "tmpcopy/", "node_modules/"))]


def main():
    counts = {}
    for f in html_files():
        p = pathlib.Path(f)
        if not p.exists():
            # a page we deleted on purpose is still in the index until the deletion is staged
            continue
        s = p.read_text(encoding="utf-8")
        selfhosted = bool(re.search(r'class="stage[^"]*stage-self', s))
        if BLOCK.search(s):
            if selfhosted:
                new = BLOCK.sub(JS, s, count=1)
                state = "already" if new == s else "changed"
            else:
                new = BLOCK.sub("", s, count=1)
                state = "changed" if new != s else "already"
        elif selfhosted:
            new = s.replace("</body>", JS + "\n</body>", 1)
            state = "changed"
        else:
            continue
        if new != s:
            p.write_text(new, encoding="utf-8")
        counts[state] = counts.get(state, 0) + 1
    print("engine prefetch: " + " ".join("%s=%d" % (k, v) for k, v in sorted(counts.items())))


if __name__ == "__main__":
    main()
