#!/usr/bin/env python3
"""How much of a game page is its own body.

A page can exist, answer 200 and be indexed while its body is empty. On 15 Dec 2026
/game/the-visitor/ served index,follow in three languages with no div.article at all - no
prose, no figure, no FAQ - and every gate we had let it through, because none of them looked
for the body. The publish gate reads this module so a page with no body cannot be published,
whatever its registry row says (Main, 15 Dec 2026 23:00).

The body is div.article; a game page also carries its opening section in div.kh-openbody above
the player, and that section counts as the article's own first section.
"""
import re
from html.parser import HTMLParser

BODY_CLASSES = ("article", "kh-openbody")
SKIP_TAGS = ("script", "style", "noscript")


class _Body(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.inside = False
        self.depth = 0
        self.found = False
        self.skip = 0
        self.chunks = []

    def handle_starttag(self, tag, attrs):
        if tag in SKIP_TAGS:
            self.skip += 1
            return
        if tag != "div":
            return
        if self.inside:
            self.depth += 1
            return
        cls = (dict(attrs).get("class") or "").split()
        if any(c in BODY_CLASSES for c in cls):
            self.inside = True
            self.found = True
            self.depth = 1

    def handle_endtag(self, tag):
        if tag in SKIP_TAGS:
            if self.skip:
                self.skip -= 1
            return
        if tag == "div" and self.inside:
            self.depth -= 1
            if self.depth <= 0:
                self.inside = False

    def handle_data(self, data):
        if self.inside and not self.skip:
            self.chunks.append(data)


def article_words(html_text):
    """Words inside the page's own body divs. Zero when the page carries no body at all."""
    parser = _Body()
    try:
        parser.feed(html_text)
        parser.close()
    except Exception:
        pass
    text = re.sub(r"\s+", " ", " ".join(parser.chunks)).strip()
    return len(text.split()) if parser.found else 0
