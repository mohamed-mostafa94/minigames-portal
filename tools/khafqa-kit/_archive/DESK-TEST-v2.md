# اختبار الباقة — `kh_publish` v1.1.12 + `kh_pub_guard` v1.8.25 + `pub_one` محدّث + `kh_spacing_check` v5.4

**ده الإصدار ٢ (11 ديسمبر 2026): بيحل مكان DESK-TEST-v1.1.11.** الصفّين ١ و٣ في جدول التغييرات تحت كانوا بيقولوا «مفيش فلاج `--slug`»، وده بقى غلط في v1.1.12 — اتصلّحوا مكانهم. وكل «15 دقيقة» للتباعد بقت **14**، و`LANG GAP` بقى **REJECTED** مش WARN. الباقي زي ما هو.

**الإصدار ده بيحل مكان DESK-TEST-v1.1.9** (فرق واحد بس: قاعدة الكريدت بقت «ميتا أو بلوك في المتن»، البند ٩ تحت). **وبيحل مكان DESK-TEST-v1.1.6.** خمس خطوات في النسخة القديمة كانت بتوصف سلوك مش موجود في الأداة، وده كان بيخلي أي ديسك يعدّي الاختبار وهو شايف FAIL مش بتاعه. كل بند اتصلّح، واللي مش موجود في الأداة اتكتب صريح.

**قاعدة:** كل الأوامر على **بوست تجريبي جديد**. مفيش أي لمس لأي بوست حقيقي.
**قاعدة إلزامية لكل الديسكات (12 ديسمبر 2026، 03:45): ممنوع نشر من غير تصنيف، والحارس في `rest_publish`.** أي payload مفيهوش `categories`، أو `categories: []`، أو `categories: [1]` → الأداة تخرج بكود **2** برسالة `التصنيف ناقص` **قبل** أي POST وقبل رفع صورة الغلاف. `kh_publish --create` بيمنعها من زمان؛ دلوقتي المسار المباشر (`rest_publish` و`pub_one → rest_publish`) بيمنعها كمان.

**ابعت المخرَج الخام زي ما هو** (مش ملخص) لكل خطوة، وأي FAIL كامل في مرفق.

---

## اللي اتغيّر عن النسخة القديمة (v1.1.6)

| # | النسخة القديمة كانت بتقول | اللي بيحصل فعلًا في v1.1.12 | الخطوة الجديدة |
|---|---|---|---|
| ١ | الخطوة ٢ بتمرّر `--slug` | **`--slug` موجود في v1.1.12.** بدون فلاج: السلَغ يتشتق من العنوان؛ وعنوان عربي مفيهوش حروف لاتينية = STOP وكود 4 قبل أي طلب شبكة | الخطوة ٢ بتمرّر `--slug` صريح (خطوة ٢) |
| ٢ | مسار المسودة مبيتحكمش بالتباعد، والخطوة ٢ المفروض ترجع 0 | **مسار المسودة بيعدّي على البوابة والجارد وفحص التباعد.** بيرجع 0 أو 2 أو 7 حسب اللي وقف، **والمسودة بتتعمل قبل الوقفة** | خطوة ٢ بتقيس إن المسودة اتعملت، مش رقم الخروج (خطوة ٢) |
| ٣ | عنوان عربي من غير سلَغ = STOP فيه «مرّر --slug لاتيني صريح» | **رجع تاني في v1.1.12:** عنوان عربي بدون `--slug` = STOP وكود 4 والرسالة فيها `--slug` وأمثلة. وبعد الإنشاء: سلَغ مش `^[a-z0-9-]+$` = `SLUG FAIL` وكود غير صفر | الخطوة بتتحقق من السلَغ اللي رجع من الموقع (خطوة ٣) |
| ٤ | `--dry` بيقيس الدقيقة المستديرة بس | **`--dry` بيعدّي على فحص التباعد كمان**، فبيرجع 7 لو السلوت مش نضيف — مش بسبب الدقيقة | الدقيقة المستديرة بقت تتقاس على الدالة نفسها من غير شبكة (خطوة ٥) |
| ٥ | الخطوة ٦ بتستخدم `--wait-slot` | **مفيش فلاج `--wait-slot`.** الإمساك بالسلوت شغل الجارد والسيرفر، مش الأداة | اتشالت، ومكانها فحص فجوة السلَغ (خطوة ٦) |
| ٦ | الخطوة ١ PASS لو السطر فيه `(ar, site-wide)` | الصيغة دي مش موجودة في النسخة اللي بتنزل. السطر بيقول `in ar` وبعدها `above the 14 min minimum` أو `only X min after` | معيار الخطوة ١ اتغيّر (خطوة ١) |
| ٧ | — | **`kh_pub_guard` v1.8.25 بيرفض أي متن مفيهوش بلوك المحرر** (`kh-review`). أول محاولة اختبار قديمة اتقفلت بسببه | المتن الجاهز تحت فيه البلوك، وممنوع تشيله (٠.١) |
| ٨ | — | **القالب بيضيف بلوك الكريدت من ميتا `_td_credit` بس.** لو الميتا فاضية مفيش بلوك خالص، والنشر بيكمّل عادي (ده سبب 16361 و16364) | خطوة جديدة إجبارية: الكريدت قبل النشر (٠.٣) |
| ٩ | ٠.٣ كانت بتقول «الميتا لازم تكون مليانة» | **الميتا مش الطريقة الوحيدة.** جرد ٧ أيام على ٨٣٩ بوست: ٧٣٣ ميتا فاضية، منهم ٢٩ بس بلا بلوك في المتن. الديسكات بتكتب سطر الكريدت في المتن، والأداة دلوقتي بتقبل الاتنين | ٠.٣ اتغيّرت: الكريدت في الميتا **أو** بلوك `kh-credit` في المتن، والمرفوض هو الاتنين فاضيين (٠.٣) |

