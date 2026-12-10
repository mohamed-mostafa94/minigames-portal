"""One honest line in the stage bar after Play, on pages that lead to a publisher gate.

Our Play opens play-ext, and play-ext's first screen is the publisher's own consent card, then
the game's own Play. A visitor who presses our Play and sees a card that is not a game reads the
site as broken. This says what happens next, in the page's language, while the player loads, and
takes itself away once the game is up or after nine seconds.

Only on pages whose frame is a /play-ext/ embed: a self-hosted game opens in one tap and gets no
hint. Nothing here touches the publisher's card. Idempotent.
"""
import pathlib
import re

TEXT = {
    "en": "Tap OK, PLAY NOW in the game",
    "ar": "دوس OK, PLAY NOW جوه اللعبة",
    "fr": "Appuyez sur OK, PLAY NOW dans le jeu",
}

CSS = ('<style data-fx="playhint">'
 '.stage-bar .play-hint{display:inline-block;margin:0;padding:0 2px;font-size:12.5px;line-height:1.35;'
 'color:var(--dim,#9aa3b2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:58vw}'
 'body.playing .stage-bar .play-hint{display:none}'
 '</style>')

JS = ('<script data-fx="playhint">(function(){var b=document.querySelector(".stage-bar");'
 'var f=document.getElementById("gameFrame");if(!b||!f)return;'
 'var s=f.getAttribute("data-src")||"";if(s.indexOf("/play-ext/")<0)return;'
 'if(b.querySelector(".play-hint"))return;'
 'var el=document.createElement("span");el.className="play-hint";el.setAttribute("role","note");'
 'el.textContent=%s;b.appendChild(el);'
 ''
 '})();</script>')

OLD_CSS = re.compile(r'<style data-fx="playhint">.*?</style>', re.S)
OLD_JS = re.compile(r'<script data-fx="playhint">.*?</script>', re.S)


def lang_of(s):
    m = re.search(r'<html[^>]*\blang="([a-z]{2})"', s)
    return m.group(1) if m and m.group(1) in TEXT else "en"


def main():
    added = replaced = removed = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] in ('dist', 'proto', 'play-ext'):
            continue
        s = p.read_text(encoding='utf-8')
        # our own games are served through play-ext too, so the test is the publisher, not the shell:
        # a self-hosted build opens its own title screen and has no OK, PLAY NOW card
        m = re.search(r'id="gameFrame"[^>]*data-src="([^"]*)"', s)
        qualifies = bool(m and 'play-ext' in m.group(1) and
                         ('play.gamepix.com' in m.group(1) or 'gamemonetize' in m.group(1)))
        if not qualifies:
            # a page that is not a publisher embed carries nothing: a self-hosted game opens in one tap
            if OLD_JS.search(s):
                p.write_text(OLD_JS.sub('', OLD_CSS.sub('', s, count=1), count=1), encoding='utf-8')
                removed += 1
            continue
        t = lang_of(s)
        js = JS % ('"%s"' % TEXT[t])
        if OLD_JS.search(s):
            new = OLD_JS.sub(lambda m: js, OLD_CSS.sub(lambda m: CSS, s, count=1), count=1)
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            s2 = s.replace('</body>', CSS + js + '</body>', 1)
            p.write_text(s2, encoding='utf-8')
            added += 1
    print('play hint added:', added, 'replaced:', replaced, 'removed:', removed)


if __name__ == '__main__':
    main()
