/* The private boot cover reflects reported engine stages, not elapsed time. */
(()=>{
 'use strict';
 if(!/^https:\/\/(appassets\.androidplatform\.net|(www\.)?boxgames\.online)$/.test(location.origin))return;
 document.documentElement.classList.add('saladin-test-skin');
 const q=new URLSearchParams(location.search),g=document.getElementById('loading');
 let lang=q.get('lang');try{lang ||= localStorage.getItem('lang');}catch{}
 lang=(lang||'ar').slice(0,2);const LANGS6=['ar','en','fr','zh','ja','id'];if(!LANGS6.includes(lang)||!g)return;
 // the loading screen speaks every language of the game (24 Dec 2026): Arabic and English as written, the others from this table
 const MORE={"Loading progress": {"fr": "Progression du chargement", "zh": "加载进度", "ja": "読み込みの進み具合", "id": "Kemajuan memuat"}, "The gates are open": {"fr": "Les portes sont ouvertes", "zh": "城门已打开", "ja": "門が開いた", "id": "Gerbang sudah terbuka"}, "Preparing the terrain": {"fr": "Préparation du terrain", "zh": "正在准备地形", "ja": "地形を準備中", "id": "Menyiapkan medan"}, "Drawing the land": {"fr": "Dessin du terrain", "zh": "正在绘制大地", "ja": "大地を描いている", "id": "Menggambar daratan"}, "Preparing trees and scenery": {"fr": "Préparation des arbres et du décor", "zh": "正在准备树木和景物", "ja": "木と景色を準備中", "id": "Menyiapkan pohon dan pemandangan"}, "Preparing the castle and units": {"fr": "Préparation du château et des unités", "zh": "正在准备城堡和部队", "ja": "城と部隊を準備中", "id": "Menyiapkan benteng dan pasukan"}, "Getting the scene ready to open": {"fr": "Derniers préparatifs avant l’ouverture", "zh": "正在做开场前的最后准备", "ja": "開く前の最終準備中", "id": "Persiapan terakhir sebelum dibuka"}, "Leave an open gate so your army has a route through the wall.": {"fr": "Laisse une porte ouverte pour que ton armée puisse traverser le mur.", "zh": "留一道开着的城门，军队才有路穿过城墙。", "ja": "門を開けておけば、軍は城壁を通り抜けられる。", "id": "Biarkan satu gerbang terbuka agar pasukanmu bisa melewati tembok."}, "Archers can defend from farther away when stationed on a tower.": {"fr": "Les archers placés sur une tour défendent de plus loin.", "zh": "弓箭手驻守在塔楼上能防守得更远。", "ja": "弓兵は塔に配置すると、より遠くから守れる。", "id": "Pemanah di atas menara bisa bertahan dari jarak lebih jauh."}, "Replay the advisor in Training without changing your castle.": {"fr": "Rejoue le conseiller en Entraînement sans modifier ton château.", "zh": "在训练模式中可以重听顾问讲解，不会改变你的城堡。", "ja": "訓練モードでは城を変えずに助言役をもう一度聞ける。", "id": "Putar ulang penasihat di mode Latihan tanpa mengubah bentengmu."}, "Preview a building before placing it. Green means the plot is suitable.": {"fr": "Prévisualise un bâtiment avant de le placer. Le vert signifie que l’emplacement convient.", "zh": "放置建筑前先预览。绿色表示位置合适。", "ja": "建物は置く前にプレビューしよう。緑ならその場所で大丈夫。", "id": "Lihat pratinjau bangunan sebelum menaruhnya. Hijau berarti tempatnya cocok."}};
 const ar=lang==='ar',n=ar?'ar-EG':lang==='en'?'en-US':lang,copy=(a,e)=>ar?a:lang==='en'?e:(MORE[e]?.[lang]||e);
 let loads=0;try{loads=Math.max(0,Number(sessionStorage.getItem('saladin-load-art'))||0);sessionStorage.setItem('saladin-load-art',String(loads+1));}catch{}
 g.classList.add('test-boot-cover');g.dir=ar?'rtl':'ltr';
 g.dataset.scene=loads%2?'night':'day';
 const art=g.querySelector('.ld-art');art.setAttribute('aria-hidden','true');
 const engine=g.querySelector('.ld-engine'),status=engine.querySelector('.ld-stage'),percent=engine.querySelector('.ld-percent'),meter=engine.querySelector('progress');
 meter.setAttribute('aria-label',copy('تقدّم التحميل','Loading progress'));
 const tips=[
  copy('البوابة بتخلّي طريق الجند مفتوح من جوّه السور.', 'Leave an open gate so your army has a route through the wall.'),
  copy('الرماة فوق البرج بيقدروا يدافعوا من بعيد.', 'Archers can defend from farther away when stationed on a tower.'),
  copy('في وضع التدريب تقدر تعيد تجربة المستشار من غير ما تغيّر قلعتك.', 'Replay the advisor in Training without changing your castle.'),
  copy('عاين مكان البناء الأول. المعاينة الخضرا معناها إن المكان مناسب.', 'Preview a building before placing it. Green means the plot is suitable.')
 ];
 engine.querySelector('.ld-tip').textContent=tips[loads%tips.length];
 let previous='',active=true,pending=false;
 function paint(done=false){
  const raw=Number(window.__loadP),p=done?100:Math.min(99,Math.max(0,Math.floor((Number.isFinite(raw)?raw:0)*100+0.0001)));
  const label=done?copy('البوابات اتفتحت','The gates are open'):p<12?copy('بنجهّز أرض المعركة','Preparing the terrain'):p<72?copy('بنرسم الأرض والطرق','Drawing the land'):p<84?copy('بنجهّز الأشجار والمشهد','Preparing trees and scenery'):p<95?copy('بنجهّز القلعة والوحدات','Preparing the castle and units'):copy('بنراجع المشهد قبل ما نفتح البوابات','Getting the scene ready to open');
  if(meter.value!==p){meter.value=p;percent.textContent=`${p.toLocaleString(n)}%`;}
  if(previous!==label){status.textContent=label;previous=label;}
 }
 function tick(){pending=false;if(!active)return;paint();pending=true;requestAnimationFrame(tick);}
 function show(){active=true;paint();if(!pending){pending=true;requestAnimationFrame(tick);}}
 function done(){paint(true);active=false;}
 window.__saladinLoadCover={show,done};
 percent.textContent=`${(0).toLocaleString(n)}%`;show();
})();
