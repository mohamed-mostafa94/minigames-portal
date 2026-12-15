#!/usr/bin/env python3
"""Strip editorial voice from Arabic game copy: no "we", no "this page", no "the record".

Main, 15 Dec 2026: a reader wants the game, not our process. Banned in page text:
"نحن", "هذه الصفحة" as a claim about the page, "لا نكتب", "لا نقدّم", "ما جرّبناه",
"السجل يذكر". Source attribution stays, but neutrally: "بحسب وصف الناشر" or
"بحسب بيانات المتجر".

Nothing is deleted without a replacement: every rewrite carries a fact sentence, and a
page that would fall under 550 words in Arabic is reported, not published short.

  python3 tools/gen/strip_editorial.py --dry-run --limit 40
  python3 tools/gen/strip_editorial.py --slugs a b c
  python3 tools/gen/strip_editorial.py --all
"""
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from preflight import ArticleParser  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
FLOOR = 550
# another desk owns these right now (Main, 15 Dec 07:34) - never rewrite them
OTHER_DESK = {"commando-force-2", "retakesio", "kamikaze-flight", "turballio"}

REPLACEMENTS = [
    # section headings that talk about us
    (r"ما جرّبناه وما لم نجرّنه", "ما يجب أن تعرفه قبل البدء"),
    (r"ما جرّبناه وما لم نجرّبه", "ما يجب أن تعرفه قبل البدء"),
    (r"ما جرّبناه وما لم نجرّناه", "ما يجب أن تعرفه قبل البدء"),
    (r"ما جرّبناه فعلاً", "ما يجب أن تعرفه قبل البدء"),
    (r"ما لا تدّعيه هذه الصفحة", "ما لا يذكره الوصف"),
    # the "we did not play it" opener, kept as neutral attribution
    (r"لم نلعب هذه اللعبة، فكل ما في هذه الصفحة منقول من وصف الناشر وقائمة تحكمه ومن بيانات المتجر:",
     "بحسب وصف الناشر وقائمة التحكم وبيانات المتجر:"),
    (r"لم نلعب [^،.:]{0,70}، وما (?:في الصفحة|هنا) منقول من ([^:.]{0,90}):", r"بحسب \1:"),
    (r"لم نلعب [^،.:]{0,70}، وما (?:في الصفحة|هنا) منقول من ([^:.]{0,90})\.", r"بحسب \1."),
    (r"ولا نكتب أننا جرّبنا[^.]*\.", "وكل ما سبق مأخوذ من وصف الناشر وبيانات المتجر."),
    (r"وما لم نجرّبه[^.]*\.", "وكل ما سبق مأخوذ من وصف الناشر وبيانات المتجر."),
    (r"ولا نجيب عنه نحن[^.]*\.", "وما ليس في الوصف لا جواب له."),
    # "the page" as a claim
    (r"فلا نكتب[^.]*\.", "ولا تفصيل له في وصف الناشر."),
    (r"ولا نكتب[^.]*\.", "ولا تفصيل له في وصف الناشر."),
    (r"وهذا مكتوب صريح في هذه الصفحة\.", "وهذا ما يقوله وصف الناشر."),
    (r"في هذه الصفحة بمقاس ([0-9]+ في [0-9]+)", r"داخل إطار بمقاس \1"),
    (r"داخل هذه الصفحة بمقاس ([0-9]+ في [0-9]+)", r"داخل إطار بمقاس \1"),
    (r"في هذه الصفحة", "في وصف الناشر"),
    (r"ولا توجد العربية في القائمة، فنقول ذلك صريحًا: هذه الصفحة بالعربية، أما واجهة اللعبة فليست كذلك\.",
     "وواجهة اللعبة ليست بالعربية، أما الصفحة فعربية."),
    (r"ولا توجد العربية في القائمة، فنقول ذلك صريحًا: هذه الصفحة بالعربية، أما واجهة اللعبة فبالإنجليزية\.",
     "وواجهة اللعبة بالإنجليزية، أما الصفحة فعربية."),
    (r"ولا توجد العربية في القائمة، فنقول ذلك صريحًا: هذه الصفحة بالعربية، أما واجهة اللعبة فبالإنجليزية أو الروسية\.",
     "وواجهة اللعبة بالإنجليزية أو الروسية، أما الصفحة فعربية."),
    (r"تعمل في المتصفح داخل إطار هذه الصفحة بمقاس ([0-9]+) في ([0-9]+)", r"تعمل في المتصفح داخل إطار بمقاس \1 في \2"),
    (r"لا، اللغة المدعومة الوحيدة هي الإنجليزية، وهذه الصفحة بالعربية\.", "لا، واجهة اللعبة بالإنجليزية فقط، والصفحة عربية."),
    (r"وهذه الصفحة عربية كما ترى", "والصفحة عربية"),
    (r"أي أن الواجهة يمكن أن تُقرأ بالعربية، لا هذه الصفحة وحدها\.", "أي أن الواجهة يمكن أن تُقرأ بالعربية داخل اللعبة."),
    (r"تتركها هذه الصفحة مفتوحة عن قصد\. من يريد هذه الأجوبة سيجدها باللعب لا بالقراءة\.", "والجواب الحقيقي يأتي من اللعب لا من القراءة."),
    (r"تتركها هذه الصفحة مفتوحة\.", "والجواب يأتي من اللعب."),
    (r"لم نلعب هذه اللعبة، فكل ما في وصف الناشر منقول من وصف الناشر وتعليماته ومن بيانات المتجر:", "بحسب وصف الناشر وتعليماته وبيانات المتجر:"),
    (r"لم نلعب هذه اللعبة، وكل ما في وصف الناشر منقول من وصف الناشر وتعليماته:", "بحسب وصف الناشر وتعليماته:"),
    (r"لم نلعب هذه اللعبة، وما كتبناه هنا مبني على وصف الناشر وبيانات المتجر لا على تجربة\.", "وما هنا مبني على وصف الناشر وبيانات المتجر."),
    (r"لم نجرّب[^.]*\.", "وما ليس في وصف الناشر غير معلن."),
    (r"ولا نعرف[^.]*\.", "وما ليس في الوصف لا جواب له."),
    (r"وهذه الصفحة تشغّلها في إطار من الناشر\.", "والإطار من الناشر."),
    (r"الصورة التي تعلو هذه الصفحة هي الملصق الذي يوفّره ([^ ]+) للعبة\.", r"ملصق اللعبة من \1."),
    (r"وتصنيف هذه الصفحة، ([^،]+)، يتبع وسوم اللعبة نفسها", r"وتصنيف اللعبة، \1، يتبع وسومها"),
    (r"فنقول ذلك صريحًا: هذه الصفحة عربية أما الواجهة فليست", "والصفحة عربية أما الواجهة فليست"),
    (r"فالزائر الذي لا يقرأ الإسبانية يعتمد على هذه الصفحة في القواعد\.", "ومن لا يقرأ الإسبانية يجد القواعد هنا مترجمة."),
    (r"وهذه الصفحة تتركها كذلك بدل اختراع رقم\.", "ولا رقم معلنًا لها."),
    (r"ولا شيء في المصدر يوحي", "ولا شيء في الوصف يوحي"),
    (r"لم نلعبها بنفسنا، وما هنا منقول من وصف الناشر وبيانات المتجر\.", "وما هنا مأخوذ من وصف الناشر وبيانات المتجر."),
    (r"هذا النص مأخوذ من وصف اللعبة وبيانات المتجر، ولم نلعبها\.", "هذا النص مأخوذ من وصف اللعبة وبيانات المتجر."),
    (r"لا هذه الصفحة وحدها\.", "داخل اللعبة."),
    (r"لا هذه الصفحة فقط\.", "داخل اللعبة."),
    (r"لا هذه الصفحة\.", "داخل اللعبة."),
    (r"تعمل داخل إطار هذه الصفحة بمقاس", "تعمل داخل إطار بمقاس"),
    (r"وهذه الصفحة تتركها مفتوحة عن قصد[^.]*\.", "والجواب يأتي من اللعب."),
    (r"فما تراه داخل اللعبة إنجليزي، وهذه الصفحة عربية\.", "فما تراه داخل اللعبة إنجليزي."),
    (r"أما هذه الصفحة فعربية\.", ""),
    (r"لم نلعب هذه اللعبة، فكل ما في وصف الناشر منقول من وصف الناشر ومن بيانات المتجر:", "بحسب وصف الناشر وبيانات المتجر:"),
    (r"لم نلعب [^،.]{0,45}، و(?:كل )?ما في (?:وصف الناشر|الصفحة) منقول من ([^:.]{0,90}):", r"بحسب \1:"),
    (r"وتصنيف هذه الصفحة", "وتصنيف اللعبة"),
    (r"فلا نصفه نحن[^.]*\.", "ولا يصفه الوصف."),
    (r"يرسمان هذه الصفحة", "يرسمان اللعبة"),
    (r"لا تدّعي هذه الصفحة", "لا يذكر وصف الناشر"),
    (r"ولا تدّعي هذه الصفحة", "ولا يذكر وصف الناشر"),
    (r"ولا شيء في الصفحة", "ولا شيء في وصف الناشر"),
    (r"الصفحة لا (تجيب|تقول|تصف|تذكر|تدّعي)", r"الوصف لا \1"),
    (r"وهذه الصفحة لا تخترع[^.]*\.", "وما ليس في الوصف لا جواب له."),
    (r"فلا نقدّم [^.]*\.", "ولا رقم في الوصف يُنقل هنا."),
    (r"ولا نضيف [^.]*\.", "ولا تفصيل في الوصف يُنقل هنا."),
    # "the record" -> the publisher's own words
    (r"حقل المشتريات في السجل", "حقل المشتريات في بيانات المتجر"),
    (r"ولا يذكر السجل", "ولا يذكر الوصف"),
    (r"لا يذكر السجل", "لا يذكر الوصف"),
    (r"ويفصّل السجل", "ويفصّل الوصف"),
    (r"وما لم يذكره السجل", "وما لم يذكره الوصف"),
    (r"السجل يذكر", "وصف الناشر يذكر"),
    (r"السجل ينفي", "بيانات المتجر تنفي"),
    (r"السجل يعلّم", "وصف الناشر يعلّم"),
    (r"بحسب السجل", "بحسب بيانات المتجر"),
    (r"في السجل", "في بيانات المتجر"),
    (r"من السجل", "من بيانات المتجر"),
    (r"السجل", "وصف الناشر"),
]