**لو لقيت تعارض تاني:** ابعته بنفس الشكل: النص بيقول إيه / اللي حصل فعلًا / الأمر اللي عملته.

---

## ٠. البصمة والمسارات

```bash
md5sum /downloads/kh_publish.py /downloads/kh_pub_guard.py /downloads/kh_spacing_check.py \
       /downloads/kh_review_gate.py /downloads/kh_upload_cover.py /downloads/kh_unpublish.py
```

| الملف | البصمة المتوقعة | بايت |
|---|---|---|
| `kh_publish.py` | `1e18e34e8cfc04c7d313f87d13203ac4` | 54,080 |
| `kh_pub_guard.py` | `8372daad408e55261425d2072c17b0fd` | 97,090 |
| `kh_spacing_check.py` | `2d56b7cd361cc15b41723b072e0dd79d` | 18,136 |
| `pub_one.py` | `a8732d76a78884957b24eaddf54cd0ef` | 7,448 |
| `kh_review_gate.py` | `0444974651132b6b7b9ce450d6c77ed1` | 47,629 |
| `kh_upload_cover.py` | `f8dd51bf79217eecf7fa0be99c676289` | 11,215 |
| `kh_unpublish.py` | `86bcef6da1eb25c02a270d26c5e9979a` | 6,297 |

**لو أي بصمة مش مطابقة: وقف، متكملش، وبلّغ main.**

كل أمر `--create`/`--post` تحت بيحدد `--gate` و`--guard` و`--upload` صراحةً بمسارات `/downloads/...` — المسار الصريح بيمنع اختبار يعدّي على أداة غلط.

---

## ٠.١ ملفات الاختبار (مرة واحدة)

