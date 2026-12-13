#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build /ar/games-without-download/ — the Arabic page for the site's biggest search term.

The shell is /ar/games/ (header, chips, footer, the lazy-icon script); the title, description,
h1, intro, the prose sections and the 12-game grid are this page's own. Single language: the
page carries no hreflang alternates.

    python3 tools/gen/build_nodl_ar.py
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import b2

SLUG = "games-without-download"
URL = "https://boxgames.online/ar/%s/" % SLUG
TITLE = "ألعاب بدون تنزيل: العب فورًا في المتصفح"
DESC = ("ألعاب بدون تنزيل تُفتح في المتصفح مباشرة: ألغاز وترتيب وتصويب وألعاب لاعبين. "
        "مفيش تثبيت ومفيح حساب، تختار وتلعب في ثوانٍ.")
H1 = "ألعاب بدون تنزيل — العب في المتصفح على طول"
SUB = ("الصفحة دي تجمع ألعاب بتفتح في المتصفح على طول، بدون أي ملف ينزل على جهازك. "
       "اثنتا عشرة لعبة مختارة من الموقع، كلها مجانية وبدون حساب.")

GAMES = ["monster-go", "water-sort-puzzle", "sudoku", "punch-master", "number-sum",
         "nuts-bolts-wood-screw-puzzle", "nest-quest", "pudding-monsters",
         "rolling-donut", "good-flower-master", "drop-the-number-merge-game",
         "8bit-classic-pingpong"]

PROSE = """
<h2 class="sec">إيه معنى «بدون تنزيل» بالظبط؟</h2>
<p class="b2-catprose">«بدون تنزيل» مش شعار تسويقي، ده وصف تقني. اللعبة ملفاتها موجودة على السيرفر، والمتصفح بيجيب اللي محتاجه منها وقت اللعب بس. يعني مفيش ملف بينزل على جهازك، ومفيش تثبيت، ومفيش إذن بتديه للتطبيق إنه يقرأ صورك أو ملفاتك. ولما تقفل الصفحة، اللعبة بتقفل معاها.</p>

<h2 class="sec">إزاي تلعب من غير ما تحمّل حاجة؟</h2>
<p class="b2-catprose">تلات خطوات مفيش فيهم أي انتظار: افتح الصفحة، اختار لعبة من القائمة تحت، واضغط عليها. اللعبة بتفتح في نفس الصفحة وبالحجم الكامل. مفيش شاشة تحميل طويلة، ومفيش زر «تثبيت»، ومفيش تسجيل دخول. نفس الخطوات بالحرف على اللابتوب والموبايل.</p>

<h2 class="sec">ألعاب بدون تنزيل على الموبايل</h2>
<p class="b2-catprose">على الموبايل، اللعبة بتفتح في تاب المتصفح وبتحوّل التحكم لأزرار على الشاشة أو للسحب بالإصبع. الألعاب اللي في القائمة دي بتتعلم في أول جولة، والجولات فيها قصيرة عشان تناسب الشاشة الصغيرة والوقت القصير بين حاجتين. ولو الموبايل قديم شوية، المتصفح هو اللي بيتحمل الشغل مش الجهاز.</p>

<h2 class="sec">ألعاب بدون تنزيل على الكمبيوتر</h2>
<p class="b2-catprose">على الكمبيوتر بتلعب بالماوس أو بالكيبورد، وبتحس بفرق في الألعاب اللي فيها دقة: التصويب والترتيب والألغاز اللي بتعتمد على السحب. وفي القائمة لعبة لاعبين على نفس الجهاز، تنفع لشخصين قاعدين على نفس اللابتوب من غير ما حد يعمل حساب ولا يبعت دعوة.</p>

<h2 class="sec">الفرق بين لعبة بدون تنزيل ولعبة بتتثبّت</h2>
<p class="b2-catprose">اللعبة اللي بتتثبّت بتاخد مساحة، وبتستنى تحديث، وبتسألك أذونات، وأحيانًا مابتشتغلش على جهاز تاني لأن حسابك مربوط بجهاز أو نظام. اللعبة اللي في المتصفح مالهاش حاجة من ده: مفيش مساحة، ومفيش تحديث بتعمله بنفسك، وبتشتغل على أي جهاز فيه متصفح حديث — لابتوب شغل، أو موبايل مستلفه، أو جهاز في مكان عام.</p>

<h2 class="sec">أسئلة شائعة</h2>
<div class="faq"><details><summary>هل محتاج إنترنت عشان ألعب؟</summary><p>أيوه. اللعبة بتفتح من الموقع، فمحتاجة اتصال بالإنترنت وقت اللعب.</p></details>
<details><summary>هل اللعبة بتاخد مساحة على الجهاز؟</summary><p>لأ. مفيش ملف بينزل، ومفيش تثبيت، ومفيش حاجة فاضلة بعد ما تقفل الصفحة.</p></details>
<details><summary>هل بتشتغل على الآيفون؟</summary><p>أيوه، في متصفح الآيفون زيها زي الأندرويد. مفيش تطبيق تنزّله من المتجر.</p></details>
<details><summary>هل فيه حساب أو دفع؟</summary><p>لأ. مفيش تسجيل ومفيش دفع في أي لعبة على الموقع.</p></details>
</div>
"""