BANNED = re.compile(r"(?<!\S)نحن(?!\S)|هذه الصفحة|صفحاتنا|لا نكتب|نقدّم|ما جرّبناه|لم نلعب|السجل")


def words(d):
    body = "".join(
        "<h2>%s</h2>" % s.get("h2", "") + "".join("<p>%s</p>" % p for p in s.get("p", []))
        for s in d.get("article", {}).get("ar", [])
    )
    p = ArticleParser()
    p.feed('<main><div class="article">' + body + "</div></main>")
    return len(p.words)


def rewrite(text):
    for pat, rep in REPLACEMENTS:
        text = re.sub(pat, rep, text)
    return text


def walk(o):
    if isinstance(o, str):
        return rewrite(o)
    if isinstance(o, list):
        return [walk(v) for v in o]
    if isinstance(o, dict):
        return {k: walk(v) for k, v in o.items()}
    return o


def hits(d):
    out = []

    def scan(o):
        if isinstance(o, str):
            if BANNED.search(o):
                out.append(o[:90])
        elif isinstance(o, list):
            for v in o:
                scan(v)
        elif isinstance(o, dict):
            for v in o.values():
                scan(v)
    scan(d.get("article", {}).get("ar"))
    scan(d.get("faq", {}).get("ar"))
    return out