```bash
cat > /tmp/qa_body.html <<'HTML'
<p>ده متن تجريبي داخلي مكتوب مخصوص لاختبار أدوات النشر. مش للنشر ومش تابع لأي مقال حقيقي، والغرض الوحيد منه إن الأدوات تعدّي على بوست كامل الشكل من غير ما نلمس أي مقال منشور على الموقع.</p>
<h2>إيه اللي بيتقاس في الاختبار</h2>
<p>الاختبار بيقيس التباعد بين البوستات ودقيقة النشر وتوكن سطر المراجعة. كل خطوة ليها نتيجة PASS أو FAIL مكتوبة بالنص عشان محدش يفسّرها على مزاجه.</p>
<table><thead><tr><th>الحاجة</th><th>المتوقع</th></tr></thead><tbody><tr><td>التباعد</td><td>14 دقيقة على الأقل</td></tr><tr><td>الدقيقة</td><td>مش مستديرة</td></tr></tbody></table>
<p>الجدول اللي فوق جزء من المتن عن قصد، لأن البوابة بترفض أي مقال مفيهوش عنصر أصلي زي جدول أو اقتباس. ده مش تفصيلة شكلية: المقال اللي بيتنشر من غير عنصر أصلي بيتحوّل لكتلة نص واحدة على الموبايل، والقارئ بيسيبها في أول شاشة.</p>
<p>اللي بيعمل الاختبار لازم يقرا المخرَج الخام لكل خطوة، مش آخر سطر بس. الأدوات بتطبع سطور كتير، ومنها سطور معلومات مش أخطاء، والفرق بين المعلومات والتحذيرات والرفض هو اللي بيحدد النتيجة.</p>
<p>آخر حاجة: البوست التجريبي ده لازم يرجع مسودة أو يتشال في آخر الاختبار. ممنوع يفضل منشور، وممنوع يتشال بـDELETE من REST.</p>
<p class="kh-credit">تصميم الغلاف: خفقة</p>
<p class="kh-review"><small>المحرر المسؤول: يوسف عادل — آخر تحديث {{STAMP}}</small></p>
HTML

cat > /tmp/qa_lead.txt <<'TXT'
متن تجريبي داخلي لاختبار أدوات النشر، بيقيس التباعد ودقيقة النشر وتوكن سطر المراجعة، ومش للنشر ولا تابع لأي مقال حقيقي على الموقع.
TXT

cat > /tmp/qa_meta.json <<'JSON'
{"_kh_title": "اختبار أدوات النشر — متن تجريبي داخلي", "_kh_kw": "اختبار أدوات النشر", "_kh_desc": "متن تجريبي داخلي لاختبار أدوات النشر على مسودة، مش للنشر.", "_td_src": "خفقة | https://khafqa.com", "_td_credit": "تصميم الغلاف: خفقة"}
JSON

cp <أي صورة jpg/png/webp موجودة عندك> /tmp/qa_cover.jpg
```

- **البلوكين الأخيرين (`kh-credit` و`kh-review`) مش زينة.** الجارد v1.8.25 بيرفض أي متن مفيهوش بلوك المحرر، وده أول حاجة هتقابلك لو شلتهم.
- **`{{STAMP}}` مكتوب حرفيًا عن قصد** — البلاسهولدر اللي بيتستبدل وقت النشر، والخطوة ٥ بتقيس إنه اختفى.
- **`--alt` لازم 60–125 حرف.** النص المستخدم تحت **97 حرف**:
  `غلاف اختبار داخلي لمتن تجريبي على مسودة، صورة مؤقتة للتحقق من مسار الرفع فقط ومش للنشر على الموقع`
- **`_td_src` لازم `الاسم | الرابط`** (زي `خفقة | https://khafqa.com`). قيمة مفردة بتخلي بلوك المصادر ميرندر.
- **`--author-id` و`--vault` و`--country` و`--categories` إلزاميين على `--create`.** من غيرهم `EXIT=4` قبل أي طلب شبكة.

---

## ٠.٢ فحص المتن قبل أي إنشاء (بدون شبكة، بدون مسودة)

```bash
python3 /downloads/kh_publish.py --create --dry \
  --title 'QA TEST — body check only' --author-id 10 --vault "$KH_VAULT" \
  --content-file /tmp/qa_body.html --excerpt-file /tmp/qa_lead.txt \
  --categories 4 --meta-json /tmp/qa_meta.json --country none \
  --cover /tmp/qa_cover.jpg --alt 'غلاف اختبار داخلي لمتن تجريبي على مسودة، صورة مؤقتة للتحقق من مسار الرفع فقط ومش للنشر على الموقع' \
  --gate /downloads/kh_review_gate.py --guard /downloads/kh_pub_guard.py --upload /downloads/kh_upload_cover.py
echo "EXIT=$?"
```

**PASS لو (الاتنين):**
1. ظهر سطر `DRY: مفيش أي طلب شبكة - مفيش مسودة ومفيش رفع غلاف.` وسطر JSON فيه `"would_post"`.
2. `EXIT=0`.

