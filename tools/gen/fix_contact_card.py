#!/usr/bin/env python3
"""The contact address is its own card, not a link buried in a sentence.

He pointed at the Arabic contact page: contact@boxgames.online was lost inside a paragraph. It is now a
card with a mail icon and the address in a heavier, larger weight, and the whole card is the mailto link,
so a tap opens the mail app. The sentence that used to carry the address keeps its meaning without it.
Arabic first: the card uses logical properties, so it mirrors correctly in RTL.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
MARK = 'data-fx="mailcard"'
CARD = ('<a class="mailcard" href="mailto:contact@boxgames.online">'
        '<svg class="mailcard-i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" '
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'
        '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4.5 7.5 12 13l7.5-5.5"/></svg>'
        '<span class="mailcard-a">contact@boxgames.online</span></a>')
AFTER = {
    "": "It is the only channel, and it reaches the same inbox for everything below. Write in English, Arabic or French; all three are read.",
    "ar": "هذا هو العنوان الوحيد، ويصل إلى الصندوق نفسه في كل ما يلي. اكتب بالعربية أو الإنجليزية أو الفرنسية، والثلاث تُقرأ.",
    "fr": "C'est le seul canal, et il mène à la même boîte pour tout ce qui suit. Écrivez en français, en anglais ou en arabe ; les trois sont lus.",
}
CSS = ('<style data-fx="mailcard">'
       '.mailcard{display:flex;align-items:center;gap:12px;margin:18px 0 12px;padding:16px 18px;'
       'border:1px solid var(--line);border-radius:16px;background:var(--card);color:var(--txt);'
       'text-decoration:none;line-height:1.25;word-break:break-word;box-shadow:0 2px 10px rgba(0,0,0,.06)}'
       '.mailcard:hover,.mailcard:focus-visible{border-color:var(--acc);outline:none}'
       '.mailcard-i{width:22px;height:22px;flex:0 0 auto;color:var(--acc)}'
       '.mailcard-a{font-weight:800;font-size:17px;letter-spacing:.2px}'
       '@media(max-width:430px){.mailcard{padding:14px 16px;gap:10px}.mailcard-a{font-size:16px}}'
       '</style>')


def main():
    n = 0
    for lang in ("", "ar", "fr"):
        p = (ROOT / lang if lang else ROOT) / "contact" / "index.html"
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        if 'class="mailcard"' in s:
            continue
        m = re.search(r'<p>[^<]*<a href="mailto:contact@boxgames\.online">[^<]*</a>[^<]*</p>', s)
        if not m:
            print("no paragraph found in", p)
            continue
        s = s[:m.start()] + CARD + "<p>" + AFTER[lang] + "</p>" + s[m.end():]
        if MARK not in s:
            s = s.replace("</head>", CSS + "</head>", 1)
        p.write_text(s, encoding="utf-8")
        n += 1
    print("fix_contact_card: %d contact pages" % n)


if __name__ == "__main__":
    main()
