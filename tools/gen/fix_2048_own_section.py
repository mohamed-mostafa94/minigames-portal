#!/usr/bin/env python3
"""The Arabic 2048 page says what our own build adds: a grid size you can choose.

One true thing, no more. The paragraph about what the wider grid changes is held until it has been
played, so this section carries the choice and stops there.
"""
import re
from pathlib import Path

PAGE = Path(__file__).resolve().parents[2] / "ar" / "game" / "2048" / "index.html"
HEAD = "ما تضيفه نسختنا"
SECTION = ('<h2 class="sec">%s</h2>\n'
           '<p>هذه نسخة مبنية لهذا الموقع وتعمل داخل المتصفح، وأهم ما فيها أنها تترك لك اختيار حجم '
           'الشبكة من الأزرار فوق اللوحة: كلاسيكية 4×4، أو أوسع 5×5.</p>' % HEAD)


def main():
    html = PAGE.read_text(encoding="utf-8")
    if HEAD in html:
        print("fix_2048_own_section: already there")
        return
    m = re.search(r'(<div class="article">.*?)(</div>)', html, re.S)
    if not m:
        raise SystemExit("fix_2048_own_section: no article container")
    html = html[:m.end(1)] + SECTION + "\n" + html[m.end(1):]
    PAGE.write_text(html, encoding="utf-8")
    print("fix_2048_own_section: section added")


if __name__ == "__main__":
    main()