**`EXIT=1` مش دايماً FAIL:** لو المخرَج فيه `LANG GAP REJECTED` — إما آخر بوست اتنشر بنفس اللغة قبل أقل من 14 دقيقة (وده **استنى**)، أو الجارد **مقدرش يقرا** من الموقع. الاتنين استنى وكرر، مش عيب في المتن.
**جديد في v1.8.25:** الجارد مبقاش يطلع `LANG GAP WARN` ويعدّي. أي «مش قادر أقرا» = `LANG GAP REJECTED` وكود 1. الحالة الوحيدة `OK` هي «مفيش بوست سابق بنفس اللغة»، والاستثناء الوحيد `--no-lang-gap` الصريح (بيتطبع `LANG GAP OFF` وبيتسجل).
**FAIL حقيقي:** رفض بسبب المتن نفسه (بلوك محرر ناقص، جدول مش موجود، عدد كلمات، excerpt).

---

## ٠.٣ الكريدت — ميتا أو كريدت ظاهر في المتن (قاعدة main، 10 ديسمبر 11:56 م · معدّلة 11 ديسمبر 12:02 ص)

**الكريدت لازم يكون على البوست قبل النشر. طريقة من اتنين، مش لازم الاتنين:**

- `_td_credit` في الميتا مليان (الأفضل — القالب بيضيف البلوك لوحده)، **أو**
- سطر الكريدت مكتوب في المتن قبل سطر المراجعة: بلوك `<p class="kh-credit">` **أو** فقرة/`<small>` عادية بتبدأ بعبارة كريدت وبعدها نقطتين — «صورة الغلاف: …»، «تصميم الغلاف: …»، «صورة: …»، «تصوير: …»، «Photo: …»، «Image: …»، «Crédit photo : …»، «Cover image credit: …».

**المرفوض:** ميتا فاضية **و** مفيش أي كريدت ظاهر. القارئ بيشوف بوست بلا كريدت — ده اللي حصل في 16361 و16364.

**الكلاس مش شرط.** الجرد الأول بتاعي كان بيدوّر على `class="kh-credit"` بس، فعدّ ٢٩ بوست عيب وهم مش عيب: الكريدت كان مكتوب فيهم فقرة عادية (`صورة الغلاف: تصميم خفقة`، `Cover image credit: … / Wikimedia Commons`). العيب الحقيقي إن القارئ مايشوفش كريدت، مش إن الكلاس ناقص (تصحيح main، 11 ديسمبر 12:02 ص). الفحص الواسع على الـ٨٣٩ بوست: **صفر بلا كريدت ظاهر.**

القيم المتوقعة في الميتا لو مليتها:
- الغلاف صورة من مصدر خارجي → `صورة الغلاف: <المصدر>`.
- الغلاف تصميم خفقة → `تصميم الغلاف: خفقة`.

**الأداة بترفض لوحدها قبل أي نداء شبكة:** `kh_publish` v1.1.12 بيقرأ ملف المتن ويشيك بالكاشف الواسع (`has_credit`)، ولو مفيش ميتا ومفيش كريدت ظاهر بيطلع `STOP: مفتاح ميتا فاضي: _td_credit`.

**التحقق الإجباري بعد `--create` وقبل أي `--post`** (بدّل `<ID>`):

```bash
python3 - <<'PY'
import json, subprocess, os, re, base64
pid = <ID>
u = open(os.environ['KH_VAULT'] + '/username').read().strip()
pw = open(os.environ['KH_VAULT'] + '/password').read().strip()
auth = 'Basic ' + base64.b64encode(('%s:%s' % (u, pw)).encode()).decode()
out = subprocess.run(['curl','-s','-H','Authorization: ' + auth,
                      'https://khafqa.com/wp-json/wp/v2/posts/%d?context=edit&_fields=id,meta,content' % pid],
                     capture_output=True, text=True).stdout
j = json.loads(out)
raw = j['content']['raw']
credit = (j.get('meta') or {}).get('_td_credit', '')
rev = raw.find('class="kh-review"')
head = raw[:rev] if rev > 0 else raw
lines = [x.strip() for x in re.sub(r'<[^>]+>', '\n', head).replace('&nbsp;', ' ').split('\n') if x.strip()]
LEADS = ('صورة الغلاف','تصميم الغلاف','صورة','تصوير','Photo','Image','Crédit','Credit','Source','المصدر','Getty','Reuters','Wikimedia','Cover')
ok = ('class="kh-credit"' in raw) or any(l.lower().startswith(lead.lower()) and re.match(r'^[^:：]{0,14}[:：]', l[len(lead):].strip()) for l in lines for lead in LEADS)
print('PASS' if ok else 'FAIL', '| _td_credit=%r' % credit)
print('آخر ٣ سطور قبل المراجعة:', lines[-3:])
PY
```

