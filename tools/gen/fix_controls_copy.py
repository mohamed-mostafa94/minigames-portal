#!/usr/bin/env python3
"""Content corrections from the 12:05 reviewer pass (six live-false sentences).

The cause: "the publisher publishes no controls" was checked against the GamePix
API description only, while the publisher's own page carries a How to Play and a
Controls list. Each pair below is the reviewer's exact old text and exact
replacement, applied verbatim - no paraphrase, no added sentences.

Idempotent: a page that already carries the replacement is left alone. Any pair
whose old text is missing AND whose new text is absent is a hard failure, so a
template change that drops these strings is caught rather than silently skipped.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = {
    "EN": "game/{s}/index.html",
    "AR": "ar/game/{s}/index.html",
    "FR": "fr/game/{s}/index.html",
}
DATA = [
    ('war-the-knights', 'EN', 'It publishes no key list and no instruction text, so the page still claims no control scheme and no key set.', 'It also publishes a character control list: WASD to move, Shift to sprint, Space to jump, Z to crouch, E to pick up a weapon or interact with an object, the left mouse button to attack, the right to block or aim, the middle button to throw, 1 and 2 for primary weapons, 3 and 4 for gadgets, R for a battle cry, F to kick, Esc for the menu and F3 to hide the interface. This page does not claim what those controls do in play, because that has not been watched.'),
    ('war-the-knights', 'EN', 'A browser. The page records a desktop browser and a mouse, and the publisher publishes no key list, so nothing beyond the mouse is claimed here.', 'A browser. The page records a desktop browser and a mouse, and the publisher publishes a character control list for the keyboard too: WASD to move, Space to jump, E to interact, and the mouse buttons for attack, block and throw.'),
    ('war-the-knights', 'AR', 'ولا ينشر قائمة مفاتيح ولا نصّ تعليمات، فلا تدّعي الصفحة طريقة تحكّم ولا مجموعة مفاتيح.', 'وينشر أيضًا قائمة مفاتيح للشخصية: WASD للحركة، وShift للعدو، وSpace للقفز، وZ للانخفاض، وE لالتقاط سلاح أو التفاعل مع شيء، وزر الفأرة الأيسر للهجوم، والأيمن للصدّ أو التصويب، والوسط لرمي سلاح، و1 و2 للسلاحين الأساسيين، و3 و4 للأدوات، وR لصيحة المعركة، وF للركل، وEsc للقائمة، وF3 لإخفاء الواجهة. ولا تدّعي الصفحة ما تفعله هذه المفاتيح في اللعب، لأن ذلك لم يُشاهد.'),
    ('war-the-knights', 'AR', 'متصفّح. تسجّل الصفحة متصفّح حاسب وفأرة، والناشر لا ينشر قائمة مفاتيح، فلا يُدّعى هنا شيء بعد الفأرة.', 'متصفّح. تسجّل الصفحة متصفّح حاسب وفأرة، والناشر ينشر قائمة مفاتيح للشخصية أيضًا: WASD للحركة، وSpace للقفز، وE للتفاعل، وأزرار الفأرة للهجوم والصدّ والرمي.'),
    ('war-the-knights', 'FR', "Elle ne publie ni liste de touches ni texte d'instructions, donc la page ne revendique aucun schéma de commandes ni jeu de touches.", "Elle publie aussi une liste de commandes de personnage : WASD pour se déplacer, Maj pour sprinter, Espace pour sauter, Z pour s'accroupir, E pour ramasser une arme ou interagir, le clic gauche pour attaquer, le droit pour bloquer ou viser, le bouton du milieu pour lancer, 1 et 2 pour les armes principales, 3 et 4 pour les gadgets, R pour le cri de guerre, F pour le coup de pied, Échap pour le menu et F3 pour masquer l'interface. Cette page ne dit pas ce que ces commandes font en jeu, parce que cela n'a pas été observé."),
    ('war-the-knights', 'FR', "D'un navigateur. La page indique un navigateur d'ordinateur et une souris, et l'éditeur ne publie aucune liste de touches, donc rien au-delà de la souris n'est affirmé ici.", "D'un navigateur. La page indique un navigateur d'ordinateur et une souris, et l'éditeur publie aussi une liste de commandes de personnage : WASD pour se déplacer, Espace pour sauter, E pour interagir, et les boutons de la souris pour attaquer, bloquer et lancer."),
    ('brutal-zombies', 'EN', 'The publisher lists no controls for this game, so no keys are claimed here, and the fact row above records a desktop browser with a mouse and a keyboard.', "The publisher's control list is the mouse and the keyboard: the cursor looks and aims, the left mouse button fires, W and S move forward and back, A and D move left and right, the mouse wheel or the number keys cycle weapons, R reloads, C crouches, Space jumps and Shift sprints."),
    ('brutal-zombies', 'AR', 'لا يذكر الناشر أي مفاتيح لهذه اللعبة، فلا شيء عنها يُدّعى هنا، وصف الحقائق أعلاه يسجّل متصفحًا على حاسب مكتبي بفأرة ولوحة مفاتيح.', 'وقائمة تحكّم الناشر هي الفأرة ولوحة المفاتيح: المؤشر للنظر والتصويب، وزر الفأرة الأيسر للإطلاق، وW وS للتقدّم والتراجع، وA وD لليسار واليمين، وعجلة الفأرة أو مفاتيح الأرقام لتبديل الأسلحة، وR لإعادة التذخير، وC للانخفاض، وSpace للقفز، وShift للعدو.'),
    ('brutal-zombies', 'FR', "L'éditeur ne donne aucune commande pour ce jeu, donc aucune n'est annoncée ici, et la ligne de faits ci-dessus mentionne un navigateur sur ordinateur avec souris et clavier.", "La liste de commandes de l'éditeur, c'est la souris et le clavier : le curseur vise, le clic gauche tire, W et S avancent et reculent, A et D vont à gauche et à droite, la molette ou les touches numériques changent d'arme, R recharge, C s'accroupit, Espace saute et Maj sprinte."),
    ('wild-west-gun-game', 'EN', 'The publisher gives no control list for this game, so no keys are claimed here. What the page does record is in the fact row above: a desktop browser, a mouse and a keyboard.', "The publisher's how-to-play is short: the keyboard moves your cowboy, the mouse aims and shoots, and its one hint is to aim for the head for maximum damage. The fact row above records a desktop browser, a mouse and a keyboard."),
    ('wild-west-gun-game', 'AR', 'لا يقدّم الناشر قائمة تحكّم لهذه اللعبة، ولذلك لا مفاتيح تُذكر هنا. ما تسجّله الصفحة موجود في صف الحقائق أعلاه: متصفح على حاسب مكتبي، وفأرة ولوحة مفاتيح.', 'طريقة اللعب عند الناشر قصيرة: لوحة المفاتيح تحرّك راعي البقر، والفأرة تصوّب وتطلق، ونصيحته الوحيدة أن تصوّب إلى الرأس لأقصى ضرر. وصف الحقائق أعلاه يسجّل متصفحًا على حاسب مكتبي وفأرة ولوحة مفاتيح.'),
    ('wild-west-gun-game', 'FR', "L'éditeur ne fournit aucune liste de commandes pour ce jeu, donc aucune touche n'est annoncée ici. Ce que la page enregistre se trouve dans la ligne de faits ci-dessus : un navigateur sur ordinateur, une souris et un clavier.", "La méthode de l'éditeur tient en peu : le clavier déplace le cowboy, la souris vise et tire, et son unique conseil est de viser la tête pour un maximum de dégâts. La ligne de faits ci-dessus indique un navigateur sur ordinateur, une souris et un clavier."),
    ('1941-frozen-front', 'EN', 'It does not describe how either side plays, so this page does not either.', 'Its how-to-play does describe the shape of it: an isometric hexagonal map, action points that limit how far a unit moves, return fire once per turn, five unit types with the first three built for attacking and capturing and the last two for defence, and resupply that costs gold. This page does not claim a mission count, a campaign length or a difficulty curve, because those are not published.'),
    ('1941-frozen-front', 'AR', 'ولا يصف كيف يُلعب أي من الجانبين، فلا تصف هذه الصفحة ذلك.', 'لكن شرح طريقة اللعب يصف شكلها: خريطة سداسية متساوية القياس، ونقاط حركة تحدّ مما تقطعه الوحدة، وردّ نار تلقائي مرة واحدة في كل دور، وخمسة أنواع من الوحدات أول ثلاثة منها للهجوم والاحتلال والأخيران للدفاع، وإعادة تموين تُكلّف ذهبًا. ولا تدّعي هذه الصفحة عدد مهام ولا طول حملة ولا منحنى صعوبة، لأن ذلك غير منشور.'),
    ('1941-frozen-front', 'FR', "Il ne décrit pas comment se joue l'un ou l'autre, donc cette page ne le fait pas non plus.", "Sa rubrique de jeu, en revanche, en décrit la forme : une carte hexagonale isométrique, des points d'action qui limitent les déplacements, un tir de riposte une fois par tour, cinq types d'unités dont les trois premiers attaquent et capturent et les deux derniers défendent, et un réapprovisionnement qui coûte de l'or. Cette page ne revendique ni nombre de missions, ni longueur de campagne, ni courbe de difficulté, parce que rien de tout cela n'est publié."),
    ('turbo-dismounting', 'EN', "The publisher's own description is one line, a stickman crash game, and this page sticks to what that line and the title screen actually show.", "The publisher's description runs to four sentences, a stickman crash game built on ragdoll physics with courses to steer through and levels to unlock, and this page sticks to that, to the publisher's control notes and to what the title screen shows."),
    ('turbo-dismounting', 'EN', 'It is not for anyone who wants depth, and this page will not pretend otherwise: the publisher published almost nothing about it.', "It is not for anyone who wants depth, and this page will not pretend otherwise: the publisher's description is a short paragraph and its control notes three keys, and that is the whole of what is published about it."),
    ('turbo-dismounting', 'EN', 'Turbo Crash Test suits someone who wants a few seconds of physics comedy rather than a game to learn.', 'Turbo Dismounting suits someone who wants a few seconds of physics comedy rather than a game to learn.'),
    ('turbo-dismounting', 'AR', 'وصف الناشر نفسه سطر واحد: لعبة اصطدام ستيكمان، وهذه الصفحة تلتزم بما يقوله ذلك السطر وما تعرضه شاشة العنوان.', 'وصف الناشر أربع جمل: لعبة اصطدام ستيكمان مبنية على فيزياء الجسد المتراخي، بمسارات تُقاد عبرها ومستويات تُفتح، وهذه الصفحة تلتزم بذلك وبملاحظات الناشر عن التحكّم وبما تعرضه شاشة العنوان.'),
    ('turbo-dismounting', 'AR', 'ولا تناسب من يريد عمقًا، وهذه الصفحة لن تدّعي غير ذلك: الناشر لم ينشر عنها تقريبًا شيئًا.', 'ولا تناسب من يريد عمقًا، وهذه الصفحة لن تدّعي غير ذلك: وصف الناشر فقرة قصيرة وملاحظاته عن التحكّم ثلاثة مفاتيح، وهذا كل ما نُشر عنها.'),
    ('turbo-dismounting', 'FR', "La description de l'éditeur tient en une ligne, un jeu de crash avec un stickman, et cette page s'en tient à ce que cette ligne et l'écran titre montrent vraiment.", "La description de l'éditeur fait quatre phrases : un jeu de crash de stickman bâti sur une physique ragdoll, avec des parcours à traverser et des niveaux à débloquer, et cette page s'en tient à cela, aux notes de l'éditeur sur les commandes et à ce que montre l'écran titre."),
    ('turbo-dismounting', 'FR', "Il ne convient pas à qui cherche de la profondeur, et cette page ne prétendra pas le contraire : l'éditeur n'a presque rien publié dessus.", "Il ne convient pas à qui cherche de la profondeur, et cette page ne prétendra pas le contraire : la description de l'éditeur tient en un court paragraphe et ses notes de commandes en trois touches, et c'est tout ce qui est publié."),
    ('turbo-dismounting', 'FR', "Turbo Crash Test convient à qui veut quelques secondes de comédie physique plutôt qu'un jeu à apprendre.", "Turbo Dismounting convient à qui veut quelques secondes de comédie physique plutôt qu'un jeu à apprendre."),
    ('worms-zone', 'EN', 'There is no single-player mode in the description.', 'It also describes solo play inside the same arena, slithering around and eating what you find, and it lists four modes: Infinity, Time, Treasure Hunter and Seasonal.'),
    ('worms-zone', 'AR', 'ولا يذكر الوصف نمطًا فرديًا.', 'ويذكر أيضًا لعبًا فرديًا داخل الساحة نفسها، تتجول فيه وتأكل ما تجده، ويعدّد أربعة أنماط: Infinity وTime وTreasure Hunter وSeasonal.'),
    ('worms-zone', 'FR', 'La description ne mentionne aucun mode solo.', "Elle décrit aussi du jeu en solo dans la même arène, à slalomer en mangeant ce qu'on trouve, et elle liste quatre modes : Infinity, Time, Treasure Hunter et Seasonal."),
    ('brutal-zombies', 'EN', 'The publisher lists none. You play until the zombies get through, and how long you lasted is the result.', 'The publisher describes finishing the game as getting through all the levels and collecting all the weapons, and says nothing beyond that. You play until the zombies get through, and how long you lasted is the result.'),
    ('brutal-zombies', 'AR', 'لا يذكر الناشر نهاية. تلعب حتى يعبر الزومبي، وطول صمودك هو النتيجة.', 'يصف الناشر إتمام اللعبة بأنه المرور على كل المستويات وجمع كل الأسلحة، ولا يقول أكثر من ذلك. وتلعب حتى يعبر الزومبي، وطول صمودك هو النتيجة.'),
    ('brutal-zombies', 'FR', "L'éditeur n'en annonce aucune. Tu joues jusqu'à ce que les zombies passent, et ta durée de survie est le résultat.", "L'éditeur décrit l'achèvement du jeu comme le fait de traverser tous les niveaux et de réunir toutes les armes, et ne dit rien de plus. Tu joues jusqu'à ce que les zombies passent, et ta durée de survie est le résultat."),
    ('brutal-zombies', 'EN', "The publisher's description is one sentence, and it says exactly that: shoot hordes of zombies and try to survive to unlock new weapons.", "The publisher's own listing line says exactly that, in one sentence: shoot hordes of zombies and try to survive to unlock new weapons. Its game page goes further, with a paragraph of setting and a full how-to-play."),
    ('brutal-zombies', 'AR', 'وصف الناشر جملة واحدة تقول ذلك بالضبط: أطلق على حشود الزومبي وحاول أن تصمد لتفتح أسلحة جديدة.', 'وسطر الناشر في سجله يقول ذلك بالضبط في جملة واحدة: أطلق على حشود الزومبي وحاول أن تصمد لتفتح أسلحة جديدة. أما صفحته للعبة فتزيد على ذلك بفقرة عن الأجواء ودليل لعب كامل.'),
    ('brutal-zombies', 'FR', "La description de l'éditeur tient en une phrase et dit exactement cela : tirez sur des hordes de zombies et essayez de survivre pour débloquer de nouvelles armes.", "La ligne de l'éditeur dans sa fiche dit exactement cela, en une phrase : tirez sur des hordes de zombies et essayez de survivre pour débloquer de nouvelles armes. Sa page de jeu va plus loin, avec un paragraphe d'ambiance et une rubrique de jeu complète."),
    ('brutal-zombies', 'EN', 'There is no story in the record and no map detail, so nothing about either is claimed here.', 'The listing gives no story and no map detail, so nothing about either is claimed here.'),
    ('brutal-zombies', 'AR', 'لا قصة في السجل ولا تفصيل لخريطة، فلا يُدّعى شيء من ذلك هنا.', 'ولا يقدّم السجل قصة ولا تفصيلًا للخريطة، فلا يُدّعى شيء من ذلك هنا.'),
    ('brutal-zombies', 'FR', "Il n'y a pas d'histoire dans la fiche et aucun détail de carte, donc rien de tel n'est affirmé ici.", "La fiche ne donne ni histoire ni détail de carte, donc rien de tel n'est affirmé ici."),
    ('stickman-street-fighting', 'EN', 'This is a single-player fighting game with stick figures, and the publisher says so in one line: fight through the street levels and defeat the enemy stick fighters.', "This is a single-player fighting game with stick figures, and the publisher's listing line puts it plainly: fight through the street levels and defeat the enemy stick fighters. Its game page adds a full how-to-play with the keys."),
    ('stickman-street-fighting', 'AR', 'لعبة قتال لشخص واحد بمجسمات عصوية، ويقول الناشر ذلك في سطر: شق طريقك في مستويات الشارع واهزم المقاتلين العصويين.', 'لعبة قتال لشخص واحد بمجسمات عصوية، وسطر الناشر في سجله يقولها بوضوح: شق طريقك في مستويات الشارع واهزم المقاتلين العصويين. وتضيف صفحته للعبة دليل لعب كاملًا بالمفاتيح.'),
    ('stickman-street-fighting', 'FR', "C'est un jeu de combat solo avec des personnages bâtons, et l'éditeur le dit en une ligne : traversez les niveaux de rue et battez les combattants bâtons ennemis.", "C'est un jeu de combat solo avec des personnages bâtons, et la ligne de l'éditeur dans sa fiche le dit clairement : traversez les niveaux de rue et battez les combattants bâtons ennemis. Sa page de jeu ajoute une rubrique complète avec les touches."),
]


def main():
    bad, changed, already = [], 0, 0
    for slug, lang, old, new in DATA:
        p = ROOT / PAGES[lang].format(s=slug)
        if not p.exists():
            bad.append("%s %s: no file" % (slug, lang)); continue
        t = p.read_text(encoding="utf-8")
        n = t.count(old)
        if n:
            p.write_text(t.replace(old, new), encoding="utf-8")
            changed += 1
        elif new in t:
            already += 1
        else:
            bad.append("%s %s: old text not found: %s" % (slug, lang, old[:70]))
    print("changed=%d already=%d failed=%d" % (changed, already, len(bad)))
    for b in bad:
        print("  " + b)
    if bad:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
