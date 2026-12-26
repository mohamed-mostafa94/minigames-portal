"""Full articles for our Android apps' pages under from-box-games/ (26 Dec 2026).
Written from the Google Play listing (where the app is published) and from what we know of the apps we build.
apply_app_articles.py writes them into data/v3/legacy/{,ar/,fr/}from-box-games/<app>/index.html."""

GP = 'https://play.google.com/store/apps/details?id='

APPS = {}

APPS['nazim'] = {
    'pkg': 'com.nazim.files', 'live': True, 'cat': 'UtilitiesApplication',
    'en': dict(
        h1='Nazim: gallery, private vault and deleted file recovery',
        title='Nazim - gallery, secret vault and deleted file recovery for Android',
        desc='Nazim is a free Android app from Box Games: a photo and video gallery, a password vault, deleted file recovery and a cleaner that asks before it deletes.',
        lede='A photo and video gallery, a password-protected vault, recovery for deleted files and a cleaner, in one Android app.',
        body="""<h2>What Nazim is</h2>
<p>Nazim is an Android app we built at Box Games for one common problem: a phone full of photos, videos and files that nobody has time to sort. Most people end up with three or four apps for the job, one to view pictures, one to hide private ones, one to clean storage and one to try to get back a file they deleted by mistake. Nazim puts those jobs in one place, with one design and full Arabic, English and French support.</p>
<h2>The gallery</h2>
<p>The first screen is a full-screen gallery for photos and videos. It organises your media on its own, so pictures from the camera, screenshots and files received in chat apps do not end up in one long, mixed list. Videos play inside the app with the usual controls, and a built-in photo editor lets you crop or adjust a picture without opening another app.</p>
<h2>The private vault</h2>
<p>The vault is protected by a password. Photos, videos and files you move into it disappear from the phone's normal gallery, so anyone who picks up your phone and opens the gallery will not see them. This is useful for personal pictures, copies of documents, or anything you would rather not show when you hand your phone to someone.</p>
<p>One thing is important to know before you use it: the vault lives inside the app. If you uninstall Nazim or clear its data, what is in the vault goes with it. Move files back out of the vault before removing the app or changing phones.</p>
<h2>Getting deleted files back</h2>
<p>Nazim can look for deleted files on the phone and show you a preview of each one before you restore it, so you can pick the photo you want instead of restoring everything blindly. Recovery depends on what is still on the device: the sooner you try after deleting something, the better your chances, because new files can take the space the old one used.</p>
<h2>A cleaner that asks first</h2>
<p>The cleaner looks for duplicate files, large files and files you probably no longer need, then shows them to you grouped by type. Nothing is deleted until you review the list and confirm. Since the latest update deleting is faster and keeps running in the background, so you can leave the app while a big clean-up finishes.</p>
<h2>Privacy</h2>
<p>Your photos and files stay on your phone: the gallery, the vault and the cleaner all work on the device itself. As with any app, the Google Play page lists exactly what data the app reports, and the app has its own privacy policy you can read before installing.</p>
<h2>Who it is for</h2>
<p>Nazim suits anyone whose phone storage is always almost full, anyone who wants a simple way to keep some pictures private, and anyone who has deleted a photo and wished they could get it back. It is free on Google Play for Android phones.</p>
<h2>Questions people ask</h2>
<h3>Is Nazim free?</h3>
<p>Yes, you can download it free from Google Play.</p>
<h3>Can someone else see the files in the vault?</h3>
<p>Files in the vault are hidden from the phone's gallery and are behind the password you set.</p>
<h3>Will it recover every deleted file?</h3>
<p>No app can promise that. Nazim shows you what it can still find, with a preview, and you choose what to restore.</p>"""),
    'ar': dict(
        h1='نظيم: معرض وخزنة خاصة واستعادة الملفات المحذوفة',
        title='تطبيق نظيم لأندرويد - معرض صور وخزنة سرية واستعادة الملفات المحذوفة',
        desc='نظيم تطبيق أندرويد مجاني من بوكس جيمز يجمع معرض الصور والفيديو وخزنة بكلمة مرور واستعادة الملفات المحذوفة ومنظّفًا يسألك قبل الحذف.',
        lede='معرض للصور والفيديو، وخزنة محمية بكلمة مرور، واستعادة للملفات المحذوفة، ومنظّف للمساحة، في تطبيق أندرويد واحد.',
        body="""<h2>ما هو تطبيق نظيم</h2>
<p>نظيم تطبيق أندرويد طوّرناه في بوكس جيمز لمشكلة يعرفها كل مستخدم تقريبًا: هاتف ممتلئ بالصور والفيديوهات والملفات، ولا وقت لترتيبها. ينتهي الأمر بكثيرين إلى ثلاثة تطبيقات أو أربعة: واحد لعرض الصور، وآخر لإخفاء الخاص منها، وثالث لتنظيف المساحة، ورابع لمحاولة استرجاع ملف حُذف بالخطأ. ويجمع نظيم هذه المهام في مكان واحد، بتصميم واحد ودعم كامل للعربية والإنجليزية والفرنسية.</p>
<h2>المعرض</h2>
<p>الشاشة الأولى معرض للصور والفيديو بملء الشاشة، ينظّم ملفاتك تلقائيًا فلا تختلط صور الكاميرا ولقطات الشاشة والملفات الواردة من تطبيقات المحادثة في قائمة واحدة طويلة. وتُشغَّل الفيديوهات داخل التطبيق بأدوات التحكم المعتادة، ويتيح محرر الصور المدمج قصّ الصورة أو تعديلها دون فتح تطبيق آخر.</p>
<h2>الخزنة الخاصة</h2>
<p>الخزنة محمية بكلمة مرور، والصور والفيديوهات والملفات التي تنقلها إليها تختفي من معرض الهاتف العادي؛ فمن يأخذ هاتفك ويفتح المعرض لن يراها. وهذا مفيد للصور الشخصية ونسخ المستندات وكل ما تفضّل ألا يظهر حين تعطي هاتفك لغيرك.</p>
<p>وهناك أمر مهم يجب معرفته قبل الاستخدام: الخزنة موجودة داخل التطبيق نفسه، فإذا حذفت نظيم أو مسحت بياناته ذهب ما في الخزنة معه. لذلك أخرج ملفاتك من الخزنة قبل حذف التطبيق أو تغيير الهاتف.</p>
<h2>استعادة الملفات المحذوفة</h2>
<p>يبحث نظيم عن الملفات المحذوفة على الهاتف، ويعرض معاينة لكل ملف قبل استعادته، فتختار الصورة التي تريدها بدل استرجاع كل شيء دون تمييز. وتعتمد الاستعادة على ما بقي على الجهاز؛ فكلما حاولت مبكرًا بعد الحذف زادت فرصتك، لأن الملفات الجديدة قد تشغل المساحة التي كان يشغلها الملف القديم.</p>
<h2>منظّف يسألك أولًا</h2>
<p>يبحث المنظّف عن الملفات المكررة والكبيرة والملفات التي لم تعد تحتاجها على الأرجح، ثم يعرضها عليك مصنّفة حسب النوع، ولا يُحذف شيء قبل أن تراجع القائمة وتؤكد. ومنذ التحديث الأخير صار الحذف أسرع، ويستمر في الخلفية حتى بعد الخروج من التطبيق، فيمكنك ترك عملية تنظيف كبيرة تكتمل وحدها.</p>
<h2>الخصوصية</h2>
<p>تبقى صورك وملفاتك على هاتفك، فالمعرض والخزنة والمنظّف تعمل كلها على الجهاز نفسه. وكما في أي تطبيق، تعرض صفحة جوجل بلاي البيانات التي يصرّح بها التطبيق بالتفصيل، وللتطبيق سياسة خصوصية خاصة يمكنك قراءتها قبل التثبيت.</p>
<h2>لمن يناسب</h2>
<p>يناسب نظيم كل من تمتلئ مساحة هاتفه باستمرار، وكل من يريد طريقة بسيطة للاحتفاظ ببعض الصور بعيدًا عن الأعين، وكل من حذف صورة يومًا وتمنّى استرجاعها. وهو متاح مجانًا على جوجل بلاي لهواتف أندرويد.</p>
<h2>نصائح لاستخدام أفضل</h2>
<p>ابدأ بالمنظّف حين تشعر أن الهاتف بطيء أو أن المساحة توشك على النفاد؛ فالملفات المكررة ومقاطع الفيديو الكبيرة القديمة هي عادة ما يأكل المساحة دون أن ننتبه. وراجع القائمة بهدوء قبل التأكيد، ولا تحذف ما لست متأكدًا منه. أما الخزنة فاجعل كلمة مرورها شيئًا تتذكره ولا يخمّنه غيرك، وأخرج ملفاتك منها قبل أي إعادة ضبط للهاتف. وإذا حذفت صورة بالخطأ فافتح الاستعادة فورًا، قبل تصوير صور جديدة أو تنزيل ملفات كبيرة.</p>
<h2>أسئلة شائعة</h2>
<h3>هل تطبيق نظيم مجاني؟</h3>
<p>نعم، يمكنك تنزيله مجانًا من جوجل بلاي.</p>
<h3>هل يستطيع غيري رؤية الملفات في الخزنة؟</h3>
<p>الملفات في الخزنة مخفية عن معرض الهاتف، ولا تُفتح إلا بكلمة المرور التي تضعها.</p>
<h3>هل يستعيد كل ملف محذوف؟</h3>
<p>لا يستطيع أي تطبيق أن يعد بذلك. يعرض نظيم ما يستطيع العثور عليه مع معاينة، وأنت تختار ما تستعيده.</p>"""),
    'fr': dict(
        h1='Nazim : galerie, coffre privé et récupération de fichiers supprimés',
        title='Nazim - galerie, coffre secret et récupération de fichiers pour Android',
        desc="Nazim est une appli Android gratuite de Box Games : galerie photos et vidéos, coffre protégé par mot de passe, récupération de fichiers et nettoyeur.",
        lede="Une galerie photos et vidéos, un coffre protégé par mot de passe, la récupération des fichiers supprimés et un nettoyeur, dans une seule appli Android.",
        body="""<h2>Qu'est-ce que Nazim</h2>
<p>Nazim est une application Android que nous avons créée chez Box Games pour un problème très courant : un téléphone plein de photos, de vidéos et de fichiers que personne n'a le temps de trier. On finit souvent avec trois ou quatre applis pour ça : une pour voir les photos, une pour cacher les plus privées, une pour libérer de l'espace et une pour tenter de retrouver un fichier effacé par erreur. Nazim réunit tout cela au même endroit, avec un seul design et une prise en charge complète de l'arabe, de l'anglais et du français.</p>
<h2>La galerie</h2>
<p>Le premier écran est une galerie plein écran pour les photos et les vidéos. Elle range tes médias toute seule : les photos de l'appareil, les captures d'écran et les fichiers reçus dans les messageries ne se mélangent pas dans une seule longue liste. Les vidéos se lisent dans l'appli avec les commandes habituelles, et un éditeur photo intégré permet de recadrer ou retoucher une image sans ouvrir une autre appli.</p>
<h2>Le coffre privé</h2>
<p>Le coffre est protégé par un mot de passe. Les photos, vidéos et fichiers que tu y places disparaissent de la galerie normale du téléphone : quelqu'un qui prend ton téléphone et ouvre la galerie ne les verra pas. C'est pratique pour des photos personnelles, des copies de documents ou tout ce que tu préfères ne pas montrer.</p>
<p>Un point important avant de t'en servir : le coffre se trouve dans l'appli elle-même. Si tu désinstalles Nazim ou effaces ses données, son contenu part avec. Sors tes fichiers du coffre avant de supprimer l'appli ou de changer de téléphone.</p>
<h2>Récupérer des fichiers supprimés</h2>
<p>Nazim cherche les fichiers supprimés sur le téléphone et affiche un aperçu de chacun avant de le restaurer : tu choisis la photo que tu veux au lieu de tout restaurer à l'aveugle. La récupération dépend de ce qui reste sur l'appareil : plus tu essaies tôt après la suppression, plus tes chances sont bonnes, car de nouveaux fichiers peuvent prendre la place de l'ancien.</p>
<h2>Un nettoyeur qui demande d'abord</h2>
<p>Le nettoyeur repère les doublons, les gros fichiers et ceux dont tu n'as sans doute plus besoin, puis te les présente classés par type. Rien n'est supprimé avant que tu aies vérifié la liste et confirmé. Depuis la dernière mise à jour, la suppression est plus rapide et continue en arrière-plan, même si tu quittes l'appli.</p>
<h2>Confidentialité</h2>
<p>Tes photos et fichiers restent sur ton téléphone : la galerie, le coffre et le nettoyeur fonctionnent sur l'appareil. Comme pour toute appli, la page Google Play détaille les données déclarées, et l'appli a sa propre politique de confidentialité à lire avant l'installation.</p>
<h2>Pour qui</h2>
<p>Nazim convient à ceux dont le stockage est toujours presque plein, à ceux qui veulent garder quelques photos à l'abri des regards et à ceux qui ont déjà supprimé une photo en le regrettant. L'appli est gratuite sur Google Play pour les téléphones Android.</p>
<h2>Questions fréquentes</h2>
<h3>Nazim est-elle gratuite ?</h3>
<p>Oui, tu peux la télécharger gratuitement sur Google Play.</p>
<h3>Quelqu'un d'autre peut-il voir les fichiers du coffre ?</h3>
<p>Les fichiers du coffre sont cachés de la galerie et protégés par le mot de passe que tu choisis.</p>
<h3>Récupère-t-elle tous les fichiers supprimés ?</h3>
<p>Aucune appli ne peut le promettre. Nazim montre ce qu'elle retrouve encore, avec un aperçu, et tu choisis quoi restaurer.</p>"""),
}