**PASS لو:** بلوك `kh-credit` موجود، أو فيه سطر كريدت ظاهر قبل سطر المراجعة — سواء الميتا مليانة أو فاضية.
**FAIL لو:** مفيش الاتنين — **متكملش نشر**. إما املأ `_td_credit` في `--meta-json` وأعد الإنشاء، أو اكتب سطر الكريدت في المتن قبل سطر المراجعة.

---

## ١. فحص التباعد — الشكل والأرقام

**محتاج كريدنشمال.** من غيره الأداة بترفض: «no WordPress credentials… Do NOT publish blind.» وده سلوك صح (`EXIT=2`).
```bash
python3 /downloads/kh_spacing_check.py ar --at "$(date +%Y-%m-%dT%H:%M:00)" \
  --user "$KH_WP_USER" --password-file "$KH_WP_PASS_FILE"; echo "EXIT=$?"
```

**PASS لو (التلاتة):**
1. `EXIT` = `0` أو `1` (مش 2 ومش 3).
2. السطر فيه رقم بوست حقيقي — `OK: X min after published post <ID> in ar (HH:MM:SS) - above the 14 min minimum.` أو `WAIT: only X min after published post <ID> …`.
3. الرقم المكتوب هو **15** دقيقة. لو كتب `11` يبقى النسخة القديمة اتحمّلت.

**FAIL لو:** `EXIT=2` أو `EXIT=3` · أو `11 min minimum` · أو `in ar` من غير أي رقم بوست والموقع فيه بوستات.
**ملاحظة:** لو طلع `WAIT: minute :00 is a rounded minute` — ده صح، الوقت اللي اخترته مستدير، جرّب دقيقة تانية.

---

## ٢. إنشاء مسودة

> **مفيش `--slug` في الأداة.** أي أمر فيه بيفشل. متحاولش.

```bash
python3 /downloads/kh_publish.py --create --keep-draft \
  --title 'QA TEST — draft only, do not publish' \
  --author-id 10 --vault "$KH_VAULT" \
  --content-file /tmp/qa_body.html --excerpt-file /tmp/qa_lead.txt \
  --categories 4 --meta-json /tmp/qa_meta.json --country none \
  --cover /tmp/qa_cover.jpg \
  --alt 'غلاف اختبار داخلي لمتن تجريبي على مسودة، صورة مؤقتة للتحقق من مسار الرفع فقط ومش للنشر على الموقع' \
  --gate /downloads/kh_review_gate.py --guard /downloads/kh_pub_guard.py --upload /downloads/kh_upload_cover.py
echo "EXIT=$?"
```

**PASS لو:** ظهر `created draft <ID>` — **سجّل الـID**، هو `<ID>` في باقي الخطوات.
**الـ`EXIT` المتوقع 0 أو 2 أو 7، وكلهم مش FAIL:**
- `0` = المسودة اتعملت والفحوصات عدّت.
- `2` = المسودة اتعملت بس الجارد رفض (`REFUSED: kh_pub_guard did not pass`). السبب بيتكتب في السطر اللي قبله — أشهره `LANG GAP REJECTED` (فجوة أقل من 14 دقيقة بنفس اللغة) وده **استنى**.
- `7` = المسودة اتعملت بس فحص التباعد وقف (`REFUSED: the gap to the previous post is under 14 minutes` أو `could not read the last post`). برضه **استنى/دoubt** مش عيب في المتن.

