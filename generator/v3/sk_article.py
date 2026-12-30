# -*- coding: utf-8 -*-
import html, json, re
from pathlib import Path
SLUG = 'scrap-kings'
PRE = {'en': '', 'ar': 'ar/', 'fr': 'fr/'}
e = lambda s: html.escape(s, quote=True)
IMG = lambda n: f'/assets/content/scrap-kings/{n}.webp'
def fig(n, alt):
    return f'<figure class="ow-fig"><img src="{IMG(n)}" alt="{e(alt)}" width="1280" height="720" loading="lazy"></figure>'
A = {}
A['ar'] = dict(
    title='حرب السيارات: ملوك الخردة - Car War: Scrap Kings | كل ما تريد معرفته عن حرب العربيات من بوكس جيمز',
    h1='حرب السيارات: ملوك الخردة - الدليل الكامل لحرب العربيات',
    desc='كل شيء عن حرب السيارات: ملوك الخردة من بوكس جيمز: الساحات الخمس، والتصفية والجولة بالوقت، والشاشة أثناء الماتش، والأسلحة التي تُلتقط من الطريق، والجراج والتطوير بالخردة، والتحكم على الكمبيوتر والموبايل، واللعب مع الأصدقاء بالكود أو على نفس الواي فاي.',
    lede='لعبة حرب عربيات ثلاثية الأبعاد من تطوير بوكس جيمز: خمس ساحات من صحراء أريزونا إلى طوكيو، وجولات تصفية أو بالوقت، ومن عدو واحد إلى خمسة، وأسلحة تُجمع من الأرض، وجراج تطور فيه عربيتك بالخردة التي تأخذها من العربيات التي تدمرها. تعمل في المتصفح بدون تحميل.',
    play='العب الآن في المتصفح', page='صفحة اللعبة على الموقع',
    links_h='روابط اللعب والتحميل',
    body='''<h2>ما هي حرب السيارات: ملوك الخردة</h2>
<p>حرب السيارات: ملوك الخردة، أو Car War: Scrap Kings، لعبة حرب عربيات ثلاثية الأبعاد من تطوير فريق بوكس جيمز. الفكرة ليست سباقًا ولا مطاردة: أنت في ساحة مغلقة مع عربيات مسلحة أخرى، والفائز هو من يبقى أخيرًا. كل عربية لها دروع وعدّاد، وكل واحدة تحمل سلاحًا خاصًا يميزها عن غيرها، والجولة تنتهي إما بتدمير كل الخصوم وإما بالوقت.</p>
<p>كتبت هذا المقال بعد أن لعبت اللعبة بنفسي من المتصفح: دخلت جولة كاملة في صحراء أريزونا، وجربت القيادة والفرامل واللفة والقفز، وفتحت القائمة والإعدادات والجراج وشاشة اللعب مع الأصدقاء. كل تفصيل هنا مما ظهر على الشاشة، وليس مما يشبه اللعبة.</p>
<h2>أول تشغيل للعبة</h2>
<p>عند فتح الرابط في المتصفح تظهر شاشة تحميل بعدّاد يعدّ من صفر إلى مئة، وخلفه تُجهَّز السيارات المفتوحة لك وأول ساحة. في أول زيارة تدخل مباشرة إلى ماتش تدريب أمام سيارتين من الكمبيوتر، ومكتوب على الشاشة كم وصل من بقية اللعبة، وفي الزيارات التالية تُفتح القائمة مباشرة. بعد ذلك تصل الساحة الثانية ثم بقية الساحات، وآخر ما يُحمَّل السيارات المقفولة.</p>
<p>لذلك يمكنك أن تضغط «العب لوحدك» فور ظهور القائمة، أو أن تتنقل بين السيارات أولًا، فلكل سيارة شخصية مختلفة: بعضها كوبيه عضلات سريع وبعضها سيارة نقل ثقيلة، ولكل واحدة سلاح خاص يغيّر طريقة لعبك. وفي نسختي أندرويد والكمبيوتر تسبق القائمة مقدمة سينمائية قصيرة.</p>
{fig('sk-menu-e1', 'القائمة الرئيسية في حرب السيارات: ملوك الخردة: العربية في المنتصف وأزرار اللعب والجراج والإعدادات')}
<h2>القائمة الرئيسية</h2>
<p>القائمة الرئيسية بسيطة ومباشرة: عربيتك في المنتصف على خلفية صحراوية، وعلى اليمين خمسة أزرار كبيرة: «العب لوحدك»، و«اتنين على نفس الجهاز»، و«العب مع أصحابك وأونلاين»، و«الجراج والتطوير»، و«الإعدادات». وعلى اليسار اسم العربية المختارة وطبقها ووصف سلاحها الخاص، مع سهمين لتقليب العربيات قبل الدخول إلى أي طور.</p>
<p>هذه الشاشة نفسها تخبرك بعدد الخردة التي جمعتها، في أعلى اليسار، لأن الخردة هي عملة اللعبة الوحيدة، ولا تُشترى بمال حقيقي.</p>
<h2>الساحات الخمس</h2>
<p>عند الدخول إلى «العب لوحدك» تجد خمس ساحات ظاهرة وبطاقة سادسة بعلامة استفهام: صحراء أريزونا في أمريكا، ومينا روتردام في هولندا، وشط النيل في مصر، ووادي الجليد في النرويج، وطوكيو بالليل في اليابان، و«أي مكان» التي تختار لك ساحة عشوائية. لكل ساحة شكل وأرض مختلفة، واختيار الأرض ليس تفصيلًا جماليًا فقط، لأنه يغيّر طريقة المناورة والاختباء خلف العوائق.</p>
{fig('sk-setup-e1', 'شاشة تجهيز الجولة: الساحات الخمس وبطاقة «أي مكان» واختيار النوع وعدد الخصوم والصعوبة')}
{fig('sk-nile-e1', 'شط النيل: السيارة تسير على سطح المياه بعوّاماتها وخلفها بوابة مغارة السلاح')}
<p>وفي طوكيو شوارع واضحة الحدود: طريق دائري مغلق بسور ولوحات أسهم مضيئة تدلك على اتجاه الدوران، ومبانٍ تمر السيارة من داخلها، منها سوق مغطى ومركز تجاري بممرين متقاطعين ومبنى مرفوع على أعمدة، وطريق علوي، وأربع بوابات في نهايات الشوارع.</p>
{fig('sk-tokyo-e1', 'طوكيو بالليل: شارع مضيء وبوابة نقل خلف السيارة')}
{fig('sk-ice-e1', 'وادي الجليد في النرويج: قتال على الثلج تحت الشفق القطبي')}
{fig('sk-port-e1', 'مينا روتردام وقت الغروب: أوناش الميناء والحاويات')}
<h2>تجهيز الجولة</h2>
<p>قبل أن تبدأ تختار أربعة أشياء. الأول الساحة. والثاني نوع الجولة: «تصفية» أو «بالوقت». والثالث عدد الخصوم، من عدو واحد إلى خمسة. والرابع الصعوبة: سهل أو متوسط أو صعب. والقاعدة مكتوبة على الشاشة نفسها بجوار الاختيارات: «تصفية: معاك 3 عربيات، ودمّر كل الخصوم علشان تعدي الجولة». أي أن التصفية ليست جولة واحدة بل سلسلة، ولديك ثلاث محاولات داخل الجولة الواحدة.</p>
<p>اسم عربيتك يظهر أسفل الشاشة قبل الضغط على «ابدأ الجولة 1»، فتتأكد أنك دخلت بالعربية التي تريدها لا بغيرها.</p>
<h2>الشاشة أثناء الماتش</h2>
<p>داخل الماتش الشاشة مقسومة بوضوح. أعلى اليسار اسم عربيتك وتحته شريطان: واحد لصحة العربية وواحد لألواح التصفيح المركبة عليها، ثم عدد العربيات الباقية لك. وفي الوسط «باقي» بعدد الخصوم الذين لم يُدمَّروا بعد، وبجوارها رقم الجولة، وتحتها سهم يشير إلى أقرب خصم والمسافة بينكما بالمتر. وأسفل الشاشة الأسلحة التي تحملها وعدد طلقات كل سلاح. وفي أعلى اليمين خريطة صغيرة تريك مكانك في الساحة والطريق الرئيسي، وهي مهمة لأن الساحات كبيرة والخصوم يتحركون.</p>
<p>على يمين الشاشة أزرار التحكم للموبايل: سهم «نطة»، وزر «فرامل»، وزر «لفة»، وزر «خاص» للسلاح الخاص، ودائرة تحكم للاتجاه. وعلى الكمبيوتر تستخدم لوحة المفاتيح والماوس، وتجد كل زر مكتوبًا في صفحة «الكيبورد» من الإعدادات.</p>
{fig('sk-match-e1', 'داخل الماتش في صحراء أريزونا: حالة العربية أعلى اليسار، والسهم إلى أقرب خصم في الوسط، والخريطة في الزاوية')}
<h2>الخريطة الكبيرة والبوابات ومغارات السلاح</h2>
<p>صحراء أريزونا هي أكبر ساحات اللعبة: تبدأ العربيات متباعدة، فتبحث عن خصومك بدل أن تجدهم أمامك. زر M يفتح الخريطة كاملة: مكانك بالأبيض، ويظهر الخصم بالأحمر حين يضرب أو يقترب منك، ومعهما البوابات ومنصات الإطلاق وأماكن السلاح والتصليح. والبوابات البرتقالية والزرقاء تنقلك إلى الطرف الآخر من الخريطة.</p>
<p>وفي كل ساحة من الساحات الخمس بوابات بنور أخضر، تدخلك مغارة تحت الأرض فيها أقوى أسلحة اللعبة: الصواريخ بعيدة المدى، وغارة على مكان تختاره من الخريطة، ومدفع القنص، وعجل الطيران الذي ترتفع به وتضرب من فوق.</p>
{fig('sk-map-e1', 'خريطة صحراء أريزونا كاملة: البوابات ومغارات السلاح ومنصات الإطلاق وأماكن التصليح')}
<p>وعجل الطيران موجود بكثرة على أرض كل ساحة أيضًا. حين تلتقطه يصير زر النيترو زر طيران: ضغطة ترفعك عن الأرض، وضغطة ثانية تنزلك ويُحفظ ما بقي من الوقت. كل عجلة تكفي 12 ثانية، وتحمل حتى ثلاث، وتبدّل بين النيترو والطيران متى شئت. ومدفع القنص يمسك أقرب سيارة ويتبعها وحده، فتترك الزر ليضرب. وإذا كان معك صاروخ بعيد المدى فزر الخريطة يتيح لك أن تختار المكان الذي يضربه.</p>
{fig('sk-fly-e1', 'السيارة تطير بعجل الطيران فوق الساحة')}
<h2>السلاح والذخيرة</h2>
<p>أهم شيء تفهمه مبكرًا: تبدأ الجولة بالرشاش وصاروخ واحد بعيد المدى، وبقية السلاح على الطريق. حين تحاول أن تضرب وأنت بلا ذخيرة تظهر لك رسالة واضحة في وسط الشاشة: «مافيش ذخيرة. لِمّ سلاح من الطريق». والأرض مليئة بالأشياء التي تُلتقط: صناديق سلاح، وقطع عربية، وذخيرة، وتظهر أمامك بأيقونات واضحة وبعدد بجوارها.</p>
<p>لذلك أول دقيقة في أي جولة هي مشوار جمع وليس قتالًا. من يذهب للسلاح أولًا ويحافظ على مسافة من الخصوم في البداية يبدأ القتال وهو مسلح، ومن يندفع نحو الخصم فورًا يجد نفسه يهرب بلا سلاح. والرشاش في بعض الأحيان يضرب لوحده إذا شغّلت خيار «الرشاش بيضرب لوحده» من الإعدادات، وهذا مفيد على الموبايل. ومدفع السقف يفتح لك الطريق أيضًا: الصناديق والبيوت والصخور التي تقف أمامك تنهار تحت ضربه خلال ثوانٍ، وتعبر من مكانها.</p>
<h2>السيارات والجراج</h2>
<p>من «الجراج والتطوير» تختار عربيتك وتطورها. الشاشة تعرض العربية بزواياها، وأمامها أربعة أعمدة تقيس أداءها: السرعة، والتسارع، والتدريع، والتحكم. وتحتها أربعة بنود للتطوير: الموتور، والصاج، والسلاح، والكاوتش، ولكل بند سعر بالخردة، وتحته زر تغيير العجل.</p>
<p>كل عربية لها سلاح خاص مختلف. مثال واضح هو «العقرب»، وهي كوبيه عضلات، وسلاحها الخاص «خط النار»: انطلاقة تترك وراءها خط نار على الأرض يضر من يمر عليه. هذا النوع من الأسلحة يجعل الساحة نفسها سلاحًا، لأنك تستطيع أن تغلق طريقًا على خصمك بدل أن تطارده.</p>
<p>في اللعبة 13 سيارة بمجسمات واقعية. ثلاث منها مفتوحة من البداية: العقرب والشبح والوحش، والعشر الباقية تفتحها بالخردة التي تجمعها من اللعب، من الجِنّ بـ1200 خردة إلى التمساح بـ3600. ولكل سيارة ثلاثة أشكال تختار بينها من الجراج: فخمة بدهان لامع وزجاج غامق، ونيون بخطوط مضيئة، ومصفّحة بألواح سوداء على الأبواب والمقدمة.</p>
{fig('sk-cars-e1', 'السيارات الثلاث عشرة في اللعبة بشكلها الفخم')}
{fig('sk-garage-e1', 'الجراج: سيارة «الوحش» وأعمدة السرعة والتسارع والتدريع والتحكم وبنود التطوير وزر الشكل')}
<h2>الخردة والتطوير</h2>
<p>الخردة هي ما يجعلك تتقدم، ومصدرها واضح ومكتوب على شاشة الجراج نفسها: «الخردة بتلقاها من العربيات اللي بتدمرها». أي أن كل عربية تدمرها في الجولة تعطيك خردة تطور بها الموتور أو الصاج أو السلاح أو الكاوتش. ولا يمكن شراء الخردة بمال، فاللعبة لا تبيع قوة، بل تعطيك قوة مقابل لعب.</p>
<p>التطوير ليس رفاهية: عربية بموتور أقوى تصل إلى صندوق السلاح قبل خصمها، وصاج أقوى يعطيك ثواني إضافية قبل أن تُدمَّر، وسلاح مطور ينهي الجولة أسرع.</p>
<h2>التحكم على الكمبيوتر والموبايل</h2>
<p>على الكمبيوتر: W أو السهم الأعلى للبنزين، وS أو الأسفل للفرامل والرجوع، وA وD للدركسيون، وكليك شمال أو X للرشاش، وكليك يمين أو C أو Enter لضرب السلاح، وعجلة الماوس أو V أو Tab لتغيير السلاح، و1 إلى 6 لضرب سلاح معيّن مباشرة، وF لسلاح المغارة، وB للسلاح الخاص، وShift للنيترو، والمسافة للنطة ومرتين للشقلبة، وQ وE لنصف لفة تكمل بعدها في الاتجاه المعاكس، وG للتبديل بين النيترو والطيران، وZ لفرامل اليد، وR للنظر إلى الخلف، وM للخريطة، وEsc أو P للإيقاف المؤقت. وكل هذه الأزرار وذراع التحكم يعملان معًا إذا كنت تلعب على الكمبيوتر.</p>
<p>وعلى ذراع إكس بوكس: التريجر الأيمن للبنزين والأيسر للفرامل والرجوع، وRB للرشاش، وX لضرب السلاح، وLB لتغييره، والضغط على العصا اليسرى للسلاح الخاص، وA للنيترو، وB لفرامل اليد، وY للنطة ومرتين للشقلبة، والسهم الأيسر لنصف لفة، والضغط على العصا اليمنى للتبديل بين النيترو والطيران، والسهم الأعلى لسلاح المغارة، والأسفل للنظر إلى الخلف. وذراع بلايستيشن بالأماكن نفسها. وقبل أول ماتش تظهر صورة للذراع عليها عمل كل زر، وتجدها بعد ذلك في قائمة الإيقاف المؤقت.</p>
{fig('sk-pad-e1', 'صورة الذراع داخل اللعبة وعمل كل زر فيها')}
<p>وفي صفحة «التحكم» من الإعدادات تختار طريقة السواقة على الموبايل: اتجاه سهل، أو عصاية، أو أزرار، أو ميل الموبايل. وتشغّل أو تقفل البزين الأوتوماتيك، والرشاش الذي يضرب لوحده، ومساعدة التوجيه للهدف، وتضبط حساسية الدركسيون وحجم الأزرار ووضوحها وأماكنها. هذه الخيارات هي الفرق بين لعبة تُلعب بيد واحدة وأخرى تحتاج يدين، فجرّبها حتى تجد ما يناسبك.</p>
{fig('sk-keys-e1', 'صفحة الكيبورد في الإعدادات: كل أزرار اللعب على الكمبيوتر')}
<h2>لاعبان على جهاز واحد بشاشة مقسومة</h2>
<p>من «اتنين على نفس الجهاز» يلعب شخصان معًا على شاشة واحدة، لكل منهما نصف الشاشة وعليه اسمه ولونه وخريطته وأسلحته. يمكن أن يلعب كلاهما بذراع تحكم، أو يلعب أحدهما بالذراع والآخر باللمس على الموبايل أو بلوحة المفاتيح على الكمبيوتر. وقبل البداية يضغط كل لاعب أي زر في ذراعه فتتعرف عليها اللعبة، وتنقسم الشاشة من البداية: يرى كل لاعب سيارته أمامه، ويغيّر بذراعه السيارة ولونها من عشرة ألوان وعجلها ويطورها، ثم يضغط «أنا جاهز».</p>
{fig('sk-pair-e1', 'جراج اللاعبين: كل لاعب يرى سيارته ويغيّر لونها وعجلها وتطويرها بذراعه')}
{fig('sk-duo-e1', 'لاعبان على جهاز واحد: واحد فوق وواحد تحت على شط النيل')}
<p>وتختاران بين اللعب ضد بعضكما أو معًا ضد الكمبيوتر، وعدد سيارات الكمبيوتر من صفر إلى خمس، ونوع الجولة والساحة والصعوبة، وتقسيم الشاشة من أعلى إلى أسفل أو جنبًا إلى جنب. وإذا انفصلت ذراع في منتصف الجولة تتوقف اللعبة وحدها حتى تعود. وللعب على شاشة كبيرة يمكن تثبيت نسخة الأندرويد على تلفزيون أندرويد أو Google TV نفسه وتوصيل الأذرع بالبلوتوث، أو توصيل الموبايل أو الكمبيوتر بأي تلفزيون.</p>
{fig('sk-duopage-e1', 'صفحة تجهيز اللاعبين: الأذرع المتصلة والأسماء والسيارات وتقسيم الشاشة')}
{fig('sk-duo-ice-e1', 'وادي الجليد بشاشة مقسومة: لاعب على الثلج ولاعب على البحيرة المتجمدة')}
<h2>اللعب مع الأصدقاء وأونلاين</h2>
<p>الطور الثالث في القائمة هو «العب مع أصحابك وأونلاين». تكتب اسمك أولًا، ثم تختار بين ثلاثة: «لعب سريع مع أي حد»، أو «اعمل غرفة لأصحابك»، أو «ادخل بكود». والكود يمكن إرساله لأي صاحب في أي مكان، ويدخل معك نفس الماتش من الجهاز الذي يناسبه.</p>
{fig('sk-online-e1', 'شاشة اللعب مع الأصدقاء: الاسم، ولعب سريع، وغرفة للأصحاب، ودخول بالكود')}
<p>واللاعب من المتصفح يدخل الغرف نفسها مع من يلعب على الموبايل أو الكمبيوتر، بشرط أن يكون الجميع على نسخة اللعبة نفسها. وفي نسختي أندرويد والكمبيوتر طريق ثانٍ لا يحتاج إنترنت خارجيًا: غرفة على نفس الواي فاي أو على نقطة اتصال الموبايل، وقائمة «غرف قريبة منك» تظهر فيها غرف أصحابك على الشبكة نفسها وحدها. في أول زيارة تكون القائمة فارغة، لأنها تنتظر أن يعمل صاحبك غرفة على نفس الشبكة.</p>
<h2>الإيقاف والإعدادات</h2>
<p>في أي وقت داخل الماتش تضغط Esc أو زر الإيقاف فتظهر شاشة بأربعة اختيارات: «كمل»، و«من الأول» لتعيد الجولة، و«الإعدادات»، و«اخرج من الماتش». والإعدادات نفسها ست تبويبات: اللعب، والجرافيك، والصوت، والكيبورد، وذراع التحكم، والتحكم، فتقدر تخفف الجرافيك إذا كانت اللعبة ثقيلة على جهازك، أو تكبّر الأزرار إذا كانت صغيرة على شاشتك. وأذرع بلايستيشن وإكس بوكس تعمل مباشرة في المتصفح وعلى ويندوز وماك من غير أي برنامج إضافي. وفي أعلى صفحة الإعدادات زر يبدّل لغة اللعبة بين العربية والإنجليزية.</p>
<h2>نصائح سريعة</h2>
<p>اجمع السلاح قبل أن تقترب. لا تدخل وسط مجموعة خصوم في البداية. استخدم الساحة: العوائق والصخور والطرق الضيقة أفضل من مواجهة في العراء. احفظ سلاحك الخاص للموقف الذي يحتاجه، لأن لكل سلاح وقتًا. ولا تنسَ أن التصفية تعطيك ثلاث عربيات، فأنت لا تخسر الجولة من أول تدمير.</p>
<h2>أسئلة شائعة</h2>
<h3>هل اللعبة مجانية؟</h3>
<p>نعم، اللعب في المتصفح مجاني بالكامل، ولا تحتاج إلى حساب.</p>
<h3>هل أحتاج إلى تحميل؟</h3>
<p>لا. اللعبة تعمل في المتصفح من صفحة اللعبة على الموقع، ومن يفضّل نسخة على جهازه يجد روابط تحميل أندرويد وويندوز وماك ولينكس في هذه الصفحة.</p>
<h3>هل تعمل على الموبايل؟</h3>
<p>نعم، فيها أزرار لمس وإعدادات لأحجامها ومواضعها، لكنها لعبة ثلاثية الأبعاد كبيرة، فإذا كان جهازك قديمًا فقد تكون التجربة على الكمبيوتر أفضل.</p>
<h3>هل يلعب اثنان على جهاز واحد؟</h3>
<p>نعم. من «اتنين على نفس الجهاز» تنقسم الشاشة نصفين، ويلزم ذراع تحكم واحدة على الأقل: لاعب بالذراع والآخر باللمس أو بلوحة المفاتيح، أو ذراعان.</p>
<h3>كيف ألعب مع صاحبي؟</h3>
<p>اعمل غرفة وأرسل له الكود، أو اجعلا الجهازين على نفس الواي فاي وستظهر الغرفة في قائمة الغرف القريبة.</p>''')
A['en'] = dict(
    title='Car War: Scrap Kings - everything about the car-combat game by Box Games',
    h1='Car War: Scrap Kings - the complete guide to the car combat game',
    desc='Everything about Car War: Scrap Kings by Box Games: the five arenas, elimination and timed rounds, the in-match screen, the weapons you pick up from the road, the garage and scrap upgrades, the controls on computer and phone, and playing with friends by code or on the same Wi-Fi.',
    lede='A 3D car-combat game made by Box Games: five arenas from the Arizona desert to Tokyo, elimination or timed rounds, one to five opponents, weapons collected off the ground, and a garage where you upgrade your car with the scrap you take from the cars you destroy. It runs in the browser with nothing to install.',
    play='Play now in the browser', page='The game page on the site',
    links_h='Play and download links',
    body='''<h2>What Car War: Scrap Kings is</h2>
<p>Car War: Scrap Kings is a 3D car-combat game made by the Box Games team. It is not a race and not a chase: you are in a closed arena with other armed cars, and the last one standing wins. Every car has armour and a counter, every car carries a special weapon of its own, and a round ends either when every opponent is destroyed or when the clock runs out.</p>
<p>I wrote this after playing it myself in the browser: a full round in the Arizona desert, with driving, braking, drifting and jumping, then the menu, the settings, the garage and the friends screen. Everything here comes from what the screen showed.</p>
<h2>The first time you open it</h2>
<p>In the browser the link opens on a loading screen with a counter that runs from zero to a hundred. Behind it the cars that are open to you and the first arena are made ready. On your first visit you go straight into a practice match against two computer cars, with a line on the screen that says how much of the game has arrived, and on later visits the menu opens at once. The second arena comes next, then the others, and the cars that are still locked come last.</p>
<p>So you can press solo play as soon as the menu appears, or go through the cars first, because each car has its own character, some quick muscle coupes and some heavy trucks, and each special weapon changes how you play. In the Android and computer versions a short cinematic comes before the menu.</p>
{fig('sk-menu-e1', 'The main menu: the car in the middle with the play, garage and settings buttons')}
<h2>The main menu</h2>
<p>The menu is plain: your car in the middle on a desert backdrop, and five large buttons on the right, Play alone, Two Players, One Device, Play with friends and online, Garage and upgrades, and Settings. On the left the chosen car's name, class and special weapon are written, with two arrows to flick through the cars before you enter any mode. The same screen shows the scrap you have collected, top left, because scrap is the game's only currency and it is never bought with money.</p>
<h2>The five arenas</h2>
<p>Play alone shows five arenas and a sixth card with a question mark: Arizona Desert in America, Rotterdam Port in Holland, the Nile Bank in Egypt, Ice Valley in Norway and Tokyo at Night in Japan, plus Any place, which picks one for you. Each arena has its own ground and layout, and the ground is not only a look: it changes how you manoeuvre and where you can hide behind cover.</p>
{fig('sk-setup-e1', 'Round setup: the five arenas, the Any place card, the round type, opponent count and difficulty')}
{fig('sk-nile-e1', 'The Nile Bank: the car crosses the water on its floats, with the gate of the weapon cave behind it')}
<p>Tokyo has streets with a clear edge: a ring road closed by a guard rail, lit arrow boards that show which way to turn, and houses you can drive through, among them a covered shopping street, a department store with two crossing passages and a building raised on columns, plus an expressway overhead and four gates at the ends of the streets.</p>
{fig('sk-tokyo-e1', 'Tokyo at Night: a lit street with a transport gate behind the car')}
{fig('sk-ice-e1', 'Ice Valley in Norway: a fight on the snow under the northern lights')}
{fig('sk-port-e1', 'Rotterdam Port at sunset: cranes and containers')}
<h2>Setting up a round</h2>
<p>Before you start you choose four things: the arena; the round type, Elimination or Timed; the number of opponents, one to five; and the difficulty, easy, medium or hard. The rule sits on the same screen next to the choices: in elimination you have three cars, and you destroy every opponent to pass the round. So elimination is not one fight but a run, and you have three lives inside the round. Your car's name is shown at the bottom before you press start round one, so you can see you are going in with the car you meant.</p>
<h2>The screen during a match</h2>
<p>Top left: your car's name over two bars, one for the car itself and one for the armour plates bolted to it, then how many cars you have left. In the middle: how many opponents are left and the round number, with an arrow under them that points to the nearest rival and gives the distance in metres. At the bottom: the weapons you carry and the shots left in each. Top right: a small map showing where you are and where the main road goes, which matters because the arenas are large and the rivals keep moving.</p>
<p>Down the right side are the phone controls: a jump arrow, brake, drift, the special weapon button and a steering circle. On a computer you use the keyboard and mouse, and the keyboard page of the settings lists every key.</p>
{fig('sk-match-e1', 'A match in the Arizona Desert: the state of your car top left, the arrow to the nearest rival in the middle, the map in the corner')}
<h2>The big map, the gates and the weapon caves</h2>
<p>The Arizona Desert is the largest arena in the game: cars start far apart, so you search for your rivals instead of finding them in front of you. The M key opens the whole map: you are white, a rival shows in red when he fires or comes close, and the map also marks the gates, the launch pads, the weapons and the repairs. The orange and blue gates carry you to the far side of the map.</p>
<p>Every one of the five arenas has gates with a green light, and they take you into an underground cave that holds the strongest weapons in the game: long-range missiles, a strike on a spot you choose on the map, a sniper cannon, and flying wheels that lift the car so you can shoot from above.</p>
{fig('sk-map-e1', 'The full map of the Arizona Desert: gates, weapon caves, launch pads and repairs')}
<p>Flying wheels also lie on the open ground of every arena, plenty of them. Once you pick one up, the nitro button becomes a flying button: one press lifts you off, a second press brings you down and keeps the time that is left. Each one lasts 12 seconds, you can carry three, and you switch between nitro and flying whenever you like. The sniper cannon holds the nearest car and follows it by itself, so you only let go of the button to fire. And with a long-range missile on board, the map button lets you pick the spot it hits.</p>
{fig('sk-fly-e1', 'The car in the air on its flying wheels')}
<h2>Weapons and ammunition</h2>
<p>You start a round with the machine gun and one long-range missile, and the rest of the weapons lie on the road. Try to fire with nothing and the game puts it plainly across the middle of the screen: no ammo, pick a weapon up from the road. The ground is full of pickups, weapon crates, car parts and ammunition, each with a clear icon and a number beside it.</p>
<p>So the first minute of any round is a collecting trip, not a fight. Whoever goes for a weapon first and keeps distance early starts the fight armed, and whoever charges straight at a rival finds himself running with nothing. The machine gun can also fire on its own if you switch on auto fire in the settings, which helps on a phone. The roof gun also clears the way: crates, houses and rocks in front of you come down under its fire within seconds, and you drive through where they stood.</p>
<h2>Cars and the garage</h2>
<p>Garage and upgrades shows the car from every side with four bars in front of it: speed, acceleration, armour and handling. Below them four things can be upgraded, engine, body, weapon and tyres, each with a scrap price, and a button under them changes the wheels.</p>
<p>Every car has a different special weapon. The Scorpion is a clear example: a muscle coupe whose special is a line of fire, a dash that leaves a burning trail on the ground. That kind of weapon makes the arena itself a weapon, because you can close a route on a rival instead of chasing him.</p>
<p>There are 13 cars with realistic models. Three are open from the start, the Scorpion, the Ghost and the Beast, and the other ten are opened with the scrap you earn by playing, from 1,200 for the Genie to 3,600 for the Crocodile. Each car has three looks to choose from in the garage: a clean one with glossy paint and dark glass, a neon one with lines of light, and an armoured one with black plates on the doors and the nose.</p>
{fig('sk-cars-e1', 'The thirteen cars of the game in their clean look')}
{fig('sk-garage-e1', 'The garage: the Beast with its speed, acceleration, armour and handling bars, the upgrades and the look button')}
<h2>Scrap and upgrades</h2>
<p>Scrap is what moves you forward, and the garage screen says where it comes from: scrap is what you take from the cars you destroy. Every car you wreck in a round pays for an engine, body, weapon or tyre upgrade, and scrap cannot be bought with money, so the game sells no power, it gives it for playing. A stronger engine reaches a weapon crate first, better armour gives you a few more seconds, and a better weapon ends a round sooner.</p>
<h2>Controls on computer and phone</h2>
<p>On a computer: W or up to accelerate, S or down to brake and reverse, A and D to steer, left click or X for the machine gun, right click, C or Enter to fire your weapon, the mouse wheel, V or Tab to switch weapon, 1 to 6 to fire a named weapon, F for the cave weapon, B for the special, Shift for nitro, Space to jump and twice to flip, Q and E for a half turn that sends you the other way, G to switch between nitro and flying, Z for the handbrake, R to look behind, M for the map and Esc or P to pause. The keys and a controller both work.</p>
<p>On an Xbox controller: right trigger to accelerate, left trigger to brake and reverse, RB for the machine gun, X to fire your weapon, LB to change it, a press of the left stick for the special weapon, A for nitro, B for the handbrake, Y to jump and twice to flip, D-pad left for a half turn, a press of the right stick to switch between nitro and flying, D-pad up for the cave weapon and D-pad down to look behind. A PlayStation controller uses the same places. Before your first match a picture of the controller shows what every button does, and you will find it again in the pause menu.</p>
{fig('sk-pad-e1', 'The controller picture inside the game, with what every button does')}
<p>On the controls page of the settings you choose how the car steers on a phone: easy direction, joystick, buttons or tilting the phone. You also switch auto acceleration, the self-firing machine gun and aim assist on or off, and set steering sensitivity, button size, clarity and placement. Those options are the difference between a game you can play one-handed and one that needs both, so try them until one fits.</p>
{fig('sk-keys-e1', 'The keyboard page in the settings: every key for playing on a computer')}
<h2>Two players on one device, split screen</h2>
<p>Two Players, One Device puts two people on the same screen, each with half of it and with a name, a colour, a map and weapons of their own. Both can use controllers, or one uses a controller while the other plays by touch on a phone or on the keyboard of a computer. Before the match each player presses any button so the game knows his controller, and the screen is split from the start: everyone sees his own car and changes the car, its colour out of ten, the wheels and the upgrades with his own controller, then presses I’m ready.</p>
{fig('sk-pair-e1', 'The garage for two: each player sees his own car and changes its colour, wheels and upgrades')}
{fig('sk-duo-e1', 'Two players on one device: one above and one below on the Nile Bank')}
<p>You choose whether to fight each other or stand together against the computer, how many computer cars join in, from none to five, the round type, the arena and the difficulty, and whether the halves sit one above the other or side by side. If a controller drops out in the middle of a round, the game waits until it is back. To play on a big screen, install the Android version on an Android TV or Google TV and pair the controllers by Bluetooth, or connect the phone or the computer to any TV.</p>
{fig('sk-duopage-e1', 'The setup page for two: connected controllers, names, cars and how the screen is split')}
{fig('sk-duo-ice-e1', 'Ice Valley in split screen: one player on the snow and one on the frozen lake')}
<h2>Playing with friends and online</h2>
<p>The third mode is Play with friends and online. You type a name, then choose quick play against anyone, create a room for your friends, or join with a code. The code can go to a friend anywhere and he joins the same match from whatever device he has.</p>
{fig('sk-online-e1', 'The friends screen: your name, quick play, a room for your friends, and joining by code')}
<p>A player in the browser joins the same rooms as players on a phone or a computer, as long as everyone is on the same version of the game. The Android and computer versions also have a route that needs no outside connection: a room on the same Wi-Fi or on a phone hotspot, with a nearby-rooms list that fills with your friends' rooms on the same network. On a first visit the list is empty, because it waits for a friend to open a room there.</p>
<h2>Pausing and settings</h2>
<p>At any point Esc or the pause button shows four choices: resume, restart the round, settings, and leave the match. The settings hold six tabs, play, graphics, sound, keyboard, controller and controls, so you can lower the graphics if the game feels heavy, or enlarge the buttons if they are small on your screen. PlayStation and Xbox controllers work straight away in the browser, on Windows and on Mac, with no extra program. A button at the top of the settings page switches the game between Arabic and English.</p>
<h2>Quick tips</h2>
<p>Collect a weapon before you close in. Do not drive into a group of rivals at the start. Use the arena: rocks, cover and narrow roads beat an open fight. Save the special weapon for the moment that needs it. And remember elimination gives you three cars, so one wreck does not end the round.</p>
<h2>Questions people ask</h2>
<h3>Is it free?</h3>
<p>Yes. Playing in the browser is free and needs no account.</p>
<h3>Do I need to download it?</h3>
<p>No. It runs in the browser on its page on this site, and if you prefer a copy on your own device, the Android, Windows, Mac and Linux downloads are on this page.</p>
<h3>Does it work on a phone?</h3>
<p>Yes, with touch buttons and settings for their size and placement, but it is a heavy 3D game, so an older phone will do better on a computer.</p>
<h3>Can two people play on one device?</h3>
<p>Yes. Two Players, One Device splits the screen in half. You need at least one controller: one player uses it and the other plays by touch or on the keyboard, or both use controllers.</p>
<h3>How do I play with a friend?</h3>
<p>Create a room and send him the code, or put both devices on the same Wi-Fi and the room appears in the nearby list.</p>''')
A['fr'] = dict(
    title='Car War: Scrap Kings - tout sur le jeu de combat de voitures de Box Games',
    h1='Car War: Scrap Kings - le guide complet du combat de voitures',
    desc='Tout sur Car War: Scrap Kings de Box Games : les cinq arènes, les manches en élimination et chronométrées, l’écran pendant le match, les armes à ramasser sur la route, le garage et les améliorations en ferraille, les commandes sur ordinateur et téléphone, et le jeu entre amis par code ou sur le même Wi-Fi.',
    lede='Un jeu de combat de voitures en 3D créé par Box Games : cinq arènes du désert d’Arizona à Tokyo, des manches en élimination ou chronométrées, de un à cinq adversaires, des armes ramassées au sol, et un garage où tu améliores ta voiture avec la ferraille prise aux voitures que tu détruis. Il tourne dans le navigateur, sans rien installer.',
    play='Jouer maintenant dans le navigateur', page='La page du jeu sur le site',
    links_h='Liens pour jouer et télécharger',
    body='''<h2>Qu’est-ce que Car War: Scrap Kings</h2>
<p>Car War: Scrap Kings est un jeu de combat de voitures en 3D créé par l’équipe Box Games. Ce n’est ni une course ni une poursuite : tu es dans une arène fermée avec d’autres voitures armées, et le dernier en vie gagne. Chaque voiture a un blindage et un compteur, chaque voiture porte une arme spéciale qui lui est propre, et une manche se termine soit quand tous les adversaires sont détruits, soit quand le temps est écoulé.</p>
<p>J’ai écrit ceci après y avoir joué moi-même dans le navigateur : une manche complète dans le désert d’Arizona, avec conduite, freinage, dérapage et saut, puis le menu, les réglages, le garage et l’écran entre amis. Tout ce qui suit vient de ce que l’écran montrait.</p>
<h2>La première ouverture</h2>
<p>Dans le navigateur, le lien s’ouvre sur un écran de chargement avec un compteur de zéro à cent. Derrière lui se préparent les voitures qui te sont ouvertes et la première arène. À ta première visite, tu entres directement dans un match d’entraînement contre deux voitures de l’ordinateur, avec une ligne à l’écran qui dit quelle part du jeu est arrivée, et aux visites suivantes le menu s’ouvre tout de suite. La deuxième arène arrive ensuite, puis les autres, et les voitures encore verrouillées viennent en dernier.</p>
<p>Tu peux donc lancer une partie en solo dès que le menu apparaît, ou parcourir d’abord les voitures : chacune a son caractère, certains coupés muscle rapides et certains camions lourds, et l’arme spéciale de chacune change ta façon de jouer. Dans les versions Android et ordinateur, une courte cinématique précède le menu.</p>
{fig('sk-menu-e1', 'Le menu principal : la voiture au centre, avec les boutons de jeu, de garage et de réglages')}
<h2>Le menu principal</h2>
<p>Le menu est simple : ta voiture au centre sur un fond de désert, et cinq grands boutons à droite, Jouer seul, Deux joueurs, un appareil, Jouer avec tes amis et en ligne, Garage et améliorations, et Réglages. À gauche sont écrits le nom de la voiture choisie, sa catégorie et son arme spéciale, avec deux flèches pour passer de l’une à l’autre. Le même écran montre la ferraille réunie, en haut à gauche, car c’est la seule monnaie du jeu et elle ne s’achète jamais avec de l’argent réel.</p>
<h2>Les cinq arènes</h2>
<p>Jouer seul affiche cinq arènes et une sixième carte marquée d’un point d’interrogation : désert d’Arizona aux États-Unis, port de Rotterdam aux Pays-Bas, rive du Nil en Égypte, vallée de glace en Norvège et Tokyo de nuit au Japon, plus N’importe où, qui en choisit une pour toi. Chaque arène a son sol et sa disposition, et le sol n’est pas qu’un décor : il change ta façon de manœuvrer et de te cacher derrière un abri.</p>
{fig('sk-setup-e1', 'Préparation de la manche : les cinq arènes, la carte N’importe où, le type, le nombre d’adversaires et la difficulté')}
{fig('sk-nile-e1', 'La rive du Nil : la voiture traverse l’eau sur ses flotteurs, avec le portail de la grotte aux armes derrière elle')}
<p>À Tokyo, les rues ont des limites nettes : un périphérique fermé par une glissière, des panneaux fléchés lumineux qui indiquent où tourner, et des immeubles que l’on traverse en voiture, dont une galerie marchande couverte, un grand magasin aux deux passages croisés et un bâtiment sur pilotis, avec une voie express en hauteur et quatre portails au bout des rues.</p>
{fig('sk-tokyo-e1', 'Tokyo la nuit : une rue éclairée avec un portail de transport derrière la voiture')}
{fig('sk-ice-e1', 'La vallée de glace en Norvège : un combat sur la neige sous une aurore boréale')}
{fig('sk-port-e1', 'Le port de Rotterdam au coucher du soleil : grues et conteneurs')}
<h2>Préparer une manche</h2>
<p>Avant de commencer, tu choisis quatre choses : l’arène ; le type de manche, élimination ou chronométrée ; le nombre d’adversaires, de un à cinq ; et la difficulté, facile, moyenne ou difficile. La règle est écrite sur le même écran, à côté des choix : en élimination tu as trois voitures, et tu détruis tous les adversaires pour passer la manche. L’élimination n’est donc pas un seul combat mais une série, avec trois vies dans la manche. Le nom de ta voiture s’affiche en bas avant que tu appuies sur départ, pour que tu voies avec quelle voiture tu entres.</p>
<h2>L’écran pendant un match</h2>
<p>En haut à gauche : le nom de ta voiture au-dessus de deux barres, une pour la voiture et une pour les plaques de blindage fixées dessus, puis le nombre de voitures qu’il te reste. Au milieu : le nombre d’adversaires restants et le numéro de la manche, avec dessous une flèche vers le rival le plus proche et sa distance en mètres. En bas : les armes que tu portes et les tirs restants. En haut à droite : une petite carte qui montre où tu es et où va la route principale, ce qui compte parce que les arènes sont grandes et les rivaux bougent. Sur la droite, les commandes du téléphone : saut, frein, dérapage, arme spéciale et un cercle de direction. Sur ordinateur tu utilises le clavier et la souris, et la page clavier des réglages montre toutes les touches.</p>
{fig('sk-match-e1', 'Un match dans le désert d’Arizona : l’état de ta voiture en haut à gauche, la flèche vers le rival le plus proche au milieu, la carte dans le coin')}
<h2>La grande carte, les portails et les grottes d’armes</h2>
<p>Le désert d’Arizona est la plus grande arène du jeu : les voitures partent loin les unes des autres, et tu cherches tes rivaux au lieu de les trouver devant toi. La touche M ouvre la carte entière : tu es en blanc, un rival apparaît en rouge quand il tire ou s’approche, et la carte montre aussi les portails, les rampes de lancement, les armes et les réparations. Les portails orange et bleus t’emmènent de l’autre côté de la carte.</p>
<p>Chacune des cinq arènes a des portails à lumière verte, qui te font entrer dans une grotte souterraine où se trouvent les armes les plus fortes du jeu : les missiles longue portée, une frappe sur un endroit choisi sur la carte, le canon de précision, et des roues volantes qui soulèvent la voiture pour tirer d’en haut.</p>
{fig('sk-map-e1', 'La carte entière du désert d’Arizona : portails, grottes d’armes, rampes de lancement et réparations')}
<p>Les roues volantes se trouvent aussi en nombre sur le sol de chaque arène. Dès que tu en ramasses une, le bouton du nitro sert à voler : une pression te fait décoller, une seconde te repose et garde le temps restant. Chacune dure 12 secondes, tu peux en porter trois, et tu passes du nitro au vol quand tu veux. Le canon de précision accroche la voiture la plus proche et la suit tout seul : il suffit de relâcher le bouton pour tirer. Et avec un missile longue portée à bord, le bouton de la carte te laisse choisir l’endroit visé.</p>
{fig('sk-fly-e1', 'La voiture en vol sur ses roues volantes')}
<h2>Armes et munitions</h2>
<p>Tu commences une manche avec la mitrailleuse et un seul missile longue portée, et les autres armes sont sur la route. Si tu tires sans rien, le jeu l’écrit en clair au milieu de l’écran : pas de munitions, ramasse une arme sur la route. Le sol est couvert d’objets à prendre, caisses d’armes, pièces de voiture et munitions, chacun avec une icône nette et un nombre à côté.</p>
<p>La première minute d’une manche est donc une collecte, pas un combat. Celui qui va chercher une arme d’abord et garde ses distances commence le combat armé, et celui qui fonce sur un rival se retrouve à fuir sans rien. La mitrailleuse peut aussi tirer toute seule si tu actives cette option dans les réglages, ce qui aide sur téléphone. La mitrailleuse de toit ouvre aussi la route : caisses, maisons et rochers devant toi s’effondrent sous ses tirs en quelques secondes, et tu passes là où ils se trouvaient.</p>
<h2>Les voitures et le garage</h2>
<p>Garage et améliorations montre la voiture sous tous les angles avec quatre barres devant elle : vitesse, accélération, blindage et maniabilité. Dessous, quatre éléments s’améliorent, moteur, carrosserie, arme et pneus, chacun avec un prix en ferraille, et un bouton sous eux change les roues.</p>
<p>Chaque voiture a une arme spéciale différente. Le Scorpion en est l’exemple clair : un coupé muscle dont la spéciale est une ligne de feu, une accélération qui laisse une traînée enflammée au sol. Ce genre d’arme fait de l’arène une arme aussi, car tu peux fermer une route à un rival au lieu de le poursuivre.</p>
<p>Le jeu compte 13 voitures aux modèles réalistes. Trois sont ouvertes dès le départ, le Scorpion, le Fantôme et la Bête, et les dix autres s’ouvrent avec la ferraille gagnée en jouant, de 1 200 pour le Génie à 3 600 pour le Crocodile. Chaque voiture a trois styles au choix dans le garage : sobre avec une peinture brillante et des vitres sombres, néon avec des lignes lumineuses, et blindé avec des plaques noires sur les portes et l’avant.</p>
{fig('sk-cars-e1', 'Les treize voitures du jeu dans leur style sobre')}
{fig('sk-garage-e1', 'Le garage : la Bête avec ses barres de vitesse, d’accélération, de blindage et de maniabilité, les améliorations et le bouton de style')}
<h2>Ferraille et améliorations</h2>
<p>La ferraille fait avancer, et l’écran du garage dit d’où elle vient : elle vient des voitures que tu détruis. Chaque voiture détruite paie une amélioration de moteur, de carrosserie, d’arme ou de pneus, et la ferraille ne s’achète pas : le jeu ne vend pas de puissance, il la donne en échange de jeu. Un moteur plus fort atteint une caisse d’arme avant un rival, un meilleur blindage te donne quelques secondes de plus, et une meilleure arme termine la manche plus vite.</p>
<h2>Commandes sur ordinateur et téléphone</h2>
<p>Sur ordinateur : W ou haut pour accélérer, S ou bas pour freiner et reculer, A et D pour diriger, clic gauche ou X pour la mitrailleuse, clic droit, C ou Entrée pour tirer avec ton arme, la molette, V ou Tab pour changer d’arme, 1 à 6 pour tirer une arme précise, F pour l’arme de grotte, B pour l’arme spéciale, Maj pour le nitro, Espace pour sauter et deux fois pour un salto, Q et E pour un demi-tour qui te fait repartir dans l’autre sens, G pour passer du nitro au vol, Z pour le frein à main, R pour regarder derrière, M pour la carte et Échap ou P pour la pause. Les touches et une manette fonctionnent ensemble.</p>
<p>Sur une manette Xbox : gâchette droite pour accélérer, gâchette gauche pour freiner et reculer, RB pour la mitrailleuse, X pour tirer avec ton arme, LB pour en changer, une pression sur le stick gauche pour l’arme spéciale, A pour le nitro, B pour le frein à main, Y pour sauter et deux fois pour un salto, la croix vers la gauche pour un demi-tour, une pression sur le stick droit pour passer du nitro au vol, la croix, vers le haut pour l’arme de grotte et vers le bas pour regarder derrière. Une manette PlayStation utilise les mêmes places. Avant ton premier match, une image de la manette montre le rôle de chaque bouton, et tu la retrouves dans le menu pause.</p>
{fig('sk-pad-e1', 'L’image de la manette dans le jeu, avec le rôle de chaque bouton')}
<p>Sur la page commandes des réglages, tu choisis la façon de conduire sur téléphone : direction simple, joystick, boutons ou inclinaison. Tu actives ou coupes l’accélération automatique, la mitrailleuse qui tire seule et l’aide à la visée, et tu règles la sensibilité, la taille, la netteté et la place des boutons. Ces options font la différence entre un jeu à une main et un jeu à deux, alors essaie-les jusqu’à trouver la bonne.</p>
{fig('sk-keys-e1', 'La page clavier des réglages : toutes les touches pour jouer sur ordinateur')}
<h2>À deux sur un même appareil, écran partagé</h2>
<p>Le mode Deux joueurs, un appareil réunit deux personnes sur le même écran : chacune a sa moitié, avec son nom, sa couleur, sa carte et ses armes. Les deux peuvent jouer à la manette, ou l’une à la manette et l’autre au toucher sur téléphone ou au clavier sur ordinateur. Avant le match, chaque joueur appuie sur un bouton pour que le jeu reconnaisse sa manette, et l’écran est partagé dès le début : chacun voit sa voiture et change la voiture, sa couleur parmi dix, les roues et les améliorations avec sa propre manette, puis appuie sur Je suis prêt.</p>
{fig('sk-pair-e1', 'Le garage à deux : chacun voit sa voiture et change sa couleur, ses roues et ses améliorations')}
{fig('sk-duo-e1', 'Deux joueurs sur un appareil : l’un en haut et l’autre en bas sur la rive du Nil')}
<p>Vous choisissez de vous affronter ou de jouer ensemble contre l’ordinateur, le nombre de voitures de l’ordinateur, de zéro à cinq, le type de manche, l’arène, la difficulté, et un partage l’un au-dessus de l’autre ou côte à côte. Si une manette se déconnecte en pleine manche, le jeu attend son retour. Pour jouer sur grand écran, installe la version Android sur une Android TV ou Google TV et associe les manettes en Bluetooth, ou relie le téléphone ou l’ordinateur à n’importe quelle télévision.</p>
{fig('sk-duopage-e1', 'La page de préparation à deux : manettes connectées, noms, voitures et partage de l’écran')}
{fig('sk-duo-ice-e1', 'La vallée de glace en écran partagé : un joueur sur la neige, l’autre sur le lac gelé')}
<h2>Jouer entre amis et en ligne</h2>
<p>Le troisième mode est Jouer avec tes amis et en ligne. Tu écris un nom, puis tu choisis une partie rapide contre n’importe qui, un salon pour tes amis, ou une entrée avec un code. Le code peut partir chez un ami n’importe où et il rejoint le même match depuis l’appareil qu’il veut.</p>
{fig('sk-online-e1', 'L’écran entre amis : ton nom, la partie rapide, un salon pour tes amis et l’entrée par code')}
<p>Un joueur dans le navigateur rejoint les mêmes salons que ceux qui jouent sur téléphone ou ordinateur, à condition que tous aient la même version du jeu. Les versions Android et ordinateur ont aussi une voie sans connexion extérieure : un salon sur le même Wi-Fi ou sur le partage de connexion du téléphone, avec une liste de salons proches qui se remplit avec les salons de tes amis sur le même réseau. À la première visite la liste est vide, car elle attend qu’un ami ouvre un salon sur ce réseau.</p>
<h2>Pause et réglages</h2>
<p>À tout moment dans un match, Échap ou le bouton pause affiche quatre choix : reprendre, recommencer la manche, réglages, et quitter le match. Les réglages comptent six onglets, jeu, graphismes, son, clavier, manette et commandes, pour baisser les graphismes si le jeu est lourd ou agrandir les boutons s’ils sont petits sur ton écran. Les manettes PlayStation et Xbox marchent directement dans le navigateur, sous Windows et sur Mac, sans aucun programme en plus. Un bouton en haut de la page des réglages fait passer le jeu de l’arabe à l’anglais.</p>
<h2>Conseils rapides</h2>
<p>Ramasse une arme avant d’approcher. Ne fonce pas dans un groupe de rivaux au départ. Sers-toi de l’arène : rochers, abris et routes étroites valent mieux qu’un combat à découvert. Garde l’arme spéciale pour le moment qui la demande. Et souviens-toi que l’élimination te donne trois voitures : une destruction ne termine pas la manche.</p>
<h2>Questions fréquentes</h2>
<h3>Le jeu est-il gratuit ?</h3>
<p>Oui. Jouer dans le navigateur est gratuit et ne demande aucun compte.</p>
<h3>Faut-il le télécharger ?</h3>
<p>Non. Le jeu tourne dans le navigateur sur sa page de ce site, et si tu préfères une version sur ton appareil, les téléchargements Android, Windows, Mac et Linux sont sur cette page.</p>
<h3>Fonctionne-t-il sur téléphone ?</h3>
<p>Oui, avec des boutons tactiles réglables en taille et en place, mais c’est un jeu 3D lourd : un téléphone ancien sera mieux sur ordinateur.</p>
<h3>Peut-on jouer à deux sur un seul appareil ?</h3>
<p>Oui. Le mode Deux joueurs, un appareil partage l’écran en deux. Il faut au moins une manette : un joueur la prend et l’autre joue au toucher ou au clavier, ou bien les deux ont une manette.</p>
<h3>Comment jouer avec un ami ?</h3>
<p>Crée un salon et envoie-lui le code, ou mets les deux appareils sur le même Wi-Fi et le salon apparaît dans la liste des salons proches.</p>''')