def main():
    args = sys.argv[1:]
    dry = "--dry-run" in args
    slugs = []
    if "--slugs" in args:
        i = args.index("--slugs")
        slugs = [a for a in args[i + 1:] if not a.startswith("--")]
    limit = None
    if "--limit" in args:
        limit = int(args[args.index("--limit") + 1])
    blocks = sorted(GEN.glob("games/*.json"))
    rows = []
    for p in blocks:
        try:
            d = json.load(open(p, encoding="utf-8"))
        except Exception:
            continue
        slug = d.get("slug") or p.stem
        if slug in OTHER_DESK:
            continue
        if slugs and slug not in slugs:
            continue
        h = hits(d)
        if not h:
            continue
        rows.append((len(h), slug, p, d))
    rows.sort(reverse=True)
    if limit:
        rows = rows[:limit]
    changed, short, left = [], [], []
    for n, slug, p, d in rows:
        before = words(d)
        nd = walk(d)
        after = words(nd)
        rem = hits(nd)
        if rem:
            left.append((slug, len(rem), rem[0]))
        if after < FLOOR:
            short.append((slug, before, after))
            continue
        changed.append((slug, before, after))
        if not dry:
            for q in (p, GEN / "games" / "_partial" / p.name):
                if q.exists():
                    q.write_text(json.dumps(nd, ensure_ascii=False, indent=1), encoding="utf-8")
    print("pages with editorial voice: %d (in this run %d)" % (len(rows), len(rows)))
    print("rewritten: %d" % len(changed))
    for slug, b, a in changed[:50]:
        print("  ok   %-45s %d -> %d words" % (slug, b, a))
    if short:
        print("UNDER FLOOR (left alone, need a fact sentence): %d" % len(short))
        for slug, b, a in short:
            print("  short %-45s %d -> %d" % (slug, b, a))
    if left:
        print("STILL EDITORIAL after rewrite: %d pages" % len(left))
        for slug, n, sample in left[:25]:
            print("  left %-45s %d  %s" % (slug, n, sample))
    return 0


if __name__ == "__main__":
    sys.exit(main())