**FAIL حقيقي:** مفيش سطر `created draft` خالص · أو `EXIT=3` (رفع الغلاف فشل) · أو `EXIT=4` (إدخال ناقص أو قراءة فشلت).
**ولو الـ`EXIT` مش صفر: المسودة موجودة على الموقع، فمتسيبهاش** — كمّل بيها الخطوات ٤ و٥ و٦، أو شيلها في الآخر بـ`kh_unpublish`.

---

## ٣. السلَغ — الفجوة المعروفة

الأداة مبتبعتش سلَغ، وووردبريس بيعمل سلَغ من العنوان. العنوان العربي بيدي سلَغ عربي متشفّر (`%d8%a7…`) — نفس اللي عمل مشكلة 15606.

```bash
curl -s "https://khafqa.com/wp-json/wp/v2/posts/<ID>?_fields=id,slug,status" ; echo
```

**PASS لو:** الأمر طلع سلَغ، **وسجّلته في التقرير زي ما هو**.
**FAIL لو:** الأمر فشل أو رجع مفيش سلَغ خالص.

**الخطوة اللي بعدها إجبارية قبل أي نشر:** غيّر السلَغ لسلَغ لاتيني صغير مطابق للموضوع من ووردبريس (المحرر ← الرابط ← تعديل). الأداة مش بتعمل ده، ومفيش رسالة بتحذّر منه.

---

## ٤. مسار الباقة — الأداة بتشتغل من مكانها الصح

`_pkg` بيدوّر بالترتيب: **1)** مجلد السكربت الحقيقي (`realpath`) · **2)** `<مجلد السكربت>/tools` · **3)** `/downloads/tools` · **4)** `/downloads`.

**الطعم** = `kh_pub_guard.py` فيه `print("DECOY GUARD USED")` وبيخرج 0. **لو ظهر في أي مخرَج، الاختبار فاشل.**

### اختبار ١ — المكان رقم ١ بيكسب رقم ٢
```bash
rm -rf /tmp/qa_pkg && mkdir -p /tmp/qa_pkg/tools
cp /downloads/kh_publish.py /downloads/kh_review_gate.py /downloads/kh_pub_guard.py /downloads/kh_upload_cover.py /tmp/qa_pkg/
printf 'print("DECOY GUARD USED from _HERE/tools"); raise SystemExit(0)\n' > /tmp/qa_pkg/tools/kh_pub_guard.py
python3 /tmp/qa_pkg/kh_publish.py --post <ID> --dry --vault "$KH_VAULT" \
  --gate /tmp/qa_pkg/kh_review_gate.py --upload /tmp/qa_pkg/kh_upload_cover.py
echo "EXIT=$?"
```
**PASS:** مفيش `DECOY GUARD USED` + سطر `kh_pub_guard v1.8.25`.

### اختبار ٢ — الـsymlink بيوصل للمكان الحقيقي
```bash
rm -rf /tmp/qa_link /downloads/tools && mkdir -p /tmp/qa_link /downloads/tools
printf 'print("DECOY GUARD USED from /downloads/tools"); raise SystemExit(0)\n' > /downloads/tools/kh_pub_guard.py
ln -sf /downloads/kh_publish.py /tmp/qa_link/kh_publish.py
python3 /tmp/qa_link/kh_publish.py --post <ID> --dry --vault "$KH_VAULT" \
  --gate /downloads/kh_review_gate.py --upload /downloads/kh_upload_cover.py
echo "EXIT=$?"
```
**PASS:** مفيش `DECOY GUARD USED` + `kh_pub_guard v1.8.25`.

### التنضيف — إجباري
```bash
rm -rf /tmp/qa_pkg /tmp/qa_link /downloads/tools
ls -d /downloads/tools 2>&1   # لازم No such file or directory
```

---

## ٥. الدقيقة المستديرة — من غير شبكة

```bash
python3 - <<'PY'
import importlib.util, datetime
s = importlib.util.spec_from_file_location('m', '/downloads/kh_publish.py')
m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
D = datetime.datetime(2026, 12, 11, 0, 0, 0)
for h, mi, sec, want in [(21,30,4,58), (21,15,0,62), (21,0,59,3), (21,44,59,0), (21,45,0,62)]:
    got = m._wait_seconds(D.replace(hour=h, minute=mi, second=sec))
    print('PASS' if got == want else 'FAIL', '%02d:%02d:%02d' % (h,mi,sec), 'wait', got, 'want', want)
print('VERSION', m.VERSION)
PY
```

