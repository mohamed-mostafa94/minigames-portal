#!/usr/bin/env python3
"""Turn a reviewed FAQ CSV into a batch the applier reads.

The reviewer writes slug,lang,action,question,answer, with action append_faq or delete_faq.
The applier reads {slug, lang, kind, old, new}: old is the question, new is the answer, and
delete_faq carries no answer. This is the only place the two vocabularies meet, so the
reviewer's sheet never has to change shape.

    python3 tools/gen/faq_csv_to_batch.py <csv> <batch-name.json>
"""
import csv
import json
import pathlib
import sys

OUT = pathlib.Path(__file__).resolve().parent / "batches"
KIND = {"append_faq": "faq_add", "delete_faq": "faq_del"}


def main():
    src, name = sys.argv[1], sys.argv[2]
    rows = []
    for r in csv.DictReader(open(src, encoding="utf-8")):
        action = (r["action"] or "").strip()
        if action not in KIND:
            raise SystemExit("unknown action %r in %s" % (action, src))
        rows.append(dict(slug=r["slug"].strip(), lang=r["lang"].strip(), kind=KIND[action],
                         old=r["question"].strip(), new=(r["answer"] or "").strip(),
                         block="faq"))
    OUT.mkdir(exist_ok=True)
    (OUT / name).write_text(json.dumps(rows, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("%s: %d rows -> tools/gen/batches/%s" % (src.split("/")[-1], len(rows), name))


if __name__ == "__main__":
    main()
