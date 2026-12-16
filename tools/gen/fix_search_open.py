#!/usr/bin/env python3
"""The search icon in the phone header opens a field you can actually type in.

Below 431px the header keeps the search as a single 34px icon and hides its input. The icon was
the submit control of a form whose input was display:none, so a tap submitted an empty query and
nothing usable appeared: on a phone the search was a dead button.

A tap now expands the form across the header, shows the input and focuses it, so the phone keyboard
comes up. An empty submit is refused instead of navigating to a search with no words, Escape closes
it, and so does leaving the field with nothing typed.

Idempotent: the style block and the script are replaced in place.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
STYLE_MARK = 'id="srch-open"'
STYLE = """<style id="srch-open">
@media (max-width:430px){
 .b2-gbar,.b2-hd{position:relative}
 .b2-gbar .b2-srch.b2-sqopen,.b2-hd .b2-srch.b2-sqopen{position:absolute;inset-inline:8px;top:5px;bottom:5px;width:auto;flex:1 1 auto;padding:0 10px;justify-content:flex-start;gap:8px;background:var(--bg,#0b111a);border:1px solid var(--line);border-radius:10px;z-index:70}
 .b2-gbar .b2-srch.b2-sqopen input.b2-sq,.b2-hd .b2-srch.b2-sqopen input.b2-sq{display:block;flex:1 1 auto;width:auto;min-width:0}
 .b2-gbar .b2-srch.b2-sqopen svg,.b2-hd .b2-srch.b2-sqopen svg{flex:0 0 16px}
}
</style>"""
SCRIPT = """<script data-fx="srchopen">(function(){var f=document.querySelector(".b2-hd .b2-srch, .b2-gbar .b2-srch");if(!f)return;var i=f.querySelector("input.b2-sq");
function open(){f.classList.add("b2-sqopen");if(i){i.hidden=false;setTimeout(function(){try{i.focus();}catch(e){}},0);}}
function close(){f.classList.remove("b2-sqopen");if(i)i.blur();}
f.addEventListener("click",function(e){if(window.innerWidth>430)return;if(f.classList.contains("b2-sqopen")){if(e.target===i||e.target.tagName==="INPUT")return;e.preventDefault();if(!i.value.trim())return;}else{e.preventDefault();open();}});
f.addEventListener("submit",function(e){if(window.innerWidth<=430&&!(i&&i.value.trim()))e.preventDefault();});
if(i){i.addEventListener("keydown",function(e){if(e.key==="Escape")close();});i.addEventListener("blur",function(){if(!i.value.trim())close();});}
})();</script>"""


def main():
    n = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if str(rel).startswith(("tools/", "tmpcopy/")):
            continue
        s = p.read_text(encoding="utf-8")
        if 'class="b2-gbar"' not in s and 'class="b2-hd"' not in s:
            continue
        if STYLE_MARK in s:
            s = re.sub(r'<style id="srch-open">.*?</style>', STYLE, s, count=1, flags=re.S)
        else:
            s = s.replace("</head>", STYLE + "</head>", 1)
        if 'data-fx="srchopen"' in s:
            s = re.sub(r'<script data-fx="srchopen">.*?</script>', SCRIPT, s, count=1, flags=re.S)
        else:
            s = s.replace("</body>", SCRIPT + "</body>", 1)
        p.write_text(s, encoding="utf-8")
        n += 1
    print("search opens on %d pages" % n)


main()