**PASS لو:** الخمسة `PASS` + `VERSION v1.1.12-2026-12-11`.
**FAIL لو:** أي سطر `FAIL` · أو `VERSION v1.1.7/v1.1.8/v1.1.9` · أو `AttributeError` (يعني الدالة مش موجودة = نسخة قديمة).
**ليه كده:** القاعدة بتتطبق لحظة النشر نفسها. أي اختبار بيمرّر `--dry` بيقيس فحص التباعد الأول، فمش بيوصلها.

---

## ٦. النشر + التوكن + الرجوع

> **مسموحة بشرط:** البوست يرجع مسودة خلال 60 ثانية، ويتأكد إنه اختفى من الموقع. **ممنوع `DELETE` من REST.**
```bash
python3 /downloads/kh_publish.py --post <ID> --vault "$KH_VAULT" \
  --gate /downloads/kh_review_gate.py --guard /downloads/kh_pub_guard.py
echo "EXIT=$?"
```

**حاجات مش FAIL:**
- سطر `NOTE: الدقيقة HH:MM مستديرة … هنستنى N ثانية` — ده الإصلاح الجديد شغال (أقصى انتظار 62 ثانية، والنشر بيكمّل).
- `EXIT=2` بـ`LANG GAP REJECTED` — فجوة أقل من 14 دقيقة بنفس اللغة. استنى وكّرر.
- `EXIT=7` بـ`REFUSED: the gap…` — نفس الحكاية من فحص التباعد.

**PASS لو:** `EXIT=0` + `checks passed`/النشر تم. بعدها فورًا:
```bash
curl -sL -o /tmp/qa_live.html -w '%{http_code}\n' "https://khafqa.com/?p=<ID>"
grep -c '{{STAMP}}' /tmp/qa_live.html
```
**PASS:** `200` و`grep -c` = `0`.
**`EXIT=8`:** البوست **منشور فعلًا** وفيه `{{STAMP}}` بالنص، والأداة مش بتصلحه لوحدها (بقرار main). اللينك في الرسالة، والتصليح بيدك، وبعدها `--post <ID>` تاني. **`EXIT=8` حريق مش اختبار فاشل.**

**الرجوع للمسودة فورًا:**
```bash
python3 /downloads/kh_unpublish.py --post <ID> --vault "$KH_VAULT"; echo "EXIT=$?"
curl -sL -o /dev/null -w '%{http_code}\n' "https://khafqa.com/?p=<ID>"                       # 404
curl -sL https://khafqa.com/wp-sitemap-posts-post-1.xml | grep -c 'qa-test'                  # 0
curl -sL https://khafqa.com/feed/ | grep -c 'qa-test'                                        # 0
```

---

## ٧. اللي مش موجود في v1.1.12 (متضيّعش وقتك فيه)

| الحاجة | الحالة | البديل دلوقتي |
|---|---|---|
| `--slug` | **بقى موجود في v1.1.12** | استخدمه زي ما هو، أو سيب الأداة تشتقه من عنوان لاتيني |
| `--wait-slot` | **مش موجود** | الإمساك بالسلوت شغل الجارد/السيرفر. لو السلوت مشغول هتشوف `WAIT`/`REFUSED` واستنى |
| STOP للسلَغ العربي | **بقى موجود في v1.1.12** | عنوان عربي بدون `--slug` = كود 4 قبل أي طلب شبكة |
| `--create --dry` بيعمل مسودة | **لأ** | مفيش أي طلب شبكة ومفيش مسودة — ده المقصود |

**لو لقيت أي واحد منهم شغال، يبقى النسخة اللي عندك مش v1.1.12** — ارجع للخطوة ٠.

---

## شكل التقرير

سطر لكل خطوة: `الخطوة | PASS/FAIL | EXIT | أول سطر من المخرَج`.
وبعد كل خطوة بتنشر: نتيجة التلات تأكيدات.
وأي FAIL: المخرَج الخام كامل في مرفق، ومعاه `md5sum` للأداة اللي استخدمتها.