KIND = {'en': 'Game · Browser, Android, Android TV, Windows, Mac, Linux', 'ar': 'لعبة · المتصفح وأندرويد وتلفزيون أندرويد وويندوز وماك ولينكس', 'fr': 'Jeu · Navigateur, Android, Android TV, Windows, Mac, Linux'}
FIGRE = re.compile(r"\{fig\('([^']+)', '([^']*)'\)\}")

for l, pre in PRE.items():
    d = A[l]
    src = Path(f'data/v3/legacy/{pre}from-box-games/mushafi/index.html').read_text(encoding='utf-8')
    s = src.replace('/from-box-games/mushafi/', f'/from-box-games/{SLUG}/')
    url = f'https://boxgames.online/{pre}from-box-games/{SLUG}/'
    s = re.sub(r'<title>[^<]*</title>', f'<title>{e(d["title"])}</title>', s, count=1)
    for pat, val in [(r'<meta name="description" content="[^"]*"', f'<meta name="description" content="{e(d["desc"])}"'),
                     (r'<meta property="og:title" content="[^"]*"', f'<meta property="og:title" content="{e(d["title"])}"'),
                     (r'<meta property="og:description" content="[^"]*"', f'<meta property="og:description" content="{e(d["desc"])}"'),
                     (r'<meta name="twitter:title" content="[^"]*"', f'<meta name="twitter:title" content="{e(d["title"])}"'),
                     (r'<meta name="twitter:description" content="[^"]*"', f'<meta name="twitter:description" content="{e(d["desc"])}"'),
                     (r'<meta property="og:image" content="[^"]*"', '<meta property="og:image" content="https://boxgames.online/assets/content/scrap-kings/cover-e1.webp"'),
                     (r'<meta name="twitter:image" content="[^"]*"', '<meta name="twitter:image" content="https://boxgames.online/assets/content/scrap-kings/cover-e1.webp"')]:
        s = re.sub(pat, val, s)
    s = re.sub(r'<meta property="og:image:alt" content="[^"]*"', '<meta property="og:image:alt" content="Car War: Scrap Kings"', s)
    game = f'/{pre}game/{SLUG}/'
    links = (f'<h2>{e(d["links_h"])}</h2><div class="pl-slot" data-slug="{SLUG}"></div>'
             f'<p><a href="{game}">{e(d["page"])}</a></p>')
    ld = {'@context': 'https://schema.org', '@type': 'VideoGame', 'name': 'Car War: Scrap Kings', 'url': url, 'inLanguage': l,
          'description': d['desc'], 'genre': ['Action', 'Racing'], 'gamePlatform': ['Web browser', 'Android', 'Android TV', 'Windows', 'macOS', 'Linux'],
          'operatingSystem': 'Android, Windows, macOS, Linux, Web', 'applicationCategory': 'GameApplication',
          'playMode': ['SinglePlayer', 'CoOp', 'MultiPlayer'], 'image': 'https://boxgames.online/assets/content/scrap-kings/cover-e1.webp',
          'author': {'@type': 'Organization', 'name': 'Box Games', 'url': 'https://boxgames.online/'},
          'publisher': {'@type': 'Organization', 'name': 'Box Games', 'url': 'https://boxgames.online/'},
          'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}}
    cta = f'<p class="ow-cta"><a class="ow-btn" href="{game}">{e(d["play"])}</a></p>'
    body = FIGRE.sub(lambda m: fig(m.group(1), m.group(2)), d['body'])
    main = (f'<main class="ow"><div class="ow-head"><img alt="Car War: Scrap Kings" src="/assets/icons/added/scrap-kings-logo-e-512.webp"><div><h1>{e(d["h1"])}</h1>'
            f'<span class="ow-kind">{e(KIND[l])}</span></div></div><p class="ow-lede">{e(d["lede"])}</p>{cta}'
            f'<div class="ow-more">{fig("cover-e1", "Car War: Scrap Kings")}{links}{body}{links}</div>'
            f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script></main>')
    s = re.sub(r'<main class="ow">.*?</main>', lambda m: main, s, count=1, flags=re.S)
    out = Path(f'data/v3/legacy/{pre}from-box-games/{SLUG}/index.html')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding='utf-8')
    print(l, 'words', len(re.sub(r'<[^>]+>', ' ', body).split()), 'figs', body.count('<figure'))