APPS['mushafi'] = {
    'pkg': 'com.mustafa.mushafi', 'live': False, 'cat': 'BookApplication',
    'en': dict(
        h1='Mushafi: the Holy Quran in Uthmani script for Android',
        title='Mushafi - Holy Quran app in Uthmani script with tajweed colours (Android)',
        desc='Mushafi is our Android Quran app: the Madani mushaf page layout in Uthmani script, colour-coded tajweed, recitation that follows the page, and quick navigation.',
        lede='The mushaf in Uthmani script, on the Madani page layout, with colour-coded tajweed and recitation you can follow on the page.',
        body="""<h2>What Mushafi is</h2>
<p>Mushafi is a Quran app for Android that we are building at Box Games. Its aim is simple: to give you on your phone the same page you know from the printed Madani mushaf, rather than Quranic text poured into an ordinary text layout. Each screen is a full mushaf page in Uthmani script, so the lines, the verse ends and the place of each verse on the page stay where you expect them.</p>
<h2>Reading by the page</h2>
<p>The page is the unit the whole app works with. You turn pages as you would in a printed copy, and the app remembers where you stopped, so opening it again takes you straight back to your page. You are not limited to next and previous: you can jump to any surah, any juz or any page number, and search to find what you are looking for. A verse of the day greets you when you open the app.</p>
<h2>Tajweed in colour</h2>
<p>Mushafi shows tajweed rules in colour on the letters themselves. This is what separates it from a simple PDF of the mushaf: the colour tells you the rule before you read the letter, which helps anyone learning to recite correctly and anyone who wants a reminder while reading.</p>
<h2>Recitation that follows the page</h2>
<p>The app plays recitation tied to the text. You can start, pause and resume, and follow along on the page being recited, so listening and reading happen on the same screen. For someone who reads from a printed mushaf and listens from a different app, Mushafi brings the two together.</p>
<h2>Who it is for</h2>
<p>Mushafi suits anyone who wants to read the Quran on a phone in the familiar Madani layout, anyone learning tajweed who benefits from the colours, and anyone who likes to follow a recitation on the page. It is a mushaf for reading and listening; it does not offer translations of the meanings or tafsir.</p>
<h2>When it will be available</h2>
<p>Mushafi is in testing and will be published on Google Play soon. When it is, the download button on this page will take you straight to its store page.</p>
<h2>Why the Madani page layout matters</h2>
<p>Many people who memorise the Quran remember verses by their place on the page: the top of the page, the middle, the last line. A text-based Quran app reflows the verses to fit the screen, and that visual memory is lost. Keeping the Madani page layout, with fifteen lines per page and every juz starting where it starts in print, lets your eyes find what your memory expects, whether you are revising what you memorised or simply reading.</p>
<h2>Using it for a daily portion</h2>
<p>Because the app remembers your page, it fits a daily reading habit well: open it, continue from yesterday, and close it when you finish your portion. Jumping by juz makes it easy to plan a full reading of the Quran over a month, one juz a day, and the recitation helps on days when you want to listen while following the text with your eyes.</p>
<h2>Questions people ask</h2>
<h3>Is the text in Uthmani script?</h3>
<p>Yes, every page uses the Uthmani script on the Madani mushaf layout.</p>
<h3>Does it include translation or tafsir?</h3>
<p>No. Mushafi focuses on the mushaf itself, tajweed colours and recitation.</p>"""),
    'ar': dict(
        h1='مصحفي: القرآن الكريم بالرسم العثماني لأندرويد',
        title='تطبيق مصحفي لأندرويد - القرآن الكريم بالرسم العثماني مع تجويد ملوّن وتلاوة',
        desc='مصحفي تطبيق قرآن لأندرويد من بوكس جيمز: صفحات المصحف المدني بالرسم العثماني، وتجويد ملوّن، وتلاوة تتابعها على الصفحة، وتنقّل سريع بالسورة والجزء.',
        lede='المصحف بالرسم العثماني على تخطيط المصحف المدني، مع تجويد ملوّن وتلاوة تتابعها على الصفحة نفسها.',
        body="""<h2>ما هو تطبيق مصحفي</h2>
<p>مصحفي تطبيق قرآن لأندرويد نطوّره في بوكس جيمز، وغايته بسيطة: أن تجد على هاتفك الصفحة نفسها التي تعرفها من المصحف المدني المطبوع، لا نصًّا قرآنيًّا مصبوبًا في تنسيق نصي عادي. فكل شاشة صفحة كاملة من المصحف بالرسم العثماني، تبقى فيها الأسطر ونهايات الآيات ومواضعها في الصفحة حيث تتوقعها.</p>
<h2>القراءة بالصفحة</h2>
<p>الصفحة هي الوحدة التي يعمل بها التطبيق كله؛ تقلّب الصفحات كما تقلّبها في المصحف الورقي، ويتذكر التطبيق موضع توقفك، فإذا فتحته مرة أخرى عاد بك إلى صفحتك مباشرة. ولا يقتصر التنقل على التالية والسابقة، إذ يمكنك الانتقال إلى أي سورة أو جزء أو رقم صفحة، والبحث عمّا تريد. وتستقبلك آية اليوم عند فتح التطبيق.</p>
<h2>تجويد بالألوان</h2>
<p>يعرض مصحفي أحكام التجويد بألوان على الحروف نفسها، وهذا ما يميّزه عن ملف PDF للمصحف؛ فاللون يخبرك بالحكم قبل أن تقرأ الحرف، وهو عون لمن يتعلّم التلاوة الصحيحة، وتذكير لمن يريد الانتباه للأحكام أثناء القراءة.</p>
<h2>تلاوة تتابع الصفحة</h2>
<p>يشغّل التطبيق تلاوة مرتبطة بالنص؛ تبدأ وتتوقف وتستأنف، وتتابع الصفحة التي تُتلى، فيجتمع الاستماع والقراءة على شاشة واحدة. ومن اعتاد القراءة من مصحف ورقي والاستماع من تطبيق آخر يجد الأمرين معًا في مصحفي.</p>
<h2>لمن يناسب</h2>
<p>يناسب مصحفي من يريد قراءة القرآن على الهاتف بتخطيط المصحف المدني المألوف، ومن يتعلّم التجويد وتفيده الألوان، ومن يحب متابعة التلاوة على الصفحة. وهو مصحف للقراءة والاستماع، ولا يقدّم ترجمة للمعاني ولا تفسيرًا.</p>
<h2>متى يتوفر</h2>
<p>مصحفي في مرحلة الاختبار، وسيُنشر على جوجل بلاي قريبًا. وعند نشره سيأخذك زر التنزيل في هذه الصفحة إلى صفحته في المتجر مباشرة.</p>
<h2>لماذا تخطيط المصحف المدني مهم</h2>
<p>كثير من حفّاظ القرآن يتذكرون الآيات بمواضعها في الصفحة: أعلى الصفحة أو وسطها أو سطرها الأخير. والتطبيقات التي تعرض القرآن نصًّا تعيد توزيع الآيات لتناسب الشاشة، فتضيع هذه الذاكرة البصرية. أما الحفاظ على تخطيط المصحف المدني، بخمسة عشر سطرًا في الصفحة وبداية كل جزء حيث يبدأ في المطبوع، فيجعل عينك تجد ما تتوقعه ذاكرتك، سواء كنت تراجع حفظك أو تقرأ فحسب.</p>
<h2>للورد اليومي</h2>
<p>ولأن التطبيق يتذكر صفحتك، فهو مناسب للورد اليومي: تفتحه، وتكمل من حيث توقفت أمس، وتغلقه حين تنهي وردك. ويسهّل التنقل بالأجزاء التخطيط لختمة كاملة في شهر بمعدل جزء كل يوم، وتعينك التلاوة في الأيام التي تريد فيها الاستماع مع متابعة النص بعينيك.</p>
<h2>أسئلة شائعة</h2>
<h3>هل النص بالرسم العثماني؟</h3>
<p>نعم، كل الصفحات بالرسم العثماني على تخطيط المصحف المدني.</p>
<h3>هل فيه ترجمة أو تفسير؟</h3>
<p>لا، يركّز مصحفي على المصحف نفسه والتجويد الملوّن والتلاوة.</p>"""),
    'fr': dict(
        h1="Mushafi : le Saint Coran en écriture othmanie pour Android",
        title="Mushafi - appli du Coran en écriture othmanie avec tajwid en couleurs (Android)",
        desc="Mushafi est notre appli Coran pour Android : les pages du mushaf de Médine en écriture othmanie, le tajwid en couleurs et une récitation qui suit la page.",
        lede="Le mushaf en écriture othmanie, sur la mise en page de Médine, avec le tajwid en couleurs et une récitation à suivre sur la page.",
        body="""<h2>Qu'est-ce que Mushafi</h2>
<p>Mushafi est une application du Coran pour Android que nous développons chez Box Games. Son but est simple : retrouver sur ton téléphone la même page que celle du mushaf imprimé de Médine, et non un texte coranique versé dans une mise en page ordinaire. Chaque écran est une page complète du mushaf en écriture othmanie : les lignes, les fins de versets et leur place sur la page restent là où tu les attends.</p>
<h2>Lire page par page</h2>
<p>La page est l'unité de toute l'appli. Tu tournes les pages comme dans un exemplaire imprimé, et l'appli retient où tu t'es arrêté : en la rouvrant, tu reviens directement à ta page. Tu peux aussi aller à n'importe quelle sourate, n'importe quel juz' ou numéro de page, et faire une recherche. Un verset du jour t'accueille à l'ouverture.</p>
<h2>Le tajwid en couleurs</h2>
<p>Mushafi affiche les règles du tajwid en couleurs sur les lettres elles-mêmes. C'est ce qui le distingue d'un simple PDF du mushaf : la couleur indique la règle avant de lire la lettre, ce qui aide ceux qui apprennent à réciter correctement.</p>
<h2>Une récitation qui suit la page</h2>
<p>L'appli lit une récitation liée au texte. Tu peux lancer, mettre en pause et reprendre, et suivre la page récitée : l'écoute et la lecture se font sur le même écran.</p>
<h2>Pour qui</h2>
<p>Mushafi convient à ceux qui veulent lire le Coran sur téléphone dans la mise en page de Médine, à ceux qui apprennent le tajwid et à ceux qui aiment suivre une récitation sur la page. C'est un mushaf pour lire et écouter : il ne propose ni traduction du sens ni tafsir.</p>
<h2>Quand sera-t-il disponible</h2>
<p>Mushafi est en test et sera bientôt publié sur Google Play. À ce moment-là, le bouton de cette page mènera directement à sa fiche sur le store.</p>
<h2>Pourquoi la mise en page de Médine compte</h2>
<p>Beaucoup de ceux qui mémorisent le Coran se souviennent des versets par leur place sur la page : en haut, au milieu, à la dernière ligne. Une appli qui affiche le Coran comme du texte redistribue les versets selon l'écran, et cette mémoire visuelle se perd. Garder la mise en page de Médine, quinze lignes par page et chaque juz' commençant au même endroit que dans l'imprimé, permet à tes yeux de retrouver ce que ta mémoire attend.</p>
<h2>Pour une lecture quotidienne</h2>
<p>Comme l'appli retient ta page, elle convient bien à une lecture quotidienne : tu l'ouvres, tu reprends là où tu t'es arrêté la veille, et tu la fermes une fois ta portion terminée. Le passage par juz' aide à prévoir une lecture complète en un mois, un juz' par jour.</p>
<h2>Questions fréquentes</h2>
<h3>Le texte est-il en écriture othmanie ?</h3>
<p>Oui, toutes les pages sont en écriture othmanie, sur la mise en page du mushaf de Médine.</p>
<h3>Y a-t-il une traduction ou un tafsir ?</h3>
<p>Non. Mushafi se concentre sur le mushaf, le tajwid en couleurs et la récitation.</p>"""),
}

