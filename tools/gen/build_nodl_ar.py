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
DESC = ("ألعاب بدون تنزيل تُفتح في المتصفح مباشرة: ألغاز وترتيب وتصويب وألعاب لاعِبَين. "
        "لا تثبيت ولا حساب: تختار وتلعب في ثوانٍ.")
H1 = "ألعاب بدون تنزيل — العب في المتصفح مباشرة"
SUB = ("هذه الصفحة تجمع ألعابًا تُفتح في المتصفح مباشرة، بدون أي ملف ينزل على جهازك. "
       "اثنتا عشرة لعبة مختارة من الموقع، كلها مجانية وبدون حساب.")

GAMES = ["monster-go", "water-sort-puzzle", "sudoku", "punch-master", "number-sum",
         "nuts-bolts-wood-screw-puzzle", "nest-quest", "pudding-monsters",
         "rolling-donut", "good-flower-master", "drop-the-number-merge-game",
         "8bit-classic-pingpong"]

PROSE = """
<h2 class="sec">ما معنى «بدون تنزيل» تحديدًا؟</h2>
<p class="b2-catprose">«بدون تنزيل» ليس شعارًا تسويقيًا، بل وصف تقني. ملفات اللعبة موجودة على الخادم، والمتصفح يجلب منها ما يحتاجه وقت اللعب فقط. أي لا ملف ينزل على جهازك، ولا تثبيت، ولا إذن تمنحه للتطبيق ليقرأ صورك أو ملفاتك. وحين تغلق الصفحة تُغلق اللعبة معها.</p>

<h2 class="sec">كيف تلعب دون تحميل أي شيء؟</h2>
<p class="b2-catprose">ثلاث خطوات لا انتظار فيها: افتح الصفحة، واختر لعبة من القائمة أسفل، واضغط عليها. تُفتح اللعبة في الصفحة نفسها وبالحجم الكامل. لا شاشة تحميل طويلة، ولا زر «تثبيت»، ولا تسجيل دخول. والخطوات نفسها بالحرف على الحاسوب والهاتف.</p>

<h2 class="sec">ألعاب بدون تنزيل على الهاتف</h2>
<p class="b2-catprose">على الهاتف تُفتح اللعبة في تبويب المتصفح، ويحوّل التحكم إلى أزرار على الشاشة أو إلى السحب بالإصبع. والألعاب في هذه القائمة تُتعلَّم في أول جولة، وجولاتها قصيرة لتناسب الشاشة الصغيرة والوقت القصير بين أمرين. وإن كان الهاتف أقدم قليلًا فالمتصفح هو من يحمل العبء لا الجهاز.</p>

<h2 class="sec">ألعاب بدون تنزيل على الحاسوب</h2>
<p class="b2-catprose">على الحاسوب تلعب بالفأرة أو بلوحة المفاتيح، وتشعر بالفرق في الألعاب التي تحتاج دقة: التصويب والترتيب والألغاز القائمة على السحب. وفي القائمة لعبة لاعِبَين على الجهاز نفسه، تناسب شخصين جالسين أمام حاسوب واحد من غير حساب ومن غير دعوة.</p>

<h2 class="sec">الفرق بين لعبة بدون تنزيل ولعبة تُثبَّت</h2>
<p class="b2-catprose">اللعبة التي تُثبَّت تأخذ مساحة، وتنتظر تحديثًا، وتسألك عن أذونات، وقد لا تعمل على جهاز آخر لأن حسابك مرتبط بجهاز أو بنظام. أما اللعبة في المتصفح فليس لها شيء من ذلك: لا مساحة، ولا تحديث تجريه بنفسك، وتعمل على أي جهاز فيه متصفح حديث، سواء كان حاسوب عمل أو هاتفًا مستعارًا أو جهازًا في مكان عام.</p>

<h2 class="sec">الألعاب الاثنتا عشرة على هذه الصفحة</h2>
<p class="b2-catprose">الصفحة فيها اثنتا عشرة لعبة، كلها بلا تنزيل. خمس منها ألغاز هادئة: Sudoku (املأ كل صف وكل عمود وكل مربع بالأرقام من 1 إلى 9 دون تكرار)، وWater Sort Puzzle (أنابيب ماء ملوّن تُرتَّب حتى يحمل كل أنبوب لونًا واحدًا)، وGood Flower Master (ثلاثة أصص وزهور تُنقل حتى يرتّب الرفّ)، وNest Quest (طائر فقد عشّه تُوصله بإزاحة الكتل)، وScrew Puzzle Master (هيكل تمسكه صواميل وبراغي تُخرجها واحدة واحدة).</p>

<p class="b2-catprose">واثنتان من نوع الأرقام والدمج: Number Sums (صفوف وأعمدة يجب أن تصل إلى مجموعها في الوقت نفسه)، وDrop The Number (عمود ضيق تُنزل فيه مكعبات مرقّمة تندمج). وثلاث من نوع الحركة والمنصّات: Monster Go (تصل المخلوقات المتشابهة في اللون على شبكة مربّعة)، وPudding Monsters (وحدات بودينغ تنزلق حتى تندمج)، وRolling Donut (دونات نطّاطة تعبر عوائق على شكل أطقم أسنان).</p>

<p class="b2-catprose">واثنتان تصويب وقتال: Punch Master! (قتال من منظور الشخص الأول: تختار دولة وتدخل حلبة في الشارع)، و8Bit Classic PingPong (المضرب القديم بمظهر 8 بت، تُلعب مع صديق على الجهاز نفسه). وفي الصفحة لعبتان على الأقل تناسبان شخصين جالسين أمام الحاسوب نفسه.</p>

<p class="b2-catprose">والقاسم بين الاثنتي عشرة أنها كلها من GamePix ومجانية وبدون حساب، وأن أغلبها بشاشة طولية تناسب الهاتف بيد واحدة. ومن يريد أن يبدأ فليبدأ بـ8Bit Classic PingPong، لأن قاعدتها معروفة قبل أن يفتحها.</p>

<h2 class="sec">أسئلة شائعة</h2>
<div class="faq"><details><summary>هل أحتاج إنترنت لألعب؟</summary><p>نعم. اللعبة تُفتح من الموقع، فهي تحتاج اتصالًا بالإنترنت وقت اللعب.</p></details>
<details><summary>هل تأخذ اللعبة مساحة على الجهاز؟</summary><p>لا. لا ملف ينزل، ولا تثبيت، ولا شيء يبقى بعد إغلاق الصفحة.</p></details>
<details><summary>هل تعمل على الآيفون؟</summary><p>نعم، في متصفح الآيفون كما في أندرويد. لا تطبيق تنزّله من المتجر.</p></details>
<details><summary>هل هناك حساب أو دفع؟</summary><p>لا. لا تسجيل ولا دفع في أي لعبة على الموقع.</p></details>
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

    body = ('<div class="b2-lead"><p><b>%d</b> لعبة مختارة، بدون تثبيت</p>'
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