def main():
    src = (b2.ROOT / "ar/games/index.html").read_text(encoding="utf-8")
    s = src

    s = re.sub(r"<title>.*?</title>", lambda m: "<title>%s</title>" % TITLE, s, count=1, flags=re.S)
    for pat, val in ((r'(<meta name="description" content=")[^"]*(")', DESC),
                     (r'(<meta property="og:description" content=")[^"]*(")', DESC),
                     (r'(<meta name="twitter:description" content=")[^"]*(")', DESC),
                     (r'(<meta property="og:title" content=")[^"]*(")', TITLE),
                     (r'(<meta name="twitter:title" content=")[^"]*(")', TITLE),
                     (r'(<meta property="og:url" content=")[^"]*(")', URL),
                     (r'(<link rel="canonical" href=")[^"]*(")', URL)):
        s, n = re.subn(pat, lambda m, v=val: m.group(1) + v + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit("slot %s matched %d" % (pat, n))

    # one language: no alternates
    s = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*', "", s)

    s, n = re.subn(r'(<h1 class="b2-ph1 b2-ph1v">)[^<]*(</h1>)', lambda m: m.group(1) + H1 + m.group(2), s, count=1)
    if n != 1:
        raise SystemExit("h1 slot")
    # the shell marks "all games" as the current chip; this page is not that page
    s = s.replace('<a class="b2-ch on" href="/ar/games/">', '<a class="b2-ch" href="/ar/games/">', 1)

    games = [b2.BY[x] for x in GAMES]
    if len(games) != len(GAMES):
        raise SystemExit("some game has no page: %s" % [x for x in GAMES if x not in b2.BY])
    cards = "".join(b2.card(g, "ar", eager=(i < 6)) for i, g in enumerate(games))

    body = ('<div class="b2-lead"><p><b>%d</b> لعبة مختارة, بدون تثبيت</p>'
            '<a href="/ar/games/">كل الألعاب</a></div>'
            '<p class="b2-sub">%s</p>' % (len(games), SUB))
    body += '<h2 class="sec">ألعاب بدون تنزيل — ابدأ بواحدة</h2>'
    body += '<div class="b2-g" id="b2g">%s</div>' % cards
    # two lines above the grid, the reading copy under the games (owner's rule, 14 Dec)
    body += '<section class="b2-art"><div class="article">%s</div></section>' % PROSE

    start = s.index('<div class="b2-lead">')
    end = s.index('<div class="homefoot">')
    s = s[:start] + body + s[end:]

    out = b2.ROOT / "ar" / SLUG / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8")
    words = len(re.sub(r"<[^>]+>", " ", re.sub(r"<figcaption>.*?</figcaption>", "", body, flags=re.S)).split())
    print("wrote %s (%d words, %d cards)" % (out.relative_to(b2.ROOT), words, len(games)))


if __name__ == "__main__":
    main()
