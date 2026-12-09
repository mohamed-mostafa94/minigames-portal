#!/usr/bin/env python3
"""Mahjong Master 2 has no hint button, so no page may say it has one.

Played it through the GamePix gate to level 1: the control row is a pause button, a "5x" counter
and one circular arrow that does nothing when pressed, the pause menu offers only restart,
instructions and main menu, and the game's own instructions describe matching free tiles and
nothing else. The copy was written from the publisher's listing, which promises a hint.

Each replacement is keyed on the claim, so a second run is a no-op.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
AR = ROOT / "ar/game/mahjong-master-2/index.html"
EN = ROOT / "game/mahjong-master-2/index.html"
FR = ROOT / "fr/game/mahjong-master-2/index.html"

AR_OLD_TITLE = "<title>ماهجونغ ماستر 2 - سوليتير الماهجونغ مجاناً</title>"
AR_NEW_TITLE = "<title>لعبة ماهجونج سوليتير اون لاين — مجاناً في متصفحك بدون تحميل</title>"

AR_OLD_DESC = ("طابق قطعاً متطابقة لتنظيف اللوحة، لكن لا تُؤخذ إلا قطعة لا شيء فوقها ولا شيء يسدّ "
               "عليها. وزر تلميح يدلّك على حركة ممكنة حين تعلق. مجاناً في المتصفح بلا تحميل.")
AR_NEW_DESC = ("لعبة ماهجونج سوليتير: طابق قطعاً متطابقة وانزع فقط القطعة الحرة التي لا شيء فوقها. "
               "مجاناً في متصفحك، وبلا تحميل، وتلعبها وحدك.")

AR_OLD_1 = ("<p>في اللعبة زر تلميح، ويصف الناشر عمله بدقة: يدلّ على الحركات الممكنة حين تصل إلى "
            "طريق مسدود. وهذا وعد أضيق مما يبدو. التلميح الذي يُظهر حركة مسموحة ليس تلميحاً يُظهر "
            "الحركة الصحيحة، ونصيحة الناشر نفسها تقول ذلك: استخدم التلميح إن علقت، لكن توقّف "
            "للتخطيط أولاً.</p>")
AR_NEW_1 = ("<p>لا زر تلميح في هذه اللعبة. شريط التحكّم أسفل اللوحة فيه زر إيقاف مؤقت، وعدّاد، وزر "
            "واحد بسهم دائري. والطريق حين تعلق أن تعيد قراءة اللوحة: ابحث عن قطعة حرّة في الطرف أو "
            "في الطبقة العليا، أي قطعة لا شيء فوقها ولا شيء يسدّ عليها من أحد جانبيها، ثم ابحث عن "
            "زوجها.</p>")

AR_OLD_2 = ("<p>وقراءة السطرين معاً تصف الطريقة المقصودة لاستخدامه. التلميح لمن لا يرى حركة أصلاً، "
            "لا لمن يتردّد بين حركتين.</p>")
AR_NEW_2 = ("<p>وهذا ما تقوله تعليمات اللعبة نفسها: ابحث عن قطع متطابقة لتزيلها، ولا تُؤخذ إلا "
            "القطع الحرّة. فالتعليمات تضع الحلّ في قراءة اللوحة لا في زرّ يعينك عليها، وهو ما يجعل "
            "التخطيط أبكر من السرعة.</p>")

AR_OLD_3 = "ولوحات تزيد صعوبة، وتلميح يُظهر حركة لا الحركة."
AR_NEW_3 = "ولوحات تزيد صعوبة."

AR_OLD_FAQ = ("<details><summary>ماذا يفعل زر التلميح؟</summary><p>يدلّ على الحركات الممكنة حين "
              "تعلق. ونصيحة الناشر أن تتوقّف وتفكّر قبل استخدامه، لأن الحركة الممكنة ليست بالضرورة "
              "الحركة الصحيحة.</p></details>\n")


EN_OLD_DESC = ("Pair identical tiles to clear the board, but only tiles that nothing sits on and "
               "nothing blocks can be taken. A hint shows a move when you are stuck. Free.")
EN_NEW_DESC = ("Pair identical tiles to clear the board, but only tiles that nothing sits on and "
               "nothing blocks can be taken. Free.")
EN_OLD_1 = ("<p>There is a hint feature, and the publisher describes exactly what it does: it points "
            "out possible moves when you are at an impasse. That is a narrower promise than it "
            "sounds. A hint that shows a legal move is not a hint that shows the right one, and the "
            "publisher's own tip says so: use the hint if you are stuck, but pause to strategise "
            "first.</p>")
EN_NEW_1 = ("<p>There is no hint button in this game. The control row under the board holds a pause "
            "button, a counter and a single circular-arrow button. When you are stuck the way out is "
            "to re-read the board: look for a free tile at the edge or on the top layer, one with "
            "nothing on it and nothing blocking it from either side, then look for its pair.</p>")
EN_OLD_2 = ("<p>Read together, those two lines describe the intended way to use it. The hint is for "
            "when you genuinely cannot see a move, not for when you cannot decide between two.</p>")
EN_NEW_2 = ("<p>That is what the game's own instructions say: find matching pairs of tiles to remove "
            "them, and only free tiles can be matched. The instructions put the answer in reading the "
            "board rather than in a button that shows it, which is why planning beats speed here.</p>")
EN_OLD_3 = "boards that get harder, and a hint that shows a move rather than the move."
EN_NEW_3 = "boards that get harder."
EN_OLD_FAQ = ("<details><summary>What does the hint button do?</summary><p>It points out possible moves "
              "when you are stuck. The publisher's tip is to pause and think before you use it, "
              "because a possible move is not necessarily the right one.</p></details>\n")

FR_OLD_DESC = ("Associez des tuiles identiques pour vider le plateau, mais seules les tuiles sans rien "
               "dessus ni rien qui les bloque sont prenables. Un indice. Gratuit.")
FR_NEW_DESC = ("Associez des tuiles identiques pour vider le plateau, mais seules les tuiles sans rien "
               "dessus ni rien qui les bloque sont prenables. Gratuit.")
FR_OLD_1 = ("<p>Le jeu a un bouton d'indice, et l'éditeur décrit exactement ce qu'il fait : il signale "
            "les coups possibles quand vous êtes dans une impasse. C'est une promesse plus étroite "
            "qu'elle n'en a l'air. Un indice qui montre un coup autorisé n'est pas un indice qui "
            "montre le bon, et l'astuce de l'éditeur le dit elle-même : servez-vous de l'indice si "
            "vous êtes bloqué, mais arrêtez-vous pour réfléchir d'abord.</p>")
FR_NEW_1 = ("<p>Il n'y a pas de bouton d'indice dans ce jeu. La rangée de commandes sous le plateau "
            "porte un bouton pause, un compteur et un seul bouton à flèche circulaire. Quand vous "
            "êtes bloqué, la sortie est de relire le plateau : cherchez une tuile libre sur un bord "
            "ou sur la couche supérieure, une tuile sans rien dessus et sans rien qui la bloque d'un "
            "côté ou de l'autre, puis cherchez sa paire.</p>")
FR_OLD_2 = ("<p>Lus ensemble, ces deux points décrivent l'usage prévu. L'indice est pour celui qui ne "
            "voit aucun coup, pas pour celui qui hésite entre deux.</p>")
FR_NEW_2 = ("<p>C'est ce que disent les instructions du jeu : trouvez des paires de tuiles "
            "identiques pour les retirer, et seules les tuiles libres peuvent être prises. Les "
            "instructions placent la solution dans la lecture du plateau et non dans un bouton qui la "
            "montre, et c'est pourquoi anticiper vaut mieux que la vitesse.</p>")
FR_OLD_3 = "des plateaux qui se durcissent, et un indice qui montre un coup et non le coup."
FR_NEW_3 = "des plateaux qui se durcissent."
FR_OLD_FAQ = ("<details><summary>À quoi sert le bouton d'indice ?</summary><p>Il signale les coups "
              "possibles quand vous êtes bloqué. L'astuce de l'éditeur est de s'arrêter pour réfléchir "
              "avant de s'en servir, parce qu'un coup possible n'est pas forcément le bon.</p></details>\n")


def rewrite(page, pairs):
    s = page.read_text(encoding="utf-8")
    before = s
    for old, new in pairs:
        s = s.replace(old, new)
    if s != before:
        page.write_text(s, encoding="utf-8")
    return s


def strip_jsonld(page):
    """The FAQPage in the structured data carries the same question, so it goes too."""
    import json
    import re
    s = page.read_text(encoding="utf-8")
    m = re.search(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, re.S)
    if not m:
        return
    try:
        data = json.loads(m.group(2))
    except Exception:
        return
    changed = False
    for node in data.get("@graph", []):
        if node.get("@type") == "FAQPage":
            keep = [q for q in node.get("mainEntity", [])
                    if not any(w in json.dumps(q, ensure_ascii=False) for w in ("hint", "indice", "تلميح"))]
            if len(keep) != len(node.get("mainEntity", [])):
                node["mainEntity"] = keep
                changed = True
    if changed:
        page.write_text(s[:m.start(2)] + json.dumps(data, ensure_ascii=False) + s[m.end(2):], encoding="utf-8")


def main():
    for page, pairs in ((EN, ((EN_OLD_DESC, EN_NEW_DESC), (EN_OLD_1, EN_NEW_1), (EN_OLD_2, EN_NEW_2),
                              (EN_OLD_3, EN_NEW_3), (EN_OLD_FAQ, ""))),
                        (FR, ((FR_OLD_DESC, FR_NEW_DESC), (FR_OLD_1, FR_NEW_1), (FR_OLD_2, FR_NEW_2),
                              (FR_OLD_3, FR_NEW_3), (FR_OLD_FAQ, "")))):
        rewrite(page, pairs)
        strip_jsonld(page)
    s = AR.read_text(encoding="utf-8")
    before = s
    for old, new in ((AR_OLD_TITLE, AR_NEW_TITLE), (AR_OLD_DESC, AR_NEW_DESC),
                     (AR_OLD_1, AR_NEW_1), (AR_OLD_2, AR_NEW_2),
                     (AR_OLD_3, AR_NEW_3), (AR_OLD_FAQ, "")):
        s = s.replace(old, new)
    if s != before:
        AR.write_text(s, encoding="utf-8")
    # The one mention that stays is the sentence that says there is none: a reader who was told
    # there is a hint button needs to be told plainly that there is not.
    left = s.count("تلميح") + s.count("التلميح") - s.count("لا زر تلميح في هذه اللعبة")
    print("fix_mahjong_hint_claim: %s, %d hint mentions left"
          % ("rewritten" if s != before else "already right", left))
    if left:
        raise SystemExit("fix_mahjong_hint_claim: %d mentions of a hint button remain" % left)


if __name__ == "__main__":
    main()