APPS['towam'] = {
    'pkg': 'com.dualspace.app', 'live': False, 'cat': 'UtilitiesApplication',
    'en': dict(
        h1='Tawam: a second space for your apps on the same phone',
        title='Tawam - second WhatsApp and dual apps in a separate space (Android)',
        desc='Tawam is our Android app for a second space on the same phone: a second WhatsApp or Telegram with a separate account, kept apart from your main apps.',
        lede='A second space on the same phone: a second WhatsApp, a second Telegram, separate accounts, kept apart from your main apps.',
        body="""<h2>What Tawam is</h2>
<p>Tawam, which means "twin" in Arabic, is an Android app we are building at Box Games. It creates a second, separate space on your phone where you can install a second copy of the apps you use, each signed in with a different account. The most common use is a second WhatsApp: one number for work and one for family, on one phone, without carrying two devices.</p>
<h2>How the second space works</h2>
<p>Tawam uses Android's own separated profile to build the second space, so the apps inside it run on their own, with their own data, apart from the apps on your main screen. Inside Tawam you get your own app screen, with its own layout and a search box to find apps quickly. Apps you add to the space stay in the space and do not mix with your main apps.</p>
<h2>Privacy for the second space</h2>
<p>The space is designed to stay private: when you close it, the apps inside it are locked, and you open them again with your fingerprint. This means someone using your phone does not stumble on your second account just by opening the app drawer.</p>
<h2>Light on the phone</h2>
<p>A second space should not slow the whole phone down or drain the battery. We are building Tawam to stay light, so the copies you add run the way the originals do while the rest of the phone keeps its speed.</p>
<h2>Who it is for</h2>
<p>Tawam suits anyone who needs two accounts for the same app on one phone: a work and a personal WhatsApp, two Telegram accounts, or work apps you want kept away from your personal ones. It is made for people who just want it to work, without changing phone settings or learning workarounds.</p>
<h2>When it will be available</h2>
<p>Tawam is in its final testing and will be published on Google Play soon. When it is, the download button on this page will take you straight to its store page.</p>
<h2>Why not just use the phone's dual apps?</h2>
<p>Some phones come with a dual apps feature, but not all of them, and those that do often limit it to a few apps or a single extra copy, hidden deep in the settings. Tawam is meant to work the same way on any Android phone, from one app you open like any other, so you do not need to know which brand you have or where its settings are.</p>
<h2>Everyday examples</h2>
<p>A shop owner can keep customers on a business WhatsApp and family on a personal one. A student can keep a study group account apart from a personal account. Someone who shares a phone at home can keep their own chats in a space that only opens with their fingerprint. In each case, one phone does the job of two.</p>
<h2>Questions people ask</h2>
<h3>Can I use two WhatsApp accounts with Tawam?</h3>
<p>Yes, that is its main use: your main WhatsApp on the phone and a second one, with another number, inside the Tawam space.</p>
<h3>Do the apps in the space mix with my main apps?</h3>
<p>No. They stay inside the space, with their own data.</p>"""),
    'ar': dict(
        h1='توأم: مساحة ثانية لتطبيقاتك على الهاتف نفسه',
        title='تطبيق توأم لأندرويد - واتساب ثانٍ وتطبيقات مزدوجة في مساحة منفصلة',
        desc='توأم تطبيق أندرويد من بوكس جيمز يفتح مساحة ثانية على الهاتف نفسه: واتساب أو تيليجرام ثانٍ بحساب منفصل، بعيدًا عن تطبيقاتك الأساسية.',
        lede='مساحة ثانية على الهاتف نفسه: واتساب ثانٍ، وتيليجرام ثانٍ، وحسابات منفصلة، بعيدًا عن تطبيقاتك الأساسية.',
        body="""<h2>ما هو تطبيق توأم</h2>
<p>توأم تطبيق أندرويد نطوّره في بوكس جيمز، ينشئ على هاتفك مساحة ثانية منفصلة تثبّت فيها نسخة ثانية من التطبيقات التي تستخدمها، وكل نسخة بحساب مختلف. وأشهر استخداماته واتساب ثانٍ: رقم للعمل وآخر للعائلة على هاتف واحد، دون حمل جهازين.</p>
<h2>كيف تعمل المساحة الثانية</h2>
<p>يعتمد توأم على الملف الشخصي المنفصل الذي يوفّره نظام أندرويد نفسه لبناء المساحة الثانية، فتعمل التطبيقات داخلها مستقلة ببياناتها الخاصة، بعيدًا عن تطبيقات شاشتك الرئيسية. وداخل توأم تجد شاشة تطبيقات خاصة بترتيبها وخانة بحث للوصول السريع إلى التطبيقات، وما تضيفه إلى المساحة يبقى فيها ولا يختلط بتطبيقاتك الأساسية.</p>
<h2>خصوصية المساحة الثانية</h2>
<p>صُمّمت المساحة لتبقى خاصة؛ فعند إغلاقها تُقفل التطبيقات التي بداخلها، ولا تُفتح من جديد إلا ببصمتك. وهكذا لا يعثر من يستخدم هاتفك على حسابك الثاني بمجرد فتح قائمة التطبيقات.</p>
<h2>خفيف على الهاتف</h2>
<p>لا ينبغي لمساحة ثانية أن تُبطئ الهاتف كله أو تستنزف البطارية، ولهذا نبني توأم ليبقى خفيفًا، فتعمل النسخ التي تضيفها كما تعمل الأصلية، ويحتفظ باقي الهاتف بسرعته.</p>
<h2>لمن يناسب</h2>
<p>يناسب توأم كل من يحتاج حسابين للتطبيق نفسه على هاتف واحد: واتساب للعمل وآخر شخصي، أو حسابين في تيليجرام، أو تطبيقات عمل يريد إبعادها عن تطبيقاته الشخصية. وهو مصمّم لمن يريد أن يعمل الأمر ببساطة، دون تغيير إعدادات الهاتف أو تعلّم حيل تقنية.</p>
<h2>متى يتوفر</h2>
<p>توأم في مرحلة الاختبار الأخيرة، وسيُنشر على جوجل بلاي قريبًا. وعند نشره سيأخذك زر التنزيل في هذه الصفحة إلى صفحته في المتجر مباشرة.</p>
<h2>لماذا لا أستخدم خاصية التطبيقات المزدوجة في الهاتف؟</h2>
<p>بعض الهواتف تأتي بخاصية التطبيقات المزدوجة، لكن ليس كلها، والتي تقدّمها كثيرًا ما تحصرها في تطبيقات قليلة أو نسخة إضافية واحدة، مخفية في عمق الإعدادات. أما توأم فيُراد له أن يعمل بالطريقة نفسها على أي هاتف أندرويد، من تطبيق تفتحه كأي تطبيق آخر، فلا تحتاج إلى معرفة نوع هاتفك ولا مكان إعداداته.</p>
<h2>أمثلة من الحياة اليومية</h2>
<p>صاحب المتجر يستطيع إبقاء زبائنه على واتساب العمل وعائلته على واتساب شخصي. والطالب يستطيع فصل حساب مجموعة الدراسة عن حسابه الخاص. ومن يتشارك هاتفًا في البيت يستطيع حفظ محادثاته في مساحة لا تُفتح إلا ببصمته. وفي كل حالة يؤدي هاتف واحد عمل هاتفين.</p>
<h2>أسئلة شائعة</h2>
<h3>هل يمكن استخدام حسابين في واتساب مع توأم؟</h3>
<p>نعم، وهذا استخدامه الأساسي: واتساب الأساسي على الهاتف، وواتساب ثانٍ برقم آخر داخل مساحة توأم.</p>
<h3>هل تختلط تطبيقات المساحة بتطبيقاتي الأساسية؟</h3>
<p>لا، تبقى داخل المساحة ببياناتها الخاصة.</p>"""),
    'fr': dict(
        h1='Tawam : un deuxième espace pour tes applis sur le même téléphone',
        title='Tawam - deuxième WhatsApp et applis doubles dans un espace séparé (Android)',
        desc="Tawam est notre appli Android pour un deuxième espace sur le même téléphone : un deuxième WhatsApp ou Telegram avec un compte séparé.",
        lede="Un deuxième espace sur le même téléphone : un deuxième WhatsApp, un deuxième Telegram, des comptes séparés, à l'écart de tes applis principales.",
        body="""<h2>Qu'est-ce que Tawam</h2>
<p>Tawam, qui veut dire « jumeau » en arabe, est une application Android que nous développons chez Box Games. Elle crée sur ton téléphone un deuxième espace séparé, où tu peux installer une deuxième copie de tes applis, chacune connectée à un autre compte. L'usage le plus courant : un deuxième WhatsApp, un numéro pour le travail et un pour la famille, sur un seul téléphone.</p>
<h2>Comment fonctionne le deuxième espace</h2>
<p>Tawam s'appuie sur le profil séparé fourni par Android lui-même : les applis de l'espace tournent de leur côté, avec leurs propres données, à l'écart de celles de ton écran principal. Dans Tawam, tu as ton propre écran d'applis, avec sa disposition et une barre de recherche. Les applis ajoutées à l'espace y restent et ne se mélangent pas aux autres.</p>
<h2>Un espace qui reste privé</h2>
<p>L'espace est pensé pour rester discret : quand tu le fermes, ses applis sont verrouillées, et tu les rouvres avec ton empreinte digitale.</p>
<h2>Léger pour le téléphone</h2>
<p>Un deuxième espace ne doit pas ralentir tout le téléphone ni vider la batterie. Nous construisons Tawam pour qu'il reste léger : les copies fonctionnent comme les originaux, et le reste du téléphone garde sa vitesse.</p>
<h2>Pour qui</h2>
<p>Tawam convient à ceux qui ont besoin de deux comptes pour la même appli sur un seul téléphone : un WhatsApp pro et un perso, deux comptes Telegram, ou des applis de travail à garder à part. Il est fait pour fonctionner simplement, sans changer les réglages du téléphone.</p>
<h2>Quand sera-t-il disponible</h2>
<p>Tawam est en dernière phase de test et sera bientôt publié sur Google Play. Le bouton de cette page mènera alors directement à sa fiche.</p>
<h2>Pourquoi pas les applis doubles du téléphone ?</h2>
<p>Certains téléphones ont une fonction d'applis doubles, mais pas tous, et ceux qui l'ont la limitent souvent à quelques applis ou à une seule copie, cachée dans les réglages. Tawam doit fonctionner de la même façon sur n'importe quel téléphone Android, depuis une appli que tu ouvres comme les autres.</p>
<h2>Des exemples au quotidien</h2>
<p>Un commerçant peut garder ses clients sur un WhatsApp pro et sa famille sur un WhatsApp perso. Un étudiant peut séparer le compte de son groupe d'études de son compte personnel. Dans chaque cas, un seul téléphone fait le travail de deux.</p>
<h2>Questions fréquentes</h2>
<h3>Peut-on utiliser deux comptes WhatsApp avec Tawam ?</h3>
<p>Oui, c'est son usage principal : ton WhatsApp principal sur le téléphone, et un deuxième, avec un autre numéro, dans l'espace Tawam.</p>
<h3>Les applis de l'espace se mélangent-elles aux autres ?</h3>
<p>Non, elles restent dans l'espace, avec leurs propres données.</p>"""),
}
