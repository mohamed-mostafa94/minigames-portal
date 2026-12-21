# tools/gen — اللي فاضل من النظام القديم

الموقع دلوقتي بيتبني من `generator/v3/build.py` بس (والبناء بيشتغل لوحده بعد أي حفظ).
السكربتات القديمة اللي كانت هنا (add_*.py و apply_*.py و audit_*.py و make_sitemaps.py ...) اتشالت يوم 21 ديسمبر 2026؛ لو احتجت حاجة منها هي موجودة في تاريخ git.

الملفات اللي فاضلة هنا لأن البناء أو الموقع بيقرا منها:
- `catalogue.json`: لستة الألعاب القديمة المسموح بيها. لعبة قديمة مش فيها مابتتبنيش. (الألعاب اللي بتنزل من اللوحة مش محتاجة تتكتب هنا.)
- `noindex_hold.json`: ألعاب متوقفة عن الأرشفة.
- `removed_slugs.json` و `gen_gone.py`: الألعاب المحذوفة؛ `functions/_middleware.js` بيرجّع لها 410.
- `exclusions.py`: المواضيع الممنوعة.

ماتضيفش ألعاب جديدة هنا ولا في `registry.json`: اللعبة الجديدة بتتضاف من اللوحة (/almostafa/) وبتظهر في كل القوايم والسايت ماب لوحدها.

مهم: `make_dist.py` و `unpublished.txt` هما أمر البناء بتاع Cloudflare Pages (Build command: `python3 tools/gen/make_dist.py`).
لو اتشالوا، Cloudflare مش هينشر أي تحديث. `unpublished.txt` فيه صفحات موجودة في git بس ماتتنشرش.
