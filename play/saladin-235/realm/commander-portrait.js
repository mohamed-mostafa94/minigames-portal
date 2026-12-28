const designs={saladin:['#4c6f45','#ded4ae','#a56949','#2d2520',0],nuraldin:['#325666','#acced1','#966042','#272b29',1],baybars:['#88612c','#dfaa54','#a36b48','#372921',2],qutuz:['#63466e','#c3a3ca','#b1734f','#32252a',3],richard:['#833b31','#c2a98b','#d29873','#6d4027',4],philip:['#36578d','#a5bdd4','#d59d79','#5a422f',5],barbarossa:['#65656c','#d0c8b6','#ca9271','#9a4f29',6],baldwin:['#926538','#e0d3b5','#c3ab90','#514238',7]};
export const commanderIds=Object.keys(designs);
const own=(id)=>Object.hasOwn(designs,id);
const key=(id)=>`saladin-test-portrait-v1:${id||'device'}`;
const photo=s=>typeof s==='string'&&s.length<80000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
export function commanderPortrait(id){
 const [ground,cloth,skin,hair,i]=designs[own(id)?id:'saladin'];
 const head=i<4?[
   'M29 57Q19 48 28 36Q31 21 53 20Q77 18 85 38Q93 50 78 55L73 46L34 48Z',
   'M29 58Q16 35 35 25Q51 17 75 28Q88 32 87 49L75 56L67 46L42 48Z',
   'M27 57Q17 41 34 29L55 17L77 28Q91 37 81 57L75 48L35 48Z',
   'M27 57Q17 37 39 26L45 18L71 20Q88 29 85 54L74 49L34 48Z'
 ][i]:['M27 57V40L32 30L43 34L55 24L67 34L78 29L84 41V57L76 48H34Z','M27 57V39L33 32L47 33L56 20L65 32L79 30L84 38V57L76 48H34Z','M27 58V38L38 33L39 23L53 29L64 21L70 30L81 31L84 57L75 49H37Z','M27 61L25 40L38 28L55 23L73 27L85 39L84 62L75 51H36Z'][i-4];
 const beard=i===7?'M33 60L47 66H64L78 60L75 83L56 94L37 83Z':i===6?'M32 60L43 75L56 72L69 75L80 61L77 88L57 99L35 89Z':i%2?'M34 60L41 73L51 74L56 68L61 74L71 73L78 59L76 82L56 94L36 82Z':'M34 61L45 72L56 72L67 72L78 61L75 82L56 89L37 81Z';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 112"><defs><linearGradient id="g" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="${ground}"/><stop offset="1" stop-color="#221813"/></linearGradient></defs><rect width="112" height="112" fill="url(#g)"/><circle cx="56" cy="52" r="44" fill="none" stroke="#e5bc70" opacity=".42"/><path d="M3 112Q7 95 39 81L55 91L73 81Q106 94 109 112" fill="${ground}" stroke="#c4935c" stroke-width="2"/><path d="M26 112L39 84L55 96L72 84L85 112" fill="${cloth}" opacity=".84"/><path d="M32 48Q30 82 56 89Q81 81 80 48L67 40H43Z" fill="${skin}"/><path d="${beard}" fill="${i===7?cloth:hair}"/><path d="${head}" fill="${cloth}" stroke="${hair}" stroke-width="2"/><path d="M32 44Q54 36 79 43" fill="none" stroke="#f4d895" stroke-width="2"/><path d="M44 54h5m14 0h5m-12 1-2 9h5" fill="none" stroke="${hair}" stroke-linecap="round" stroke-width="2"/><path d="M52 40l4-7 4 7-4 4Z" fill="${ground}"/><path d="M48 76q8 3 16 0" fill="none" stroke="#35241c" stroke-width="1.2"/><circle cx="56" cy="100" r="4" fill="${ground}" stroke="#e5bc70"/></svg>`;
 return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
export function readPortrait(storage,id,leader){
 const fallback={commander:own(leader)?leader:'saladin'};
 try{const r=JSON.parse(storage.getItem(key(id))||'null');if(photo(r?.photo))return {photo:r.photo};if(own(r?.commander))return {commander:r.commander};}catch{}
 return fallback;
}
export function setPortrait(storage,id,choice){
 if(!photo(choice?.photo)&&!own(choice?.commander))return false;
 try{storage.setItem(key(id),JSON.stringify(choice));return true;}catch{return false;}
}
export const portraitSource=choice=>photo(choice?.photo)?choice.photo:commanderPortrait(choice?.commander);
export async function importPortrait(file){
 if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size<1||file.size>8*1024*1024)throw Error('Unsupported photo');
 const url=URL.createObjectURL(file),image=new Image();
 try{
  image.src=url;await image.decode();const w=image.naturalWidth,h=image.naturalHeight,n=Math.min(w,h);
  if(!n||w*h>24000000)throw Error('Photo dimensions');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const g=canvas.getContext('2d');g.fillStyle='#28201b';g.fillRect(0,0,192,192);g.drawImage(image,(w-n)/2,(h-n)/2,n,n,0,0,192,192);
  const data=canvas.toDataURL('image/jpeg',.83);if(!photo(data))throw Error('Could not resize photo');return {photo:data};
 }finally{URL.revokeObjectURL(url);}
}
