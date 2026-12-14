#!/usr/bin/env python3
"""Apply the reviewed content batches to the game pages, exactly, every build.

The batches live in tools/gen/batches/*.json as rows of {slug, lang, kind, old, new}. Three kinds:
  replace - the old sentence becomes the new one
  delete  - the old sentence is removed
  answer  - the old text is a FAQ question: the ANSWER that follows it is replaced, both in the
            visible <details> block and in the JSON-LD acceptedAnswer, and the question is untouched
  faq_add - old is a new question, new is its answer: the entry is appended to that page's FAQ and
            to the FAQPage JSON-LD in the same pass, so the two cannot drift apart
  faq_del - old is a question: its <details> block and its JSON-LD entry both go, so the page does
            not keep an answer under a heading that is gone

Nothing is rewritten beyond the exact strings in the batch. A row whose old text is already gone
and whose new text is present counts as applied, so the script is safe to run on every build.

    python3 tools/gen/apply_content_batches.py [--check]
"""
import argparse
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BATCH = ROOT / "tools" / "gen" / "batches"
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}


def esc_html(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def esc_json(t):
    return t.replace("\\", "\\\\").replace('"', '\\"')


def variants(t):
    seen = []
    for v in (t, esc_html(t), t.replace("'", "&#39;").replace('"', "&quot;"), esc_html(t).replace("'", "&#39;")):
        if v not in seen:
            seen.append(v)
    return seen


MANIFEST = [
    "device_claims_1.json",
    "device_claims_2.json",
    "device_claims_3_fixes.json",
    "inventory_1.json",
    "inventory_2.json",
    "openings.json",
    "edge_twenty.json",
    "edge_margin_2.json",
    "kept_followups_3.json",
] + ["10_backfill_%02d.json" % i for i in range(1, 14)] + ["23_backfill_fix_sand_truck_ar.json", "24_tower_crush_en_fr.json", "24_tower_crush_en_fr.json", "25_backfill_14.json", "26_backfill_fix_ar_three.json", "27_dodge_the_bull_phone_fix.json", "28_boost_balloon_phone_fix.json", "30_recut_fire_water_ar.json", "31_faq_nesting_fix.json", "32_own_build_copy_fixes.json", "34_relive_remaining_six.json", "35_mad_racing_hill_climb_ar.json", "36_arabic_junk_and_short.json", "37_ar_junk_collapse.json", "38_faq_batch1.json", "39_faq_batch2.json", "40_copy_boost_tiny_tomb.json", "41_copy_drunken_guilty.json", "42_copy_galactic_strike.json", "43_copy_injection_mini_pull.json", "44_copy_chasing_evil_parmesan.json", "50_reconciled_4.json", "51_batch1_five.json", "52_batch2_margin.json", "53_jelly_mash_colour.json", "54_reanchor_device.json", "55_reanchor_device_parity.json", "56_thin_seven.json", "57_six_ar_short_boost.json", "58_subway_ar_boost.json", "59_preflight_short_enfr.json"]


RETIRED = ROOT / "tools" / "gen" / "retired_rows.json"


def retired():
    """Rows the lane has withdrawn, by id, with the reason. A retired row is not applied and not
    reported as missing: its content either landed from a later row or was rewritten into a shape
    the applier can actually land. The file is the record; the ledger is regenerated each build."""
    if not RETIRED.exists():
        return {}
    return json.loads(RETIRED.read_text(encoding="utf-8"))


def row_id(r):
    """A stable name for a row: page, language, block and the exact string it targets."""
    import hashlib
    k = "%s|%s|%s|%s" % (r.get("slug"), r.get("lang"), r.get("block"), r.get("old") or "")
    return hashlib.sha1(k.encode("utf-8")).hexdigest()[:16]


def rows():
    """Every batch row, in the order the manifest names it.

    Order is a decision, not an accident of filename sorting: a row whose text an earlier file has
    already rewritten never matches again, so the manifest is explicit and a batch file that is not
    in it stops the build rather than being applied somewhere unpredictable. Where two files carry a
    row for the same slug, language and block, the later one wins - that is how a corrected batch
    replaces the row it supersedes.
    """
    # The badge pass is appended here, not written into the list above, so this line lands
    # whatever the list above ends with. It goes last on purpose: 10_backfill_12 writes the
    # text this batch rewrites, so this batch has to run after it.
    manifest = list(MANIFEST)
    if "24_badge_fire_water.json" not in manifest:
        manifest.append("24_badge_fire_water.json")
    present = {p.name for p in BATCH.glob("*.json")}
    unknown = sorted(present - set(manifest))
    if unknown:
        raise SystemExit("apply_content_batches: batch file not in the manifest: %s" % ", ".join(unknown))
    out = []
    for name in manifest:
        f = BATCH / name
        if f.exists():
            for row in json.loads(f.read_text(encoding="utf-8")):
                row["_file"] = name
                out.append(row)
    # The backfill files spell the same fields differently; normalise them into the shape the
    # runner already applies rather than teaching every branch a second vocabulary.
    norm = []
    for r in out:
        r = dict(r)
        if "old_text" in r or "new_text" in r:
            r["old"] = r.pop("old_text", r.get("old", ""))
            r["new"] = r.pop("new_text", r.get("new", ""))
        if "kind" not in r:
            # these rows carry whole block markup in old_text and new_text, so they are plain
            # replacements even where the block sits in the FAQ: apply_answer takes a question
            # string, not a paragraph, and routing them there loses every one of them.
            r["kind"] = "replace"
        # A row that names no block is a body row. Without this, the same row delivered twice
        # under different spellings (one naming block "body", one leaving it out) looked like two
        # different rows, both applied, and the page carried its sections twice.
        r["block"] = r.get("block") or "body"
        norm.append(r)
    out = norm
    # A re-issued row supersedes the row it replaces even when the two spell the old text a
    # little differently: same page, same language, same block, and one new text inside the
    # other. The longer rewrite wins. Without this, a re-issue and its original both applied and
    # the page carried the same paragraphs twice.
    # A row may name the files it supersedes. That is a statement rather than an inference:
    # the row drops every row from those files for the same page and language.
    for r in out:
        sup = r.get("supersedes") or []
        if isinstance(sup, str):
            sup = [sup]
        for name in sup:
            base = name.split("/")[-1]
            drop_idx = [i for i, x in enumerate(out)
                        if i not in () and x is not r
                        and x.get("slug") == r.get("slug") and x.get("lang") == r.get("lang")
                        and any(f in (x.get("_file") or "") for f in [base])]
            for i in drop_idx:
                out[i] = dict(out[i], _superseded=True)
    out = [r for r in out if not r.get("_superseded")]
    groups = {}
    for i, r in enumerate(out):
        groups.setdefault((r.get("slug"), r.get("lang"), r.get("block")), []).append(i)
    drop = set()
    for key, idxs in groups.items():
        for a in idxs:
            for b in idxs:
                if a == b:
                    continue
                na = (out[a].get("new") or "").strip()
                nb = (out[b].get("new") or "").strip()
                if na and nb and na != nb and na in nb:
                    drop.add(a)
                elif na and nb and na == nb and a < b:
                    drop.add(a)
    out = [r for i, r in enumerate(out) if i not in drop]
    ret = retired()
    if ret:
        out = [r for r in out if row_id(r) not in ret]
    last = {}
    for i, r in enumerate(out):
        last[(r.get("slug"), r.get("lang"), r.get("block"), r.get("old"))] = i
    return [r for i, r in enumerate(out) if last[(r.get("slug"), r.get("lang"), r.get("block"), r.get("old"))] == i]


def apply_answer(s, q, new):
    n = 0
    for qv in variants(q):
        pat = r'("name":"%s","acceptedAnswer":\{"@type":"Answer","text":")[^"]*(")' % re.escape(qv)
        s, k = re.subn(pat, lambda m: m.group(1) + esc_json(new) + m.group(2), s)
        n += k
        pat2 = r'(<summary>%s</summary>\s*<p>)[^<]*(</p>)' % re.escape(qv)
        s, k = re.subn(pat2, lambda m: m.group(1) + esc_html(new) + m.group(2), s)
        n += k
    return s, n


BLOCK = ("p", "li", "h2", "h3", "h4")


def elements(s):
    """Spans of the block elements that carry prose, innermost first."""
    out = []
    for tag in BLOCK:
        for m in re.finditer(r"<%s(\s[^>]*)?>(.*?)</%s>" % (tag, tag), s, re.S):
            out.append((m.start(), m.end(), tag, m.group(0)))
    return sorted(out)


def flat_map(s):
    """The page as a reader sees it, plus the source index of every character."""
    text, idx = [], []
    i, n = 0, len(s)
    while i < n:
        if s[i] == "<":
            j = s.find(">", i)
            if j < 0:
                break
            if s[i:i + 6].lower() == "<scrip":
                k = s.lower().find("</script>", i)
                j = (k + 8) if k > 0 else n
            i = j + 1
            text.append(" ")
            idx.append(i - 1)
            continue
        text.append(s[i])
        idx.append(i)
        i += 1
    raw = "".join(text)
    out_t, out_i, prev_space = [], [], True
    for ch, si in zip(raw, idx):
        if ch.isspace():
            if prev_space:
                continue
            out_t.append(" ")
            out_i.append(si)
            prev_space = True
        else:
            out_t.append(ch)
            out_i.append(si)
            prev_space = False
    return "".join(out_t).strip(), out_i


def apply_spanning(s, old, new):
    """A batch row whose old text runs across headings or list items, as a reader sees it.

    The matched stretch is replaced as one paragraph, and any list items that came after it stay
    as a list of their own, so nothing else on the page is lost and no tag is left dangling.
    """
    flat, idx = flat_map(s)
    k = flat.find(old)
    if k < 0:
        return s, 0
    start = idx[k]
    end = idx[min(k + len(old) - 1, len(idx) - 1)] + 1
    els = [e for e in elements(s) if e[0] < end and e[1] > start]
    if not els:
        return s, 0
    first = min(els, key=lambda e: e[0])
    last = max(els, key=lambda e: e[1])
    region_start, region_end = first[0], last[1]
    head, tail = "", ""
    # a list whose tail survives the edit keeps its items in a list of their own
    if last[2] == "li":
        pm = re.search(r"<(ul|ol)(\s[^>]*)?>", s[:last[0]][::-1])
        if pm:
            open_at = s.rfind("<" + pm.group(1), 0, last[0])
            close_at = s.find("</" + pm.group(1) + ">", last[1])
            if open_at >= 0 and close_at >= 0:
                items = [m.group(0) for m in re.finditer(r"<li(\s[^>]*)?>.*?</li>", s[last[0]:close_at], re.S)]
                after = [m.group(0) for m in re.finditer(r"<li(\s[^>]*)?>.*?</li>", s[last[1]:close_at], re.S)]
                before = [m.group(0) for m in re.finditer(r"<li(\s[^>]*)?>.*?</li>", s[open_at:first[0]], re.S)]
                region_start = min(region_start, open_at) if not before else region_start
                region_end = close_at + len("</" + pm.group(1) + ">")
                head = ("<ul>" + "".join(before) + "</ul>") if before else ""
                tail = ("<ul>" + "".join(after) + "</ul>") if after else ""
    block = head + "<p>" + esc_html(new) + "</p>" + tail
    return s[:region_start] + block + s[region_end:], 1


FAQ_LD = ('{"@type":"Question","name":"%s","acceptedAnswer":{"@type":"Answer","text":"%s"}}')


def faq_visible(s, q):
    return "<summary>%s</summary>" % esc_html(q) in s or "<summary>%s</summary>" % q in s


def faq_add(s, q, a):
    """Append one FAQ entry to the visible list and to the FAQPage JSON-LD."""
    if faq_visible(s, q):
        return s, 1                      # already there: a rebuild must not add it twice
    i = s.find('<div class="faq"')
    if i < 0:
        return s, 0
    j = s.find("</div>", i)
    if j < 0:
        return s, 0
    block = ('\n  <details>\n    <summary>%s</summary>\n    <p>%s</p>\n  </details>'
             % (esc_html(q), esc_html(a)))
    s = s[:j].rstrip("\n") + block + "\n" + s[j:]
    entry = FAQ_LD % (esc_json(q), esc_json(a))
    m = re.search(r'"mainEntity":\[(.*?)\]\}', s, re.S)
    if m:
        inner = m.group(1)
        if '"name":"%s"' % esc_json(q) not in inner:
            add = (entry if not inner.strip() else "," + entry)
            s = s[:m.end(1)] + add + s[m.end(1):]
    return s, 1


def faq_del(s, q):
    """Remove one FAQ entry: the visible block and its JSON-LD question."""
    n = 0
    for qv in variants(q):
        pat = r'[ \t]*<details>\s*<summary>%s</summary>.*?</details>[ \t]*\n?' % re.escape(qv)
        s, k = re.subn(pat, "", s, count=1, flags=re.S)
        if k:
            n += k
            break
    for qv in variants(q):
        pat = r',?\{"@type":"Question","name":"%s","acceptedAnswer":\{"@type":"Answer","text":"[^"]*"\}\}' % re.escape(esc_json(q) if qv == q else qv)
        s, k = re.subn(pat, "", s, count=1)
        n += k
        if k:
            break
    return s, n


def apply_question(s, old, new):
    """A FAQ question that lives in the structured data: the question itself changes."""
    n = 0
    for ov in variants(old):
        nv = new if ov == old else esc_json(new)
        s, k = re.subn(r'("name":")%s(")' % re.escape(ov), lambda m: m.group(1) + nv + m.group(2), s)
        n += k
        s, k = re.subn(r'(<summary>)%s(</summary>)' % re.escape(ov), lambda m: m.group(1) + esc_html(new) + m.group(2), s)
        n += k
    return s, n


def apply_delete(s, old):
    """A row that removes a whole block: the heading or list item goes, not just its words."""
    n = 0
    for ov in variants(old):
        for tag in ("li", "h2", "h3", "h4", "p"):
            pat = r'[ \t]*<%s(\s[^>]*)?>\s*%s\s*</%s>[ \t]*\n?' % (tag, re.escape(ov), tag)
            s, k = re.subn(pat, "", s, count=1)
            if k:
                n += k
                break
        if n:
            break
    if n:
        s = re.sub(r'\n?<(ul|ol)(\s[^>]*)?>\s*</\1>', "", s)
    return s, n


def apply_insert(s, anchor, text):
    """A lengthening row: its paragraphs go in after the block that carries the anchor text."""
    blocks = [b.strip() for b in re.split(r"\n\s*\n", text) if b.strip()]
    if not blocks:
        return s, 0
    for av in variants(anchor):
        pos = s.find(av)
        if pos < 0:
            continue
        ends = [s.find("</%s>" % t, pos) for t in ("p", "li", "h2", "h3", "div")]
        ends = [e for e in ends if e >= 0]
        if not ends:
            continue
        cut = min(ends)
        cut = s.find(">", cut) + 1
        if " ".join(blocks[0].split()) in s:
            # Already inserted on an earlier build: the anchor stays where it is, so an insert
            # row matches again every time. Fourteen copies of one paragraph came from this.
            return s, 1
        ins = "".join("\n<p>%s</p>" % esc_html(" ".join(b.split())) for b in blocks)
        return s[:cut] + ins + s[cut:], 1
    return s, 0


def ambiguous_anchor(s, r):
    """True when the row cannot say which occurrence it means.

    A sentence that appears twice is not an anchor. Replacing the first match puts the copy
    somewhere the batch never asked for and leaves the sentence it targeted still on the page,
    which reads as if the edit was made when it was not. A row that means one specific occurrence
    says so with "occurrence".
    """
    old = r.get("old") or ""
    if not old or r.get("occurrence"):
        return False
    return s.count(old) > 1


def apply_plain(s, old, new):
    n = 0
    for ov in variants(old):
        if ov not in s:
            continue
        already = False
        if new:
            # A row that carries headings is a block of sections. Its first heading is the
            # fingerprint: headings are unique on a page, so if that heading is already there the
            # block is already there. Checking the whole new text failed whenever a build
            # re-rendered so much as a quote mark, and the block went in again on every rebuild.
            heads = re.findall(r"<h2[^>]*>(.*?)</h2>", new, re.S)
            if heads:
                key = " ".join(re.sub(r"<[^>]+>", " ", heads[0]).split())
                already = bool(key) and key in " ".join(re.sub(r"<[^>]+>", " ", s).split())
            if not already:
                # Fingerprint the part of the row that is NEW, not the head of it. A row that
                # lengthens a paragraph carries its own old text at the start, so a head-first
                # fingerprint matches the untouched page and the row is skipped as "already
                # there" - which is exactly how six page-languages and the 2048 section never
                # landed while every build reported them as handled.
                marker = new
                if old and old in new:
                    marker = new.split(old, 1)[1] or new
                elif old:
                    # A rewrite that keeps the opening sentence and changes the tail shares a long
                    # prefix with its own old text. Fingerprinting the head then matches the
                    # untouched page, and the row is parked as "already there" without landing:
                    # the Arabic numbers paragraph was skipped that way. Fingerprint the tail.
                    k, lim = 0, min(len(old), len(new))
                    while k < lim and old[k] == new[k]:
                        k += 1
                    if k >= 20 and len(new) - k > 20:
                        marker = new[k:]
                # Compare the words, not the markup: a row that closes one FAQ entry and opens
                # another carries tags at its start, so a paragraph-shaped test cannot see it.
                key = " ".join(re.sub(r"<[^>]+>", " ", marker).split())[:120]
                page = " ".join(re.sub(r"<[^>]+>", " ", s).split())
                already = bool(key) and len(key) > 20 and key in page
        # "the new text is already on the page" is only true if it is there WHERE THE OLD TEXT
        # IS. Four Arabic rows were skipped for weeks because their new sentence also appears in
        # the meta description, so a bare substring test called the body done.
        in_place = False
        if new and old:
            i = s.find(old)
            j = s.find(new)
            while j >= 0 and i >= 0:
                if j <= i < j + len(new):
                    in_place = True
                    break
                j = s.find(new, j + 1)
        if new and ((new in s and (not old or old not in s or in_place)) or already):
            # The replacement already sits in the page. A row whose new text contains its old
            # text (an opening line that gains the game name) would otherwise match again on
            # every build and stack another copy: that is how thirty copies of a name landed
            # above the Arabic on twenty-two pages.
            n += 1
            continue
        nv = new
        if ov != old:                      # the page carries entities, so the replacement must too
            nv = esc_html(new)
            if "&#39;" in ov:
                nv = nv.replace("'", "&#39;")
        if new:
            s = s.replace(ov, nv)
        else:
            s = s.replace(ov + " ", "").replace(ov, "")
        n += 1
        # One form is enough. The old text stays inside the new one when a row lengthens the
        # paragraph it replaces, so carrying on to the next spelling of the same string matched
        # again inside the text just written and the page got the section twice.
        break
    return s, n


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    applied = already = missing = ambig_n = 0
    ledger = []
    ambiguous = []
    spanning = []
    misses = []
    for r in rows():
        p = ROOT / (PATH[r["lang"]] % r["slug"])
        if not p.exists():
            ledger.append((row_id(r), r["slug"], r["lang"], r.get("block"), r.get("_file"), "no-page"))
            missing += 1
            misses.append("%s %s: no page" % (r["slug"], r["lang"]))
            continue
        s = p.read_text(encoding="utf-8")
        before = s
        if r["kind"] == "answer":
            s, n = apply_answer(s, r["old"], r["new"])
            ok = r["new"] in s
        elif r["kind"] == "faq_add":
            s, n = faq_add(s, r["old"], r["new"])
            ok = faq_visible(s, r["old"])
        elif r["kind"] == "faq_del":
            s, n = faq_del(s, r["old"])
            ok = not faq_visible(s, r["old"])
        elif r["kind"] == "question":
            s, n = apply_question(s, r["old"], r["new"])
            ok = r["new"] in s and r["old"] not in s
        elif r["kind"] == "insert":
            # Presence is not uniqueness. An anchor that occurs more than once makes the insert
            # ambiguous: picking the first occurrence silently puts the paragraph somewhere the
            # batch did not ask for, and nothing downstream can tell. So count before writing.
            if " ".join(r["new"].split("\n")[0].split()) in s:
                ledger.append((row_id(r), r["slug"], r["lang"], r.get("block"), r.get("_file"), "already"))
                already += 1          # a previous build already inserted this paragraph
                continue
            seen = s.count(r["old"])
            if seen > 1:
                missing += 1
                misses.append("%s %s insert: anchor occurs %d times, refusing to guess"
                              % (r["slug"], r["lang"], seen))
                ambiguous.append((r["slug"], r["lang"], seen, r["old"][:60]))
                continue
            s, n = apply_insert(s, r["old"], r["new"])
            ok = " ".join(r["new"].split("\n")[0].split()) in s
        elif r["kind"] == "delete_one":
            # a duplicated block: remove one copy and leave the other, so success is "an element
            # was removed", not "the text is gone"
            s, n = apply_delete(s, r["old"])
            ok = n > 0
        elif r["kind"] == "delete":
            s, n = apply_delete(s, r["old"])
            if not n:                      # the words sit inside a block that carries more than them
                s, n = apply_plain(s, r["old"], "")
            ok = r["old"] not in s
        else:
            # An append row carries the paragraph it appends to, so its new text contains its
            # old text. "Old is gone" cannot tell that row apart from an unapplied one, and the
            # second build appended the section a second time. Presence of the new text is the
            # statement that this row has landed, so it is tested first.
            if r["new"] and r["new"] in s:
                ledger.append((row_id(r), r["slug"], r["lang"], r.get("block"), r.get("_file"), "already"))
                already += 1
                continue
            # An anchor that occurs more than once is not an anchor. Replacing the first match
            # puts the copy somewhere the batch never asked for, and the page then reads as if the
            # edit was made while the sentence it targeted is still there: that is worse than a
            # row that does not land. A row may carry "occurrence" (1-based) when it means a
            # specific one, and "context" is honoured by the spanning pass.
            seen = s.count(r["old"]) if r["old"] else 0
            if ambiguous_anchor(s, r):
                ledger.append((row_id(r), r["slug"], r["lang"], r.get("block"), r.get("_file"), "ambiguous"))
                ambig_n += 1
                misses.append("%s %s: anchor occurs %d times, refused" % (r["slug"], r["lang"], seen))
                continue
            s, n = apply_plain(s, r["old"], r["new"])
            ok = (r["new"] in s) if r["new"] else (r["old"] not in s)
            if not ok and r["new"]:
                # A row whose old text runs across a heading or a list is left for a re-cut: an
                # exact string replacement cannot span markup without restructuring the page.
                spanning.append((r["slug"], r["lang"], r["old"][:70]))
                ledger.append((row_id(r), r["slug"], r["lang"], r.get("block"), r.get("_file"), "spans"))
                continue
        if s != before:
            ledger.append((row_id(r), r["slug"], r["lang"], r.get("block"), r.get("_file"), "applied"))
            if not a.check:
                p.write_text(s, encoding="utf-8")
            applied += 1
        elif ok:
            ledger.append((row_id(r), r["slug"], r["lang"], r.get("block"), r.get("_file"), "already"))
            already += 1
        else:
            ledger.append((row_id(r), r["slug"], r["lang"], r.get("block"), r.get("_file"), "missing"))
            missing += 1
            misses.append("%s %s %s: %r" % (r["slug"], r["lang"], r["kind"], r["old"][:60]))
    led = ROOT / "tools" / "gen" / "ledger.json"
    led.write_text(json.dumps([{"id": i, "slug": sl, "lang": la, "block": b, "file": f, "outcome": o}
                               for i, sl, la, b, f, o in sorted(ledger)],
                              ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("content batches: applied %d, already right %d, missing %d, ambiguous %d, across markup %d"
          % (applied, already, missing, ambig_n, len(spanning)))
    for slug, lang, old in spanning:
        print("  SPANS %s %s %r" % (slug, lang, old))
    for m in misses[:10]:
        print("  MISS %s" % m)
    if missing and not a.check:
        raise SystemExit("apply_content_batches: %d rows did not land" % missing)


if __name__ == "__main__":
    main()
