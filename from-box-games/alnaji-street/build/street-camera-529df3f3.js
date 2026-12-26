(()=>{"use strict";const DATA=window.NXD;if(!DATA)return;
// طبقة تشغيل صغيرة بدل محرك يونيتي: علشان كود اللعبة يشتغل في المتصفح
const $rm=(l,i)=>{l.splice(i,1)},$fill=(a,v)=>a.fill(v),$fmt=(s,a)=>s.replace('{0}',a),$round=v=>Math.round(v),CultureInfo={InvariantCulture:0};
const $str=(v,f)=>typeof f==='string'?String(+v.toFixed(f.split('.')[1].length)):String(v);
const $ps={d:{},g(k){try{return localStorage.getItem('boxgames.alnaji-street.v1.bw2_'+k)}catch(e){return this.d[k]??null}},s(k,v){this.d[k]=v;try{localStorage.setItem('boxgames.alnaji-street.v1.bw2_'+k,v)}catch(e){}}};
const PlayerPrefs={GetInt(k,v){const x=$ps.g(k);return x===null?v:+x},GetString(k,v){return $ps.g(k)??v},SetInt(k,v){$ps.s(k,v)},SetString(k,v){$ps.s(k,v)},Save(){}};
const Int64={TryParse(s,o){o.v=Math.trunc(+s)||0;return true}},Object$=Object;Object.FindFirstObjectByType=T=>{for(const g of GameObject.All)for(const c of g.comps)if(c instanceof T)return c;return null};
class Vector2{constructor(x=0,y=0){this.x=x;this.y=y}static get zero(){return new Vector2}static op_Multiply(a,k){return new Vector2(a.x*k,a.y*k)}static op_Addition(a,b){return new Vector2(a.x+b.x,a.y+b.y)}static op_Subtraction(a,b){return new Vector2(a.x-b.x,a.y-b.y)}static op_Division(a,k){return new Vector2(a.x/k,a.y/k)}get sqrMagnitude(){return this.x*this.x+this.y*this.y}}
class Vector3{static Lerp(a,b,t){t=Math.max(0,Math.min(1,t));return new Vector3(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t)}constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}static get zero(){return new Vector3}static get one(){return new Vector3(1,1,1)}static get up(){return new Vector3(0,1,0)}static get right(){return new Vector3(1,0,0)}static get forward(){return new Vector3(0,0,1)}static op_Addition(a,b){return new Vector3(a.x+b.x,a.y+b.y,a.z+b.z)}static op_Subtraction(a,b){return new Vector3(a.x-b.x,a.y-b.y,a.z-b.z)}static op_UnaryNegation(a){return new Vector3(-a.x,-a.y,-a.z)}static op_Multiply(a,k){return new Vector3(a.x*k,a.y*k,a.z*k)}static op_Multiply$Vector3_Single(a,k){return new Vector3(a.x*k,a.y*k,a.z*k)}static Cross(a,b){return new Vector3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)}get normalized(){const m=Math.hypot(this.x,this.y,this.z);return m>1e-5?new Vector3(this.x/m,this.y/m,this.z/m):new Vector3}}
class Vector4{constructor(x=0,y=0,z=0,w=0){this.x=x;this.y=y;this.z=z;this.w=w}}
class Color{constructor(r=0,g=0,b=0,a=1){this.r=r;this.g=g;this.b=b;this.a=a}static get white(){return new Color(1,1,1,1)}static Lerp(a,b,t){t=t<0?0:t>1?1:t;return new Color(a.r+(b.r-a.r)*t,a.g+(b.g-a.g)*t,a.b+(b.b-a.b)*t,a.a+(b.a-a.a)*t)}}
const ColorUtility={TryParseHtmlString(s,o){const v=parseInt(s.slice(1),16);o.v=new Color((v>>16&255)/255,(v>>8&255)/255,(v&255)/255);return true}};
const $cl=(a,l,h)=>a<l?l:a>h?h:a,Mathf={Sin:Math.sin,Cos:Math.cos,Sqrt:Math.sqrt,Abs:Math.abs,Exp:Math.exp,Pow:Math.pow,Atan2:Math.atan2,CeilToInt:Math.ceil,Floor:Math.floor,Min$Single_Single:Math.min,Max$Single_Single:Math.max,Min$Int32_Int32:Math.min,Max$Int32_Int32:Math.max,Clamp$Single_Single_Single:$cl,Clamp$Int32_Int32_Int32:$cl,Clamp01:a=>a<0?0:a>1?1:a,Lerp:(a,b,t)=>a+(b-a)*$cl(t,0,1),SmoothStep:(a,b,t)=>{t=$cl(t,0,1);t=t*t*(3-2*t);return a+(b-a)*t},Repeat:(t,l)=>t-Math.floor(t/l)*l,Sign:f=>f>=0?1:-1,MoveTowards:(a,b,d)=>Math.abs(b-a)<=d?b:a+Math.sign(b-a)*d,PerlinNoise:(x,y)=>.5+.25*(Math.sin(x*1.7+y*2.3)+Math.sin(x*2.9-y*1.3))};
class Quaternion{constructor(x=0,y=0,z=0,w=1){this.x=x;this.y=y;this.z=z;this.w=w}static get identity(){return new Quaternion}static op_Multiply$Quaternion_Quaternion(a,b){return new Quaternion(a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,a.w*b.y+a.y*b.w+a.z*b.x-a.x*b.z,a.w*b.z+a.z*b.w+a.x*b.y-a.y*b.x,a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z)}
static Euler(x,y,z){const r=Math.PI/360,A=(i,d)=>{const q=[0,0,0];q[i]=Math.sin(d*r);return new Quaternion(...q,Math.cos(d*r))},m=Quaternion.op_Multiply$Quaternion_Quaternion;return m(m(A(1,y),A(0,x)),A(2,z))}
rot(v){const t=new Vector3(2*(this.y*v.z-this.z*v.y),2*(this.z*v.x-this.x*v.z),2*(this.x*v.y-this.y*v.x));return new Vector3(v.x+t.x*this.w+this.y*t.z-this.z*t.y,v.y+t.y*this.w+this.z*t.x-this.x*t.z,v.z+t.z*this.w+this.x*t.y-this.y*t.x)}
static LookRotation$Vector3(f){f=f.normalized;let r=Vector3.Cross(Vector3.up,f).normalized;if(r.x*r.x+r.y*r.y+r.z*r.z<.5)r=Vector3.right;const u=Vector3.Cross(f,r),a=r.x,b=u.y,c=f.z,t=a+b+c;let s;if(t>0){s=Math.sqrt(t+1)*2;return new Quaternion((u.z-f.y)/s,(f.x-r.z)/s,(r.y-u.x)/s,s/4)}if(a>b&&a>c){s=Math.sqrt(1+a-b-c)*2;return new Quaternion(s/4,(u.x+r.y)/s,(f.x+r.z)/s,(u.z-f.y)/s)}if(b>c){s=Math.sqrt(1+b-a-c)*2;return new Quaternion((u.x+r.y)/s,s/4,(f.y+u.z)/s,(f.x-r.z)/s)}s=Math.sqrt(1+c-a-b)*2;return new Quaternion((f.x+r.z)/s,(f.y+u.z)/s,s/4,(r.y-u.x)/s)}}
class Matrix4x4{constructor(){this.e=new Float32Array(16)}static TRS(p,q,s){const m=new Matrix4x4,e=m.e,a=q.rot(Vector3.right),b=q.rot(Vector3.up),c=q.rot(Vector3.forward);e[0]=a.x*s.x;e[1]=a.y*s.x;e[2]=a.z*s.x;e[4]=b.x*s.y;e[5]=b.y*s.y;e[6]=b.z*s.y;e[8]=c.x*s.z;e[9]=c.y*s.z;e[10]=c.z*s.z;e[12]=p.x;e[13]=p.y;e[14]=p.z;e[15]=1;return m}static Translate(p){return Matrix4x4.TRS(p,Quaternion.identity,Vector3.one)}
static op_Multiply(a,b){const m=new Matrix4x4,A=a.e,B=b.e,R=m.e;for(let c=0;c<4;c++)for(let i=0;i<4;i++)R[c*4+i]=A[i]*B[c*4]+A[4+i]*B[c*4+1]+A[8+i]*B[c*4+2]+A[12+i]*B[c*4+3];return m}}
class Random{constructor(s){this.s=s>>>0}NextDouble(){let t=this.s=this.s+0x6D2B79F5|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}Next(a,b){return a+Math.floor(this.NextDouble()*(b-a))}static get value(){return Math.random()}static Range$Single_Single(a,b){return a+(b-a)*Math.random()}static Range$Int32_Int32(a,b){return a+Math.floor(Math.random()*(b-a))}}
class Component{get transform(){return this.gameObject.transform}GetComponent(T){return this.gameObject.GetComponent(T)}}class MonoBehaviour extends Component{}
class Transform extends Component{constructor(){super();this.position=new Vector3;this.localScale=Vector3.one;this.rotation=new Quaternion;this.kids=[]}get right(){return this.rotation.rot(Vector3.right)}get up(){return this.rotation.rot(Vector3.up)}get forward(){return this.rotation.rot(Vector3.forward)}SetParent(p){this.parent=p;p.kids.push(this)}GetChild(i){return this.kids[i]}}
class RectTransform extends Transform{constructor(){super();this.anchorMin=new Vector2(.5,.5);this.anchorMax=new Vector2(.5,.5);this.pivot=new Vector2(.5,.5);this.anchoredPosition=new Vector2;this.sizeDelta=new Vector2(100,100)}}
class GameObject{constructor(n,...t){this.name=n;this.activeSelf=true;this.comps=[];this.transform=t.includes(RectTransform)?new RectTransform:new Transform;this.transform.gameObject=this;this.comps.push(this.transform);GameObject.All.push(this)}SetActive(b){this.activeSelf=b}AddComponent(T){const c=new T;c.gameObject=this;this.comps.push(c);if(c.Awake)c.Awake();return c}GetComponent(T){for(const c of this.comps)if(c instanceof T)return c;return null}}GameObject.All=[];
class Camera extends Component{static get main(){return null}get aspect(){return Screen.width/Screen.height}WorldToScreenPoint(p){const t=this.transform,d=Vector3.op_Subtraction(p,t.position),D=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,x=D(d,t.right),y=D(d,t.up),z=D(d,t.forward),f=1/Math.tan(this.fieldOfView*Math.PI/360);return new Vector3((x*f/this.aspect/z*.5+.5)*Screen.width,(y*f/z*.5+.5)*Screen.height,z)}}
class Light extends Component{}class AudioListener extends Component{}class EventSystem extends Component{}class StandaloneInputModule extends Component{}class GraphicRaycaster extends Component{}class CanvasScaler extends Component{}class Outline extends Component{}
class Canvas extends Component{get scaleFactor(){return $scale()}}
class Graphic extends Component{constructor(){super();this._c=Color.white;this.raycastTarget=true}get color(){const c=this._c;return new Color(c.r,c.g,c.b,c.a)}set color(c){this._c=c}get rectTransform(){return this.transform}}
class Image extends Graphic{constructor(){super();this.type=0;this.fillAmount=1;this.sprite=null}}class Text extends Graphic{constructor(){super();this.text=''}}
class Button extends Component{constructor(){super();this.onClick={f:[],AddListener(a){this.f.push(a)},Invoke(){for(const a of this.f)a()}}}}
const Application={get systemLanguage(){const l=(navigator.languages||[navigator.language]).map(x=>x.slice(0,2)).find(x=>/ar|en|fr/.test(x));return{ar:0,en:1,fr:2}[l]??1},Quit(){}},QualitySettings={},Time={deltaTime:0,time:0,unscaledTime:0};
const Screen={width:540,height:1170,get safeArea(){return{xMin:0,yMin:0,xMax:this.width,yMax:this.height}}};const $scale=()=>Screen.height>Screen.width*1.6?Screen.width/1080:Screen.height/1920;
const Input={mousePosition:new Vector2,touchCount:0,down:false,keys:new Set,hit:new Set,GetTouch(){return{position:this.mousePosition}},GetMouseButton(){return this.down},GetAxisRaw(n){const k=this.keys;return n==='Horizontal'?(k.has('ArrowRight')||k.has('KeyD')?1:0)-(k.has('ArrowLeft')||k.has('KeyA')?1:0):(k.has('ArrowUp')||k.has('KeyW')?1:0)-(k.has('ArrowDown')||k.has('KeyS')?1:0)},GetKeyDown(k){return this.hit.has(k===0?'Space':'Escape')}};
// ---- الصوت
let $ac=null,$bs=null,$vol=1;/* مخرج الصوت: مباشر من غير أي فلاتر، ومستوى الصوت العام بس */const $chain=a=>{const m=a.createGain();m.gain.value=$vol;m.connect(a.destination);m.$m=m;return m};if(typeof window!=='undefined')window.NXBUS=$chain;const $bus=()=>$bs&&$bs.context===$ac?$bs:$bs=$chain($ac);class AudioClip{static Create(n,len,ch,rate){const c=new AudioClip;c.rate=rate;return c}SetData(d){this.d=d;return true}}
class AudioSource extends Component{PlayOneShot(c,v){if(!$ac||$ac.state!=='running')return;let b=c.v&&c.v.length?c.v[Math.random()*c.v.length|0]:null;if(!b&&!c.b){c.b=$ac.createBuffer(1,c.d.length,c.rate);c.b.getChannelData(0).set(c.d)}const s=$ac.createBufferSource(),g=$ac.createGain();s.buffer=b||c.b;s.playbackRate.value=this.pitch||1;g.gain.value=v*(b?c.g||1:1);s.connect(g).connect($bus());s.start()}}
// ---- الرسم
const $G={},Shader={SetGlobalColor(n,c){$G[n]=[c.r,c.g,c.b,c.a]},SetGlobalVector(n,v){$G[n]=[v.x,v.y,v.z,v.w||0]}};
class Material{constructor(s){this.shader=s;this.P={};this.T={};this.renderQueue=2000}SetColor(n,c){this.P[n]=[c.r,c.g,c.b,c.a]}SetFloat(n,v){this.P[n]=[v,0,0,0]}SetVector(n,v){this.P[n]=[v.x,v.y,v.z,v.w]}SetTexture(n,t){this.T[n]=t}}
let gl,$prog={},$tex={},$img={},$tris=0,$calls=0,$q=[],$shTex,$shFbo;const $SM=1536;let $lite=0;/* الدرجات الخفيفة: الشخصيات بضل دايري بس */
class Mesh{constructor(){this.a=gl.createVertexArray();this.v=gl.createBuffer();this.i=gl.createBuffer();this.m=gl.createBuffer()}
 bind(){gl.bindVertexArray(this.a)}attr(k,s,t,n,st,o){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,s,t,n,st,o)}
 SetVertices(v){this.bind();const f=new Float32Array(v.length*3);v.forEach((p,i)=>f.set([p.x,p.y,p.z],i*3));gl.bindBuffer(gl.ARRAY_BUFFER,this.v);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);this.attr(0,3,gl.FLOAT,false,0,0)}SetTriangles$_Int32(t){this.idx(new Uint32Array(t))}idx(t){this.bind();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,t,gl.STATIC_DRAW);this.n=t.length}RecalculateBounds(){}
 inst(d,c){this.bind();gl.bindBuffer(gl.ARRAY_BUFFER,this.m);gl.bufferData(gl.ARRAY_BUFFER,d.subarray(0,c*16),gl.DYNAMIC_DRAW);if(!this.r){for(let i=0;i<4;i++){this.attr(4+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(4+i,1)}this.r=1}}}
class Bounds{}class RenderParams{constructor(m){this.material=m}}const Graphics={RenderMesh(r,m,s,o){$q.push({mat:r.material,mesh:m,d:o.e,c:1})}};const $I=Matrix4x4.Translate(new Vector3).e;
const $bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
class Art{static Mesh(n,sk){if(Art.c[n])return Art.c[n];const b=DATA.m[n],h=new Int32Array(b,0,2),m=new Mesh;m.bind();gl.bindBuffer(gl.ARRAY_BUFFER,m.v);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(b,8,h[0]*40),gl.STATIC_DRAW);m.attr(0,3,gl.FLOAT,false,40,0);m.attr(2,3,gl.FLOAT,false,40,12);if(sk){m.attr(1,2,gl.FLOAT,false,40,24);m.attr(8,4,gl.UNSIGNED_BYTE,false,40,32);m.attr(9,4,gl.UNSIGNED_BYTE,false,40,36)}else{m.attr(3,4,gl.UNSIGNED_BYTE,true,40,24);m.attr(1,3,gl.FLOAT,false,40,28)}m.idx(new Uint32Array(b,8+h[0]*40,h[1]));const F=new Float32Array(b,8,h[0]*10);let R=0;for(let i=0;i<F.length;i+=10)R=Math.max(R,F[i]*F[i]+F[i+1]*F[i+1]+F[i+2]*F[i+2]);m.R=Math.sqrt(R)+(sk?.8:0);Art.c[n]=m;if(sk&&!n.endsWith('_l')&&DATA.m[n+'_l'])m.S=Art.Mesh(n+'_l',1);if(n.startsWith('bld')){const a=[1e9,1e9,1e9],z=[-1e9,-1e9,-1e9];for(let i=0;i<F.length;i+=10)for(let k=0;k<3;k++){a[k]=Math.min(a[k],F[i+k]);z[k]=Math.max(z[k],F[i+k])}const s=m.S=new Mesh,v=[];for(let i=0;i<8;i++)v.push({x:i&1?z[0]:a[0],y:i&2?z[1]:a[1],z:i&4?z[2]:a[2]});s.SetVertices(v);s.idx(new Uint32Array([0,1,3,0,3,2,4,5,7,4,7,6,0,1,5,0,5,4,2,3,7,2,7,6,0,2,6,0,6,4,1,3,7,1,7,5]));s.R=m.R}return m}
 static Bones(n){const k='@'+n;if($tex[k])return k;const b=DATA.m[n+'_anim'],h=new Int32Array(b,0,2),t=$tex[k]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,h[0],h[1],0,gl.RGBA,gl.HALF_FLOAT,new Uint16Array(b,8));for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);return k}
 static Tex(n){return n}static Sprite(n,b){return{n,b}}static Mat(n){return new Material(n)}static Prop(t){const m=new Material('Prop');m.SetTexture('_Grunge','grunge');m.SetTexture('_GrungeN','grunge_n');m.SetColor('_Tint',t);m.SetFloat('_Glow',1);m.SetFloat('_Snow',0);m.SetColor('_DirtCol',new Color(.3,.25,.2,1));return m}
 static Wall(t){const m=new Material('Tex');m.SetTexture('_MainTex',t);m.SetColor('_Tint',Color.white);return m}static Leaf(){const m=new Material('Leaf');m.SetTexture('_MainTex','plants');m.SetColor('_Tint',Color.white);m.SetFloat('_Snow',0);return m}static Skin(t,a,v,r){const m=new Material('Skin');m.SetTexture('_MainTex',t);m.SetTexture('_BumpMap',t+'_n');m.SetTexture('_Bones',Art.Bones(a));m.SetFloat('_Vary',v);m.SetFloat('_Rim',r);m.SetColor('_Tint',Color.white);return m}}Art.c={};
class Batch{constructor(n,mat,sh,sk){this.mesh=Art.Mesh(n,sk);this.Mat=mat;this.sh=sh;this.d=new Float32Array(512);this.Count=0}room(){if(this.Count*16+16>this.d.length){const n=new Float32Array(this.d.length*2);n.set(this.d);this.d=n}return this.Count++*16}Add(m){const o=this.room();this.d.set(m.e,o)}
 Act(x,y,z,yaw,k,fa,fb,bl,fl,va){const o=this.room(),d=this.d,r=yaw*Math.PI/180,s=Math.sin(r)*k,c=Math.cos(r)*k;d[o]=c;d[o+1]=fb*.001;d[o+2]=-s;d[o+3]=0;d[o+4]=fa*.001;d[o+5]=k;d[o+6]=(va+$cl(fl,0,1)*.97+.005)*.01;d[o+7]=0;d[o+8]=s;d[o+9]=bl*.01;d[o+10]=c;d[o+11]=0;d[o+12]=x;d[o+13]=y;d[o+14]=z;d[o+15]=1}Put(x,y,z,yaw,k){this.Act(x,y,z,yaw,k,0,0,0,0,0);this.d[this.Count*16-10]=0}
 Draw(){if(this.Count){$q.push({mat:this.Mat,mesh:this.mesh,d:this.d,c:this.Count,sh:this.sh,cu:1});this.Count=0}}}
class $Sheet{constructor(tex,max,cols,rows){this.max=max;this.cols=cols;this.rows=rows;this.N=0;this.b=new ArrayBuffer(max*4*28);this.f=new Float32Array(this.b);this.u=new Uint8Array(this.b);const t=new Uint32Array(max*6);for(let i=0;i<max;i++)t.set([0,1,2,0,2,3].map(k=>k+i*4),i*6);const m=this.mesh=new Mesh;m.idx(t);gl.bindBuffer(gl.ARRAY_BUFFER,m.v);m.attr(0,3,gl.FLOAT,false,28,0);m.attr(1,3,gl.FLOAT,false,28,12);m.attr(3,4,gl.UNSIGNED_BYTE,true,28,24);this.Mat=new Material('Fx');this.Mat.SetTexture('_MainTex',tex)}
 Quad(p,r,u,cell,c,add){if(this.N>=this.max)return;const w=1/this.cols,h=1/this.rows,U=cell%this.cols*w,V=1-(Math.floor(cell/this.cols)+1)*h,f=this.f,b=this.u;let o=this.N++*28;const R=$cl(c.r,0,1)*255,G=$cl(c.g,0,1)*255,B=$cl(c.b,0,1)*255,A=$cl(c.a,0,1)*255;for(let k=0;k<4;k++,o+=7){const a=k<2?-1:1,q=k===0||k===3?-1:1;f[o]=p.x+r.x*a+u.x*q;f[o+1]=p.y+r.y*a+u.y*q;f[o+2]=p.z+r.z*a+u.z*q;f[o+3]=k<2?U:U+w;f[o+4]=q<0?V:V+h;f[o+5]=add;const j=o*4+24;b[j]=R;b[j+1]=G;b[j+2]=B;b[j+3]=A}}
 Draw(){if(!this.N)return;this.mesh.bind();gl.bindBuffer(gl.ARRAY_BUFFER,this.mesh.v);gl.bufferData(gl.ARRAY_BUFFER,this.f.subarray(0,this.N*28),gl.DYNAMIC_DRAW);$q.push({mat:this.Mat,mesh:this.mesh,d:$I,c:1,n:this.N*6});this.N=0}}
class Font{}class TextAsset{}const Resources={Load(){return{}}},Arabic={Shape:s=>s},SystemLanguage={};
const $H=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
uniform mat4 VP,LVP;uniform float T;uniform vec3 eye;uniform vec4 _SkyCol,_GroundCol,_KeyCol,_FogCol,_FogRange,_SunDir,_P0,_P0c,_P1,_P1c,_Scroll,_Tint,_Rim,_Vary,_DirtCol,_Glow,_Snow,_Road,_TintA,_TintB,_Deep,_Light,_Foam,_Zenith;
uniform sampler2D _MainTex,_BumpMap,_Bones,_Grunge,_GrungeN,_TexA,_NA,_TexB,_NB;
#define sat(x) clamp(x,0.,1.)
`,$VH=$H+`layout(location=0)in vec3 P;layout(location=1)in vec3 L;layout(location=2)in vec3 N;layout(location=3)in vec4 C;layout(location=4)in mat4 M;layout(location=8)in vec4 BI;layout(location=9)in vec4 BW;
out vec3 w,n,uv,op,on;out vec4 c;out vec2 ex;
mat3x4 bn(float b,int f){int x=int(b+.5)*3;return mat3x4(texelFetch(_Bones,ivec2(x,f),0),texelFetch(_Bones,ivec2(x+1,f),0),texelFetch(_Bones,ivec2(x+2,f),0));}
mat3x4 ps(vec3 q,float f){int i=int(f);return bn(BI.x,i)*q.x+bn(BI.y,i)*q.y+bn(BI.z,i)*q.z;}
void skin(){float fa=M[1][0]*1000.,fb=M[0][1]*1000.,bl=M[2][1]*100.,e=M[1][2]*100.,i=floor(fa+.0005),t=clamp(fa-i,0.,1.);vec3 q=BW.xyz/max(1.,BW.x+BW.y+BW.z);mat3x4 A=ps(q,i)*(1.-t)+ps(q,i+1.)*t;if(bl>.01)A=A*(1.-bl)+ps(q,floor(fb+.5))*bl;vec3 p=vec4(P,1)*A,m=vec4(N,0)*A;vec2 k=vec2(M[0][0],M[2][0]);w=vec3(p.x*k.x+p.z*k.y,p.y*M[1][1],-p.x*k.y+p.z*k.x)+M[3].xyz;n=normalize(vec3(m.x*k.x+m.z*k.y,m.y*M[1][1],-m.x*k.y+m.z*k.x));ex=vec2(fract(e),floor(e));}
void skin1(){float e=M[1][2]*100.;vec3 q=BW.xyz/max(1.,BW.x+BW.y+BW.z);vec3 p=vec4(P,1)*ps(q,floor(M[1][0]*1000.+.5));vec2 k=vec2(M[0][0],M[2][0]);w=vec3(p.x*k.x+p.z*k.y,p.y*M[1][1],-p.x*k.y+p.z*k.x)+M[3].xyz;}
void leaf(){w=(M*vec4(P,1)).xyz;float s=T*1.7+(w.x+w.z+_Scroll.x)*.35;w.xz+=vec2(sin(s),cos(s*.8))*L.z;n=normalize(mat3(M)*N);}
void prop(){w=(M*vec4(P,1)).xyz;n=normalize(mat3(M)*N);}
`,$FH=$H+`in vec3 w,n,uv,op,on;in vec4 c;in vec2 ex;out vec4 o;uniform sampler2DShadow _Sh;
float shadow(){vec4 p=LVP*vec4(w+normalize(n)*.03,1);vec3 q=p.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;q.z-=.0007;float s=0.,e=1./${$SM}.;s+=texture(_Sh,q+vec3(-e,-e*.4,0))+texture(_Sh,q+vec3(e*.4,-e,0))+texture(_Sh,q+vec3(e,e*.4,0))+texture(_Sh,q+vec3(-e*.4,e,0));vec2 b=smoothstep(.42,.5,abs(q.xy-.5));return mix(s*.25,1.,max(b.x,b.y));}
vec3 aces(vec3 x){return sat((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14));}
vec3 pt(vec4 p,vec3 k,vec3 m){vec3 d=p.xyz-w;float q=sat(1.-dot(d,d)/(p.w*p.w));return k*q*q*sat(dot(m,normalize(d))*.6+.4);}
vec3 shade(vec3 a,vec3 m,float gs,float me,float sh,float ao){a*=a;vec3 v=normalize(eye-w),l=_SunDir.xyz,h=normalize(v+l);float r=1.-gs*.9,al=r*r,a2=al*al,nh=sat(dot(m,h)),nl=sat(dot(m,l)),nv=sat(dot(m,v))+.02,k=al*.5,d=nh*nh*(a2-1.)+1.,D=a2/(d*d+.0004),V=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F0=mix(vec3(.04),a,me),F=F0+(1.-F0)*pow(1.-sat(dot(h,v)),5.),df=a*(1.-me),ky=_KeyCol.rgb*nl*sh,am=mix(_GroundCol.rgb,_SkyCol.rgb,m.y*.5+.5)*ao,z=df*(am+ky)+ky*min(D*V,12.)*F*.32,R=reflect(-v,m),en=mix(_GroundCol.rgb,_SkyCol.rgb*1.5,sat(R.y*.9+.35));z+=en*(F0+(max(vec3(gs),F0)-F0)*pow(1.-sat(nv),5.))*ao*(.25+.75*gs);return z+a*(pt(_P0,_P0c.rgb,m)+pt(_P1,_P1c.rgb,m));}
vec4 fin(vec3 z){float d=length(w-eye),f=1.-exp(-pow(max(0.,d-_FogRange.x)*_FogRange.y,1.5));z=mix(z,_FogCol.rgb,f*_FogRange.z);return vec4(sqrt(aces(z*_FogRange.w)),1);}
vec3 bump(vec3 m,vec2 u,vec3 t){vec3 a=dFdx(w),b=dFdy(w);vec2 x=dFdx(u),y=dFdy(u);vec3 p=cross(b,m),q=cross(m,a),S=p*x.x+q*y.x,B=p*x.y+q*y.y;float k=inversesqrt(max(max(dot(S,S),dot(B,B)),1e-12));return normalize(-S*k*t.x-B*k*t.y+m*t.z);}
`,$SRC={
Skin:['void main(){skin();uv=L;gl_Position=VP*vec4(w,1);}',`void main(){vec4 t=texture(_MainTex,uv.xy);vec3 m=bump(normalize(n),uv.xy,texture(_BumpMap,uv.xy).xyz*2.-1.),a=t.rgb*_Tint.rgb;float q=ex.y;a*=1.+_Vary.x*vec3(fract(q*.37)-.5,fract(q*.61)-.5,fract(q*.83)-.5);vec3 z=shade(a,m,t.a*.8,0.,shadow(),1.),v=normalize(eye-w);z+=_SkyCol.rgb*pow(1.-sat(dot(m,v)),3.)*_Rim.x;z+=(z*vec3(1.6,.1,.1)+vec3(.34,.02,.015))*min(.62,ex.x);z=mix(z,vec3(1.5,1.3,1.05),sat(ex.x*3.-2.2)*.75);o=fin(z);}`],
Prop:['void main(){prop();op=P;on=N;c=C;uv=L;gl_Position=VP*vec4(w,1);}',`void main(){vec3 an=abs(on);vec2 u=(an.y>an.x&&an.y>an.z?op.xz:an.x>an.z?op.zy:op.xy)*.43;vec3 g=texture(_Grunge,u).rgb,m=bump(normalize(n),u,(texture(_GrungeN,u).xyz*2.-1.)*vec3(.8,.8,1));float dt=sat(g.r*uv.z*(.55+.5*sat(1.-w.y*.5))),sc=g.b*uv.x;vec3 a=c.rgb*_Tint.rgb*(.7+.6*g.g);a=mix(a,_DirtCol.rgb*(.6+.8*g.g),dt*.62);a=mix(a,vec3(.62,.63,.64),sc*.5);float sn=sat((normalize(n).y-.45+(g.g-.5)*.8)*3.)*_Snow.x;a=mix(a,vec3(.9,.94,.98),sn);vec3 z=shade(a,m,c.a*(1.-dt*.6)*(1.-sn)+sc*.2,uv.x*(1.-dt*.7)*(1.-sn)*.8,shadow(),1.);z=mix(z,c.rgb*c.rgb*_Tint.rgb*_Tint.rgb*2.6*_Glow.x,uv.y);o=fin(z);}`],
Tex:['void main(){prop();c=C;uv=L;gl_Position=VP*vec4(w,1);}',`void main(){vec3 a=texture(_MainTex,uv.yz).rgb*c.rgb*_Tint.rgb;o=fin(shade(a,normalize(n),c.a,0.,shadow(),sat(.72+w.y*.14)));}`],
Leaf:['void main(){leaf();c=C;uv=L;gl_Position=VP*vec4(w,1);}',`void main(){vec4 t=texture(_MainTex,uv.xy);float al=sat((t.a-.4)/max(fwidth(t.a),.0001)+.5);if(al<.02)discard;vec3 a=t.rgb*c.rgb*_Tint.rgb;a=mix(a,vec3(.86,.91,.96),_Snow.x*sat(n.y*1.4));o=fin(shade(a,normalize(n),.1,0.,.25+.75*shadow(),1.));o.a=al;}`],
Ground:['void main(){w=(M*vec4(P,1)).xyz;n=vec3(0,1,0);gl_Position=VP*vec4(w,1);}',`void main(){vec2 p=vec2(w.x,w.z+_Scroll.x);vec3 bg=texture(_Grunge,p/26.+.3).rgb,g=texture(_Grunge,p/7.).rgb;vec2 u=p/4.,k=p/3.6;float d=abs(p.x),m=step(_Road.x,d);vec4 a=texture(_TexA,u),b=texture(_TexB,k);a.rgb*=_TintA.rgb;b.rgb*=_TintB.rgb;float ln=(1.-smoothstep(.085,.1,abs(d-_Road.z)))*step(fract(p.y/3.2),.36)*sat(1.15-g.b*.8-g.r*.25);a.rgb=mix(a.rgb,vec3(.93,.93,.92),ln*.9);vec4 z=mix(a,b,m);vec3 q=mix(texture(_NA,u).xyz,texture(_NB,k).xyz,m)*2.-1.;z.rgb*=.86+.28*bg.r;z.rgb*=1.-.35*sat(1.-abs(d-_Road.x)*2.2);o=fin(shade(z.rgb,normalize(vec3(q.x,q.z,q.y)),z.a*.6,0.,shadow(),1.));}`],
Water:['void main(){w=(M*vec4(P,1)).xyz;gl_Position=VP*vec4(w,1);}',`void main(){vec2 u=vec2(w.x,w.z+_Scroll.x);vec3 a=texture(_MainTex,u/24.+T*vec2(.010,-.014)).rgb,b=texture(_MainTex,u/8.+T*vec2(-.02,-.03)).rgb;vec2 s=(a.xy+b.xy-1.)*1.5;vec3 m=normalize(vec3(-s.x,1,-s.y)),v=normalize(eye-w);float f=.03+.97*pow(1.-sat(dot(m,v)),4.);vec3 z=mix(_Deep.rgb*_Deep.rgb,_Light.rgb*_Light.rgb,sat((a.x+b.y-1.)*1.2+.3));z=mix(z,_SkyCol.rgb*.9,f);z+=_KeyCol.rgb*pow(sat(dot(m,normalize(v+_SunDir.xyz))),160.)*2.2;z=mix(z,_Foam.rgb*_Foam.rgb,sat(a.z*b.z*2.2)*.5);o=fin(z);}`],
Sky:['void main(){w=(M*vec4(P,1)).xyz;gl_Position=VP*vec4(w,1);}',`void main(){vec3 d=normalize(w-eye);float y=sat(d.y),s=sat(dot(d,_SunDir.xyz));vec3 z=mix(_FogCol.rgb,_Zenith.rgb*_Zenith.rgb,1.-exp(-y*3.2));vec2 u=d.xz/(y+.18)*.09;float k=smoothstep(.45,.95,texture(_Grunge,u+T*.0012).r*.75+texture(_Grunge,u*2.7).r*.35)*smoothstep(.02,.2,y);z=mix(z,_SkyCol.rgb*.9+_KeyCol.rgb*.12,k*.65);z+=_KeyCol.rgb*(pow(s,24.)*.16+pow(s,600.)*1.2);o=vec4(sqrt(aces(z*_FogRange.w)),1);}`],
Fx:['void main(){c=C;uv=L;gl_Position=VP*vec4(P,1);}','void main(){vec4 t=texture(_MainTex,uv.xy);float a=t.a*c.a;o=vec4(t.rgb*c.rgb*a,a*(1.-uv.z));}'],
$Skin:['void main(){skin1();gl_Position=LVP*vec4(w,1);}','void main(){o=vec4(1);}'],$Prop:['void main(){prop();gl_Position=LVP*vec4(w,1);}','void main(){o=vec4(1);}'],$Tex:['void main(){prop();gl_Position=LVP*vec4(w,1);}','void main(){o=vec4(1);}'],$Leaf:['void main(){leaf();uv=L;gl_Position=LVP*vec4(w,1);}','void main(){if(texture(_MainTex,uv.xy).a<.4)discard;o=vec4(1);}']};
const $U=['_MainTex','_BumpMap','_Bones','_Grunge','_GrungeN','_TexA','_NA','_TexB','_NB'];
async function $init(cv){gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('webgl2');const sh=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);return h},ps=[];
 for(const k in $SRC){const p=gl.createProgram(),v=sh(gl.VERTEX_SHADER,$VH+$SRC[k][0]),f=sh(gl.FRAGMENT_SHADER,$FH+$SRC[k][1]);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);ps.push([k,p,v,f])}
 {const pe=gl.getExtension('KHR_parallel_shader_compile');if(pe)while(ps.some(p=>!gl.getProgramParameter(p[1],pe.COMPLETION_STATUS_KHR)))await new Promise(r=>setTimeout(r,12))}
 for(const[k,p,v,f]of ps){if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(k+' '+gl.getShaderInfoLog(v)+gl.getShaderInfoLog(f)+gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}$prog[k]={p,u,f:-1};gl.useProgram(p);$U.forEach((s,i)=>u[s]&&gl.uniform1i(u[s],i));if(u._Sh)gl.uniform1i(u._Sh,9)}
 $shTex=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,$shTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,$SM,$SM,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);$shFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,$shFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,$shTex,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 $post.init();}
// تلوين سينمائي وتوهج: نفس شيدر Post في يونيتي
class PostFx extends MonoBehaviour{}PostFx.Tone=[.34,1.13,.5,.55];
const $post={on:1,w:0,h:0,init(){const V='#version 300 es\nout vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,0,1);}',H='#version 300 es\nprecision highp float;in vec2 u;out vec4 o;uniform sampler2D A,B;uniform vec2 t,d;uniform vec4 k;\n#define S(q) texture(A,q).rgb\n',F=[
'void main(){vec3 c=(S(u+t)+S(u-t)+S(u+vec2(t.x,-t.y))+S(u+vec2(-t.x,t.y)))*.25;float m=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.78,1.,m),1);}',
'void main(){o=vec4(S(u)*.227+(S(u+d*1.385)+S(u-d*1.385))*.316+(S(u+d*3.231)+S(u-d*3.231))*.0703,1);}',
'void main(){vec3 c=S(u),n=(S(u+vec2(t.x,0))+S(u-vec2(t.x,0))+S(u+vec2(0,t.y))+S(u-vec2(0,t.y)))*.25;c=clamp(c+clamp(c-n,-.08,.08)*.55,0.,1.);c+=texture(B,u).rgb*k.w*(1.-c*.6);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,k.y);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),k.x)*.965;c=mix(c,c*vec3(.92,.98,1.08),(1.-g)*.35);c=mix(c,c*vec3(1.06,1.,.92),g*.4);vec2 v=u-.5;c*=1.-dot(v,v)*k.z;o=vec4(c,1);}'];
this.p=F.map(f=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,H+f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('post '+gl.getProgramInfoLog(p));gl.useProgram(p);const u={};for(const n of'ABtdk')u[n]=gl.getUniformLocation(p,n);gl.uniform1i(u.A,0);gl.uniform1i(u.B,1);return{p,u}});this.va=gl.createVertexArray();this.mx=gl.getParameter(gl.MAX_SAMPLES);this.ms=Math.min(this.ms??4,this.mx)},
size(w,h){if(w===this.w&&h===this.h&&this.ms===this.mz)return;this.mz=this.ms;const del=['f','a','b','m'];for(const k of del)if(this[k]){gl.deleteFramebuffer(this[k].f);this[k].t&&gl.deleteTexture(this[k].t);this[k].c&&(gl.deleteRenderbuffer(this[k].c),gl.deleteRenderbuffer(this[k].d))}this.w=w;this.h=h;const T=(w,h)=>{const t=gl.createTexture(),f=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};this.f=T(w,h);this.a=T(w>>2,h>>2);this.b=T(w>>2,h>>2);const c=gl.createRenderbuffer(),d=gl.createRenderbuffer(),f=gl.createFramebuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,this.ms,gl.RGBA8,w,h);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,this.ms,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);this.m={f,c,d}},
begin(){this.size(gl.canvas.width,gl.canvas.height);gl.bindFramebuffer(gl.FRAMEBUFFER,this.m.f)},
end(){const{w,h}=this;gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.m.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.f.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.va);const D=(i,src,dst,f,b)=>{const{p,u}=this.p[i];gl.useProgram(p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:w,dst?dst.h:h);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src.t);if(b){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,b.t)}f(u);gl.drawArrays(gl.TRIANGLES,0,3)};
if(this.on){D(0,this.f,this.a,u=>gl.uniform2f(u.t,1/w,1/h));for(let i=0;i<2;i++){const k=1+i*1.6;D(1,this.a,this.b,u=>gl.uniform2f(u.d,k/this.a.w,0));D(1,this.b,this.a,u=>gl.uniform2f(u.d,0,k/this.a.h))}}D(2,this.f,null,u=>{gl.uniform2f(u.t,1/w,1/h);const T=PostFx.Tone;gl.uniform4f(u.k,T[0],T[1],T[2],this.on?T[3]:0)},this.a);gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST)}};
let $fr=0,$F={};
function $draw(o,name,me=o.mesh){const P=$prog[name],m=o.mat,u=P.u;gl.useProgram(P.p);if(P.f!==$fr){P.f=$fr;if(u.VP)gl.uniformMatrix4fv(u.VP,false,$F.vp);if(u.LVP)gl.uniformMatrix4fv(u.LVP,false,$F.lvp);if(u.T)gl.uniform1f(u.T,Time.time);if(u.eye)gl.uniform3f(u.eye,$F.e.x,$F.e.y,$F.e.z);for(const g in $G)if(u[g])gl.uniform4fv(u[g],$G[g])}
 for(const p in m.P)if(u[p])gl.uniform4fv(u[p],m.P[p]);for(const p in m.T)if(u[p]){gl.activeTexture(gl.TEXTURE0+$U.indexOf(p));gl.bindTexture(gl.TEXTURE_2D,$tex[m.T[p]]||$ph(p))}const n=o.n||me.n;$tris+=n/3*o.n2;$calls++;gl.drawElementsInstanced(gl.TRIANGLES,n,gl.UNSIGNED_INT,0,o.n2)}
// ابعت للكارت الحاجات اللي باينة بس (الكاميرا أو كاميرا الضل)
let $cb=new Float32Array(4096);function $cull(o,ok,me=o.mesh){if(!o.cu){o.n2=o.c;me.inst(o.d,o.c);return}const d=o.d,R=me.R;if($cb.length<o.c*16)$cb=new Float32Array(o.c*32);let n=0;for(let i=0;i<o.c;i++){const j=i*16,k=Math.max(Math.hypot(d[j],d[j+2]),Math.abs(d[j+5]),Math.hypot(d[j+4],d[j+5],d[j+6]));if(ok(d[j+12],d[j+13],d[j+14],R*k)){for(let q=0;q<16;q++)$cb[n+q]=d[j+q];n+=16}}o.n2=n/16;if(n)me.inst($cb,o.n2)}
function $flush(cam){const Tr=cam.transform,E=Tr.position,R=Tr.right,U=Tr.up,Z=Tr.forward,t=1/Math.tan(cam.fieldOfView*Math.PI/360),a=.3,b=180,A=(b+a)/(b-a),B=-2*a*b/(b-a),D=(p,q)=>p.x*q.x+p.y*q.y+p.z*q.z,x=t/cam.aspect,m=[];for(const k of['x','y','z'])m.push(R[k]*x,U[k]*t,Z[k]*A,Z[k]);m.push(-D(R,E)*x,-D(U,E)*t,-D(Z,E)*A+B,-D(Z,E));$fr++;$tris=$calls=0;
 // كاميرا الضل: بتبص من الشمس على اللي قدام اللاعب
 const S=$G._SunDir,l=new Vector3(-S[0],-S[1],-S[2]),r=Vector3.Cross(Vector3.up,l).normalized,u=Vector3.Cross(l,r),g=Z.y<-.08?Math.min(20,E.y/-Z.y):9,H=Math.min(21,Math.max(11,g*1.25)),px=2*H/$SM;let cx=E.x+Z.x*g,cz=E.z+Z.z*g+H*.18;const C=new Vector3(cx,0,cz),sx=Math.round(D(C,r)/px)*px,sy=Math.round(D(C,u)/px)*px,sz=D(C,l),q=1/H,f=1/45;$F={e:E,vp:m,lvp:[r.x*q,u.x*q,l.x*f,0,r.y*q,u.y*q,l.y*f,0,r.z*q,u.z*q,l.z*f,0,-sx*q,-sy*q,-sz*f,1]};
 $q.sort((p,q)=>p.mat.renderQueue-q.mat.renderQueue);const inL=(x,y,z,k)=>Math.abs((x)*r.x+y*r.y+z*r.z-sx)<H+k&&Math.abs(x*u.x+y*u.y+z*u.z-sy)<H+k,tx=1/x,ty=1/t,kx=Math.hypot(1,tx),ky=Math.hypot(1,ty),inV=(a,b,c,k)=>{a-=E.x;b-=E.y;c-=E.z;const d=a*Z.x+b*Z.y+c*Z.z;return d>-k&&d<130+k&&Math.abs(a*R.x+b*R.y+c*R.z)<d*tx+k*kx&&Math.abs(a*U.x+b*U.y+c*U.z)<d*ty+k*ky};
 gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindFramebuffer(gl.FRAMEBUFFER,$shFbo);gl.viewport(0,0,$SM,$SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,null);for(const o of $q)if(o.sh&&!($lite&&o.mat.shader==='Skin')){const me=o.mesh.S||o.mesh;$cull(o,inL,me);if(o.n2)$draw(o,'$'+o.mat.shader,me)}gl.disable(gl.POLYGON_OFFSET_FILL);
 $post.begin();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,$shTex);const c=cam.backgroundColor;gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.clearColor(c.r,c.g,c.b,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 for(const o of $q){const k=o.mat.shader;$cull(o,inV);if(!o.n2)continue;if(k==='Fx'){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE)}else{gl.disable(gl.BLEND);gl.depthMask(k!=='Sky');if(k==='Leaf'||k==='Sky')gl.disable(gl.CULL_FACE);else{gl.enable(gl.CULL_FACE);gl.frontFace(gl.CW)}}if(k==='Leaf')gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);$draw(o,k);if(k==='Leaf')gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)}gl.bindVertexArray(null);$q.length=0;$post.end()}

// تحميل مكان اللعب على حزم (pk-*.js): المرحلة بتبدأ أول ما الحزم اللي محتاجاها توصل، والباقي بينزل في الخلفية
const $done={},$wait={},$bin=s=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);const b=atob(s),n=b.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=b.charCodeAt(i);return u};
// ---- فك المجسمات: فروق 16 بت، البايت العالي لوحده والواطي لوحده
const $h=(u,o,n)=>{const r=new Uint16Array(n);for(let i=0;i<n;i++)r[i]=u[o+i]<<8|u[o+n+i];return r};
function $mesh(m,b,o){const V=new DataView(b.buffer,b.byteOffset+o),v=V.getInt32(0,true),ni=V.getInt32(4,true),sk=V.getInt32(8,true),k2=sk?2:3,f=[];for(let i=0;i<6+2*k2;i++)f.push(V.getFloat32(12+i*4,true));
 let p=o+12+f.length*4;const B=new ArrayBuffer(v*40),F=new Float32Array(B),U=new Uint8Array(B);
 for(let k=0;k<3;k++,p+=v*2)for(let i=0,a=0,L=f[k],S=f[3+k];i<v;i++){a=a+(b[p+i]<<8|b[p+v+i])&65535;F[i*10+k]=L+a*S}
 const t0=sk?6:7;for(let k=0;k<k2;k++,p+=v*2)for(let i=0,a=0,L=f[6+k],S=f[6+k2+k];i<v;i++){a=a+(b[p+i]<<8|b[p+v+i])&65535;F[i*10+t0+k]=L+a*S}
 for(let k=0;k<3;k++,p+=v)for(let i=0,a=0;i<v;i++){a=a+b[p+i]&255;F[i*10+3+k]=(a<<24>>24)/127}
 const by=sk?[32,33,34,36,37,38]:[24,25,26,27];for(const q of by){for(let i=0,a=0;i<v;i++){a=a+b[p+i]&255;U[i*40+q]=a}p+=v}
 const I=v>65535?new Uint32Array(ni):new Uint16Array(ni);let hw=0;for(let i=0;i<ni;i++){const x=hw-(b[p+i]<<8|b[p+ni+i]);I[i]=x;if(x>=hw)hw=x+1}
 m.bind();gl.bindBuffer(gl.ARRAY_BUFFER,m.v);gl.bufferData(gl.ARRAY_BUFFER,U,gl.STATIC_DRAW);m.attr(0,3,gl.FLOAT,false,40,0);m.attr(2,3,gl.FLOAT,false,40,12);if(sk){m.attr(1,2,gl.FLOAT,false,40,24);m.attr(8,4,gl.UNSIGNED_BYTE,false,40,32);m.attr(9,4,gl.UNSIGNED_BYTE,false,40,36)}else{m.attr(3,4,gl.UNSIGNED_BYTE,true,40,24);m.attr(1,3,gl.FLOAT,false,40,28)}
 m.idx(Uint32Array.from(I));let R=0;for(let i=0;i<F.length;i+=10)R=Math.max(R,F[i]*F[i]+F[i+1]*F[i+1]+F[i+2]*F[i+2]);m.R=Math.sqrt(R)+(sk?.8:0);
 if(m.$n.startsWith('bld')){const a=[1e9,1e9,1e9],z=[-1e9,-1e9,-1e9];for(let i=0;i<F.length;i+=10)for(let k=0;k<3;k++){a[k]=Math.min(a[k],F[i+k]);z[k]=Math.max(z[k],F[i+k])}const s=new Mesh,w=[];for(let i=0;i<8;i++)w.push({x:i&1?z[0]:a[0],y:i&2?z[1]:a[1],z:i&4?z[2]:a[2]});s.SetVertices(w);s.idx(new Uint32Array([0,1,3,0,3,2,4,5,7,4,7,6,0,1,5,0,5,4,2,3,7,2,7,6,0,2,6,0,6,4,1,3,7,1,7,5]));s.R=m.R;m.S=s}}
function $anim(n,b,o){const V=new DataView(b.buffer,b.byteOffset+o),w=V.getInt32(0,true),h=V.getInt32(4,true),c=w*4,N=c*h,p=o+8,A=new Uint16Array(N);for(let k=0,q=0;k<c;k++)for(let j=0,a=0;j<h;j++,q++){a=a+(b[p+q]<<8|b[p+N+q])&65535;A[j*c+k]=a}
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,A);for(const q of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,q,gl.NEAREST);$tex['@'+n.replace('_anim','')]=t}
async function $image(n,u){const i=await createImageBitmap(new Blob([u],{type:'image/webp'}),{premultiplyAlpha:'none',imageOrientation:'flipY',colorSpaceConversion:'none'}),t=gl.createTexture(),an=gl.getExtension('EXT_texture_filter_anisotropic');gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);if(/^(fx|digits|gains|plants)$/.test(n))for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);i.close();$tex[n]=t}
// المجسم أو الصورة اللي لسه ما وصلوش: مكانهم محجوز وما بيترسموش
Art.Mesh=n=>{if(!Art.c[n]){const m=Art.c[n]=new Mesh;m.$n=n}return Art.c[n]};Art.Bones=n=>'@'+n;
Batch.prototype.Draw=function(){if(!this.Count)return;const m=this.mesh,T=this.Mat.T;if(!m.n||T._Bones&&!$tex[T._Bones]||T._MainTex&&!$tex[T._MainTex]){this.Count=0;return}$q.push({mat:this.Mat,mesh:m,d:this.d,c:this.Count,sh:this.sh,cu:1});this.Count=0};
let $flat;const $ph=p=>{if(!$flat){const f=(r,g,b)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([r,g,b,255]));return t};$flat=[f(120,118,114),f(128,128,255)]}return $flat[/^_(N|Bump|GrungeN)/.test(p)?1:0]};
/** بيفك حزمة واحدة. gap: راحة بين الصور وقت اللعب علشان مفيش تقطيع */
async function $open(k,s,gap){
 const b=new Uint8Array(await new Response(new Blob([$bin(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),n=new DataView(b.buffer).getInt32(0,true),L=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),B=4+n,rest=()=>new Promise(r=>setTimeout(r,gap()?40:0));let t0=performance.now();
 const img=[];for(const[m,ty,o,l]of L)if(ty==='t'){const j=$image(m,b.subarray(B+o,B+o+l));if(gap()){await j;await rest()}else img.push(j)}
 for(const[m,ty,o]of L){if(ty==='m')$mesh(Art.Mesh(m),b,B+o);else if(ty==='a')$anim(m,b,B+o);if(performance.now()-t0>(gap()?6:40)){await rest();t0=performance.now()}}
 for(const[m,ty]of L)if(ty==='m'&&!m.endsWith('_l')&&Art.c[m+'_l'])Art.c[m].S=Art.c[m+'_l'];
 await Promise.all(img);$done[k]=1}

class Design{
constructor(){}
static Siege(n){return (n>=3)&&((n%4)===3);}
static Row(n){if(Design.Siege(n)){let j=Math.trunc(n/4),waves=(n<8)?4:((n<40)?5:6);
let a=new Int32Array(5+waves);
a[0]=12;
a[1]=Design.held[j%Design.held.length];
a[2]=Design.arms[j%Design.arms.length];
a[3]=(j%2)*2;
a[4]=1;
for(let k=0;k<waves;k++){a[5+k]=12;
}return a;
}
n-=Math.trunc(n/4);
if(n<=Design.first.length){return Design.first[Math.max(1,n)-1];
}let i=n-1,block=Math.trunc(i/12),s=Design.order[(i+(block*5))%12],t=Design.order[(((i+(block*5))+4)+(block%3))%12],u=Design.order[((i+(block*7))+7)%12];
if((u===s)||(u===t)){u=0;
}let w=(n<20)?6:7;
let r=new Int32Array(5+w);
r[0]=s;
r[1]=Design.places[(i+block)%12];
r[2]=(s===9)?0:((i*5)%6);
r[3]=(i+block)%3;
if((r[2]===4)&&(r[3]===2)){r[3]=0;
}r[4]=1;
for(let k=0;k<w;k++){r[5+k]=(k===0)?(((((n%2)===0)&&(s!==9))&&(s!==2))?s:0):((k===(w-1))?s:(((k%3)===1)?s:(((k%3)===2)?t:u)));
}return r;
}
static Title(n){return Design.Row(n)[0];}
static Theme(n){return Design.Row(n)[1];}
static Army(n){let r=1;
while((r<5)&&(n>=Design.ArmyAt[r+1])){r++;
}return r;
}
static Apply(l){let r=Design.Row(l.N);
l.Weapon=r[2];
l.Boss=r[3];
l.Rank=Math.max(r[4],Design.Army(l.N));
let up=Design.Army(l.N);
if(up>1){l.Dmg*=(1+(0.12*(up-1)))/Design.pow[up];
}l.Siege=r[0]===12;
l.Half=l.Siege?5:Design.Wide[r[1]];
l.Acts=new Int32Array(r.length-5);
for(let i=0;i<l.Acts.length;i++){l.Acts[i]=r[5+i];
}if(l.Siege){l.Waves=l.Acts.length;
if(l.Troops<4){l.Troops=4;
}}
}
}
Design.first=[[0,0,0,0,1,0,1,0,0],[2,8,0,1,1,0,2,1,2,2],[3,2,1,0,1,3,0,3,1,3],[4,3,3,2,1,0,4,1,4,0],[9,10,0,1,2,0,9,2,9,1,9],[5,5,4,0,1,5,3,5,2,5,5],[10,6,5,2,1,7,10,0,7,10,10],[6,9,2,1,1,6,2,6,1,6,6],[8,11,5,0,1,8,3,8,4,8,8],[11,7,3,2,1,11,0,11,6,11,11],[1,4,1,1,1,1,4,1,5,1,1],[7,1,2,0,1,7,9,7,11,7,7]];
Design.order=[2,4,5,9,6,1,10,3,8,11,7,0];
Design.places=[10,0,7,2,9,5,8,3,11,4,6,1];
Design.Wide=[4.2,4.8,4.3,4.4,4.3,4.2,4,4.7,5,4.6,4.6,4.1];
Design.held=[0,5,9,4,10,8,3,7,11,1,6,2];
Design.arms=[3,0,5,1,2];
Design.ArmyAt=[0,1,15,40,80,140];
Design.pow=[1,1,1.7,2.6,4,5.6];
class GameEvent{
constructor(){this.Type=0;this.X=0;this.Y=0;this.Z=0;this.A=0;this.B=0;}
}
class Shot{
constructor(){this.X=0;this.Y=0;this.Z=0;this.VX=0;this.VY=0;this.VZ=0;this.Dmg=0;this.Life=0;this.Rad=0;this.Last=0;this.Kind=0;this.Pierce=0;this.Why=0;}
}
class Coin{
constructor(){this.X=0;this.Y=0;this.Z=0;this.VX=0;this.VY=0;this.VZ=0;this.T=0;}
}
class Corpse{
constructor(){this.X=0;this.Y=0;this.Z=0;this.VX=0;this.VY=0;this.VZ=0;this.T=0;this.Yaw=0;this.Kind=0;}
}
class Item{
constructor(){this.Kind=0;this.Mul=0;this.Amount=1;this.X=0;this.Half=0;this.Z=0;this.Hp=0;this.MaxHp=0;this.Val=0;this.T=0;this.Shake=0;this.Gain=0;this.Used=false;this.Lost=false;this.V=0;this.Sway=0;this.Phase=0;this.Yaw=0;this.Roll=0;this.Look=0;}
get Solid(){return (((this.Kind===1)||(this.Kind===2))||(this.Kind===3))||(this.Kind===5)}
}
class Boss{
constructor(){this.X=0;this.Z=0;this.Y=0;this.Hp=0;this.MaxHp=0;this.Yaw=180;this.T=0;this.Cool=0.3;this.HitT=0;this.AimX=0;this.AimZ=0;this.DeadT=0;this.Clock=0;this.Walk=0;this.Pace=0;this.FromX=0;this.FromZ=0;this.StepT=0;this.State=0;this.Type=0;this.Atk=0;this.Hits=0;this.Throws=0;this.Awake=false;this.Mad=false;this.Opened=false;}
}
class Level{
constructor(){this.N=1;this.Waves=3;this.Troops=1;this.Armor=0;this.From=0;this.Acts=null;this.Weapon=0;this.Boss=0;this.Rank=1;this.Dmg=1;this.Rate=1;this.Hp=1;this.Late=1;this.Spd=1;this.BossHp=1;this.Fast=0.1;this.Brute=0.08;this.VehPow=1;this.Half=4.2;this.Hmg=false;this.Apc=false;this.Tank=false;this.Heli=false;this.Jet=false;this.Siege=false;this.Cap=380;}
}
class Sim{
constructor(seed,lv){this.Events=[];this.rnd=null;this.X=0;this.TX=0;this.VX=0;this.Troops=1;this.Best=1;this.Rank=1;this.Elite=0;this.Figures=1;this.Coins=0;this.Killed=0;this.DmgMul=1;this.RateMul=1;this.Rockets=false;this.wound=0;this.rocketT=0;this.PX=new Float32Array(40);this.PZ=new Float32Array(40);this.PVX=new Float32Array(40);this.PVZ=new Float32Array(40);this.PYaw=new Float32Array(40);this.PKick=new Float32Array(40);this.N=0;this.EX=new Float32Array(420);this.EZ=new Float32Array(420);this.EHp=new Float32Array(420);this.ESeed=new Float32Array(420);this.EYaw=new Float32Array(420);this.ET=new Float32Array(420);this.EHit=new Float32Array(420);this.EShield=new Float32Array(420);this.ESpeed=new Float32Array(420);this.EKind=new Uint8Array(420);this.EState=new Uint8Array(420);this.head=new Int32Array(3072);this.next=new Int32Array(420);this.Shots=[];this.Items=[];this.Picks=[];this.Corpses=[];this.Boss=null;this.ApcT=0;this.HeliT=0;this.ApcX=0;this.HeliX=0;this.HeliZ=0;this.ApcYaw=0;this.HeliYaw=0;this.apcFire=0;this.heliFire=0;this.Gun=0;this.Weapon=0;this.ActNow=(-1);this.HoldT=0;this.holdS=0;this.holdN=0;this.bangs=[];this.holds=[];this.Dist=0;this.RunNow=2.35;this.Time=0;this.OverT=0;this.Over=false;this.Won=false;this.step=0;this.Lv=null;this.ShieldT=0;this.LaserT=0;this.LaserZ=0;this.Armor=0;this.jetT=6;this.volley=0;this.delay=new Float32Array(40);this.F=0;this.TF=0;this.Pace=2.35;this.holdF=0;this.plan=[];this.bag=[];this.End=0;this.SiegeT=0;this.hordeT=0;this.laneT=1.2;this.specT=9;this.laneN=0;this.lull=0;this.lullN=0;this.hot=1;this.seen=true;this.aimed=true;this.shotN=0;this.tankT=2;this.TankYaw=0;this.TankKick=0;this.JetT=0;this.bossClear=false;
this.rnd=new Random(77+seed);
this.Lv=lv;
this.Weapon=this.Gun=lv.Weapon;
this.Rank=Math.max(1,lv.Rank);
if(lv.Acts!=null){lv.Waves=lv.Acts.length;
}this.Troops=this.Best=Math.max(1,lv.Troops);
this.Armor=lv.Armor;
this.DmgMul=lv.Dmg;
this.RateMul=lv.Rate;
if(lv.Apc||lv.Hmg){this.ApcT=2;
this.ApcX=this.Edge(0.75);
}
if(lv.Heli){this.HeliT=2;
this.HeliX=1;
this.HeliZ=4;
}
if(lv.Siege){this.SiegeT=lv.From*17;
this.End=lv.Waves*40;
this.Fill();
}
else {this.Dist=lv.From*40;
this.Build(lv.From);
}
this.Figures=Math.min(this.Troops,this.MaxFigures);
for(let i=0;i<40;i++){let x,z;this.Slot(i,{set v(_){x=_},get v(){return x}},{set v(_){z=_},get v(){return z}});
this.PX[i]=x;
this.PZ[i]=z;
}
}
get RoadHalf(){return this.Lv.Half}
get K(){return this.Lv.Half/3.4}
get MaxFigures(){return (this.Rank>=5)?22:((this.Rank===4)?27:32)}
get Body(){return Sim.body[this.Rank]}
get Radius(){return 0.5+((0.3*(Math.sqrt(this.Figures)))*this.Body)}
get Progress(){return ((this.Boss!=null)&&this.Boss.Awake)?(1-((0.12*Math.max(0,this.Boss.Hp))/this.Boss.MaxHp)):Math.min(0.88,this.Lv.Siege?((this.SiegeT/(this.Lv.Waves*17))*0.88):((this.Dist/(this.End+3))*0.88))}
R(a,b){return a+((this.rnd.NextDouble())*(b-a));}
Emit(t,x,y,z,a,b){if(this.Events.length<300){this.Events.push(Object.assign(new GameEvent(),{Type:t,X:x,Y:y,Z:z,A:a,B:b}));
}}
static Len(x,z){return Math.sqrt((x*x)+(z*z));}
static Deg(x,z){return ((Math.atan2(x,z)*180)/3.141592653589793);}
static Turn(a,b,k){let d=b-a;
while(d>180){d-=360;
}while(d<((-180))){d+=360;
}return a+(d*k);
}
Push(d){this.TF=Math.max((-1.4),Math.min(5.5,this.TF+d));
}
Shift(dt){if(this.Over){this.TF=0;
}if((this.HoldT>0)||this.Lv.Siege){this.TF=Math.min(this.TF,Math.max(0,this.holdF)+0.8);
}else {this.holdF=this.F;
}let d=Math.max(((-7.5))*dt,Math.min(7.5*dt,(this.TF-this.F)*Math.min(1,dt*11)));
if((((d>0)&&(this.Boss!=null))&&(this.Boss.State!==3))&&(this.Boss.Z<4.2)){d=0;
this.TF=this.F;
}
this.F+=d;
return (dt>0)?(d/dt):0;
}
Move(x){let w=Math.min(1.8,((Sim.PerRow(this.Figures)-1)*0.36)*this.Body),lim=(this.RoadHalf-0.35)-(w*0.55);
this.TX=Math.max(- lim,Math.min(lim,x));
}
get Dps(){return (((((this.Troops+2)+(this.Elite*1.6))*6.5)*this.RateMul)*this.DmgMul)*Sim.rankDmg[this.Rank]}
Script(){let d=this.Dist+44,z=44;
while(((this.step*4)<this.plan.length)&&(this.plan[this.step*4]<=d)){let k=this.step*4;
z=this.plan[k]-this.Dist;
let what=Math.trunc(this.plan[k+1]);
let a=this.plan[k+2],b=this.plan[k+3];
this.step++;
if(what===0){this.Horde(z,Math.trunc(a),Math.trunc(b),0);
}else {if(what>=20){this.Horde(z,Math.trunc(a),Math.trunc(b),what-20);
}else {if(what>=10){this.Thing(what,z,a,b);
}else {if(what===1){this.Barrel(z,((-1.75))*this.K,(Math.trunc(a)),b);
}else {if(what===2){this.Barrel(z,1.75*this.K,(Math.trunc(a)),b);
}else {if(what===3){this.Gates(z,Math.trunc(a),Math.trunc(b));
}else {if(what===4){this.BossCome();
}}}}}}}}
}
Put(at,what,a,b){this.plan.push(at);
this.plan.push(what);
this.plan.push(a);
this.plan.push(b);
}
PickGain(first){if(this.bag.length===0){this.bag.push(1);
if(this.Lv.Waves>5){this.bag.push(3);
}if(!this.Lv.Apc){this.bag.push(6);
}this.bag.push(4);
if(!this.Lv.Heli){this.bag.push(7);
}this.bag.push(5);
this.bag.push(2);
}
let q=first?0:this.rnd.Next(0,this.bag.length),r=this.bag[q];
$rm(this.bag,q);
return r;
}
Thing(what,z,a,b){if(what===10){let hp=Math.max(20,3.2*this.Dps);
this.Items.push(Object.assign(new Item(),{Kind:2,X:a,Half:1.85,Z:z,Hp:hp,MaxHp:hp,Look:Math.trunc(b),Yaw:90+this.R((-16),16)}));
}
else {if(what===11){let hp=Math.max(6,0.35*this.Dps);
this.Items.push(Object.assign(new Item(),{Kind:3,X:a,Half:0.42,Z:z+b,Hp:hp,MaxHp:hp}));
}
else {if(what===12){this.Items.push(Object.assign(new Item(),{Kind:4,X:(b*2)*this.K,Half:1,Z:z,Amount:Math.trunc(a)}));
}else {if(what===13){let hp=Math.max(40,3.4*(this.Dps+(this.ApcPow*3)));
this.Items.push(Object.assign(new Item(),{Kind:5,X:a,Half:1.5,Z:z,Hp:hp,MaxHp:hp,Yaw:(a>0)?200:160}));
}
else {if(what===14){let p=this.R(0,6);
this.Items.push(Object.assign(new Item(),{Half:1.15*this.K,Z:z+1.3,Val:a,Mul:(a===100)?1:0,Sway:2.05*this.K,Phase:p}));
this.Items.push(Object.assign(new Item(),{Half:1.15*this.K,Z:z,Val:b,Sway:((-2.05))*this.K,Phase:p}));
}
else {if(what===15){for(let i=0;i<6;i++){this.Items.push(Object.assign(new Item(),{Kind:6,X:a,Half:0.7,Z:z+(i*1.1)}));
}}else {if(what===16){let m=Math.trunc($round(this.RoadHalf/0.95));
for(let i=0;i<m;i++){this.Items.push(Object.assign(new Item(),{Kind:7,X:(((i-((m-1)*0.5))*2)*this.RoadHalf)/m,Z:z+((i&1)*0.25)}));
}}
}}}}}}}
Car(at,side){this.Put(at,10,(side*1.75)*this.K,this.rnd.Next(0,3));}
Drums(at){let x=this.R((-1.4),1.4)*this.K;
this.Put(at,11,x,0);
this.Put(at,11,x+(((x>0)?((-1.6)):1.6)*this.K),1.2);
}
Prize(at,side,g,hp){this.Put(at,(side<0)?1:2,g,hp);}
Build(from){let acts=this.Lv.Acts??new Int32Array(this.Lv.Waves);
let W=acts.length,side=(-1);
let cnt=1.45+(0.34*(Math.log(1+(this.Lv.N/14))));
this.End=W*40;
for(let k=0;k<W;k++){let z=17+(k*40),q=((k*3)/Math.max(3,W-1))*0.9;
side=((k%2)===0)?((-1)):1;
let n1=Math.trunc((((5+(5*q))*cnt)*(((this.Lv.N<3)&&(k===0))?0.6:1))),n2=Math.trunc(((9+(9*q))*cnt)),n3=Math.trunc(((12+(11*q))*cnt)),g1=this.PickGain((k===0)&&(this.Lv.N<4)),g2=(((k===1)||(k===3))||((k===0)&&(this.Lv.N>1)))?3:((k===2)?0:this.PickGain(false)),good=((k===0)&&(this.Lv.Troops<3))?2:((((k===0)||((k%2)===1))||(this.rnd.NextDouble()<0.3))?100:(3+(2*k))),bad=((-1))-(2*k),few=2+(Math.trunc((q*1.5)));
if(k<from){continue;}let h1=(k===0)?2:this.R(1.7,2.4),h2=this.R(1.8,2.6);
switch(acts[k]){case 1:{this.Prize(z,side,g1,h1);
this.Put(z+6,12,2+k,- side);
this.Put(z+6,0,n1,- side);
this.Put(z+9.5,0,n1,- side);
this.Put(z+14,3,good,bad);
this.Put(z+19,12,2+k,side);
this.Put(z+19,0,n1+2,side);
this.Put(z+23,0,n1,side);
this.Prize(z+25,- side,g2,h2);
this.Put(z+32,0,n3,0);
this.Put(z+33,12,3+k,- side);
break;}
case 2:{this.Car(z,- side);
this.Prize(z+3,side,g1,h1);
this.Put(z+4,0,n1,- side);
this.Car(z+9,side);
this.Drums(z+13);
this.Put(z+13,0,n2+3,0);
this.Put(z+18.5,3,good,bad);
this.Car(z+23,- side);
this.Prize(z+25,side,g2,h2);
this.Drums(z+30);
this.Put(z+30,0,n3+5,0);
this.Car(z+35,side);
break;}
case 3:{this.Prize(z,side,g1,h1);
this.Put(z+5,26,n2,2);
this.Put(z+11,3,good,bad);
this.Put(z+15,21,n1,0);
this.Put(z+19,26,n2,2);
this.Prize(z+23,- side,g2,h2);
this.Put(z+30,26,n3,0);
this.Put(z+32,21,n1,0);
break;}
case 4:{this.Put(z-1,16,0,0);
this.holds.push(z-3.2);
this.Put(z+27,3,good,bad);
this.Put(z+32,0,n2,0);
break;}
case 5:{this.Prize(z,side,g1,h1);
this.Put(z+4,22,n2,0);
this.Put(z+11,3,good,bad);
this.Put(z+17,22,n2,0);
this.Prize(z+22,- side,g2,h2);
this.Put(z+24,0,n1,side);
this.Put(z+32,22,n3,0);
break;}
case 6:{this.Prize(z,side,g1,h1);
this.Put(z+4,23,3+few,- side);
this.Put(z+5,0,n1,- side);
this.Put(z+11,3,good,bad);
this.Put(z+17,23,5+few,0);
this.Put(z+18.5,0,n2,0);
this.Prize(z+23,- side,g2,h2);
this.Put(z+32,23,5+(2*few),0);
this.Put(z+34,0,n2,0);
break;}
case 7:{this.Put(z-1,14,good,bad);
this.Put(z+4,0,n2,0);
this.Put(z+11,14,2+k,bad-1);
this.Prize(z+16,side,g1,h1);
this.Put(z+17,0,n1,- side);
this.Put(z+23,14,3+k,bad-2);
this.Put(z+27,0,n2,0);
this.Prize(z+31,- side,g2,h2);
this.Put(z+33,21,n1,side);
break;}
case 8:{this.Prize(z,side,g1,h1);
this.Put(z+9,13,((- side)*1.7)*this.K,0);
this.Put(z+10,0,n1,- side);
this.Put(z+16,3,good,bad);
this.Prize(z+23,side,g2,h2);
this.Put(z+26,13,((- side)*1.7)*this.K,0);
this.Put(z+33,13,(side*1.7)*this.K,0);
this.Put(z+30,0,n1,0);
break;}
case 9:{this.Car(z,side);
this.Put(z+1,15,((- side)*1.8)*this.K,0);
this.Put(z+6,21,n1,0);
this.Prize(z+10,side,g1,h1*0.7);
this.Car(z+15,- side);
this.Put(z+16,15,(side*1.8)*this.K,0);
this.Put(z+20,3,good,bad);
this.Put(z+24,21,n1,0);
this.Car(z+28,side);
this.Prize(z+31,- side,g2,h2*0.7);
this.Put(z+33,15,(side*1.8)*this.K,0);
this.Put(z+36,21,n1,0);
break;}
case 10:{this.Prize(z,side,g1,h1);
this.Put(z+5,24,1+(Math.trunc(k/3)),- side);
this.Put(z+6,0,n1,- side);
this.Put(z+12,3,good,bad);
this.Put(z+18,24,2+(Math.trunc(k/4)),0);
this.Put(z+20,0,n1,0);
this.Prize(z+23,- side,g2,h2);
this.Put(z+31,24,2+(Math.trunc(k/3)),0);
this.Put(z+33,0,n2,0);
break;}
case 11:{this.Prize(z,side,g1,h1);
this.Put(z+4,0,n1,- side);
this.Put(z+6,25,1+few,0);
this.Put(z+12,3,good,bad);
this.Put(z+17,0,n2,0);
this.Put(z+19,25,2+few,0);
this.Prize(z+23,- side,g2,h2);
this.Put(z+30,0,n2,0);
this.Put(z+33,25,2+(2*few),0);
break;}
default:{this.Put(z-1,0,n1,- side);
this.Prize(z,side,g1,h1);
this.Put(z+4,0,n1,- side);
this.Put(z+8.5,3,good,bad);
this.Put(z+14,0,n2,0);
this.Put(z+20,0,n1+(3*k),side);
this.Prize(z+21,- side,g2,h2);
if(k>0){this.Put(z+28,1,0,this.R(1.3,1.9));
if((k%2)===0){this.Put(z+28,2,this.PickGain(false),this.R(1.6,2.2));
}this.Put(z+33,0,n3,0);
}
else {this.Put(z+29,0,n2,0);
}break;}
}
}
this.Put((17+this.End)+3,4,0,0);
for(let i=4;i<this.plan.length;i+=4){for(let j=i;(j>=4)&&(this.plan[j-4]>this.plan[j]);j-=4){for(let c=0;c<4;c++){let t=this.plan[j+c];
this.plan[j+c]=this.plan[(j-4)+c];
this.plan[(j-4)+c]=t;
}
}}while((this.holds.length>0)&&(this.holds[0]<this.Dist)){$rm(this.holds,0);
}}
get LaneSide(){return (((Math.trunc(this.Lv.N/4))%2)===0)?1:((-1))}
get LaneEdge(){return this.RoadHalf-3.1}
get LaneX(){return this.LaneSide*(this.RoadHalf-1.55)}
Edge(d){return this.Lv.Siege?((- this.LaneSide)*(this.Lv.Half-d)):(d-this.Lv.Half);}
Flow(w){return (5.2+(2.1*w))*(0.9+(0.22*(Math.log(1+(this.Lv.N/10)))));}
Mass(z,n){let f=this.N;
this.Horde(z,n,0,0);
for(let i=f;i<this.N;i++){this.EZ[i]=z+this.R(0,2.2);
if(this.EKind[i]<4){this.ESpeed[i]=this.R(0.95,1.2)*((this.rnd.NextDouble()<(0.04+(this.Lv.Fast*0.15)))?1.9:1);
}}
}
Fill(){let m=Math.trunc($round(this.RoadHalf/0.95));
for(let i=0;i<m;i++){this.Items.push(Object.assign(new Item(),{Kind:7,X:(((i-((m-1)*0.5))*2)*this.RoadHalf)/m,Z:1.75+((i&1)*0.2)}));
}for(let z=19;z<46;z+=2){this.Mass(z,Math.trunc($round(this.Flow(this.Lv.From)*1.9)));
}}
Siege(dt){if(this.Boss==null){this.SiegeT+=dt;
let w=Math.min(this.Lv.Waves-1,Math.trunc((this.SiegeT/17)));
if(w!==this.ActNow){this.ActNow=w;
this.Emit(35,0,0,0,(w===0)?0:13,w);
}
if(this.SiegeT>=((this.Lv.Waves*17)-13)){this.BossCome();
}this.specT-=dt;
if(this.specT<=0){this.specT=17;
let k=((Math.trunc(this.Lv.N/4))+w)%4,n=1+(Math.trunc((w+1)/2));
this.Horde(44,(k===0)?n:((k===1)?14:((k===2)?(6+w):(5+w))),0,(k===0)?4:((k===1)?2:((k===2)?3:1)));
}
}
this.hordeT-=dt;
if(this.hordeT<=0){this.hordeT+=0.5;
if(this.hordeT<0){this.hordeT=0;
}let n=Math.trunc($round(((this.Flow(Math.max(0,this.ActNow))*0.5)*(((this.Boss!=null)&&this.Boss.Awake)?0.3:1))+this.R(0,0.6)));
if((this.Boss==null)||(this.Boss.State!==3)){if(this.N<this.Lv.Cap){this.Mass(44,n);
}}}
this.laneT-=dt;
if((this.laneT>0)||((this.Boss!=null)&&(this.Boss.State===3))){return;
}let wait=0;
for(const t of this.Items){if((!t.Used)&&((t.Kind===1)||(t.Kind===4))){wait++;
}}if(wait>=3){this.laneT=0.5;
return;
}
this.laneT=3.3;
this.Supply(this.laneN++);
}
Supply(i){let w=Math.max(0,this.ActNow);
let order=[100,4,100,3,101,2,100,8,5,100,3,101,1,100,8,3,101,100,4,3,7,100,8,101];
let q=order[i%order.length];
if((q===7)&&(this.Lv.Heli||(this.HeliT>0))){q=6;
}if((q===6)&&(this.Lv.Apc||(this.ApcT>0))){q=8;
}if(q>=100){this.Items.push(Object.assign(new Item(),{Kind:4,X:this.LaneX,Half:1,Z:36,Amount:(q===101)?1:Math.min(6,(2+w)+(Math.trunc(this.Lv.N/30))),Look:(q===101)?1:0}));
return;
}
this.Barrel(36,this.LaneX,q,this.R(1.5,1.9)+(0.12*w));
}
Queue(){let stop=(-9);
for(const t of this.Items){if(t.Used||((t.Kind!==1)&&(t.Kind!==4))){continue;}let to=(t.Kind===1)?Math.max(stop,7.5):stop;
t.V=(t.Z>(to+0.05))?Math.min(4.6,(t.Z-to)*5):0;
stop=Math.max(to,t.Z)+2.7;
}
}
Acts(dt){let a=Math.max(0,Math.min((Math.trunc((this.End/40)))-1,Math.trunc(((this.Dist-6)/40))));
if((this.Boss==null)&&(a!==this.ActNow)){this.ActNow=a;
this.Emit(35,0,0,0,(this.Lv.Acts==null)?0:this.Lv.Acts[a],a);
}
if((this.holds.length>0)&&(this.Dist>=this.holds[0])){$rm(this.holds,0);
this.HoldT=17;
this.holdS=0;
this.holdN=0;
}
this.Lull(dt);
if(this.HoldT<=0){return;
}this.HoldT-=dt;
this.holdS-=dt;
if((this.holdS>0)||(this.HoldT<3.4)){return;
}this.holdS=1.55;
let n=Math.trunc(((4+(1.1*this.ActNow))*(1.45+(0.34*(Math.log(1+(this.Lv.N/14))))))),side=(this.holdN%3)-1,f=this.N;
this.Horde(this.R(27,30),n,side,((this.holdN%4)===3)?1:0);
for(let i=f;i<this.N;i++){if(this.EKind[i]!==4){this.ESpeed[i]=this.R(2.5,3.3);
}}if((this.holdN===1)||(this.holdN===5)){let s=(this.rnd.Next(0,2)*2)-1;
this.Barrel(31,(s*1.75)*this.K,((this.holdN===1)?3:this.PickGain(false)),1.5);
this.Items[this.Items.length-1].V=3.4;
if(this.Lv.N>3){this.Barrel(34,((- s)*1.75)*this.K,(this.holdN===1)?0:(this.PickGain(false)),1.7);
this.Items[this.Items.length-1].V=3.1;
}
}
this.holdN++;
}
Lull(dt){if((this.Boss!=null)&&this.Boss.Awake){return;
}let near=0;
for(let i=0;i<this.N;i++){if(((this.EZ[i]>1.5)&&(this.EZ[i]<23))&&(!this.Hidden(i))){near++;
}}this.lull=(near<((this.Figures<4)?1:3))?(this.lull+dt):Math.min(0,this.lull+dt);
if(this.lull<0.02){return;
}this.lull=(-0.7);
let n=(this.Figures<4)?2:Math.min(14,(3+this.ActNow)+(Math.trunc(this.Figures/6))),f=this.N;
if((this.lullN++%3)===0){this.Horde(22,n,((this.lullN%2)*2)-1,0);
for(let i=f;i<this.N;i++){if(this.EKind[i]!==4){this.ESpeed[i]=(this.Figures<4)?2.2:this.R(2.8,3.6);
}}}
else {this.Horde(this.R(13,15),n,0,6);
for(let i=f;i<this.N;i++){this.EState[i]=2;
this.ET[i]=0.001+this.R(0,0.25);
this.EZ[i]=Math.max(9.5,this.EZ[i]);
this.Emit(33,this.EX[i],0,this.EZ[i],0,0);
}
}
}
get Chasing(){return (((this.Boss==null)&&(this.ActNow>=0))&&(this.Lv.Acts!=null))&&(this.Lv.Acts[this.ActNow]===(9))}
Barrel(z,x,g,hp){hp=Math.max(12,$round(hp*(this.Dps+(this.ApcPow*4))));
this.Items.push(Object.assign(new Item(),{Kind:1,X:x,Half:1.38,Z:z,Hp:hp,MaxHp:hp,Gain:g,Amount:(g===0)?(2+(Math.trunc(this.Troops/5))):1}));
}
Gates(z,good,bad){let s=((this.Dist+z)<30)?((-1)):((this.rnd.Next(0,2)*2)-1);
this.Items.push(Object.assign(new Item(),{X:(s*1.7)*this.K,Half:1.6*this.K,Z:z,Val:good,Mul:(good===100)?1:0}));
this.Items.push(Object.assign(new Item(),{X:((- s)*1.7)*this.K,Half:1.6*this.K,Z:z,Val:bad}));
}
Horde(z,n,side,type){let w=((side===0)||(side===2))?(this.RoadHalf-0.4):(1.4*this.K),cx=(side===2)?0:((side*1.75)*this.K);
let per=((side===0)||(side===2))?8:4;
let p=Math.min(1.15,(this.Lv.Siege?((this.SiegeT/17)*40):this.Dist)/(this.End*1.35)),hp=((1.6+(3.4*p))+((((17*p)*p)*p)*this.Lv.Late))*this.Lv.Hp;
if(this.Lv.Siege){w=((this.RoadHalf+this.LaneEdge)*0.5)-0.4;
cx=(this.LaneSide*(this.LaneEdge-this.RoadHalf))*0.5;
per=7;
hp=Sim.SiegeHp*((Math.sqrt(((this.Dps*44)*Math.exp((0.97*this.SiegeT)/17))*this.Lv.Hp)/this.Flow(Math.max(0,this.ActNow))));
}
const cap=this.Lv.Siege?Math.min(this.Lv.Cap,this.EX.length):this.EX.length;
for(let i=0;(i<n)&&(this.N<cap);i++){let e=this.N++;
this.EX[e]=cx+this.R(- w,w);
this.EZ[e]=(z+((Math.trunc(i/per))*0.8))+this.R((-0.35),0.35);
let q=this.rnd.NextDouble();
let k=(((p>0.25)||(this.Lv.N>20))&&(q<this.Lv.Brute))?3:(Math.trunc((this.rnd.NextDouble()*2.99)));
if(type===1){k=4;
}else {if((type===2)&&((i%4)===1)){k=5;
}else {if(type===3){k=6;
}else {if(type===4){k=7;
}else {if(type===5){k=8;
}}}}}this.EState[e]=0;
this.ET[e]=this.EHit[e]=this.EShield[e]=0;
this.ESeed[e]=this.R(0,100);
this.EYaw[e]=180;
this.ESpeed[e]=(this.R(0.85,1.25)*this.Lv.Spd)*((this.rnd.NextDouble()<(this.Lv.Fast+(0.1*p)))?2.5:1);
let m=1;
if(k===3){m=2.4;
}else {if(k===4){m=0.75;
this.ESpeed[e]=this.R(2.6,3.2);
}
else {if(k===5){m=0.9;
this.ESpeed[e]=this.R(1.7,2.1);
}
else {if(k===6){this.EShield[e]=hp*3;
this.ESpeed[e]=0.85;
this.EX[e]=cx+((((((i%per)+0.5)/Math.min(per,n))-0.5)*2)*w);
this.EZ[e]=z+((Math.trunc(i/per))*1.1);
}
else {if(k===7){m=11;
this.ESpeed[e]=0.8;
this.EX[e]=cx+((side===0)?((n<2)?0:((((i/(n-1))-0.5)*4)*this.K)):0);
this.EZ[e]=z+((i&1)*1.6);
}
else {if(k===8){m=1.5;
this.ESpeed[e]=1.1;
this.EZ[e]=z+(i*0.9);
}
}}}}}if(type===6){this.EState[e]=2;
if(side===2){this.EX[e]=(((i&1)*2)-1)*this.R(2.2*this.K,this.RoadHalf+1.3);
}this.EZ[e]=z+this.R((-3),3);
if(this.rnd.NextDouble()<0.4){this.ESpeed[e]=this.R(2.2,2.9);
}}
this.EKind[e]=k;
this.EHp[e]=hp*m;
}
}
Hidden(e){return (this.EState[e]===2)&&(this.ET[e]<=0);}
Hold(g){this.Gun=g;
this.Weapon=(g===6)?0:g;
}
get Room(){return 60-this.Troops}
Add(n){n=Math.min(n,this.Room);
if(n>0){this.Troops+=n;
}else {this.DmgMul*=1.1;
}return Math.max(0,n);
}
AddText(n){return (this.Room<=0)?"+10%":("+"+Math.min(n,this.Room));}
GateText(t){return (t.Mul>0)?(((this.Troops*2)<=60)?"x2":this.AddText(this.Troops)):((t.Val>0)?this.AddText(Math.trunc(t.Val)):((this.Troops<2)?"0":("-"+Math.min(this.Troops-1,Math.trunc(- t.Val)))));}
Give(t){switch(t.Gain){case 0:{t.Amount=this.Add(t.Amount);
break;}
case 1:{this.DmgMul+=0.5;
this.Hold(2);
break;}
case 2:{this.RateMul+=0.4;
this.Hold(6);
break;}
case 4:{this.RateMul+=0.6;
this.Hold(3);
break;}
case 5:{this.Rockets=true;
this.Hold(5);
break;}
case 6:{if(this.ApcT<=0){this.ApcT=0.001;
this.ApcX=this.Lv.Siege?this.Edge(0.75):((t.X>0)?(this.RoadHalf-0.75):(0.75-this.RoadHalf));
}
break;}
case 7:{if(this.HeliT<=0){this.HeliT=0.001;
this.HeliX=9;
this.HeliZ=8;
}
break;}
case 3:{if(this.Rank<5){this.Rank++;
}else {this.DmgMul+=0.5;
}this.Emit(26,this.X,0,0,this.Rank,0);
break;}
case 8:{this.JetT=0.001;
break;}
case 9:{this.Elite=Math.min(4,this.Elite+1);
this.Add(1);
break;}
}
this.Emit(24,t.X,1,t.Z,t.Gain,t.Amount);
}
Step(dt){this.Time+=dt;
this.Figures=Math.min(this.Troops,this.MaxFigures);
let clear=true;
if(this.Boss!=null){if(!this.Lv.Siege){for(const t of this.Items){if((!t.Used)&&(t.Z>((-1)))){clear=false;
break;}
}}}this.bossClear=clear;
let want=(((this.Over||(this.HoldT>0))||this.Lv.Siege)||((((this.Boss!=null)&&this.Boss.Awake)&&(this.Boss.State!==3))&&(this.Boss.Z<9)))?0:(this.Chasing?(3.807):2.35);
this.Pace+=Math.max((- dt)*5,Math.min(dt*3,want-this.Pace));
let slide=this.Shift(dt);
this.RunNow=this.Pace+slide;
this.Dist+=this.RunNow*dt;
for(let i=this.Corpses.length-1;i>=0;i--){let c=this.Corpses[i];
c.T+=dt;
c.Z-=this.RunNow*dt;
if(((c.VX!==0)||(c.VZ!==0))||(c.Y>0)){c.X+=c.VX*dt;
c.Z+=c.VZ*dt;
c.Y+=c.VY*dt;
c.VY-=15*dt;
if(c.Y<=0){c.Y=0;
c.VY=0;
let q=1-Math.min(1,dt*7);
c.VX*=q;
c.VZ*=q;
}
}
if((c.T>5)||(c.Z<((-14)))){$rm(this.Corpses,i);
}else {this.Corpses[i]=c;
}}
this.MoveSquad(dt);
this.BuildGrid();
this.MoveEnemies(dt);
if(!this.Over){for(let i=this.N-1;i>=0;i--){if((this.EZ[i]<((-1.1)))&&(this.EHit[i]<=0)){let edge=0;
for(let f=0;f<this.Figures;f++){edge=Math.min(edge,this.PZ[f]);
}if(this.EZ[i]<(edge-1)){this.Kill(i,0,(-3.2));
}}
}}this.MoveCoins(dt);
if(this.Boss!=null){this.MoveBoss(dt);
}if(this.Over){this.OverT+=dt;
this.Drift(dt);
return;
}
if((this.Boss!=null)&&(this.Boss.State===3)){this.Collapse();
}if(this.Lv.Siege){this.Siege(dt);
}else {this.Acts(dt);
this.Script();
}
this.MoveItems(dt);
this.Fire(dt);
this.Support(dt);
this.Powers(dt);
this.MoveShots(dt);
this.Bangs(dt);
if(this.Troops>this.Best){this.Best=this.Troops;
}if(this.Troops<=0){this.Troops=0;
this.Over=true;
this.Emit(30,this.X,0,0,0,0);
}
else {if(((this.Boss!=null)&&(this.Boss.State===3))&&(this.Boss.DeadT>2)){this.Over=this.Won=true;
for(let i=this.N-1;i>=0;i--){this.Kill(i,0,2);
}this.Coins+=100;
for(let i=0;i<26;i++){this.Picks.push(Object.assign(new Coin(),{X:this.Boss.X+this.R((-1),1),Y:1.5,Z:this.Boss.Z+this.R((-1),1),VX:this.R((-3.5),3.5),VY:this.R(6,10),VZ:this.R((-3),3),T:this.R((-0.9),(-0.3))}));
}this.Emit(29,this.X,0,0,0,0);
}
}}
static PerRow(n){return (n<=3)?n:((n<=8)?4:((n<=15)?5:6));}
Slot(i,x,z){let n=Math.max(1,this.Figures),per=Sim.PerRow(n),row=Math.trunc(i/per),inRow=Math.max(1,Math.min(per,n-(row*per)));
x.v=((((i%per)-((inRow-1)*0.5))*0.74)*this.Body)+(((row&1)===0)?0:0.13);
z.v=((- row)*0.82)*this.Body;
if((this.Elite>0)&&(row===0)){z.v+=0.25;
}}
MoveSquad(dt){let ox=this.X,d=this.TX-this.X,s=8.5*dt;
this.X+=Math.max(- s,Math.min(s,d));
this.VX+=(((this.X-ox)/dt)-this.VX)*Math.min(1,dt*12);
for(let i=0;i<this.Figures;i++){let qx,qz;this.Slot(i,{set v(_){qx=_},get v(){return qx}},{set v(_){qz=_},get v(){return qz}});
let tx=Math.max(0.3-this.RoadHalf,Math.min(this.RoadHalf-0.3,this.X+qx)),k=Math.min(1,dt*(8.5-((i%5)*0.8))),px=this.PX[i],pz=this.PZ[i];
this.PX[i]+=(tx-px)*k;
this.PZ[i]+=(qz-pz)*k;
this.PVX[i]+=(((this.PX[i]-px)/dt)-this.PVX[i])*Math.min(1,dt*14);
this.PVZ[i]+=(((this.PZ[i]-pz)/dt)-this.PVZ[i])*Math.min(1,dt*14);
this.PKick[i]=Math.max(0,this.PKick[i]-(dt*9));
}
for(let i=this.Figures;i<40;i++){this.PX[i]=this.X+(((i&1)===0)?((-0.6)):0.6);
this.PZ[i]=(-3.4);
this.PVX[i]=this.PVZ[i]=0;
}
}
CellOf(x,z){let a=Math.trunc(((x+7.2)/0.6)),b=Math.trunc(((z+8)/0.6));
return (((((a<0)||(b<0))||(a>=24))||(b>=128))||(z<((-8))))?((-1)):((b*24)+a);
}
BuildGrid(){$fill(this.head,(-1));
for(let i=0;i<this.N;i++){let c=this.CellOf(this.EX[i],this.EZ[i]);
if(c<0){this.next[i]=(-1);
continue;}
this.next[i]=this.head[c];
this.head[c]=i;
}
}
MoveEnemies(dt){for(let i=this.N-1;i>=0;i--){this.EHit[i]=Math.max(0,this.EHit[i]-dt);
let kind=this.EKind[i];
if(this.EState[i]===2){this.EZ[i]-=this.RunNow*dt;
if(this.ET[i]<=0){if(this.EZ[i]<(9+(this.ESeed[i]*0.09))){this.ET[i]=0.001;
this.Emit(33,this.EX[i],0,this.EZ[i],0,0);
}
}
else {if((this.ET[i]+=dt)>0.75){this.EState[i]=0;
this.ET[i]=0;
}
}if(this.EZ[i]<((-12))){this.Remove(i);
}continue;}
let x=this.EX[i],z=this.EZ[i]-(this.RunNow*dt),v=this.ESpeed[i],tx=x,tz=z-5;
let fig=(-1);
let fd=99;
if((z<9)&&(!this.Over)){for(let f=0;f<this.Figures;f++){let q=Sim.Len(this.PX[f]-x,this.PZ[f]-z);
if(q<fd){fd=q;
fig=f;
}
}
if(fig>=0){tx=this.PX[fig];
tz=this.PZ[fig];
}
}
if(this.EState[i]===1){this.ET[i]+=dt;
this.EYaw[i]=Sim.Turn(this.EYaw[i],Sim.Deg(tx-x,tz-z),Math.min(1,dt*9));
if(((this.ET[i]>0.6)&&((this.ET[i]-dt)<=0.6))&&(fd<((kind===7)?2.2:1.5))){this.Bite((kind===7)?6:((kind===3)?2:1));
}if(this.ET[i]>1.2){this.ET[i]=0;
if(fd>((kind===7)?1.7:1.15)){this.EState[i]=0;
}}
this.EX[i]=x;
this.EZ[i]=z;
if(z<((-12))){this.Remove(i);
}continue;}
if(((kind===5)&&(fig>=0))&&(fd<1.05)){this.Bite(4);
this.EX[i]=x;
this.EZ[i]=z;
this.Kill(i,0,3);
continue;}
if((((kind===8)&&(z<13))&&(z>4))&&(!this.Over)){this.ET[i]+=dt;
v=0.15;
if(this.ET[i]>2.3){this.ET[i]=this.R((-0.4),0.3);
this.Lob(3,x,1.7,z,this.X+this.R((-0.6),0.6),0,1.15,1.05);
this.Emit(31,x,1.7,z,0,0);
}
}
if((fig>=0)&&(fd<((kind===7)?1.45:0.85))){this.EState[i]=1;
this.ET[i]=0.25;
continue;}
let ex=tx-x,ez=tz-z,e=Math.max(0.010,Sim.Len(ex,ez));
this.EYaw[i]=Sim.Turn(this.EYaw[i],Sim.Deg(ex,ez),Math.min(1,dt*6));
if(this.EHit[i]>0.05){v*=0.35;
}if(kind===7){v*=(this.EHit[i]>0.05)?2:1;
}x+=((ex/e)*v)*dt;
z+=((ez/e)*v)*dt;
if((kind===4)&&(z>2.5)){x+=((Math.sin((this.Time*5)+this.ESeed[i]))*2.6)*dt;
}if(Math.abs(x)>(this.RoadHalf-0.3)){x-=(Math.sign(x)*1.7)*dt;
}let c=this.CellOf(x,z);
if(c>=0){for(let r=(-1);r<=1;r++){for(let k=(-1);k<=1;k++){let cc=(c+(r*24))+k;
if((cc<0)||(cc>=(3072))){continue;}for(let j=this.head[cc],q=0;(j>=0)&&(q<6);j=this.next[j],q++){if((j!==i)&&(j<this.N)){let ax=x-this.EX[j],az=z-this.EZ[j],a2=(ax*ax)+(az*az);
if((a2<0.36)&&(a2>0.0000010)){let a=Math.sqrt(a2),f=((0.6-a)*0.28)/a;
x+=ax*f;
z+=az*f;
}
}
}}
}}for(const t of this.Items){if((t.Solid&&(t.Kind!==3))&&(!t.Used)){let dz=z-t.Z;
if((Math.abs(dz)<1.1)&&(Math.abs(x-t.X)<(t.Half+0.2))){if(dz>0){z=t.Z+1.1;
}x+=(((x>t.X)?1:((-1)))*dt)*1.6;
}
}
}if((this.Lv.Siege&&(z>2.7))&&((x*this.LaneSide)>(this.LaneEdge-0.35))){x=this.LaneSide*(this.LaneEdge-0.35);
}let lim=Math.max(this.RoadHalf-0.25,Math.min(this.RoadHalf+1.5,Math.abs(this.EX[i])));
this.EX[i]=Math.max(- lim,Math.min(lim,x));
this.EZ[i]=z;
if(z<((-12))){this.Remove(i);
}}
}
Bite(n){if(this.ShieldT>0){this.Emit(19,this.X,1.2,0.8,0,0);
return;
}
if(this.Armor>0){this.Armor-=n;
return;
}
this.wound+=n;
let hp=((this.Troops<3)?5:2)+this.Rank;
while((this.wound>=hp)&&(this.Troops>0)){this.wound-=hp;
this.Lose(1);
}
}
Lose(n){if(this.ShieldT>0){this.Emit(19,this.X,1.2,0.8,0,0);
return;
}
for(let q=0;(q<n)&&(this.Troops>0);q++){let i=Math.max(0,Math.min(this.Troops,this.MaxFigures)-1);
if((this.Corpses.length<50)&&(q<9)){this.Corpses.push(Object.assign(new Corpse(),{X:this.PX[i],Z:this.PZ[i],Yaw:this.PYaw[i],Kind:10+this.Rank}));
}this.Emit(7,this.PX[i],0.9,this.PZ[i],0,0);
this.Troops--;
if(this.Elite>this.Troops){this.Elite=this.Troops;
}}
this.Figures=Math.min(this.Troops,this.MaxFigures);
}
Remove(i){let l=--this.N;
if(i===l){return;
}this.EX[i]=this.EX[l];
this.EZ[i]=this.EZ[l];
this.EHp[i]=this.EHp[l];
this.ESeed[i]=this.ESeed[l];
this.EYaw[i]=this.EYaw[l];
this.ET[i]=this.ET[l];
this.EHit[i]=this.EHit[l];
this.EShield[i]=this.EShield[l];
this.ESpeed[i]=this.ESpeed[l];
this.EKind[i]=this.EKind[l];
this.EState[i]=this.EState[l];
}
Kill(i,vx,vz){let x=this.EX[i],z=this.EZ[i];
let kd=this.EKind[i];
if(kd===5){this.bangs.push(Object.assign(new Sim.Bang(),{X:x,Z:z,Dmg:this.Dps*0.55,Rad:2.3,T:0.07}));
}if(kd===7){this.Coins+=5;
vx*=0.1;
vz*=0.1;
}
if((this.Corpses.length<(this.Lv.Siege?(Math.trunc(this.Lv.Cap/5)):42))&&(this.EState[i]!==2)){this.Corpses.push(Object.assign(new Corpse(),{X:x,Z:z,Yaw:this.EYaw[i],Kind:(kd===7)?7:((kd<4)?kd:((kd===4)?2:((kd===5)?1:((kd===6)?3:0)))),VX:vx,VZ:vz,VY:(Sim.Len(vx,vz)>2)?this.R(1.8,3.4):0}));
}this.Killed++;
this.Emit(1,x,1,z,kd,0);
if(((this.Killed%3)===0)&&(this.Picks.length<60)){this.Picks.push(Object.assign(new Coin(),{X:x,Y:1,Z:z,VX:this.R((-1),1),VY:this.R(3,5),VZ:this.R((-1),1)}));
}this.Remove(i);
}
MoveCoins(dt){for(let i=this.Picks.length-1;i>=0;i--){let c=this.Picks[i];
c.T+=dt;
if(c.T<0.55){c.VY-=14*dt;
c.X+=c.VX*dt;
c.Y=Math.max(0.2,c.Y+(c.VY*dt));
c.Z+=(c.VZ-this.RunNow)*dt;
}
else {let k=Math.min(1,dt*(4+(c.T*9)));
c.X+=(this.X-c.X)*k;
c.Y+=(1-c.Y)*k;
c.Z+=(0-c.Z)*k;
if(Sim.Len(c.X-this.X,c.Z)<0.5){this.Coins+=1;
this.Emit(2,c.X,1,c.Z,0,0);
$rm(this.Picks,i);
continue;}
}
this.Picks[i]=c;
}
}
MoveItems(dt){if(this.Lv.Siege){this.Queue();
}for(let i=this.Items.length-1;i>=0;i--){let t=this.Items[i];
t.Z-=(this.RunNow+(t.Used?0:t.V))*dt;
t.Roll+=t.V*dt;
if(t.Sway!==0){t.X=t.Sway*(Math.sin(((t.T*1.5)/this.K)+t.Phase));
}t.T+=dt;
t.Shake=Math.max(0,t.Shake-(dt*6));
if((t.Z<((-14)))||(t.Used&&(t.T>0.8))){$rm(this.Items,i);
continue;}
if(t.Used){continue;}if((((t.Kind===0)&&(t.Z<0.4))&&(t.Z>((-0.8))))&&(Math.abs(this.X-t.X)<(t.Half+0.1))){t.Used=true;
t.T=0;
for(const o of this.Items){if(((o!==t)&&(o.Kind===0))&&(Math.abs(o.Z-t.Z)<1.6)){o.Used=o.Lost=true;
o.T=0;
}
}let got=0;
if(t.Mul>0){got=this.Add(this.Troops);
}else {if(t.Val>0){got=this.Add(Math.trunc(t.Val));
}else {this.Lose(Math.min(this.Troops-1,Math.trunc(- t.Val)));
}}this.Emit((t.Val>0)?3:4,this.X,1.4,0,got,t.Mul);
}
if((((t.Kind===4)&&(t.Z<1.2))&&(t.Z>((-1.6))))&&(this.Lv.Siege||(Math.abs(this.X-t.X)<(this.Radius+1.05)))){t.Used=true;
t.T=0;
let f0=Math.min(this.MaxFigures,this.Troops);
let e0=this.Elite;
if(t.Look>0){this.Elite=Math.min(4,this.Elite+t.Amount);
}let got=this.Add(t.Amount);
for(let f=f0;f<Math.min(this.MaxFigures,this.Troops);f++){this.PX[f]=t.X+this.R((-0.7),0.7);
this.PZ[f]=t.Z+this.R((-0.5),0.5);
}
if((this.Elite>e0)&&(f0<this.MaxFigures)){this.PX[f0]=this.PX[e0];
this.PZ[f0]=this.PZ[e0];
this.PX[e0]=t.X;
this.PZ[e0]=t.Z;
}
this.Emit(34,t.X,1,t.Z,got,t.Look);
}
if((t.Kind===6)&&(t.Z<0.5)){if(Math.abs(this.X-t.X)<(this.Radius+0.5)){t.Used=true;
t.T=1;
this.Coins++;
this.Emit(2,t.X,1,t.Z,0,0);
}
}
if(((t.Kind===5)&&(t.Z<30))&&(t.Z>3)){t.Phase+=dt;
if(t.Phase>0.8){t.Phase=0;
let f=this.N;
this.Horde(t.Z-1.5,1,0,(this.rnd.NextDouble()<0.3)?1:0);
if(this.N>f){this.EX[f]=t.X+this.R((-1),1);
}}
}
if(((t.Kind!==1)&&t.Solid)&&(t.Z<((t.Kind===3)?0.5:0.95))){let hit=false;
for(let f=0;f<this.Figures;f++){if((Math.abs(this.PX[f]-t.X)<(t.Half+0.05))&&(Math.abs(this.PZ[f]-t.Z)<((t.Kind===3)?0.6:1.05))){hit=true;
}}if(hit){t.Used=t.Lost=true;
t.T=0;
this.Emit(6,t.X,1,t.Z,0,0);
this.bangs.push(Object.assign(new Sim.Bang(),{X:t.X,Z:t.Z,Dmg:this.Dps,Rad:2,Why:1}));
if(this.Troops<3){this.Bite(3);
}else {this.Lose((t.Kind===3)?1:Math.max(1,Math.min(4,Math.trunc(this.Troops/4))));
}}
}
if((t.Kind===1)&&(t.Z<0.95)){let hit=false;
for(let f=0;f<this.Figures;f++){if((Math.abs(this.PX[f]-t.X)<1.4)&&(Math.abs(this.PZ[f]-t.Z)<1)){hit=true;
}}if(hit){t.Used=t.Lost=true;
t.T=0;
this.Emit(5,t.X,0.7,t.Z,0,1);
this.Emit(6,t.X,1,t.Z,0,0);
this.Lose(Math.max(1,Math.min(4,Math.trunc(this.Troops/4))));
}
}
}
}
Aim(x,z,half,range,tx,tz,any){tx.v=x;
tz.v=z+10;
any.v=false;
let best=range;
for(const t of this.Items){if((((t.Solid&&(!t.Used))&&((t.Z-z)>0))&&((t.Z-z)<best))&&(Math.abs(t.X-x)<(t.Half+((t.Kind===3)?0.5:0.07)))){best=t.Z-z;
let hw=t.Half*0.65;
tx.v=Math.max(t.X-hw,Math.min(t.X+hw,x));
tz.v=t.Z;
any.v=true;
}
}for(let i=0;i<this.N;i++){if(this.Hidden(i)){continue;}let dz=this.EZ[i]-z,dx=Math.abs(this.EX[i]-x),s=dz+(dx*1.8);
if(((dz>((-0.5)))&&(s<best))&&(dx<(half+(dz*0.12)))){best=s;
tx.v=this.EX[i];
tz.v=this.EZ[i];
any.v=true;
}
}
if(((this.Boss!=null)&&(this.Boss.State!==3))&&((this.Boss.Z-z)<Math.min(best+1.5,range))){tx.v=this.Boss.X;
tz.v=this.Boss.Z;
any.v=true;
}
}
Fire(dt){let n=this.Figures,w=this.Weapon;
if((n===0)||((this.Boss!=null)&&(this.Boss.State===3))){return;
}this.hot+=((this.seen?1:0)-this.hot)*Math.min(1,dt*(this.seen?6:1.6));
let rate=Math.min((w===3)?15:12,((((5.4*(1+((this.RateMul-1)*0.75)))*(1+(0.14*(this.Rank-1))))*(1+(0.3*Math.min(1,(n-1)/24))))*(0.68+(0.32*this.hot)))*((w===1)?0.42:((w===2)?0.6:((w===3)?1.6:1)))),mul=((((this.Troops+2)/(n))*6.5)*this.RateMul)/rate;
let part=(w===5)?1:((n>20)?3:((n>9)?2:1));
mul*=part;
this.volley-=dt;
if(this.volley<=0){this.volley+=this.R(0.93,1.07)/rate;
if(this.volley<0){this.volley=0;
}this.seen=this.aimed;
this.aimed=false;
for(let f=0;f<n;f++){if(((f+this.shotN)%part)===0){this.delay[f]=0.001+this.R(0,(n>8)?0.06:0.035);
}}this.shotN++;
}
for(let f=0;f<n;f++){if(this.delay[f]<=0){continue;}this.delay[f]-=dt;
if(this.delay[f]>0){continue;}this.delay[f]=0;
let x=this.PX[f],z=this.PZ[f];
let tx,tz,any;this.Aim(x,z,((w===1)||(w===4))?1.3:0.75,(w===4)?11.5:((w===1)?17:24),{set v(_){tx=_},get v(){return tx}},{set v(_){tz=_},get v(){return tz}},{set v(_){any=_},get v(){return any}});
if(any){this.aimed=true;
}else {tx=x;
tz=z+14;
}
let dx=tx-x,dz=Math.max(0.3,tz-z),l=Sim.Len(dx,dz);
this.PYaw[f]=Sim.Turn(this.PYaw[f],Sim.Deg(dx,dz),any?0.6:0.3);
this.PKick[f]=1;
let a=Math.atan2(dx,dz),mx=(x+((Math.sin(a))*1))+((Math.cos(a))*0.07),mz=z+((Math.cos(a))*1),dmg=((this.DmgMul*Sim.rankDmg[this.Rank])*mul)*((f<this.Elite)?2.6:1);
let thru=this.Lv.Siege?1:0;
if(w===1){for(let k=0;k<5;k++){this.Bullet(mx,mz,(a+((k-2)*0.062))+this.R((-0.02),0.02),l,42,dmg*0.29,0.4,thru);
}}else {if(w===2){this.Bullet(mx,mz,a,l,60,dmg*0.85,0.46,2+thru);
}else {if(w===4){let b=a+this.R((-0.09),0.09),sp=this.R(16,19);
this.Shots.push(Object.assign(new Shot(),{Kind:2,X:mx,Y:1.3,Z:mz,VX:(Math.sin(b))*sp,VY:(-0.9),VZ:(Math.cos(b))*sp,Dmg:dmg*0.62,Life:0.66,Pierce:3}));
}
else {if((((w===5)&&((f%4)===(((Math.trunc(this.shotN/4))%4)%Math.max(1,Math.min(4,n)))))&&((this.shotN%4)===0))&&(f<24)){this.Launch(mx,1.5,mz,tx,any?tz:(z+13),dmg*((n<4)?2.2:3.4),1.7,0);
}else {this.Bullet(mx,mz,a+(this.R((-0.014),0.014)*((w===3)?3:1)),l,44,dmg*((w===5)?0.72:1),0.6,thru);
}}}}this.Emit(8,mx,1.42,mz,Sim.Deg(dx,dz),(f<this.Elite)?5:this.Rank);
}
if(this.Rockets){this.rocketT-=dt;
if(this.rocketT<=0){let tx,tz,any;this.Aim(this.X,0,3,24,{set v(_){tx=_},get v(){return tx}},{set v(_){tz=_},get v(){return tz}},{set v(_){any=_},get v(){return any}});
if(any){this.rocketT=1.5;
this.Launch(this.PX[0],1.7,0.4,tx,tz,(this.DmgMul*Sim.rankDmg[this.Rank])*(6+(this.Troops*0.8)),2,0);
}
}
}
}
Bullet(x,z,a,l,sp,dmg,life,pierce){this.Shots.push(Object.assign(new Shot(),{X:x,Y:1.42,Z:z,VX:(Math.sin(a))*sp,VY:(((-0.2))*sp)/Math.max(14,l),VZ:(Math.cos(a))*sp,Dmg:dmg,Life:life,Pierce:pierce,Last:(-1)}));}
Lob(kind,x,y,z,tx,tz,t,rad){tx=Math.max(((-3))*this.K,Math.min(3*this.K,tx));
this.Shots.push(Object.assign(new Shot(),{Kind:kind,X:x,Y:y,Z:z,VX:(tx-x)/t,VY:((0.2-y)/t)+(7*t),VZ:(tz-z)/t,Life:t,Rad:rad}));
}
Bangs(dt){for(let i=this.bangs.length-1;i>=0;i--){let b=this.bangs[i];
b.T-=dt;
b.Z-=this.RunNow*dt;
if(b.T>0){this.bangs[i]=b;
continue;}
$rm(this.bangs,i);
this.Blast(b.X,b.Z,b.Dmg,b.Rad,b.Why);
}
}
Launch(x,y,z,tx,tz,dmg,rad,why){let dx=tx-x,dz=tz-z,dy=0.5-y,l=Math.sqrt(((dx*dx)+(dy*dy))+(dz*dz)),s=19;
this.Shots.push(Object.assign(new Shot(),{Kind:1,X:x,Y:y,Z:z,VX:(dx/l)*s,VY:(dy/l)*s,VZ:(dz/l)*s,Dmg:dmg,Rad:rad,Life:l/s,Why:why}));
this.Emit(9,x,y,z,Sim.Deg(dx,dz),0);
}
get ApcPow(){return ((this.DmgMul*Sim.rankDmg[this.Rank])*(3+(this.Troops*0.35)))*this.Lv.VehPow}
Support(dt){let pow=this.ApcPow;
if((this.Boss!=null)&&(this.Boss.State===3)){if(this.ApcT>0){this.ApcT+=dt;
}if(this.HeliT>0){this.HeliT+=dt;
}return;
}
if(this.ApcT>0){this.ApcT+=dt;
this.apcFire-=dt;
let tx,tz,any;this.Aim(this.ApcX,2,2.5,24,{set v(_){tx=_},get v(){return tx}},{set v(_){tz=_},get v(){return tz}},{set v(_){any=_},get v(){return any}});
if(any){this.ApcYaw=Sim.Turn(this.ApcYaw,Sim.Deg(tx-this.ApcX,tz-2),Math.min(1,dt*7));
if((this.apcFire<=0)&&(this.ApcT>1)){this.apcFire=0.13;
let a=(this.ApcYaw*(3.141593))/180,x=this.ApcX+((Math.sin(a))*1.6),z=2.2+((Math.cos(a))*1.6);
this.Shots.push(Object.assign(new Shot(),{X:x,Y:1.5,Z:z,VX:(Math.sin(a))*34,VY:(-1.4),VZ:(Math.cos(a))*34,Dmg:pow*((this.Lv.Apc||(!this.Lv.Hmg))?0.55:0.35),Life:0.8}));
this.Emit(8,x,1.5,z,this.ApcYaw,9);
}
}
}
if(this.HeliT>0){this.HeliT+=dt;
this.heliFire-=dt;
this.HeliX+=((((Math.sin(this.Time*0.5))*2.3)*this.K)-this.HeliX)*Math.min(1,dt*1.5);
this.HeliZ+=(4.2-this.HeliZ)*Math.min(1,dt*1.2);
if((this.heliFire<=0)&&(this.HeliT>1.5)){let e=(this.N>0)?this.rnd.Next(0,this.N):((-1));
for(let k=0;((k<6)&&(e>=0))&&((this.EZ[e]<4)||(this.EZ[e]>22));k++){e=this.rnd.Next(0,this.N);
}if(((e>=0)&&(this.EZ[e]>3))&&(this.EZ[e]<26)){this.heliFire=0.75;
this.Launch(this.HeliX+(((this.rnd.Next(0,2)*2)-1)*0.7),5.6,this.HeliZ+0.5,this.EX[e],this.EZ[e],pow*2.2,1.9,2);
}
else {if((this.Boss!=null)&&(this.Boss.State!==3)){this.heliFire=0.75;
this.Launch(this.HeliX,5.6,this.HeliZ+0.5,this.Boss.X,this.Boss.Z,pow*2.5,1.9,2);
}
}}
}
}
Powers(dt){if(this.ShieldT>0){this.ShieldT-=dt;
let r=this.Radius+0.9;
for(let i=this.N-1;i>=0;i--){let dx=this.EX[i]-this.X,dz=this.EZ[i]+0.4;
if(Sim.Len(dx,dz)<(r+0.5)){this.Emit(19,this.EX[i],1,this.EZ[i],0,0);
this.Kill(i,dx*3,7);
}
}
}
if(this.LaserT>0){let z0=this.LaserZ;
this.LaserT-=dt;
this.LaserZ=1.5+((1-(Math.max(0,this.LaserT)/1.3))*27);
for(let i=this.N-1;i>=0;i--){if(((this.EZ[i]>(z0-0.5))&&(this.EZ[i]<=this.LaserZ))&&(!this.Hidden(i))){this.EHp[i]-=this.Dps*3;
this.EHit[i]=0.2;
if(this.EHp[i]<=0){this.Kill(i,this.R((-2),2),6);
}}
}for(const t of this.Items){if(((t.Solid&&(!t.Used))&&(t.Z>z0))&&(t.Z<=this.LaserZ)){this.HurtItem(t,this.Dps*1.2);
}}if((((this.Boss!=null)&&(this.Boss.State!==3))&&(this.Boss.Z>z0))&&(this.Boss.Z<=this.LaserZ)){this.HurtBoss(this.Dps*2.5,this.Boss.X,2,this.Boss.Z-1);
}}
if((this.Boss!=null)&&(this.Boss.State===3)){return;
}if(this.Lv.Tank){this.tankT-=dt;
if(this.tankT<=0){let tk=this.TankX;
let tx,tz,any;this.Aim(tk,2,3.2,26,{set v(_){tx=_},get v(){return tx}},{set v(_){tz=_},get v(){return tz}},{set v(_){any=_},get v(){return any}});
if(any){this.tankT=2.4;
this.TankYaw=Sim.Deg(tx-tk,tz-1);
this.TankKick=1;
this.Launch(tk+((Math.sin(this.TankYaw*0.01745))*2.2),1.3,4.6,tx,tz,this.ApcPow*6,2.4,0);
}
}
this.TankKick=Math.max(0,this.TankKick-(dt*3));
}
if((this.Lv.Jet&&((this.jetT-=dt)<=0))&&(this.N>6)){this.jetT=15;
this.JetT=0.001;
}
{if(this.JetT>0){let a=this.JetT;
this.JetT+=dt;
for(let k=0;k<6;k++){let q=0.75+(k*0.09);
if((a<q)&&(this.JetT>=q)){this.Blast((this.R((-2),2)*this.K)-(this.Lv.Siege?(this.LaneSide*1.4):0),7+(k*2.7),this.ApcPow*9,2.6,2);
}}
if(this.JetT>2.4){this.JetT=0;
}}
}
}
get TankX(){return this.Lv.Siege?this.Edge((this.Lv.Apc||this.Lv.Hmg)?2.4:0.8):(this.RoadHalf-0.7)}
Laser(){this.LaserT=1.3;
this.LaserZ=1.5;
this.Emit(28,this.X,1,2,0,0);
}
Blast(x,z,dmg,rad,why){this.Emit(11,x,0.4,z,rad*0.62,why);
for(let e=this.N-1;e>=0;e--){let dx=this.EX[e]-x,dz=this.EZ[e]-z,d=Sim.Len(dx,dz);
if((d<rad)&&(!this.Hidden(e))){this.EShield[e]=0;
this.EHp[e]-=dmg;
this.EHit[e]=0.18;
if(this.EHp[e]<=0){this.Kill(e,(dx/(d+0.2))*5,((dz/(d+0.2))*4)+1.5);
}}
}
for(let q=this.Items.length-1;q>=0;q--){let t=this.Items[q];
if((t.Solid&&(!t.Used))&&(Sim.Len(t.X-x,t.Z-z)<(rad+0.8))){this.HurtItem(t,dmg*0.5);
}}
if(((this.Boss!=null)&&(this.Boss.State!==3))&&(Sim.Len(this.Boss.X-x,this.Boss.Z-z)<(rad+1.3))){this.HurtBoss(dmg,x,1,z);
}}
Revive(troops){this.Over=false;
this.OverT=0;
this.wound=0;
this.Troops=Math.max(this.Troops,troops);
this.Figures=Math.min(this.Troops,this.MaxFigures);
for(let i=this.N-1;i>=0;i--){if(this.EZ[i]<14){this.Kill(i,this.R((-2),2),7);
}}this.ShieldT=4;
if((this.Boss!=null)&&(this.Boss.State!==3)){this.Boss.Z=Math.max(this.Boss.Z,16);
this.Boss.State=0;
}
this.Emit(11,this.X,0.4,5,2,0);
this.Emit(26,this.X,0,0,this.Rank,0);
}
MoveShots(dt){for(let i=this.Shots.length-1;i>=0;i--){let s=this.Shots[i];
let ox=s.X,oz=s.Z;
s.X+=s.VX*dt;
s.Y+=s.VY*dt;
s.Z+=s.VZ*dt;
s.Life-=dt;
let dead=s.Life<=0;
if(s.Kind>=3){s.VY-=14*dt;
s.Z-=(this.RunNow-(this.Pace*0.5))*dt;
if(!dead){this.Shots[i]=s;
continue;}
$rm(this.Shots,i);
this.Emit((s.Kind===3)?32:36,s.X,0,s.Z,s.Rad,0);
let hit=0;
for(let f=0;f<this.Figures;f++){if(Sim.Len(this.PX[f]-s.X,this.PZ[f]-s.Z)<s.Rad){hit++;
}}if((hit>0)&&(!this.Over)){if(s.Kind===3){this.Bite(3);
}else {this.Lose(Math.min(4,Math.trunc(((hit*Math.max(1,Math.trunc(this.Troops/Math.max(1,this.Figures))))+1)/2)));
}}
continue;}
if(s.Kind===1){if(dead){let on=(this.Boss!=null)&&(Sim.Len(this.Boss.X-s.X,this.Boss.Z-s.Z)<(s.Rad+1.3));
for(let e=0;((e<this.N)&&(s.Why>0))&&(!on);e++){on=Sim.Len(this.EX[e]-s.X,this.EZ[e]-s.Z)<s.Rad;
}this.Emit(11,s.X,0.4,s.Z,s.Rad*0.62,on?s.Why:0);
for(let e=this.N-1;e>=0;e--){let dx=this.EX[e]-s.X,dz=this.EZ[e]-s.Z,d=Sim.Len(dx,dz);
if((d<s.Rad)&&(!this.Hidden(e))){this.EShield[e]=0;
this.EHp[e]-=s.Dmg;
this.EHit[e]=0.18;
if(this.EHp[e]<=0){this.Kill(e,(dx/(d+0.2))*5,((dz/(d+0.2))*4)+1.5);
}}
}
for(const t of this.Items){if((t.Solid&&(!t.Used))&&(Sim.Len(t.X-s.X,t.Z-s.Z)<(s.Rad+0.8))){this.HurtItem(t,s.Dmg);
}}if(((this.Boss!=null)&&(this.Boss.State!==3))&&(Sim.Len(this.Boss.X-s.X,this.Boss.Z-s.Z)<(s.Rad+1.3))){this.HurtBoss(s.Dmg,s.X,s.Y,s.Z);
}$rm(this.Shots,i);
}
else {this.Shots[i]=s;
}continue;}
for(const t of this.Items){if(((((!t.Used)&&t.Solid)&&(s.Z>(t.Z-0.8)))&&(oz<(t.Z+0.5)))&&(Math.abs(s.X-t.X)<t.Half)){dead=true;
this.HurtItem(t,(s.Kind===2)?(s.Dmg*2.6):((this.Weapon===2)?(s.Dmg*1.25):s.Dmg));
this.Emit(0,s.X,s.Y,t.Z-0.85,1,s.Dmg);
break;}
}if(((((!dead)&&(this.Boss!=null))&&(this.Boss.State!==3))&&(Math.abs(s.X-this.Boss.X)<1.45))&&(s.Z>(this.Boss.Z-0.8))){dead=true;
this.HurtBoss((s.Kind===2)?(s.Dmg*1.8):((this.Weapon===2)?(s.Dmg*1.25):s.Dmg),s.X,s.Y+0.6,this.Boss.Z-0.8);
}
if(!dead){let c=this.CellOf(s.X,s.Z);
if(c>=0){for(let r=(-1);(r<=1)&&(!dead);r++){for(let k=(-1);(k<=1)&&(!dead);k++){let cc=(c+(r*24))+k;
if((cc<0)||(cc>=(3072))){continue;}for(let e=this.head[cc];e>=0;e=this.next[e]){if((((((e<this.N)&&(this.ESeed[e]!==s.Last))&&(Math.abs(this.EX[e]-s.X)<((this.EKind[e]===7)?0.8:((s.Kind===2)?0.55:0.36))))&&(this.EZ[e]>(oz-0.4)))&&(this.EZ[e]<(s.Z+0.35)))&&(!this.Hidden(e))){dead=s.Pierce--<=0;
s.Last=this.ESeed[e];
if(this.EShield[e]>0){this.EShield[e]-=s.Dmg;
this.EHit[e]=0.05;
dead=true;
this.Emit(0,this.EX[e],s.Y,this.EZ[e]-0.5,2,s.Dmg);
if(this.EShield[e]<=0){this.Emit(5,this.EX[e],1,this.EZ[e],0,2);
}break;}
this.EHp[e]-=s.Dmg;
if(this.EHit[e]<0.09){this.EZ[e]+=(this.EKind[e]===7)?0:((this.EKind[e]===3)?0.05:0.13);
}this.EHit[e]=0.16;
this.Emit(0,this.EX[e],s.Y,this.EZ[e]-0.25,0,s.Dmg);
if(this.EHp[e]<=0){this.Kill(e,(s.VX*0.05)+this.R((-1.3),1.3),this.R(4.5,7.5));
this.BuildGrid();
}
break;}
}}
}}}
if(dead){$rm(this.Shots,i);
}else {this.Shots[i]=s;
}}
}
HurtItem(t,d){t.Hp-=d;
t.Shake=1;
if(t.Hp>0){return;
}t.Hp=0;
t.Used=true;
t.T=0;
if(t.Kind===1){this.Emit(5,t.X,0.7,t.Z,0,0);
this.Give(t);
return;
}
t.Lost=true;
this.bangs.push(Object.assign(new Sim.Bang(),{X:t.X,Z:t.Z,Dmg:this.Dps*((t.Kind===3)?0.9:1.6),Why:1,Rad:(t.Kind===3)?2.6:3.4,T:(t.Kind===3)?0.05:0}));
if(t.Kind===5){this.Coins+=10;
this.Killed+=3;
this.Emit(5,t.X,0.7,t.Z,0,3);
}
}
HurtBoss(d,x,y,z){let b=this.Boss;
let floor=(!b.Awake)?0.9:((b.Hits<1)?0.62:((b.Hits<2)?0.4:((b.Hits<3)?0.2:0)));
if(b.Hp<(b.MaxHp*floor)){d*=0.12;
}
// A big hit or unusually strong loadout must not end the fight before the third attack.
b.Hp=(!b.Awake||b.Hits<3)?Math.max(1,b.Hp-d):b.Hp-d;
b.HitT=0.15;
this.Emit(16,x,y,z,0,d);
if(b.Hp>0){return;
}b.State=3;
b.DeadT=0;
this.Emit(17,b.X,2,b.Z,0,0);
}
get BossFull(){return Math.max(300,((this.Dps*((this.Lv.N>1)?Sim.BossTime:(Sim.BossTime*0.8)))*this.Lv.BossHp)*(this.Lv.Siege?0.8:1))}
BossCome(){this.Boss=Object.assign(new Boss(),{Z:66,X:this.Lv.Siege?(this.LaneSide*((-1.5))):0,Type:this.Lv.Boss});
this.Boss.Hp=this.Boss.MaxHp=this.BossFull;
this.Emit(13,this.Boss.X,3,this.Boss.Z,2,0);
}
MoveBoss(dt){let b=this.Boss;
b.HitT=Math.max(0,b.HitT-dt);
b.Z-=this.RunNow*dt;
b.Clock+=dt;
if(b.State===3){b.DeadT+=dt;
b.Y=Math.max(0,b.Y-(9*dt));
if((b.DeadT<0.7)&&(b.Z<7.5)){b.Z+=(8*(0.7-b.DeadT))*dt;
}return;
}
if(this.Over){b.Pace=0;
return;
}
let ox=b.X,oz=b.Z;
this.Think(b,dt);
let vx=(b.X-ox)/Math.max(dt,0.001),vz=(b.Z-oz)/Math.max(dt,0.001),v=Sim.Len(vx,vz);
let lo=1.2-this.RoadHalf,hi=this.RoadHalf-1.2;
if(this.Lv.Siege){if(this.LaneSide>0){hi=this.LaneEdge-1.1;
}else {lo=1.1-this.LaneEdge;
}}
b.X=Math.max(lo,Math.min(hi,b.X));
b.Pace+=(((((b.State===0)||(b.State===5))||(b.State===7))?v:0)-b.Pace)*Math.min(1,dt*8);
b.Walk+=Math.min(v,14)*dt;
let face=((b.State===1)||(b.State===2))?b.AimX:(((b.State===4)||(b.State===5))?b.AimX:this.X);
b.Yaw=Sim.Turn(b.Yaw,180-Math.max((-40),Math.min(40,Sim.Deg(face-b.X,Math.max(2.5,b.Z)))),Math.min(1,dt*6));
if(b.Pace>1.5){b.StepT+=v*dt;
if(b.StepT>2.6){b.StepT=0;
this.Emit(14,b.X,0,b.Z,9,0);
}
for(let i=0;i<this.N;i++){let dx=this.EX[i]-b.X,dz=this.EZ[i]-b.Z;
if(((this.EKind[i]!==7)&&(Math.abs(dz)<1.6))&&(Math.abs(dx)<1.4)){this.EX[i]+=(((dx>0)?1:((-1)))*5)*dt;
}}
}
}
Hurt(x,z,rad){let hit=0;
for(let f=0;f<this.Figures;f++){if(Sim.Len(this.PX[f]-x,(this.PZ[f]+0.4)-z)<rad){hit++;
}}return hit;
}
Cost(hit,max){if(hit>0){this.Lose(Math.min(max,Math.trunc(((hit*Math.max(1,Math.trunc(this.Troops/Math.max(1,this.Figures))))+1)/2)));
}}
Think(b,dt){b.T+=dt;
b.Cool-=dt;
let rage=b.Mad?1.25:1;
if((b.Awake&&(!b.Mad))&&(b.Hp<(b.MaxHp*0.45))){b.Mad=true;
this.Emit(13,b.X,3,b.Z,1,0);
}
if(b.State===1){if(b.T>(1.05/rage)){this.Strike(b);
}return;
}
if(b.State===2){if(b.T>0.8){b.State=0;
b.T=0;
b.Cool=b.Mad?0.15:0.4;
}
return;
}
if(b.State===6){if(b.T>1.15){b.State=0;
b.T=0;
b.Cool=0;
}
return;
}
if(b.State===4){b.X+=(b.AimX-b.X)*Math.min(1,dt*4);
if(b.T>0.85){b.State=5;
b.T=0;
b.FromX=b.X;
b.FromZ=b.Z;
}
return;
}
if(b.State===5){this.Rush(b,dt);
return;
}
if(b.State===7){b.Z=Math.max(3.1,b.Z-(1.1*dt));
if((b.T>0.5)&&(b.Throws>0)){b.T=0;
b.Throws--;
this.Lob(4,(b.X+(b.Throws&1))-0.5,4.4,b.Z-1,this.X+(((b.Throws%3)-1)*2.3),0.1,1.15,1.5);
if(b.Throws===0){b.Hits++;
}}
if((b.Throws===0)&&(b.T>0.7)){b.State=0;
b.T=0;
b.Cool=0.3;
}
return;
}
if(!b.Awake){let last=0;
if(!this.Lv.Siege){for(const t of this.Items){if((((!t.Used)&&(t.Kind!==6))&&(t.Kind!==7))&&(t.Z>last)){last=t.Z;
}}}let v=this.Lv.Siege?2.9:(this.bossClear?5:((b.Z>(last+24))?2.6:((b.Z>(last+13))?1.4:0.5)));
this.Step1(b,v,0.5,dt);
if(this.bossClear&&(b.Z<27)){b.Awake=true;
let k=b.Hp/b.MaxHp;
b.MaxHp=Math.max(b.MaxHp,this.BossFull);
b.Hp=b.MaxHp*k;
b.State=6;
b.T=0;
this.Emit(13,b.X,3,b.Z,0,0);
}
return;
}
if((!b.Opened)&&(b.Z<((b.Type===0)?13:((b.Type===1)?17:21)))){b.Opened=true;
if(b.Type===2){b.State=7;
b.T=0.1;
b.Throws=b.Mad?4:3;
}
else {this.Aim2(b);
}return;
}
if(b.Z>3.2){this.Step1(b,(b.Z>12)?5.2:(3.6*rage),2.4,dt);
return;
}
if(b.Cool>0){this.Step1(b,0,2,dt);
return;
}
if(((b.Type===2)&&b.Mad)&&((b.Hits%3)===2)){b.State=7;
b.T=0.1;
b.Throws=3;
return;
}
b.State=1;
b.T=0;
b.Atk=((b.Hits%2)===0)?0:1;
b.AimZ=0.1;
b.AimX=(b.Atk===1)?((((this.X>=(b.X*0.3))?1:((-1)))*this.RoadHalf)*0.5):this.X;
this.Emit(14,b.X,3,b.Z,0,0);
}
Aim2(b){b.State=4;
b.T=0;
b.Atk=(b.Type===0)?2:3;
b.AimX=Math.max(1.4-this.RoadHalf,Math.min(this.RoadHalf-1.4,this.X));
b.AimZ=0.2;
this.Emit(14,b.X,3,b.Z,0,0);
}
Step1(b,v,side,dt){b.Z=Math.max(3.1,b.Z-(v*dt));
let d=this.X-b.X;
if(Math.abs(d)>0.5){b.X+=Math.max((- side)*dt,Math.min(side*dt,d-(Math.sign(d)*0.5)));
}}
Strike(b){b.State=2;
b.T=0;
b.Hits++;
if(b.Atk===1){let c=0;
for(let f=0;f<this.Figures;f++){if(Math.abs(this.PX[f]-b.AimX)<((this.RoadHalf*0.5)-0.15)){c++;
}}this.Emit(15,b.AimX,0,0.4,2.6,1);
this.Cost(c,5);
}
else {this.Emit(15,b.AimX,0,b.AimZ,2.2,0);
this.Cost(this.Hurt(b.AimX,b.AimZ,2.2),7);
}
}
Rush(b,dt){if(b.Atk===2){let k=Math.min(1,b.T/0.8);
b.X=b.FromX+((b.AimX-b.FromX)*k);
b.Z=b.FromZ+((3.1-b.FromZ)*k);
b.Y=((11.6)*k)*(1-k);
if(k<1){return;
}b.Y=0;
b.State=2;
b.T=0.1;
b.Hits++;
this.Emit(15,b.AimX,0,0.6,2.7,0);
this.Cost(this.Hurt(b.AimX,0.4,2.5),7);
return;
}
b.Z-=14*dt;
b.X+=(b.AimX-b.X)*Math.min(1,dt*6);
if(b.Z>2.9){return;
}let c=0;
for(let f=0;f<this.Figures;f++){if(Math.abs(this.PX[f]-b.X)<1.5){c++;
}}b.Z=2.9;
b.State=2;
b.T=0.1;
b.Hits++;
this.Emit(15,b.X,0,0.2,2.2,0);
this.Cost(c,7);
}
Drift(dt){for(let i=this.Shots.length-1;i>=0;i--){let q=this.Shots[i];
q.Life-=dt*(this.Won?3:1);
q.X+=q.VX*dt;
q.Y+=q.VY*dt;
q.Z+=q.VZ*dt;
if((q.Life<=0)||(q.Kind>=3)){$rm(this.Shots,i);
}else {this.Shots[i]=q;
}}
}
Collapse(){let r=(this.Boss.DeadT-0.15)*20;
for(let i=this.N-1;i>=0;i--){let dx=this.EX[i]-this.Boss.X,dz=this.EZ[i]-this.Boss.Z,d=Sim.Len(dx,dz);
if(d<r){this.Kill(i,(dx/(d+0.3))*5,((dz/(d+0.3))*5)+1);
}}
}
}
Sim.Bang=class{
constructor(){this.X=0;this.Z=0;this.Dmg=0;this.Rad=0;this.T=0;this.Why=0;}
};
Sim.body=[1,0.97,1,1.08,1.15,1.3];
Sim.rankDmg=[1,1,1.7,2.6,4,5.6];
Sim.SiegeHp=4.2;
Sim.BossTime=13;
class Clip{
constructor(s,c,v,l){this.Start=0;this.Count=0;this.Speed=0;this.Loop=false;
this.Start=s;
this.Count=c;
this.Speed=v;
this.Loop=l;
}
}
class Clips{
constructor(){}
}
Clips.Fire=new Clip(0,5,0,true);
Clips.RunF=new Clip(6,15,3.6,true);
Clips.RunL=new Clip(22,15,3.6,true);
Clips.RunR=new Clip(38,15,3.6,true);
Clips.RunB=new Clip(54,15,3.6,true);
Clips.Die=new Clip(70,62,0,false);
Clips.Cheer=new Clip(133,90,0,true);
Clips.Aim=new Clip(224,25,0,true);
Clips.Walk=new Clip(0,81,0.36,true);
Clips.Run=new Clip(82,16,3.2,true);
Clips.Attack=new Clip(99,46,0,true);
Clips.Fall=new Clip(146,56,0,false);
Clips.GiantWalk=new Clip(0,29,1.2,true);
Clips.GiantSlam=new Clip(30,54,0,false);
Clips.GiantDie=new Clip(85,93,0,false);
Clips.GiantRun=new Clip(179,16,2.8,true);
Clips.GiantSmash=new Clip(196,41,0,false);
Clips.GiantRoar=new Clip(238,41,0,false);
class Fx{
constructor(){this.ps=[];this.flat=new Fx.Sheet("fx",1000,4,4);this.sheet=new Fx.Sheet("fx",1800,4,4);this.digits=new Fx.Sheet("digits",700,8,2);this.icons=new Fx.Sheet("gains",60,4,4);this.Scroll=0;this.right=Vector3.right;this.up=Vector3.up;this.fwd=Vector3.forward;this.dmg=[];
this.flat.Mat.renderQueue=2990;
this.sheet.Mat.renderQueue=3000;
this.digits.Mat.renderQueue=3005;
this.icons.Mat.renderQueue=3004;
}
get Alive(){return this.ps.length}
SetCamera(cam){this.right=cam.right;
this.up=cam.up;
this.fwd=cam.forward;
}
Ground(x,z,sx,sz,cell,c,add,y){this.flat.Quad(new Vector3(x,y,z),new Vector3(sx,0,0),new Vector3(0,0,sz),cell,c,add,1);}
Bill(p,size,cell,c,add){this.sheet.Quad(p,Vector3.op_Multiply$Vector3_Single(this.right,size),Vector3.op_Multiply$Vector3_Single(this.up,size),cell,c,add,1);}
Icon(p,size,cell,c){this.icons.Quad(p,Vector3.op_Multiply$Vector3_Single(this.right,size),Vector3.op_Multiply$Vector3_Single(this.up,size),cell,c,0,1);}
Panel(p,w,h,c,add){this.flat.Quad(p,new Vector3(w,0,0),new Vector3(0,h,0),14,c,add,1);}
Line(a,b,w,cell,c,add){let d=Vector3.op_Subtraction(b,a),s=Vector3.op_Multiply$Vector3_Single(Vector3.Cross(d,this.fwd).normalized,w);
this.sheet.Quad(Vector3.op_Multiply$Vector3_Single((Vector3.op_Addition(a,b)),0.5),s,Vector3.op_Multiply$Vector3_Single(d,0.5),cell,c,add,1);
}
Number(s,p,h,r,u,c){let w=h*0.62,x=((- (s.length-1))*w)*0.5;
for(const ch of s){let k=((ch>="0")&&(ch<="9"))?(ch-"0"):((ch==="+")?10:((ch==="-")?11:((ch==="x")?12:13)));
this.digits.Quad(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(r,x)),Vector3.op_Multiply$Vector3_Single(r,(h*0.5)),Vector3.op_Multiply$Vector3_Single(u,(h*0.5)),k,c,0,1);
x+=w;
}
}
Add(pos,vel,size,grow,life,cell,a,b,add,grav,mode,stretch,spin){if(this.ps.length>850){return;
}this.ps.push(Object.assign(new Fx.P(),{Pos:pos,Vel:vel,Size:size,Grow:grow,Life:life,Cell:cell,A:a,B:b,Add:add,Grav:grav,Mode:mode,Stretch:stretch,Rot:Random.value*360,Spin:spin}));
}
static R(a,b){return Random.Range$Single_Single(a,b);}
Boom(p,r){this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.5)),Vector3.zero,r*2.4,r*3,0.2,0,new Color(1,0.8,0.45,1),new Color(1,0.4,0.1,0),1,0,0,0,0);
this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.5)),Vector3.zero,r*1.1,r*2,0.09,7,new Color(1,0.95,0.8,1),new Color(1,0.7,0.3,0),1,0,0,0,0);
for(let i=0;i<12;i++){let a=Fx.R(0,6.28),q=Fx.R(0.2,1)*r;
this.Add(Vector3.op_Addition(p,new Vector3((Mathf.Cos(a)*q)*0.5,Fx.R(0.2,0.8)*r,(Mathf.Sin(a)*q)*0.5)),new Vector3(Mathf.Cos(a)*Fx.R(0.6,2.4),Fx.R(1.2,4.2),Mathf.Sin(a)*Fx.R(0.6,2.4)),r*Fx.R(0.3,0.6),r*1.5,Fx.R(0.35,0.75),2+(i&1),Fx.hot,Fx.red,0.8,0,0,0,Fx.R((-140),140));
}
for(let i=0;i<7;i++){this.Add(Vector3.op_Addition(p,new Vector3(Fx.R((-0.6),0.6)*r,Fx.R(0.3,1),Fx.R((-0.5),0.5)*r)),new Vector3(Fx.R((-0.8),0.8),Fx.R(1.5,3.4),Fx.R((-0.5),0.5)),r*Fx.R(0.4,0.7),r*1.1,Fx.R(1,1.9),4+(i&1),Fx.smokeA,Fx.smokeB,0,0,0,0,Fx.R((-40),40));
}this.Sparks(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.3)),16,Fx.hot,9);
this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.05)),Vector3.zero,r*0.4,r*8,0.34,6,new Color(1,0.75,0.4,1),new Color(1,0.4,0.1,0),1,0,1,0,0);
this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.04)),Vector3.zero,r*1.1,0,4,13,new Color(0.05,0.035,0.03,0.75),new Color(0.05,0.035,0.03,0),0,0,1,0,0);
}
Sparks(p,n,c,v){for(let i=0;i<n;i++){this.Add(p,Vector3.op_Multiply$Vector3_Single(new Vector3(Fx.R((-1),1),Fx.R(0.2,1.1),Fx.R((-1),1)),v),0.05,0,Fx.R(0.25,0.55),1,c,new Color(c.r,c.g*0.5,c.b*0.3,0),1,14,2,0.06,0);
}}
Blood(p,n){for(let i=0;i<n;i++){this.Add(Vector3.op_Addition(p,new Vector3(Fx.R((-0.15),0.15),Fx.R((-0.2),0.2),0)),new Vector3(Fx.R((-1.2),1.2),Fx.R(0.2,1.6),Fx.R((-0.3),1.6)),Fx.R(0.1,0.22),0.8,Fx.R(0.18,0.36),4+(i&1),Fx.blood,Fx.blood0,0,3,0,0,Fx.R((-90),90));
}}
EnemyDie(p){this.Blood(p,5);
for(let i=0;i<5;i++){this.Add(p,new Vector3(Fx.R((-2.5),2.5),Fx.R(1,4.5),Fx.R(1,6)),0.045,0,Fx.R(0.3,0.55),12,new Color(0.55,0.03,0.02,1),new Color(0.3,0.02,0.02,0.8),0,13,2,0.05,0);
}this.Add(new Vector3(p.x,0.035,p.z),Vector3.zero,Fx.R(0.3,0.5),0.05,5,13,new Color(0.36,0.03,0.025,0.6),new Color(0.3,0.03,0.02,0),0,0,1,0,0);
}
Bolt(p,v,c,k){let d=v.normalized;
this.Line(Vector3.op_Subtraction(p,Vector3.op_Multiply$Vector3_Single(Vector3.op_Multiply$Vector3_Single(d,2.5),k)),Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.op_Multiply$Vector3_Single(d,0.5),k)),0.3*k,15,new Color(c.r,c.g,c.b,0.95),1);
this.Line(Vector3.op_Subtraction(p,Vector3.op_Multiply$Vector3_Single(Vector3.op_Multiply$Vector3_Single(d,1.7),k)),Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.op_Multiply$Vector3_Single(d,0.34),k)),0.17*k,15,new Color(1,1,1,1),1);
}
Splash(p,c,k){this.Add(p,Vector3.zero,0.62*k,2.5,0.07,11,new Color(1,1,1,1),new Color(c.r,c.g,c.b,0.4),1,0,0,0,200);
this.Add(p,Vector3.zero,0.7*k,1,0.1,0,new Color(c.r,c.g,c.b,0.85),new Color(c.r,c.g,c.b,0),1,0,0,0,0);
for(let i=0;i<4;i++){this.Add(p,new Vector3(Fx.R((-1),1)*6,Fx.R(0.2,1.3)*5,Fx.R((-1.2),(-0.2))*6),0.06*k,0,Fx.R(0.12,0.3),1,new Color(0.95,0.98,1,1),new Color(c.r,c.g,c.b,0),1,16,2,0.06,0);
}}
Muzzle(p,yaw,s,c){let a=yaw*0.01745329;
let d=new Vector3(Mathf.Sin(a),0,Mathf.Cos(a));
let q=s*Fx.R(0.8,1.25);
this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(d,0.15)),Vector3.zero,0.52*q,3,0.045,11,new Color(1,1,0.96,1),new Color(c.r,c.g,c.b,0.5),1,0,0,0,0);
this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(d,0.1)),Vector3.op_Multiply$Vector3_Single(d,4),0.16*q,0,0.05,15,new Color(1,0.97,0.85,1),new Color(c.r,c.g,c.b,0.6),1,0,2,0.22*q,0);
this.Add(p,Vector3.zero,0.85*q,0,0.055,0,new Color(c.r,c.g,c.b,0.75),new Color(c.r,c.g,c.b,0),1,0,0,0,0);
if(Random.value<(0.5*s)){this.Add(Vector3.op_Subtraction(p,Vector3.op_Multiply$Vector3_Single(d,0.55)),new Vector3(d.z*Fx.R(1.6,2.6),Fx.R(2,3.2),((- d.x)*2)-Fx.R(0,0.8)),0.035,0,0.75,12,new Color(1,0.78,0.32,1),new Color(0.85,0.55,0.2,1),0.25,13,2,0.03,0);
}if(Random.value<(0.3*s)){this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(d,0.3)),Vector3.op_Addition(Vector3.op_Multiply$Vector3_Single(d,1.5),Vector3.op_Multiply$Vector3_Single(Vector3.up,0.6)),0.1*s,0.9,0.5,4,new Color(0.75,0.75,0.75,0.25),new Color(0.7,0.7,0.7,0),0,0,0,0,0);
}}
Damage(p,v,item){for(let i=this.dmg.length-1;i>=0;i--){let d=this.dmg[i];
if(((d.T<0.11)&&(Mathf.Abs(d.P.x-p.x)<0.7))&&(Mathf.Abs(d.P.z-p.z)<1.2)){d.V+=v;
d.T*=0.5;
this.dmg[i]=d;
return;
}
}
if(this.dmg.length>4){return;
}this.dmg.push(Object.assign(new Fx.Dmg(),{P:Vector3.op_Addition(p,new Vector3(Fx.R((-0.35),0.35),Fx.R(0.5,0.9),(-0.4))),V:v,X:Fx.R((-0.9),0.9),Big:(!item)&&(Random.value<0.12)}));
}
Damages(dt){for(let i=this.dmg.length-1;i>=0;i--){let d=this.dmg[i];
d.T+=dt;
if(d.T>0.55){$rm(this.dmg,i);
continue;}
d.P.x+=d.X*dt;
d.P.y+=(2.6-(d.T*5))*dt;
d.P.z-=this.Scroll*dt;
this.dmg[i]=d;
let pop=(d.T<0.08)?(1.5-(d.T*6)):1,al=Mathf.Min$Single_Single(1,(0.55-d.T)*5),h=((d.Big?0.5:0.34)*pop)*(1+(d.P.z*0.02));
this.Number($str(((Math.trunc((d.V*(d.Big?20:10))))+1)),d.P,h,this.right,this.up,d.Big?new Color(1,0.62,0.12,al):new Color(1,1,1,al));
}
}
Dust(p,r,c){this.Add(p,new Vector3(Fx.R((-0.6),0.6),Fx.R(0.3,1.1),Fx.R((-0.6),0.6)),r,r*1.6,Fx.R(0.5,1),4+((Random.value<0.5)?0:1),new Color(c.r,c.g,c.b,0.5),new Color(c.r,c.g,c.b,0),0,0,0,0,Fx.R((-40),40));
}
Zap(a,b,c,w){let q=a;
let n=6;
for(let i=1;i<=n;i++){let e=Vector3.op_Addition(a,Vector3.op_Multiply$Vector3_Single((Vector3.op_Subtraction(b,a)),(i/(n))));
if(i<n){e=Vector3.op_Addition(e,new Vector3(Fx.R((-0.3),0.3),Fx.R((-0.25),0.35),Fx.R((-0.3),0.3)));
}this.Add(q,Vector3.op_Multiply$Vector3_Single((Vector3.op_Subtraction(e,q)),1),w,0,Fx.R(0.09,0.16),12,c,new Color(c.r,c.g,c.b,0),1,0,4,1,0);
q=e;
}
this.Add(b,Vector3.zero,w*7,0,0.14,0,c,new Color(c.r,c.g,c.b,0),1,0,0,0,0);
}
LightPillar(p,c,r,n){for(let i=0;i<n;i++){let a=Fx.R(0,6.28),q=Mathf.Sqrt(Random.value)*r;
this.Add(Vector3.op_Addition(p,new Vector3(Mathf.Cos(a)*q,Fx.R(0.4,1.6),Mathf.Sin(a)*q)),new Vector3(0,Fx.R(2,5),0),Fx.R(0.1,0.3),0,Fx.R(0.4,0.9),12,c,new Color(c.r,c.g,c.b,0),1,0,3,Fx.R(1.4,3),0);
}
this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.06)),Vector3.zero,r*0.4,r*3,0.45,6,new Color(c.r,c.g,c.b,c.a*0.5),new Color(c.r,c.g,c.b,0),1,0,1,0,0);
this.Add(Vector3.op_Addition(p,Vector3.up),Vector3.zero,r*1.6,r,0.35,0,new Color(c.r,c.g,c.b,c.a*0.35),new Color(c.r,c.g,c.b,0),1,0,0,0,0);
}
Smash(p,r){this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.05)),Vector3.zero,r*1.15,0.1,3.2,8,new Color(0.06,0.04,0.04,0.95),new Color(0.06,0.04,0.04,0),0,0,1,0,0);
this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.06)),Vector3.zero,r*0.9,0.1,1.1,8,new Color(1,0.45,0.1,1),new Color(1,0.2,0,0),1,0,1,0,0);
this.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.08)),Vector3.zero,r*0.3,r*3.6,0.45,6,new Color(1,0.8,0.5,1),new Color(1,0.5,0.2,0),1,0,1,0,0);
this.Sparks(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.2)),22,Fx.hot,9);
for(let i=0;i<14;i++){let a=i*0.449;
this.Add(Vector3.op_Addition(p,new Vector3((Mathf.Cos(a)*r)*0.5,0.3,(Mathf.Sin(a)*r)*0.5)),new Vector3(Mathf.Cos(a)*3.4,Fx.R(0.6,1.8),Mathf.Sin(a)*3.4),0.7,1.4,Fx.R(0.6,1.1),4+(i&1),new Color(0.5,0.45,0.4,0.55),new Color(0.5,0.45,0.4,0),0,0,0,0,Fx.R((-50),50));
}
}
Tick(dt){this.Damages(dt);
for(let i=this.ps.length-1;i>=0;i--){let p=this.ps[i];
p.T+=dt;
if((p.Mode===4)&&(p.T<p.Life)){this.Line(p.Pos,Vector3.op_Addition(p.Pos,p.Vel),p.Size,p.Cell,Color.Lerp(p.A,p.B,p.T/p.Life),1);
this.ps[i]=p;
continue;}
if(p.T>=p.Life){this.ps[i]=this.ps[this.ps.length-1];
$rm(this.ps,this.ps.length-1);
continue;}
p.Vel.y-=p.Grav*dt;
p.Pos=Vector3.op_Addition(p.Pos,Vector3.op_Multiply$Vector3_Single(p.Vel,dt));
p.Pos.z-=this.Scroll*dt;
if((p.Grav>0)&&(p.Pos.y<0.05)){p.Pos.y=0.05;
p.Vel.y*=(-0.35);
p.Vel.x*=0.6;
p.Vel.z*=0.6;
}
p.Size+=p.Grow*dt;
p.Rot+=p.Spin*dt;
this.ps[i]=p;
let k=p.T/p.Life;
let c=Color.Lerp(p.A,p.B,k);
if(p.Mode===1){let a=p.Rot*0.01745329,s=Mathf.Sin(a)*p.Size,q=Mathf.Cos(a)*p.Size;
this.flat.Quad(p.Pos,new Vector3(q,0,s),new Vector3(- s,0,q),p.Cell,c,p.Add,1);
}
else {if(p.Mode===2){let e=Vector3.op_Addition(p.Pos,Vector3.op_Multiply$Vector3_Single(p.Vel,p.Stretch));
this.Line(p.Pos,e,p.Size,p.Cell,c,p.Add);
}
else {if(p.Mode===4){}
else {if(p.Mode===3){this.sheet.Quad(p.Pos,Vector3.op_Multiply$Vector3_Single(this.right,p.Size),Vector3.op_Multiply$Vector3_Single(Vector3.up,p.Stretch),p.Cell,c,p.Add,1);
}else {let a=p.Rot*0.01745329,s=Mathf.Sin(a),q=Mathf.Cos(a);
this.sheet.Quad(p.Pos,Vector3.op_Multiply$Vector3_Single((Vector3.op_Addition(Vector3.op_Multiply$Vector3_Single(this.right,q),Vector3.op_Multiply$Vector3_Single(this.up,s))),p.Size),Vector3.op_Multiply$Vector3_Single((Vector3.op_Subtraction(Vector3.op_Multiply$Vector3_Single(this.up,q),Vector3.op_Multiply$Vector3_Single(this.right,s))),p.Size),p.Cell,c,p.Add,1);
}
}}}}
}
Draw(){this.flat.Draw();
this.sheet.Draw();
this.icons.Draw();
this.digits.Draw();
}
Clear(){this.ps.length=0;
this.dmg.length=0;
}
}
Fx.P=class{
constructor(){this.Pos=new Vector3();this.Vel=new Vector3();this.Size=0;this.Grow=0;this.Rot=0;this.Spin=0;this.T=0;this.Life=0;this.Grav=0;this.Add=0;this.Stretch=0;this.Cell=0;this.Mode=0;this.A=new Color();this.B=new Color();}
};
Fx.Dmg=class{
constructor(){this.P=new Vector3();this.V=0;this.T=0;this.X=0;this.Big=false;}
};
Fx.hot=new Color(1,0.82,0.35,1);
Fx.orange=new Color(1,0.42,0.08,0.9);
Fx.red=new Color(0.8,0.12,0.02,0);
Fx.smokeA=new Color(0.22,0.19,0.18,0.6);
Fx.smokeB=new Color(0.3,0.28,0.27,0);
Fx.clear=new Color(1,1,1,0);
Fx.blood=new Color(0.3,0.03,0.02,0.85);
Fx.blood0=new Color(0.25,0.02,0.02,0);
class Sfx{
constructor(host){this.src=Array.from({length:8},()=>null);this.at=0;this.next=new Float32Array(24);this.On=true;this.Gun=null;this.Heavy=null;this.Zap=null;this.Groan=null;this.Hit=null;this.Coin=null;this.Good=null;this.Bad=null;this.Boom=null;this.Up=null;this.Roar=null;this.Smash=null;this.Win=null;this.Lose=null;this.Tap=null;this.Cannon=null;this.Hurt=null;this.Far=null;this.Flame=null;this.Launch=null;this.Wood=null;this.Clang=null;this.Crash=null;this.r=new Random(5);this.Size=1;this.Arm=0;this.mainT=0;this.Guns=null;
for(let i=0;i<this.src.length;i++){this.src[i]=host.AddComponent(AudioSource);
this.src[i].playOnAwake=false;
}
let low=0,low2=0,ph=0,ph2=0;
const N=()=>{return ((this.r.NextDouble())*2)-1;};
const LP=(k)=>{low+=(N()-low)*k;
return low;
};
const LP2=(k)=>{low2+=(LP(k)-low2)*k;
return low2;
};
const P=(f)=>{ph+=f/22050;
return Mathf.Sin(6.2832*ph);
};
const P2=(f)=>{ph2+=f/22050;
return Mathf.Sin(6.2832*ph2);
};
const S=(f,t)=>{return Mathf.Sin((6.2832*f)*t);};
const Bell=(f,t)=>{return (t<0)?0:((((S(f,t)+((0.35*S(f*2.01,t))*Mathf.Exp((- t)*9)))+((0.12*S(f*3.9,t))*Mathf.Exp((- t)*18)))*Mathf.Exp((- t)*5.5))*Mathf.Min$Single_Single(1,t*200));};
this.Gun=Sfx.Make(0.13,(t)=>(((((N()*0.55)*Mathf.Exp((- t)*90))+((LP(0.35)*1.5)*Mathf.Exp((- t)*34)))+((P(60+(90*Mathf.Exp((- t)*30)))*0.5)*Mathf.Exp((- t)*40)))*0.9));
this.Heavy=Sfx.Make(0.16,(t)=>((((N()*0.5)*Mathf.Exp((- t)*60))+((LP(0.25)*1.9)*Mathf.Exp((- t)*26)))+((P(45+(60*Mathf.Exp((- t)*30)))*0.7)*Mathf.Exp((- t)*26))));
this.Zap=Sfx.Make(0.5,(t)=>(((P(180+(900*Mathf.Exp((- t)*9)))*0.22)+(LP(0.5)*0.35))*Mathf.Exp((- t)*7)));
this.Groan=Sfx.Make(1.1,(t)=>((((LP2(0.12)*1.9)+(P(74-(10*t))*0.1))*Mathf.Sin(Mathf.Min$Single_Single(1,t/1.1)*3.14))*0.7));
this.Hit=Sfx.Make(0.09,(t)=>((LP(0.35)*Mathf.Exp((- t)*45))*0.9));
this.Coin=Sfx.Make(0.14,(t)=>(((S(1318,t)+(S(1976,t)*((t>0.04)?1:0)))*Mathf.Exp((- t)*28))*0.16));
this.Good=Sfx.Make(0.4,(t)=>(Bell(784,t)*0.3));
this.Bad=Sfx.Make(0.25,(t)=>((((P(150-(70*t))*0.5)+(LP(0.1)*0.8))*Mathf.Exp((- t)*14))*0.6));
this.Boom=Sfx.Make(0.6,(t)=>(((LP(0.12+(0.3*Mathf.Exp((- t)*16)))*2.2)+(P(38+(34*Mathf.Exp((- t)*9)))*0.8))*Mathf.Exp((- t)*7)));
this.Cannon=Sfx.Make(0.4,(t)=>(((LP(0.2)*1.6)+(P(50+(70*Mathf.Exp((- t)*14)))*0.8))*Mathf.Exp((- t)*12)));
this.Far=Sfx.Make(1.3,(t)=>{let k=0.03+(0.1*Mathf.Exp((- t)*6));
return ((LP2(k)*5.2)*Mathf.Min$Single_Single(1,t*28))*Mathf.Exp((- t)*3.6);
});
this.Flame=Sfx.Make(0.34,(t)=>((LP2(0.1)*3)*Mathf.Sin(3.14*Mathf.Min$Single_Single(1,t/0.34))));
this.Launch=Sfx.Make(0.4,(t)=>((LP(0.3)*1.4)*Mathf.Exp((- t)*9)));
this.Wood=Sfx.Make(0.4,(t)=>(((LP(0.4)*1.4)+(P(110)*0.4))*Mathf.Exp((- t)*18)));
this.Clang=Sfx.Make(0.2,(t)=>(((S(920,t)+S(1470,t))*0.3)*Mathf.Exp((- t)*30)));
this.Crash=Sfx.Make(0.7,(t)=>((LP(0.3)*1.8)*Mathf.Exp((- t)*7)));
this.Up=Sfx.Make(0.75,(t)=>(((((N()*0.5)*Mathf.Exp((- t)*95))+((LP(0.5)*0.7)*Mathf.Exp((- t)*50)))+((t>0.11)?(((N()*0.42)*Mathf.Exp((- (t-0.11))*80))+((S(1900,t)*0.08)*Mathf.Exp((- (t-0.11))*60))):0))+(Bell(659,t-0.16)*0.26)));
this.Roar=Sfx.Make(1.4,(t)=>(((LP2(0.16)*2.1)+(P(58-(14*t))*0.16))*Mathf.Sin(Mathf.Pow(Mathf.Min$Single_Single(1,t/1.4),0.6)*3.14)));
this.Smash=Sfx.Make(0.9,(t)=>(((LP(0.08+(0.3*Mathf.Exp((- t)*20)))*2.4)+(P(44)*0.8))*Mathf.Exp((- t)*5.5)));
this.Hurt=Sfx.Make(0.14,(t)=>((LP(0.3)*0.8)*Mathf.Exp((- t)*26)));
this.Tap=Sfx.Make(0.06,(t)=>((S(700,t)*Mathf.Exp((- t)*60))*0.3));
this.Win=Sfx.Make(1.5,(t)=>(((Bell(587,t)+(0.6*Bell(880,t)))*0.24)+((LP2(0.3)*0.1)*Mathf.Exp((- t)*4))));
this.Lose=Sfx.Make(1,(t)=>(((P(82-(26*t))*0.3)+(LP2(0.1)*2))*Mathf.Exp((- t)*3.4)));
}
static Make(len,f){let n=Math.trunc((len*22050));
let d=new Float32Array(n);
for(let i=0;i<n;i++){let t=i/(22050),e=Mathf.Min$Single_Single(1,(n-i)/200)*Mathf.Min$Single_Single(1,i/30);
d[i]=Mathf.Clamp$Single_Single_Single(f(t)*e,(-1),1);
}
let c=AudioClip.Create("sfx",n,1,22050,false);
c.SetData(d,0);
return c;
}
Play(c,vol,slot,gap,pitch){if((!this.On)||(Time.unscaledTime<this.next[slot])){return;
}this.next[slot]=Time.unscaledTime+gap;
let s=this.src[this.at=(this.at+1)%this.src.length];
s.pitch=pitch*Random.Range$Single_Single(0.94,1.06);
s.PlayOneShot(c,vol);
}
Shoot(rank){let now=Time.unscaledTime,grow=Mathf.Min$Single_Single(1,this.Size/25),vol=(0.165-(0.008*(rank-1)))+(0.015*grow),pitch=(this.Arm===1)?0.84:((this.Arm===2)?0.9:((this.Arm===3)?1.1:1));
let c=(this.Guns!=null)?this.Guns[Mathf.Clamp$Int32_Int32_Int32(rank,1,this.Guns.length)-1]:this.Gun;
if((now-this.mainT)>0.064){this.mainT=now;
this.Play(c,vol*Random.Range$Single_Single(0.86,1.08),0,0,pitch);
}
else {if((this.Size>=5)&&((now-this.mainT)>0.022)){this.Play(c,vol*(0.25+(0.1*grow)),1,(this.Size>=16)?0.15:0.24,pitch*1.07);
}}}
OnEvent(e){switch(e.Type){case 8:{if(e.B<9){this.Shoot(Math.trunc(e.B));
}break;}
case 5:{if(e.B<2){this.Play(this.Wood,0.22,22,0.15,1);
}break;}
case 11:{if(e.B===1){this.Play(this.Boom,0.28,10,0.5,1);
}else {if(e.B===2){this.Play(this.Far,Random.Range$Single_Single(0.11,0.15),11,1.4,1);
}}break;}
}
}
Click(){this.Play(this.Tap,0.3,20,0.03,1);}
}
class Street{
constructor(){this.B=Array.from({length:69},()=>null);this.wall=null;this.prop=null;this.leaf=null;this.theme=0;this.Half=3.4;this.o=0;
this.wall=Art.Wall("street");
this.leaf=Art.Leaf();
this.prop=Art.Prop(Color.white);
this.prop.SetFloat("_Glow",0.9);
this.prop.SetColor("_DirtCol",new Color(0.33,0.29,0.26,1));
let prize=Art.Prop(new Color(1.02,1.02,1.02,1));
prize.SetFloat("_Glow",1.15);
for(let i=0;i<69;i++){this.B[i]=new Batch(Street.names[i],(i<4)?this.wall:(((i===38)||(i===39))?this.leaf:((i>=33)?this.prop:(((i>=22)||(i===17))?prize:this.prop))),(((i!==17)&&(i!==16))&&(i<22))||(i>=33),false);
}}
static H$Int32_Int32(a,b){let v=Mathf.Sin((a*127.1)+(b*311.7))*43758.55;
return v-Mathf.Floor(v);
}
static H$Int32_Int32_Single_Single(a,b,lo,hi){return lo+((hi-lo)*Street.H$Int32_Int32(a,b));}
Put(p,x,y,z,yaw,s){this.B[p].Put(x,y,z,yaw,s);}
SetTheme(th){this.theme=th;
this.prop.SetFloat("_Snow",(th===3)?0.85:0);
this.leaf.SetFloat("_Snow",(th===3)?0.7:0);
this.prop.SetFloat("_Glow",((th===5)||(th===11))?2.4:0.9);
this.prop.SetColor("_DirtCol",(((th===1)||(th===9))||(th===10))?new Color(0.5,0.4,0.26,1):((th===3)?new Color(0.5,0.54,0.6,1):new Color(0.33,0.29,0.26,1)));
this.wall.SetColor("_Tint",(th===1)?new Color(1.12,1,0.84,1):((th===3)?new Color(0.95,1,1.08,1):((th===5)?new Color(0.95,0.9,0.85,1):Color.white)));
this.leaf.SetColor("_Tint",(th===3)?new Color(0.8,0.86,0.84,1):((th===5)?new Color(0.8,0.85,0.95,1):Color.white));
}
Pools(dist,fx){let c0=Math.trunc(Mathf.Floor((dist-20)/8));
for(let c=c0;c<(c0+8);c++){if((c%2)!==0){continue;}let z=((c*8)-dist)+7.9;
for(let s=(-1);s<=1;s+=2){fx.Ground(s*(this.Half-0.1),z,2.7,3,0,new Color(1,0.68,0.3,0.34),1,0.035);
fx.Bill(new Vector3(s*(this.Half+0.55),3.85,z),0.8,0,new Color(1,0.75,0.4,0.8),1);
}
}
}
Draw(dist){this.o=this.Half-3.4;
let c0=Math.trunc(Mathf.Floor((dist-20)/8));
for(let c=c0;c<(c0+14);c++){let z=((c*8)-dist)+4;
if(this.theme===6){for(let side=(-1);side<=1;side+=2){let w=(c*2)+((side>0)?1:0);
this.Put(45,side*(3.85+this.o),0,z,0,1);
if((c%2)===0){this.Put(5,side*(3.75+this.o),0,z+3.9,0,1);
}if(Street.H$Int32_Int32(w,31)<0.16){this.Put(7,side*(3.45+this.o),0,z,90,0.8);
}if(Street.H$Int32_Int32(w,32)<0.3){this.Put(8,side*(3.45+this.o),0,z+2,0,0.8);
}if((c%3)===0){this.B[47].Add(Matrix4x4.TRS(new Vector3(side*(3.9+this.o),0,z+12),Quaternion.identity,new Vector3(1,1,1)));
}}
if((c%3)===0){this.B[46].Add(Matrix4x4.TRS(new Vector3(0,0,z),Quaternion.identity,new Vector3((0.68*this.Half)/3.4,1,1)));
}continue;}
for(let side=(-1);side<=1;side+=2){let q=(c*2)+((side>0)?1:0),b=((((c*((side>0)?3:1))+((side>0)?2:0))%4)+4)%4;
let yaw=(side<0)?0:180;
if(this.theme>=7){if(this.theme===7){this.Port(c,side,z,q);
}else {if(this.theme===8){this.Highway(c,side,z,q);
}else {if(this.theme===9){this.Camp(c,side,z,q);
}else {if(this.theme===10){this.Temple(c,side,z,q);
}else {this.Metro(c,side,z,q);
}}}}continue;}
if((this.theme===1)&&((((c%5)+5)%5)>1)){this.Desert(c,side,z,q);
continue;}
if(this.theme===2){for(let i=0;i<7;i++){let x=side*(((6.1+this.o)+(Street.H$Int32_Int32(q,i+20)*1.2))+(i*0.95)),zz=(z-4)+(Street.H$Int32_Int32(q,i+30)*8),k0=Street.H$Int32_Int32_Single_Single(q,i+40,0.75,1.25);
if((i<5)||(z<40)){this.Put(38,x,0,zz,Street.H$Int32_Int32(q,i+50)*360,k0);
this.Put(36,x,0,zz,0,k0);
}
}
if(z>50){continue;}this.Put(39,side*(4.2+this.o),0,z+Street.H$Int32_Int32_Single_Single(q,7,(-3),3),Street.H$Int32_Int32(q,8)*360,Street.H$Int32_Int32_Single_Single(q,9,0.7,1.1));
this.Put(39,side*(4.5+this.o),0,z+Street.H$Int32_Int32_Single_Single(q,11,(-3),3),Street.H$Int32_Int32(q,12)*360,Street.H$Int32_Int32_Single_Single(q,13,0.7,1.1));
if(Street.H$Int32_Int32(q,14)<0.5){this.Put(37,side*(4.4+this.o),0,z+Street.H$Int32_Int32_Single_Single(q,15,(-3),3),Street.H$Int32_Int32(q,16)*360,Street.H$Int32_Int32_Single_Single(q,17,0.5,0.9));
}this.Put(4,side*(3.5+this.o),0,z,0,1);
if(Street.H$Int32_Int32(q,18)<0.22){this.Put(7,side*(4.2+this.o),0,z,6*side,1);
this.Put(6,side*(4.1+this.o),0,z+1.4,0,1);
}
continue;}
this.Put(b,side*(6.1+this.o),0,z,side*90,1);
if(z>62){continue;}this.Put(4,side*(3.5+this.o),0,z,0,1);
if((this.theme===1)&&(Street.H$Int32_Int32(q,21)<0.5)){this.Put(37,side*(4.5+this.o),0,z+Street.H$Int32_Int32_Single_Single(q,22,(-3),3),Street.H$Int32_Int32(q,23)*360,Street.H$Int32_Int32_Single_Single(q,24,0.4,0.8));
}if((c%2)===0){this.Put(5,side*(3.95+this.o),0,z+3.9,0,1);
}let h=Street.H$Int32_Int32(q,3),k=Street.H$Int32_Int32(q,5);
if(h<0.24){this.Put(10,side*(5+this.o),0,z+Street.H$Int32_Int32_Single_Single(q,4,(-1),1),(side*((-90)))+180,1);
}else {if(h<0.42){this.Put(11,side*(5.2+this.o),0,z-1,side*90,1);
this.Put(8,side*(5.2+this.o),0,z+0.4,0,1);
}
else {if(h<0.6){this.Put(7,side*(4.5+this.o),0,z-1.2,6*side,1);
this.Put(7,side*(4.6+this.o),0,z+1,((-8))*side,1);
this.Put(6,side*(4.4+this.o),0,z+2.2,0,1);
this.Put(6,side*(5.1+this.o),0,z-0.2,30,1);
}
else {if(h<0.78){this.Put(10,side*(5+this.o),0,z-1.4,(side*((-90)))+180,1);
this.Put(8,side*(4.3+this.o),0,z+1.2,0,1);
}
else {this.Put(8,side*(4.2+this.o),0,z-1.2,0,1);
this.Put(14,side*(4.5+this.o),0,z-0.2,20,0.9);
this.Put(14,side*(5.05+this.o),0,z-0.8,70,0.8);
this.Put(6,side*(4.3+this.o),0,z+0.7,10,1.05);
}
}}}if(k<0.3){this.Put(9,side*(3.95+this.o),0,z+2.4,side*90,1);
}else {if(k<0.55){this.Put(12,side*(4.05+this.o),0,z-2.9,(side*((-90)))+180,1);
}}}
}
}
Port(c,side,z,q){this.Put(4,side*(this.Half+0.1),0,z,0,1);
let m=Math.trunc((Street.H$Int32_Int32(q,41)*3));
let x=(this.Half+2.3)+(Street.H$Int32_Int32(q,42)*0.5);
let gap=Street.H$Int32_Int32(q,43)<0.2;
if(!gap){this.Put(50+m,side*x,0,z+Street.H$Int32_Int32_Single_Single(q,44,(-0.8),0.8),Street.H$Int32_Int32_Single_Single(q,45,(-4),4),1);
}else {this.Put(43,side*(this.Half+1.2),0,z-1,0,1.3);
this.Put(43,side*(this.Half+1.9),0,z-0.3,40,1.3);
this.Put(14,side*(this.Half+1.4),0,z+1.5,20,0.9);
this.Put(7,side*(this.Half+1.5),0,z+2.8,8*side,1);
}
if(z<62){this.Put(50+((m+1)%3),side*(x+3),0,z+Street.H$Int32_Int32_Single_Single(q,46,(-1),1),(Street.H$Int32_Int32(q,47)<0.3)?90:0,1);
}if((c%4)===0){this.Put(5,side*(this.Half+0.6),0,z+3.9,0,1);
}if(Street.H$Int32_Int32(q,48)<0.4){this.Put(6,side*(this.Half+0.6),0,z-3,0,1);
}if((c%6)===((side>0)?0:3)){this.Put(53,side*(this.Half+5.2),0,z,(side>0)?180:0,0.72);
}}
Highway(c,side,z,q){this.Put(54,side*(this.Half+0.35),0,z,(side>0)?180:0,1);
if((c%3)===0){this.Put(5,side*(this.Half+0.8),0,z+3.9,0,1.25);
}if((c%6)===((side>0)?1:4)){this.Put(55,side*(this.Half+7.1),0,z,0,1);
}if(z>62){return;
}let h=Street.H$Int32_Int32(q,41);
if(h<0.3){this.Put(40+((Math.trunc((h*10)))%3),side*(this.Half+2.4),0,z+Street.H$Int32_Int32_Single_Single(q,42,(-2),2),Street.H$Int32_Int32_Single_Single(q,43,(-14),14),1);
this.Put(48,side*(this.Half+1.4),0,z-2,0,0.6);
}
else {for(let i=0;i<2;i++){let x=side*((this.Half+3.2)+(Street.H$Int32_Int32(q,i+44)*3)),zz=z+Street.H$Int32_Int32_Single_Single(q,i+46,(-3.5),3.5),k0=Street.H$Int32_Int32_Single_Single(q,i+48,0.7,1.1);
this.Put(38,x,0,zz,Street.H$Int32_Int32(q,i+50)*360,k0);
this.Put(36,x,0,zz,0,k0);
}
}this.Put(39,side*(this.Half+1.5),0,z+Street.H$Int32_Int32_Single_Single(q,52,(-3),3),Street.H$Int32_Int32(q,53)*360,Street.H$Int32_Int32_Single_Single(q,54,0.6,1));
if(Street.H$Int32_Int32(q,55)<0.4){this.Put(37,side*(this.Half+2),0,z+Street.H$Int32_Int32_Single_Single(q,56,(-3),3),Street.H$Int32_Int32(q,57)*360,0.6);
}}
Camp(c,side,z,q){let k=(((c+((side>0)?2:0))%4)+4)%4;
if(k!==3){this.Put(56,side*(this.Half+0.95),0,z,(side>0)?180:0,1);
}else {this.Put(44,side*(this.Half+0.9),0,z-1.6,90,0.9);
this.Put(44,side*(this.Half+0.9),0,z+1.4,90,0.9);
this.Put(33,side*(this.Half+2.8),0,z,(side*((-70)))+180,0.85);
}
if(z>62){return;
}if(k===1){this.Put(57,side*(this.Half+3.1),0,z,side*((-90)),1);
}else {if(k!==3){this.Put(58,side*(this.Half+4.4),0,z,(side*((-90)))+180,0.95);
}}if((c%2)===0){this.Put(5,side*(this.Half+0.5),0,z+3.9,0,1);
}let h=Street.H$Int32_Int32(q,41);
if(h<0.35){this.Put(43,side*(this.Half+0.45),0,z-2,0,1.2);
this.Put(43,side*(this.Half+0.5),0,z-1.1,60,1.2);
}
else {if(h<0.6){this.Put(7,side*(this.Half+0.4),0,z+1,84,0.9);
}}}
Temple(c,side,z,q){this.Put((Street.H$Int32_Int32(q,41)<0.22)?60:59,side*(this.Half+1.4),0,z-2,Street.H$Int32_Int32(q,42)*360,1);
this.Put((Street.H$Int32_Int32(q,43)<0.3)?60:59,side*(this.Half+1.4),0,z+2,Street.H$Int32_Int32(q,44)*360,1);
let k=(((c+((side>0)?1:0))%3)+3)%3;
if(k===0){this.Put(62,side*(this.Half+4.4),0,z,side*90,1.25);
}else {if(k===1){this.Put(61,side*(this.Half+3.6),0,z,0,0.95);
}else {this.Put(64,side*(this.Half+5),0,z,Street.H$Int32_Int32(q,45)*360,0.8);
this.Put(37,side*(this.Half+3.4),0,z-2,Street.H$Int32_Int32(q,46)*360,0.8);
}
}if((c%7)===((side>0)?0:4)){this.Put(63,side*(this.Half+15),0,z,0,0.62);
}if((Street.H$Int32_Int32(q,47)<0.5)&&(z<60)){this.Put(37,side*(this.Half+0.6),0,z+Street.H$Int32_Int32_Single_Single(q,48,(-1.4),1.4),Street.H$Int32_Int32(q,49)*360,0.4);
}}
Metro(c,side,z,q){this.Put(67,side*(this.Half+0.25),0,z,(side>0)?180:0,1);
this.Put(66,side*(this.Half+1.1),0,z-2,0,1);
if(((c%2)===0)&&((((Math.trunc(c/2))+((side>0)?0:1))%5)!==0)){this.Put(65,side*(this.Half+3.1),0,z+4,0,1);
}if(z>62){return;
}let h=Street.H$Int32_Int32(q,41);
if(h<0.35){this.Put(11,side*(this.Half+1.05),0.3,z+1.4,side*90,0.9);
}else {if(h<0.55){this.Put(8,side*(this.Half+1),0.3,z+1,0,1);
this.Put(8,side*(this.Half+1.1),0.3,z+1.8,50,0.8);
}
else {if(h<0.7){this.Put(7,side*(this.Half+0.9),0.3,z+1,84,0.8);
}}}}
Desert(c,side,z,q){this.Put(64,side*((this.Half+3.4)+(Street.H$Int32_Int32(q,41)*1.6)),0,z+Street.H$Int32_Int32_Single_Single(q,42,(-2),2),Street.H$Int32_Int32(q,43)*360,Street.H$Int32_Int32_Single_Single(q,44,0.8,1.35));
if(z>62){return;
}if(Street.H$Int32_Int32(q,45)<0.6){this.Put(37,side*(this.Half+0.9),0,z+Street.H$Int32_Int32_Single_Single(q,46,(-3),3),Street.H$Int32_Int32(q,47)*360,Street.H$Int32_Int32_Single_Single(q,48,0.5,1));
}if(Street.H$Int32_Int32(q,49)<0.4){this.Put(36,side*(this.Half+1.6),0,z+Street.H$Int32_Int32_Single_Single(q,50,(-3),3),0,0.8);
}if(Street.H$Int32_Int32(q,51)<0.25){this.Put(43,side*(this.Half+0.8),0,z+2,0,1.2);
this.Put(14,side*(this.Half+1.5),0,z+2.6,30,0.9);
}
}
Flush(){for(let i=0;i<69;i++){this.B[i].Draw();
}}
}
Street.names=["bldg1","bldg2","bldg3","bldg4","curb","lamppost","cone","barricade","trash","hydrant","stall","bench","mailbox","planter","tyres","barrelw","plank","coin","rocket","heli","rotor","apc","pz_s5","pz_s1","pz_s2","pz_s3","pz_s4","pz_rifle","pz_sniper","pz_mini","pz_rocket","pz_apc","pz_heli","v_hmg","v_tank","v_jet","trunk","rock","pine","bush","car1","car2","van","barrel1","sandbags","brside","brtower","brcable","debris","zshield","cont1","cont2","cont3","crane","rail","gantry","twall","tower","tent","column","columnb","obelisk","statue","pyramid","crag","train","pillar","edge","jersey"];
class WorldView{
constructor(c,s){this.Fx=new Fx();this.Street=new Street();this.cam=null;this.sun=null;this.sol=Array.from({length:6},()=>null);this.solN=Array.from({length:6},()=>null);this.zom=Array.from({length:4},()=>null);this.zomN=Array.from({length:4},()=>null);this.zomF=Array.from({length:4},()=>null);this.giant=null;this.maw=null;this.bruz=null;this.gate=null;this.alt=false;this.ground=null;this.sky=null;this.water=null;this.plane=null;this.box=null;this.Low=false;this.Menu=0;this.IntroT=0;this.SquadHead=new Vector3();this.shake=0;this.kick=0;this.shieldHit=0;this.light0=0;this.light1=0;this.evo=0;this.rows=0;this.spin=0;this.Stop=0;this.theme=(-1);this.lineX=0;this.half=3.4;this.night=false;this.at0=new Vector3();this.at1=new Vector3();this.camPos=new Vector3();this.camAt=new Vector3();this.col1=new Color();this.snap=true;this.phase=new Float32Array(40);this.old=new Float32Array(40);this.mix=new Float32Array(40);this.clip=new Int32Array(40);this.hits=0;this.hand=Array.from({length:35},()=>null);this.handM=Array.from({length:6},()=>null);this.rock=0;this.party=0;this.bAnim=(-1);this.bossK=0;this.bNow=0;this.bOld=0;this.bMix=0;this.choice=false;this.chunks=[];this.roadTheme=(-2);this.Scene=(-1);this.SceneRank=1;this.SceneT=0;this.SceneLen=0;this.Flip=1;this.SceneEv=[];this.cut=0;this.cutT=0;this.ot=0;
this.cam=c;
this.sun=s;
for(let r=1;r<=5;r++){let m=Art.Skin("sol"+r,"sol"+r,0,0.16);
this.sol[r]=new Batch(("sol"+r)+"_l",m,true,true);
this.solN[r]=new Batch("sol"+r,m,true,true);
}
let abc="ABCD";
for(let i=0;i<4;i++){let n="zom"+abc[i];
let m=Art.Skin(n,n,0.3,0.3);
this.zom[i]=new Batch(n+"_l",m,true,true);
this.zomN[i]=new Batch(n,m,true,true);
this.zomF[i]=new Batch(n+"_f",m,true,true);
}
this.giant=new Batch("brute",Art.Skin("brute","brute",0,0.5),true,true);
this.maw=new Batch("maw",Art.Skin("maw","maw",0,0.5),true,true);
this.bruz=new Batch("bruz_f",Art.Skin("bruz","bruz",0,0.5),true,true);
this.gate=new Batch("gatep",Art.Prop(Color.white),true,false);
this.ground=Art.Mat("Ground");
this.sky=Art.Mat("Sky");
this.sky.renderQueue=1000;
for(const m of [this.ground,this.sky]){m.SetTexture("_Grunge",Art.Tex("grunge"));
}this.ground.SetTexture("_TexA",Art.Tex("road"));
this.ground.SetTexture("_NA",Art.Tex("road_n"));
this.plane=new Mesh();
let g=12;
let v=Array.from({length:(g+1)*(g+1)},()=>new Vector3());
let t=new Int32Array((g*g)*6);
let q=0;
for(let z=0;z<=g;z++){for(let x=0;x<=g;x++){v[(z*(g+1))+x]=new Vector3((x/(g))-0.5,0,(z/(g))-0.5);
}}for(let z=0;z<g;z++){for(let x=0;x<g;x++){let a=(z*(g+1))+x;
t[q++]=a;
t[q++]=(a+g)+1;
t[q++]=(a+g)+2;
t[q++]=a;
t[q++]=(a+g)+2;
t[q++]=a+1;
}
}this.plane.SetVertices(v);
this.plane.SetTriangles$_Int32(t,0);
this.plane.RecalculateBounds();
this.box=new Mesh();
let w=Array.from({length:8},()=>new Vector3());
for(let i=0;i<8;i++){w[i]=new Vector3(((i&1)*2)-1,(i&2)-1,(Math.trunc((i&4)/2))-1);
}this.box.SetVertices(w);
this.box.SetTriangles$_Int32([0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3],0);
this.box.RecalculateBounds();
this.water=Art.Mat("Water");
this.water.SetTexture("_MainTex",Art.Tex("water"));
this.water.SetColor("_Deep",new Color(0.05,0.2,0.3,1));
this.water.SetColor("_Light",new Color(0.2,0.46,0.5,1));
this.water.SetColor("_Foam",new Color(0.8,0.9,0.92,1));
this.SetTheme(0);
}
get Giant(){return this.alt?this.maw:this.giant}
static C(r,g,b){return new Color(r,g,b,1);}
SetTheme(th){if(th===this.theme){return;
}this.theme=th;
this.Street.SetTheme(th);
let sunD=new Vector3((-0.46),0.66,(-0.44));
let sk=WorldView.C(0.66,0.66,0.78),gr=WorldView.C(0.38,0.31,0.28),key=WorldView.C(2.65,2.02,1.4),fog=WorldView.C(0.76,0.62,0.5),zen=WorldView.C(0.42,0.52,0.74),ta=WorldView.C(0.7,0.69,0.685),tb=WorldView.C(0.62,0.585,0.575);
let f0=30,f1=0.014,f2=0.7,ex=0.9,line=0;
let side="pave",road="road";
if(th===1){sunD=new Vector3(0.35,0.72,(-0.4));
sk=WorldView.C(0.7,0.68,0.7);
gr=WorldView.C(0.46,0.36,0.24);
key=WorldView.C(2.5,2,1.4);
fog=WorldView.C(0.78,0.64,0.45);
zen=WorldView.C(0.5,0.62,0.78);
ta=WorldView.C(0.8,0.74,0.66);
tb=WorldView.C(0.88,0.84,0.78);
f0=22;
f1=0.02;
f2=0.8;
ex=0.74;
side="sand";
}
else {if(th===2){sunD=new Vector3((-0.4),0.8,(-0.35));
sk=WorldView.C(0.56,0.7,0.76);
gr=WorldView.C(0.26,0.3,0.17);
key=WorldView.C(2.6,2.35,1.75);
fog=WorldView.C(0.46,0.58,0.58);
zen=WorldView.C(0.36,0.58,0.8);
ta=WorldView.C(0.7,0.7,0.67);
tb=WorldView.C(0.95,0.95,0.9);
f0=24;
f1=0.02;
f2=0.8;
ex=0.74;
side="grass";
}
else {if(th===3){sunD=new Vector3(0.4,0.66,(-0.4));
sk=WorldView.C(0.68,0.77,0.95);
gr=WorldView.C(0.5,0.54,0.62);
key=WorldView.C(1.7,1.64,1.6);
fog=WorldView.C(0.72,0.78,0.87);
zen=WorldView.C(0.55,0.68,0.85);
ta=WorldView.C(0.84,0.87,0.93);
tb=WorldView.C(0.84,0.87,0.93);
f0=20;
f1=0.022;
f2=0.82;
ex=0.78;
side="snow";
}
else {if(th===4){sunD=new Vector3((-0.62),0.44,(-0.3));
sk=WorldView.C(0.7,0.56,0.66);
gr=WorldView.C(0.4,0.28,0.26);
key=WorldView.C(3.1,1.7,0.85);
fog=WorldView.C(0.85,0.52,0.34);
zen=WorldView.C(0.45,0.4,0.62);
ta=WorldView.C(0.74,0.7,0.69);
tb=WorldView.C(0.66,0.6,0.58);
f0=24;
f1=0.018;
f2=0.78;
ex=0.86;
}
else {if(th===5){sunD=new Vector3(0.4,0.78,0.2);
sk=WorldView.C(0.3,0.4,0.66);
gr=WorldView.C(0.17,0.17,0.24);
key=WorldView.C(0.8,0.98,1.4);
fog=WorldView.C(0.1,0.14,0.25);
zen=WorldView.C(0.12,0.17,0.32);
ta=WorldView.C(0.72,0.74,0.8);
tb=WorldView.C(0.62,0.62,0.68);
f0=24;
f1=0.02;
f2=0.85;
ex=1.25;
}
else {if(th===6){sunD=new Vector3(0.45,0.62,0.3);
sk=WorldView.C(0.7,0.78,0.92);
gr=WorldView.C(0.32,0.36,0.4);
key=WorldView.C(2.3,1.95,1.5);
fog=WorldView.C(0.66,0.74,0.8);
zen=WorldView.C(0.32,0.55,0.85);
ta=WorldView.C(0.72,0.72,0.74);
tb=ta;
f0=34;
f1=0.012;
f2=0.75;
ex=0.84;
}
else {if(th===7){sunD=new Vector3((-0.5),0.7,0.25);
sk=WorldView.C(0.66,0.76,0.88);
gr=WorldView.C(0.33,0.36,0.38);
key=WorldView.C(2.2,2,1.7);
fog=WorldView.C(0.6,0.69,0.76);
zen=WorldView.C(0.34,0.56,0.82);
ta=WorldView.C(0.92,0.92,0.9);
tb=WorldView.C(0.6,0.62,0.64);
f0=32;
ex=0.84;
road="pave";
side="road";
line=99;
}
else {if(th===8){sunD=new Vector3(0.3,0.86,(-0.3));
sk=WorldView.C(0.68,0.78,0.94);
gr=WorldView.C(0.34,0.36,0.28);
key=WorldView.C(2.35,2.1,1.7);
fog=WorldView.C(0.62,0.72,0.82);
zen=WorldView.C(0.3,0.54,0.9);
ta=WorldView.C(0.66,0.67,0.7);
tb=WorldView.C(0.95,0.92,0.8);
f0=34;
f1=0.013;
ex=0.82;
side="grass";
line=Design.Wide[8]/3;
}
else {if(th===9){sunD=new Vector3((-0.3),0.74,(-0.4));
sk=WorldView.C(0.66,0.68,0.7);
gr=WorldView.C(0.4,0.35,0.26);
key=WorldView.C(2.1,1.8,1.35);
fog=WorldView.C(0.62,0.58,0.48);
zen=WorldView.C(0.46,0.56,0.7);
ta=WorldView.C(0.72,0.66,0.56);
tb=WorldView.C(0.66,0.6,0.5);
f0=26;
f1=0.017;
ex=0.8;
road="sand";
side="sand";
line=99;
}
else {if(th===10){sunD=new Vector3(0.55,0.56,(-0.3));
sk=WorldView.C(0.74,0.64,0.62);
gr=WorldView.C(0.5,0.37,0.22);
key=WorldView.C(2.8,1.95,1.15);
fog=WorldView.C(0.86,0.66,0.42);
zen=WorldView.C(0.46,0.56,0.78);
ta=WorldView.C(1.15,0.97,0.7);
tb=WorldView.C(0.95,0.84,0.68);
f0=26;
f1=0.016;
f2=0.75;
ex=0.76;
road="pave";
side="sand";
line=99;
}
else {if(th===11){sunD=new Vector3(0.15,0.95,(-0.2));
sk=WorldView.C(0.52,0.6,0.72);
gr=WorldView.C(0.3,0.28,0.27);
key=WorldView.C(1.15,1.12,1.02);
fog=WorldView.C(0.13,0.15,0.19);
zen=WorldView.C(0.08,0.09,0.12);
ta=WorldView.C(1.02,1,0.94);
tb=WorldView.C(0.4,0.39,0.4);
f0=26;
f1=0.02;
f2=0.88;
ex=1.05;
road="pave";
side="road";
line=99;
}
}}}}}}}}}}this.ground.SetTexture("_TexA",Art.Tex(road));
this.ground.SetTexture("_NA",Art.Tex(road+"_n"));
this.lineX=line;
this.ground.SetTexture("_TexB",Art.Tex(side));
this.ground.SetTexture("_NB",Art.Tex(side+"_n"));
this.ground.SetColor("_TintA",ta);
this.ground.SetColor("_TintB",tb);
let d=sunD.normalized;
this.night=th===5;
Shader.SetGlobalColor("_SkyCol",sk);
Shader.SetGlobalColor("_GroundCol",gr);
Shader.SetGlobalColor("_KeyCol",key);
Shader.SetGlobalColor("_FogCol",fog);
Shader.SetGlobalVector("_FogRange",new Vector4(f0,f1,f2,ex));
Shader.SetGlobalVector("_SunDir",d);
this.sky.SetColor("_Zenith",zen);
this.sun.transform.rotation=Quaternion.LookRotation$Vector3(Vector3.op_UnaryNegation(d));
this.sun.color=Color.white;
this.cam.backgroundColor=new Color(fog.r,fog.g,fog.b,1);
}
Reset(){this.bAnim=(-1);
this.bMix=this.bossK=0;
this.Fx.Clear();
this.chunks.length=0;
this.shake=this.evo=this.rows=0;
this.snap=true;
for(let i=0;i<40;i++){this.phase[i]=(i*5.3)%14;
this.clip[i]=0;
this.mix[i]=0;
}
}
Light(p,c,k){this.at1=p;
this.col1=c;
this.light1=Mathf.Max$Single_Single(this.light1,k);
}
Shake(v){this.shake=Mathf.Max$Single_Single(this.shake,v);}
OnEvent(e,s){let p=new Vector3(e.X,e.Y,e.Z);
switch(e.Type){case 8:{this.Fx.Muzzle(p,e.A,(s.Figures>20)?0.55:((s.Figures>8)?0.8:1.3),(e.B>4)?WorldView.bolt[5]:this.Tint(s));
this.at0=p;
this.light0=1;
this.kick=Mathf.Min$Single_Single(1,this.kick+((s.Figures<4)?0.55:(1.4/s.Figures)));
break;}
case 0:{if(e.A===2){this.Fx.Sparks(p,3,WorldView.amber,5);
break;}
if((s.Weapon===4)&&(Random.value<0.6)){break;}if((++this.hits)<(this.Low?3:6)){this.Fx.Splash(p,this.Tint(s),((e.A>0)?1.15:0.85)*((s.Figures<6)?1.25:((s.Figures<16)?1:0.8)));
}if((e.A===0)&&(!this.choice)){this.Fx.Damage(p,e.B,false);
}if(e.A>0){if(Random.value<((s.Figures<6)?0.9:0.4)){this.Throw(16,p,Random.Range$Single_Single(0.25,0.5),3);
}}
else {if(Random.value<0.5){this.Fx.Blood(p,1);
}}break;}
case 1:{this.Fx.EnemyDie(p);
if(e.A===7){this.Shake(0.35);
for(let i=0;i<6;i++){this.Fx.Dust(p,0.5,new Color(0.6,0.55,0.5,1));
}}
break;}
case 31:{this.Fx.Bill(p,0.8,0,WorldView.lime,1);
break;}
case 32:{for(let i=0;i<7;i++){this.Fx.Add(p,new Vector3(Random.Range$Single_Single((-2),2),Random.Range$Single_Single(1,3),Random.Range$Single_Single((-2),2)),0.16,0.3,0.4,0,new Color(0.4,1,0.15,0.9),new Color(0.2,0.7,0.1,0),0.5,9,0,0,0);
}this.Fx.Add(Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(Vector3.up,0.05)),Vector3.zero,e.A*0.9,0.1,1.6,13,new Color(0.2,0.6,0.08,0.75),new Color(0.15,0.4,0.05,0),0.2,0,1,0,0);
break;}
case 36:{this.Fx.Smash(p,e.A);
this.Shake(0.6);
for(let i=0;i<6;i++){this.Throw(37,p,Random.Range$Single_Single(0.12,0.3),4);
}break;}
case 33:{for(let i=0;i<5;i++){this.Fx.Dust(p,0.4,new Color(0.45,0.38,0.3,1));
}break;}
case 34:{this.Fx.LightPillar(p,WorldView.lime,1,10);
if(e.B>0){this.evo=0.5;
this.Shake(0.35);
for(let i=0;i<6;i++){this.Fx.Dust(p,0.4,new Color(0.6,0.55,0.5,1));
}}
break;}
case 7:{this.Fx.Blood(p,4);
this.Shake(0.2);
break;}
case 11:{this.Fx.Boom(p,e.A);
this.Light(Vector3.op_Addition(p,Vector3.up),new Color(6,3,1,1),1);
this.Shake((e.A>1.5)?0.55:0.25);
if(e.A>1.8){for(let i=0;i<8;i++){this.Throw(48,p,Random.Range$Single_Single(0.1,0.22),6);
}}break;}
case 5:{if(e.B===2){for(let i=0;i<3;i++){this.Fx.Sparks(p,4,WorldView.amber,6);
}break;}
if(e.B===3){this.Shake(0.5);
break;}
this.Stop=Mathf.Max$Single_Single(this.Stop,0.07);
for(let i=0;i<16;i++){this.Throw(16,Vector3.op_Addition(p,new Vector3(Random.Range$Single_Single((-0.9),0.9),Random.Range$Single_Single((-0.3),0.5),Random.Range$Single_Single((-0.3),0.3))),Random.Range$Single_Single(0.6,1.15),5.5);
}for(let i=0;i<7;i++){this.Fx.Dust(Vector3.op_Addition(p,new Vector3(Random.Range$Single_Single((-1),1),0,0)),0.5,new Color(0.72,0.6,0.46,1));
}this.Fx.Splash(p,WorldView.cyan,2.6);
this.Light(Vector3.op_Addition(p,Vector3.up),new Color(1.5,3,5,1),1);
this.Shake(0.3);
break;}
case 9:{for(let i=0;i<3;i++){this.Fx.Dust(p,0.25,new Color(0.85,0.85,0.85,1));
}break;}
case 3:{this.Fx.LightPillar(new Vector3(s.X,0,0),WorldView.blue,s.Radius+0.2,10);
break;}
case 4:{this.Fx.LightPillar(new Vector3(s.X,0,0),WorldView.red,s.Radius+0.2,6);
this.Shake(0.3);
break;}
case 24:{if((((e.A===1)||(e.A===2))||(e.A===4))||(e.A===5)){this.evo=0.7;
}this.Fx.LightPillar(new Vector3(s.X,0,0),WorldView.lime,s.Radius+0.3,9);
break;}
case 26:{this.evo=1;
this.Fx.LightPillar(new Vector3(s.X,0,0),new Color(1,0.7,0.2,0.5),s.Radius+0.3,9);
this.Shake(0.3);
break;}
case 13:{this.Shake((e.A===2)?0.25:0.8);
break;}
case 14:{if(e.A===9){this.Shake((p.z<26)?0.4:0.16);
for(let i=0;i<4;i++){this.Fx.Dust(Vector3.op_Addition(p,new Vector3(Random.Range$Single_Single((-1.1),1.1),0.1,Random.Range$Single_Single((-0.6),0.3))),0.5,new Color(0.6,0.55,0.5,1));
}}
break;}
case 19:{this.Fx.Splash(p,new Color(0.3,0.85,1,1),1.1);
this.shieldHit=1;
break;}
case 28:{this.Shake(0.6);
this.Stop=0.06;
break;}
case 15:{if(e.B===1){for(let i=0;i<12;i++){this.Fx.Dust(Vector3.op_Addition(p,new Vector3(Random.Range$Single_Single((-2.4),2.4),0.2,Random.Range$Single_Single((-1.2),1.4))),0.6,new Color(0.62,0.56,0.5,1));
}this.Shake(0.8);
break;}
this.Fx.Smash(p,e.A);
for(let i=0;i<7;i++){this.Throw(48,p,Random.Range$Single_Single(0.08,0.18),5);
}this.Shake(1.1);
this.Stop=Mathf.Max$Single_Single(this.Stop,0.05);
break;}
case 16:{this.Fx.Damage(Vector3.op_Addition(p,Vector3.up),e.B,false);
if(((++this.hits)<4)&&(Random.value<((p.z<7)?0.3:0.6))){this.Fx.Splash(Vector3.op_Addition(p,new Vector3(Random.Range$Single_Single((-1),1),Random.Range$Single_Single((-0.6),2.4),0)),WorldView.bolt[s.Rank],(p.z<7)?0.6:1);
}break;}
case 17:{this.Stop=0.5;
this.Light(Vector3.op_Addition(p,Vector3.up),new Color(6,4,1.5,1),1);
for(let i=0;i<9;i++){this.Fx.Dust(Vector3.op_Addition(p,new Vector3(Random.Range$Single_Single((-1.6),1.6),(-1.8),Random.Range$Single_Single((-1),1))),0.9,new Color(0.62,0.56,0.5,1));
}for(let i=0;i<6;i++){this.Fx.Blood(Vector3.op_Addition(p,new Vector3(Random.Range$Single_Single((-1),1),Random.Range$Single_Single((-1),1.4),0)),5);
}this.Shake(0.8);
break;}
case 2:{this.Fx.Add(p,Vector3.up,0.2,0.3,0.2,7,WorldView.amber,new Color(1,0.8,0.3,0),1,0,0,0,0);
break;}
}
}
Tint(s){return ((s.Weapon>0)&&(s.Weapon<5))?WorldView.arm[s.Weapon]:WorldView.bolt[s.Rank];}
static Fr(c,f){return c.Start+(c.Loop?Mathf.Repeat(f,c.Count):Mathf.Clamp$Single_Single_Single(f,0,c.Count-1.01));}
Pose(i,vx,vz,cheer,dt,fa,fb,blend){let v=Mathf.Sqrt((vx*vx)+(vz*vz));
let want=cheer?5:((this.Menu>0)?6:0);
if((!cheer)&&(v>0.6)){let a=Mathf.Atan2(vx,vz)*57.29578;
want=(Mathf.Abs(a)<26)?1:((Mathf.Abs(a)>135)?4:((a<0)?2:3));
}
if((want!==this.clip[i])&&(this.mix[i]<=0.02)){this.old[i]=WorldView.Fr(WorldView.run[this.clip[i]],this.phase[i]);
this.clip[i]=want;
this.mix[i]=1;
if(want===5){this.phase[i]=i*7.7;
}}
let c=WorldView.run[this.clip[i]];
this.phase[i]+=(((c.Speed>0)?Mathf.Clamp$Single_Single_Single(v/c.Speed,0.62,1.5):1)*20)*dt;
if(this.phase[i]>1000){this.phase[i]-=c.Count*10;
}this.mix[i]=Mathf.Max$Single_Single(0,this.mix[i]-(dt*6.5));
fa.v=WorldView.Fr(c,this.phase[i]);
fb.v=this.old[i];
blend.v=this.mix[i];
}
Hand(rank,gun){let k=(rank*7)+gun;
if(this.hand[k-7]==null){if(this.handM[rank]==null){this.handM[rank]=Art.Skin("guns","sol"+rank,0,0.25);
}this.hand[k-7]=new Batch(("hand"+rank)+gun,this.handM[rank],true,true);
}
return this.hand[k-7];
}
Squad(s,dt){this.hits=0;
this.alt=(s.Lv.Boss===2)||((s.Lv.N%6)===5);
let near=s.Figures<=(this.Low?3:8);
let b=near?this.solN[s.Rank]:this.sol[s.Rank];
let h=this.Hand(s.Rank,s.Gun);
this.evo=Mathf.Max$Single_Single(0,this.evo-(dt*1.5));
let grow=1+(0.25*Mathf.Sin(this.evo*3.14));
let b0=b;
let h0=h;
for(let i=0;i<s.Figures;i++){let fa,fb,bl;this.Pose(i,s.PVX[i],s.PVZ[i]+s.RunNow,s.Won,dt,{set v(_){fa=_},get v(){return fa}},{set v(_){fb=_},get v(){return fb}},{set v(_){bl=_},get v(){return bl}});
let big=(i<s.Elite)&&(s.Rank<5);
b=big?(near?this.solN:this.sol)[5]:b0;
h=big?this.Hand(5,s.Gun):h0;
let size=grow*WorldView.sz[big?5:s.Rank];
let a=s.PYaw[i]*0.01745329,k=s.PKick[i]*0.085;
b.Act(s.PX[i]-(Mathf.Sin(a)*k),0,s.PZ[i]-(Mathf.Cos(a)*k),s.PYaw[i]+(s.Won?180:0),size,fa,fb,bl,0,i%16);
h.Act(s.PX[i]-(Mathf.Sin(a)*k),0,s.PZ[i]-(Mathf.Cos(a)*k),s.PYaw[i]+(s.Won?180:0),size,fa,fb,bl,0,i%16);
this.Fx.Ground(s.PX[i],s.PZ[i],0.45*size,0.38*size,9,new Color(0,0,0,0.42),0,0.028);
}
this.SquadHead=new Vector3(s.X,2.35*(0.5+(0.5*WorldView.sz[(s.Elite>0)?5:s.Rank])),0.35);
}
Zombies(s,dt,time){let hq=this.Low?0:((s.N>60)?5:10);
for(let i=0;i<s.N;i++){let x=s.EX[i],z=s.EZ[i],seed=s.ESeed[i];
if(z>60){continue;}let kd=s.EKind[i];
let up=0;
if(s.EState[i]===2){if(s.ET[i]<=0){continue;}let rise=1-(s.ET[i]/0.75);
up=(((-1.75))*rise)*rise;
}
if(kd===7){let g=(s.EState[i]===1)?Clips.GiantSlam:Clips.GiantWalk;
this.bruz.Act(x,0,z,s.EYaw[i],1.7,WorldView.Fr(g,(s.EState[i]===1)?((s.ET[i]/1.2)*50):(((time*20)*0.8)+(seed*5))),0,0,Mathf.Min$Single_Single(1,s.EHit[i]*6),0);
this.Fx.Ground(x,z,1,0.8,9,new Color(0,0,0,0.45),0,0.028);
continue;}
if(kd===5){let pu=0.5+(0.5*Mathf.Sin((time*14)+seed));
this.Fx.Bill(new Vector3(x,1.15,z-0.3),0.75+(0.3*pu),0,new Color(1,0.35,0.05,0.85),1);
this.Fx.Ground(x,z,0.8,0.8,6,new Color(1,0.3,0.1,0.5+(0.4*pu)),1,0.05);
if((z<30)&&(Random.value<0.12)){this.Fx.Add(new Vector3(x,1.8,z),new Vector3(0,1.5,0),0.12,0.4,0.4,2,new Color(1,0.7,0.3,0.8),new Color(1,0.2,0,0),1,0,0,0,0);
}}
else {if(kd===8){this.Fx.Bill(new Vector3(x,1.35,z-0.3),0.7,0,new Color(0.3,1,0.15,0.7),1);
this.Fx.Ground(x,z,0.7,0.7,13,new Color(0.25,0.7,0.1,0.6),0.3,0.04);
}
else {if(((kd===4)&&(z<26))&&(Random.value<0.1)){this.Fx.Dust(new Vector3(x,0.1,z),0.18,new Color(0.6,0.55,0.5,1));
}}}if((kd===6)&&(s.EShield[i]>0)){let sy=s.EYaw[i]*0.01745329;
this.Street.Put(49,x+(Mathf.Sin(sy)*0.45),0.12+(0.04*Mathf.Sin((time*6)+seed)),z+(Mathf.Cos(sy)*0.45),s.EYaw[i]+180,1.12);
}
if(z<26){this.Fx.Ground(x,z,0.45,0.38,9,new Color(0,0,0,0.4),0,0.028);
}let k=(kd<4)?kd:((kd===4)?2:((kd===5)?1:((kd===6)?3:0)));
let fast=s.ESpeed[i]>1.8;
let c=fast?Clips.Run:Clips.Walk;
let walk=WorldView.Fr(c,((time*20)*(fast?((s.ESpeed[i]/c.Speed)*1.1):Mathf.Min$Single_Single(2.3,s.ESpeed[i]/c.Speed)))+(seed*9)),fa=walk,bl=0;
if(s.EState[i]===1){fa=WorldView.Fr(Clips.Attack,(s.ET[i]/1.2)*Clips.Attack.Count);
bl=Mathf.Clamp01(1-((s.ET[i]-0.25)*6));
}
let close=(z<15)&&(hq>0);
if(close){hq--;
}(close?this.zomN:((z>(this.Low?13:19))?this.zomF:this.zom))[k].Act(x,up,z,s.EYaw[i],((k===3)?1.08:0.94)+(((seed*13)%1)*0.1),fa,walk,bl,Mathf.Min$Single_Single(1,s.EHit[i]*6.2),(Math.trunc((seed*3)))%16);
}
for(const c of s.Corpses){let sink=Mathf.Max$Single_Single(0,c.T-3.8)*0.5;
if(c.Kind>=10){this.sol[c.Kind-10].Act(c.X,c.Y-sink,c.Z,c.Yaw,WorldView.sz[c.Kind-10],WorldView.Fr(Clips.Die,c.T*26),0,0,0,3);
this.Hand(c.Kind-10,s.Gun).Act(c.X,c.Y-sink,c.Z,c.Yaw,WorldView.sz[c.Kind-10],WorldView.Fr(Clips.Die,c.T*26),0,0,0,3);
}
else {if(c.Kind===7){this.bruz.Act(c.X,(- sink)*2,c.Z,c.Yaw,1.7,WorldView.Fr(Clips.GiantDie,c.T*34),0,0,Mathf.Max$Single_Single(0,0.55-(c.T*0.25)),0);
}else {this.zom[c.Kind].Act(c.X,c.Y-sink,c.Z,c.Yaw,1,WorldView.Fr(Clips.Fall,c.T*34),0,0,Mathf.Max$Single_Single(0,0.55-(c.T*0.25)),5);
}}}
if(s.Boss!=null){this.DrawBoss(s,s.Boss,dt,time);
}}
DrawBoss(s,b,dt,time){let an=0;
let f=0;
if(b.State===3){an=9;
f=WorldView.Fr(Clips.GiantDie,b.DeadT*26);
}
else {if(b.State===1){an=1+b.Atk;
f=(b.Atk===1)?WorldView.Fr(Clips.GiantSlam,(b.T/1.05)*26):WorldView.Fr(Clips.GiantSmash,(b.T/1.05)*20);
}
else {if(b.State===2){an=1+b.Atk;
f=((b.Atk===0)||(b.Atk===2))?WorldView.Fr(Clips.GiantSmash,20+((b.T/0.8)*20)):WorldView.Fr(Clips.GiantSlam,26+((b.T/0.8)*27));
}
else {if(b.State===4){an=(b.Atk===2)?3:5;
f=(b.Atk===2)?WorldView.Fr(Clips.GiantSmash,(b.T/0.85)*11):WorldView.Fr(Clips.GiantRoar,(b.T/0.85)*30);
}
else {if(b.State===5){an=(b.Atk===2)?3:6;
f=(b.Atk===2)?WorldView.Fr(Clips.GiantSmash,11+(Mathf.Min$Single_Single(1,b.T/0.8)*9)):WorldView.Fr(Clips.GiantRun,b.Walk*2.2);
}
else {if(b.State===6){an=7;
f=WorldView.Fr(Clips.GiantRoar,(b.T/1.15)*40);
}
else {if(b.State===7){an=8;
f=WorldView.Fr(Clips.GiantSlam,12+((b.T/0.5)*24));
}
else {if(b.Pace>2.9){an=6;
f=WorldView.Fr(Clips.GiantRun,b.Walk*2.5);
}
else {if(b.Pace>0.35){an=0;
f=WorldView.Fr(Clips.GiantWalk,(b.Walk*7)+3);
}
else {an=10;
f=WorldView.Fr(Clips.GiantSlam,2.5+(2.5*Mathf.Sin(time*2.4)));
}
}}}}}}}}if(an!==this.bAnim){if(this.bAnim>=0){this.bOld=this.bNow;
this.bMix=1;
}
this.bAnim=an;
}
this.bNow=f;
this.bMix=Mathf.Max$Single_Single(0,this.bMix-(dt*7));
this.rock+=((((b.HitT>0)&&(b.State!==3))?1:0)-this.rock)*Mathf.Min$Single_Single(1,dt*9);
let bx=b.X+((this.rock*0.04)*Mathf.Sin(time*47)),sink=((b.State===3)&&(!s.Won))?(Mathf.Max$Single_Single(0,b.DeadT-4.5)*0.8):0;
this.Giant.Act(bx,b.Y-sink,b.Z,b.Yaw,3.1,f,this.bOld,this.bMix,b.HitT*(b.Awake?1.5:0.6),0);
this.Fx.Ground(b.X,b.Z,1.7-(b.Y*0.12),1.3-(b.Y*0.1),9,new Color(0,0,0,0.5),0,0.028);
let q=0.3+(0.14*Mathf.Sin(time*20));
if((b.State===4)||(b.State===5)){let k=(b.State===5)?1:(b.T/0.85);
if(b.Atk===2){this.Ring(b.AimX,0.4,2.6,k);
}else {let len=b.Z-0.2;
this.Fx.Ground(b.AimX,len*0.5,1.5,len*0.5,14,new Color(1,0.12,0.05,q),0.3,0.06);
this.Fx.Ground(b.AimX,b.Z-((len*k)*0.5),1.5,(len*k)*0.5,14,new Color(1,0.1,0.04,0.3),0.2,0.065);
}
}
if((b.State===5)&&(b.Atk===3)){this.Shake(0.35);
if(Random.value<0.7){this.Fx.Dust(new Vector3(b.X+Random.Range$Single_Single((-1),1),0.1,b.Z),0.6,new Color(0.6,0.55,0.5,1));
}}
if(b.State===1){let k=Mathf.Min$Single_Single(1,(b.T/1.05)*(b.Mad?1.25:1));
if(b.Atk===1){let w=s.RoadHalf*0.5,sd=(b.AimX>0)?1:((-1));
this.Fx.Ground(b.AimX,0.3,w,2.3,14,new Color(1,0.12,0.05,q),0.3,0.06);
this.Fx.Ground((sd*w)*k,0.3,w*k,2.3,14,new Color(1,0.1,0.04,0.32),0.2,0.065);
}
else {this.Ring(b.AimX,b.AimZ,2.2,k);
}}
}
Ring(x,z,r,k){this.Fx.Ground(x,z,r,r,10,new Color(1,0.16,0.08,1),0.3,0.07);
this.Fx.Ground(x,z,r*k,r*k,9,new Color(1,0.1,0.05,0.7),0.2,0.065);
}
Party(s,dt){if(dt<=0){return;
}this.party-=dt;
let n=this.Low?1:3;
let w=3+(this.rows*3);
for(let i=0;i<n;i++){if(Random.value<0.75){let c=WorldView.paper[Random.Range$Int32_Int32(0,6)];
this.Fx.Add(new Vector3(s.X+Random.Range$Single_Single(- w,w),5.5+(this.rows*2),Random.Range$Single_Single((-4),5)),new Vector3(Random.Range$Single_Single((-0.7),0.7),Random.Range$Single_Single((-2.6),(-1.7)),0),Random.Range$Single_Single(0.05,0.085),0,3.4,14,c,c,0,0,0,0,Random.Range$Single_Single((-420),420));
}
}if(this.party>0){return;
}this.party=Random.Range$Single_Single(0.35,0.6);
let p=new Vector3(s.X+Random.Range$Single_Single((-4.5),4.5),Random.Range$Single_Single(6.5,9.5),15);
let a=WorldView.paper[Random.Range$Int32_Int32(0,5)];
let m=this.Low?14:30;
for(let i=0;i<m;i++){let k=(i*6.283)/m,r=Random.Range$Single_Single(3.2,5.4);
this.Fx.Add(p,new Vector3(Mathf.Cos(k)*r,Mathf.Sin(k)*r,0),0.3,(-0.12),1.25,7,a,new Color(a.r,a.g,a.b,0),0.25,2.6,0,0,0);
}
this.Fx.Add(p,Vector3.zero,1,2,0.25,0,a,new Color(a.r,a.g,a.b,0),1,0,0,0,0);
}
Prize(s,t,x,y,z,yaw,k){if((t.Gain===3)||(t.Gain===0)){let r=(t.Gain===3)?Mathf.Min$Int32_Int32(5,s.Rank+(t.Used?0:1)):s.Rank;
k*=(t.Gain===3)?1.12:0.9;
this.Street.Put(22+((r===5)?0:r),x,y+(0.92*k),z,180+(yaw*1.6),k);
return;
}
if(t.Gain===8){this.Street.Put(35,x,y+0.5,z,yaw+30,k*0.24);
return;
}
let m=(t.Gain===1)?28:((t.Gain===2)?27:((t.Gain===4)?29:((t.Gain===5)?30:((t.Gain===6)?31:32))));
let big=(t.Gain===6)||(t.Gain===7);
this.Street.Put(m,x,y+(big?0.72:0.58),z,yaw,k*(big?1.35:1.5));
}
InX(x,y,z,half){
 const t=this.cam.transform,p=t.position,r=t.right,f=t.forward,dy=y-p.y,dz=z-p.z;
 const edge=.94*Math.tan(this.cam.fieldOfView*Math.PI/360)*this.cam.aspect;
 const leftRate=r.x+edge*f.x,rightRate=r.x-edge*f.x;
 if(leftRate<=.01||rightRate<=.01)return x;
 const horizontal=dy*r.y+dz*r.z,depth=dy*f.y+dz*f.z;
 if(depth<=.1)return x;
 const lo=p.x-(horizontal+edge*depth)/leftRate+half;
 const hi=p.x-(horizontal-edge*depth)/rightRate-half;
 return lo<=hi?Math.max(lo,Math.min(hi,x)):(lo+hi)*.5;
}
Things(s,dt,time){for(const q of s.Shots){let p=new Vector3(q.X,q.Y,q.Z);
let v=new Vector3(q.VX,q.VY,q.VZ);
if(q.Kind===2){let a=1-(q.Life/0.66);
this.Fx.Bill(Vector3.op_Addition(p,new Vector3(0,a*0.2,0)),0.22+(a*0.85),2+((Math.trunc(((q.VX*50)+900)))%2),new Color(1,0.85-(a*0.45),0.45-(a*0.4),0.9-(a*0.6)),0.8);
if(Random.value<0.02){this.Fx.Add(p,new Vector3(0,2,0),0.3,0.8,0.7,4,new Color(0.2,0.18,0.17,0.4),new Color(0.2,0.2,0.2,0),0,0,0,0,0);
}continue;}
if(q.Kind>=3){let lx=q.X+(q.VX*q.Life),lz=q.Z+(q.VZ*q.Life),r=q.Rad;
let c=(q.Kind===3)?new Color(0.35,1,0.15,1):new Color(1,0.18,0.08,1);
this.Fx.Ground(lx,lz,r,r,10,c,0.3,0.07);
this.Fx.Ground(lx,lz,r*(1-Mathf.Min$Single_Single(1,q.Life)),r*(1-Mathf.Min$Single_Single(1,q.Life)),9,new Color(c.r,c.g,c.b,0.5),0.2,0.065);
if(q.Kind===3){this.Fx.Bill(p,0.42,0,c,1);
this.Fx.Bill(p,0.2,0,new Color(0.9,1,0.7,1),1);
if(Random.value<0.5){this.Fx.Add(p,Vector3.zero,0.16,0,0.25,0,new Color(0.3,0.9,0.1,0.6),new Color(0.2,0.6,0.1,0),1,0,0,0,0);
}}
else {this.Street.B[37].Add(Matrix4x4.TRS(p,Quaternion.Euler(time*300,time*200,0),Vector3.op_Multiply$Vector3_Single(Vector3.one,0.62)));
}continue;}
if(q.Kind===0){this.Fx.Bolt(p,v,this.Tint(s),((s.Weapon===2)?1.5:((s.Weapon===1)?0.6:1))*((s.Figures>20)?0.52:((s.Figures>8)?0.72:((s.Figures>3)?1.05:1.4))));
}else {this.Street.B[18].Add(Matrix4x4.TRS(p,Quaternion.op_Multiply$Quaternion_Quaternion(Quaternion.LookRotation$Vector3(v),Quaternion.Euler(90,0,0)),Vector3.op_Multiply$Vector3_Single(Vector3.one,1.1)));
this.Fx.Bill(Vector3.op_Subtraction(p,Vector3.op_Multiply$Vector3_Single(v,0.02)),0.45,0,new Color(1,0.6,0.2,0.9),1);
if(Random.value<0.8){this.Fx.Add(p,Vector3.zero,0.14,0.6,0.5,4,new Color(0.92,0.92,0.92,0.5),new Color(0.9,0.9,0.9,0),0,0,0,0,0);
}}
}
for(const c of s.Picks){this.Street.Put(17,c.X,c.Y,c.Z,(time*260)+(c.X*90),1.15);
}if(s.Lv.Siege){this.Lane(s,time);
}this.choice=false;
for(const t of s.Items){if((((t.Kind===0)&&(!t.Used))&&(t.Z>((-1))))&&(t.Z<17)){this.choice=true;
}}for(const t of s.Items){if(t.Kind>=2){let jig=(t.Shake*0.03)*Mathf.Sin(time*70);
if(t.Used){if((t.Kind===4)&&(t.T<0.1)){this.Fx.Bill(new Vector3(t.X,1,t.Z),1.5,0,WorldView.lime,1);
}continue;}
if(t.Kind===2){this.Street.Put(40+t.Look,t.X+jig,0,t.Z,t.Yaw,1);
this.Fx.Ground(t.X,t.Z,2.3,1.2,9,new Color(0,0,0,0.55),0,0.028);
let hurt=1-(t.Hp/t.MaxHp);
if((t.Z<34)&&(Random.value<(0.1+(hurt*0.5)))){this.Fx.Add(new Vector3(t.X+Random.Range$Single_Single((-0.7),0.7),1,t.Z),new Vector3(0,1.4,0),0.3,0.7,1,(hurt>0.3)?2:4,(hurt>0.3)?new Color(1,0.7,0.3,0.9):new Color(0.25,0.24,0.23,0.5),new Color(0.3,0.2,0.15,0),(hurt>0.3)?0.8:0,0,0,0,0);
}}
else {if(t.Kind===3){this.Street.Put(43,t.X+jig,0,t.Z,t.X*90,1.35);
this.Fx.Ground(t.X,t.Z,0.6,0.5,9,new Color(0,0,0,0.5),0,0.028);
this.Fx.Ground(t.X,t.Z,1.1,1.1,6,new Color(1,0.35,0.1,0.35+(0.25*Mathf.Sin(time*6))),1,0.05);
}
else {if((t.Kind===4)&&s.Lv.Siege){this.Join(s,t,time);
}else {if(t.Kind===4){let m=Mathf.Min$Int32_Int32(6,t.Amount);
for(let i=0;i<m;i++){let ax=t.X+(((i%3)-((Mathf.Min$Int32_Int32(3,m)-1)*0.5))*0.62),az=t.Z+((Math.trunc(i/3))*0.7);
this.solN[1].Act(ax,0,az,180,0.98,WorldView.Fr(Clips.Cheer,(time*20)+(i*17)),0,0,0,7);
this.Hand(1,0).Act(ax,0,az,180,0.98,WorldView.Fr(Clips.Cheer,(time*20)+(i*17)),0,0,0,7);
this.Fx.Ground(ax,az,0.45,0.38,9,new Color(0,0,0,0.4),0,0.028);
}
this.Fx.Ground(t.X,t.Z+0.2,1.35,1.1,6,new Color(0.3,1,0.4,0.6+(0.3*Mathf.Sin(time*5))),1,0.05);
this.Fx.Number(s.AddText(t.Amount),new Vector3(this.InX(t.X,2.55,t.Z,0.7),2.55+(0.08*Mathf.Sin(time*4)),t.Z),1.05,Vector3.right,new Vector3(0,0.95,0.3),WorldView.lime);
}
else {if(t.Kind===5){this.Street.Put(42,t.X+jig,0,t.Z+0.6,t.Yaw,1.05);
this.Street.Put(48,t.X,0,t.Z-0.7,t.X*60,0.8);
this.Fx.Ground(t.X,t.Z,2,2,9,new Color(0,0,0,0.55),0,0.028);
this.Fx.Bill(new Vector3(t.X,1.1,t.Z-1.2),1.6,0,new Color(0.35,1,0.15,0.35+(0.15*Mathf.Sin(time*5))),1);
this.Fx.Number($str(Mathf.CeilToInt(t.Hp)),new Vector3(t.X,2.6,t.Z-0.6),0.8,Vector3.right,new Vector3(0,0.9,0.4),Color.white);
}
else {if(t.Kind===6){this.Street.Put(17,t.X,0.8,t.Z,(time*220)+(t.Z*40),1.7);
}else {if(t.Kind===7){this.Street.Put(44,t.X,0,t.Z,t.X*3,0.9);
}}}}}}}continue;}
if(t.Kind===0){if((t.Used&&(t.T>0.35))||(t.Z<((-3)))){continue;}let good=t.Val>0;
let y=(t.Used&&(!t.Lost))?(t.T*4):0,al=t.Used?0.15:1;
let gw=t.Half/1.6;
this.gate.Add(Matrix4x4.TRS(new Vector3(t.X,0,t.Z),Quaternion.identity,new Vector3(gw,1,1)));
let c=good?WorldView.blue:WorldView.red;
this.Fx.Panel(new Vector3(t.X,1.05+y,t.Z),1.5*gw,1.05,new Color(c.r,c.g,c.b,0.5*al),0.35);
this.Fx.Panel(new Vector3(t.X,0.35+y,t.Z-0.010),1.5*gw,0.35,new Color(c.r,c.g,c.b,0.35*al),0.6);
this.Fx.Ground(t.X,t.Z-0.5,1.7*gw,1.1,0,new Color(c.r,c.g,c.b,0.4*al),0.8,0.05);
if(t.Used){continue;}let tx=s.GateText(t);
let big=1.4+(Mathf.Clamp01((t.Z-8)/22)*0.5),wd=(tx.length*big)*0.31,ic=(tx.length>3)?0:0.5,nx=this.InX(t.X,1.25,t.Z-0.1,(wd+(ic*2))+0.1);
if(ic>0){this.Fx.Icon(new Vector3((nx-wd)-0.08,1.25,t.Z-0.1),0.5,0,Color.white);
}this.Fx.Number(tx,new Vector3(nx+ic,1.25,t.Z-0.1),big,Vector3.right,Vector3.up,Color.white);
continue;}
if(t.Used){let fk=t.T/0.5;
if((fk<1)&&(!t.Lost)){let e=fk*fk,x=Mathf.Lerp(t.X,s.X,e),z=Mathf.Lerp(t.Z,0,e),y=1.3+(((2.4*fk)*(1-fk))*2);
this.Prize(s,t,x,y,z,time*420,1.15-(0.55*e));
this.Fx.Bill(new Vector3(x,y+0.7,z),1.2,0,new Color(0.3,1,0.4,0.35),1);
}
continue;}
let sh=(t.Shake*0.045)*Mathf.Sin(time*75),r0=0.82;
this.Street.B[15].Add(Matrix4x4.TRS(new Vector3(t.X+sh,r0,t.Z),Quaternion.Euler((t.X*40)-(t.Roll*95),0,0),new Vector3(1.25,1.24,1.24)));
this.Fx.Ground(t.X,t.Z,1.65,1,9,new Color(0,0,0,0.5),0,0.028);
let n=Mathf.Max$Int32_Int32(1,Mathf.CeilToInt(t.Hp));
let label=$str(n),size=((n>999)?1.02:((n>99)?1.2:1.4))*(1+t.Shake*.1),z=t.Z-.97;
this.Fx.Number(label,new Vector3(this.InX(t.X,.98,z,size*(.5+.31*(label.length-1))+.08),.98,z),size,Vector3.right,new Vector3(0,0.86,0.5),Color.white);
let bob=0.06*Mathf.Sin((time*3)+t.X);
this.Prize(s,t,t.X,1.66+(bob*0.5),t.Z,14*Mathf.Sin((time*1.5)+t.X),1);
if(t.Gain===0){this.Fx.Number(s.AddText(t.Amount),new Vector3(this.InX(t.X+0.95,2.8,t.Z,0.5),2.8+bob,t.Z-0.2),0.72,Vector3.right,new Vector3(0,0.9,0.4),Color.white);
}}
if(s.ShieldT>0){this.shieldHit=Mathf.Max$Single_Single(0,this.shieldHit-(dt*5));
let r=s.Radius+0.9,al=Mathf.Min$Single_Single(1,s.ShieldT*2)*(0.5+(0.4*this.shieldHit)),cz=(-0.4);
this.Fx.Ground(s.X,cz,r,r,6,new Color(0.25,0.75,1,al),1,0.06);
this.Fx.Ground(s.X,cz,r*1.05,r*1.05,10,new Color(0.2,0.6,1,al*0.8),0.8,0.05);
for(let i=0;i<9;i++){for(let k=0;k<4;k++){let a=(i*0.698)+(time*0.7),t0=k*0.39,t1=t0+0.39;
this.Fx.Line(new Vector3(s.X+((Mathf.Cos(a)*Mathf.Cos(t0))*r),(Mathf.Sin(t0)*r)*0.8,cz+((Mathf.Sin(a)*Mathf.Cos(t0))*r)),new Vector3(s.X+((Mathf.Cos(a)*Mathf.Cos(t1))*r),(Mathf.Sin(t1)*r)*0.8,cz+((Mathf.Sin(a)*Mathf.Cos(t1))*r)),0.06,12,new Color(0.3,0.8,1,al*0.7),1);
}
}this.Fx.Bill(new Vector3(s.X,r*0.35,cz),r*1.5,0,new Color(0.15,0.5,1,al*0.4),1);
}
if(s.LaserT>0){let z=s.LaserZ,w=s.RoadHalf+0.3;
let c=new Color(0.25,0.9,1,1);
for(let i=0;i<3;i++){this.Fx.Line(new Vector3(- w,0.15+(i*0.5),z),new Vector3(w,0.15+(i*0.5),z),0.34-(i*0.06),12,c,1);
}this.Fx.Line(new Vector3(- w,0.5,z),new Vector3(w,0.5,z),0.13,12,Color.white,1);
this.Fx.Ground(0,z,w*1.1,1.6,0,new Color(0.2,0.8,1,0.9),1,0.06);
for(let i=(-1);i<=1;i++){this.Fx.Line(new Vector3((i*2.2)*s.K,14,z-3),new Vector3((i*2.2)*s.K,0.1,z),0.3,12,new Color(0.3,0.85,1,0.8),1);
}this.Light(new Vector3(0,1,z),new Color(1,5,7,1),1);
for(let i=0;i<3;i++){this.Fx.Splash(new Vector3(Random.Range$Single_Single(- w,w),0.3,z),c,1);
}}
if(s.Lv.Tank){this.Street.Put(34,s.TankX+0.05,0.010*Mathf.Sin(time*37),2.7-(s.TankKick*0.22),s.TankYaw*0.3,1);
this.Fx.Ground(s.TankX+0.05,2.7,1.1,2.1,9,new Color(0,0,0,0.5),0,0.028);
}
if(s.JetT>0){let z=((-22))+(s.JetT*34);
this.Street.B[35].Add(Matrix4x4.TRS(new Vector3(0.4,8.5,z),Quaternion.Euler((-4),0,6),Vector3.op_Multiply$Vector3_Single(Vector3.one,0.42)));
for(let i=(-1);i<=1;i+=2){this.Fx.Bill(new Vector3(0.4+(i*0.25),8.5,z-2.3),0.7,0,new Color(1,0.6,0.2,0.9),1);
}this.Fx.Ground(0.4,z,1.8,2.2,9,new Color(0,0,0,0.35),0,0.03);
}
if(s.ApcT>0){let a=Mathf.Min$Single_Single(1,s.ApcT/1.2),z=((-6))+(8*(1-((1-a)*(1-a))));
this.Street.Put((s.Lv.Hmg&&(!s.Lv.Apc))?33:21,s.ApcX,0.015*Mathf.Sin(time*40),z,s.ApcYaw*0.25,0.8);
}
if(s.HeliT>0){let y=5.6+(0.15*Mathf.Sin(time*2));
this.spin+=dt*1500;
this.Street.B[19].Add(Matrix4x4.TRS(new Vector3(s.HeliX,y,s.HeliZ),Quaternion.Euler(8,Mathf.Sin(time)*8,(- Mathf.Cos(time*0.5))*8),Vector3.op_Multiply$Vector3_Single(Vector3.one,0.5)));
this.Street.B[20].Add(Matrix4x4.TRS(new Vector3(s.HeliX,y+0.98,s.HeliZ+0.13),Quaternion.Euler(8,this.spin%360,0),Vector3.op_Multiply$Vector3_Single(Vector3.one,0.53)));
}
}
Throw(p,at,s,power){if(this.chunks.length>70){return;
}this.chunks.push(Object.assign(new WorldView.Chunk(),{P:p,Pos:at,S:s,Vel:new Vector3(Random.Range$Single_Single((-1),1)*power,Random.Range$Single_Single(0.5,1.4)*power,Random.Range$Single_Single((-0.9),0.6)*power),Rot:new Vector3(Random.Range$Single_Single(0,360),Random.Range$Single_Single(0,360),0),Spin:new Vector3(Random.Range$Single_Single((-600),600),Random.Range$Single_Single((-200),200),Random.Range$Single_Single((-500),500))}));
}
Chunks(dt){for(let i=this.chunks.length-1;i>=0;i--){let c=this.chunks[i];
c.T+=dt;
c.Vel.y-=16*dt;
c.Pos=Vector3.op_Addition(c.Pos,Vector3.op_Multiply$Vector3_Single(c.Vel,dt));
c.Pos.z-=this.Fx.Scroll*dt;
c.Rot=Vector3.op_Addition(c.Rot,Vector3.op_Multiply$Vector3_Single(c.Spin,dt));
if(c.Pos.y<0.05){c.Pos.y=0.05;
c.Vel.y*=(-0.35);
c.Vel.x*=0.6;
c.Vel.z*=0.6;
c.Spin=Vector3.op_Multiply$Vector3_Single(c.Spin,0.4);
c.Rot.x=c.Rot.x*0.8;
}
if(c.T>2.4){$rm(this.chunks,i);
continue;}
this.chunks[i]=c;
this.Street.B[c.P].Add(Matrix4x4.TRS(c.Pos,Quaternion.Euler(c.Rot.x,c.Rot.y,c.Rot.z),Vector3.op_Multiply$Vector3_Single(Vector3.op_Multiply$Vector3_Single(Vector3.one,c.S),Mathf.Min$Single_Single(1,(2.4-c.T)*3))));
}
}
Draw(s,dt,time){Shader.SetGlobalVector("_Scroll",new Vector4(s.Dist%327.6,0,0,0));
this.Fx.Scroll=s.RunNow;
this.light0=Mathf.Max$Single_Single(0,this.light0-(dt*14));
this.light1=Mathf.Max$Single_Single(0,this.light1-(dt*5));
Shader.SetGlobalVector("_P0",new Vector4(this.at0.x,this.at0.y+0.3,this.at0.z+0.3,4.5));
Shader.SetGlobalColor("_P0c",new Color(0.5*this.light0,1.5*this.light0,2.8*this.light0,1));
let n1=this.light1*this.light1;
Shader.SetGlobalVector("_P1",new Vector4(this.at1.x,this.at1.y,this.at1.z,8));
Shader.SetGlobalColor("_P1c",new Color(this.col1.r*n1,this.col1.g*n1,this.col1.b*n1,1));
if(this.half!==s.RoadHalf){this.half=this.Street.Half=s.RoadHalf;
this.ground.SetVector("_Road",new Vector4(this.half,1,this.lineX,0));
}
if(this.theme!==this.roadTheme){this.roadTheme=this.theme;
this.ground.SetVector("_Road",new Vector4(this.half,1,this.lineX,0));
}
if(this.Scene>=0){this.Lens(s,dt,time);
}else {this.Place(s,dt,time);
}let a=(this.shake*this.shake)*0.3;
this.shake=Mathf.Max$Single_Single(0,this.shake-(dt*2.4));
this.kick=Mathf.Max$Single_Single(0,this.kick-(dt*9));
this.cam.transform.position=Vector3.op_Addition(Vector3.op_Addition(Vector3.op_Subtraction(Vector3.op_Subtraction(this.camPos,new Vector3(0,0,(this.Scene>=0)?0:s.F)),Vector3.op_Multiply$Vector3_Single((Vector3.op_Subtraction(this.camAt,this.camPos)).normalized,(this.kick*0.07))),new Vector3(((Random.value-0.5)*this.kick)*0.02,this.kick*0.012,0)),new Vector3((Mathf.PerlinNoise(time*25,0)-0.5)*a,(Mathf.PerlinNoise(0,time*25)-0.5)*a,0));
// Keep the nearest squad row within the playable frame without changing simulation or input.
if(this.Scene<0&&this.Menu===0&&!s.Over&&!(s.Boss&&s.Boss.State===3)){
  const pos=this.cam.transform.position,dir=Vector3.op_Subtraction(this.camAt,this.camPos);
  const pitch=Math.atan2(-dir.y,dir.z),halfFov=this.cam.fieldOfView*Math.PI/360;
  const floorAngle=pitch+Math.atan(Math.tan(halfFov)*0.82);
  if(dir.z>0&&floorAngle>0&&floorAngle<Math.PI/2){
    let rear=Infinity;
    for(let i=0;i<s.Figures;i++)rear=Math.min(rear,s.PZ[i]-Math.cos(s.PYaw[i]*0.01745329)*s.PKick[i]*0.085);
    const zLimit=rear-0.28-pos.y/Math.tan(floorAngle);
    const blend=1-Mathf.Clamp01(this.IntroT/0.55);
    if(pos.z>zLimit)this.cam.transform.position=new Vector3(pos.x,pos.y,pos.z+(zLimit-pos.z)*blend);
  }
}
this.cam.transform.rotation=Quaternion.LookRotation$Vector3(Vector3.op_Subtraction(this.camAt,this.camPos));
this.Fx.SetCamera(this.cam.transform);
let gp=new Vector3(0,0,45);
Graphics.RenderMesh(Object.assign(new RenderParams(this.ground),{worldBounds:new Bounds(gp,new Vector3(60,2,160)),receiveShadows:true}),this.plane,0,Matrix4x4.TRS(gp,Quaternion.identity,new Vector3((this.theme===6)?((this.half*2)+1):34,1,140)),null);
if(this.theme===6){Graphics.RenderMesh(Object.assign(new RenderParams(this.water),{worldBounds:new Bounds(gp,new Vector3(200,2,200))}),this.plane,0,Matrix4x4.TRS(new Vector3(0,(-5),45),Quaternion.identity,new Vector3(160,1,160)),null);
}this.Weather(s,dt);
Graphics.RenderMesh(Object.assign(new RenderParams(this.sky),{worldBounds:new Bounds(this.camPos,new Vector3(200,200,200))}),this.box,0,Matrix4x4.TRS(this.camPos,Quaternion.identity,new Vector3(90,90,90)),null);
if(this.Scene>=0){this.Fx.Scroll=0;
this.Act(s,dt,time);
}
else {this.Squad(s,dt);
this.Zombies(s,dt,time);
if(s.Won){this.Party(s,dt);
}this.Things(s,dt,time);
}
this.Chunks(dt);
this.Street.Draw(s.Dist);
if(!this.Low){this.Ruins(s.Dist,time,s.RoadHalf);
}if(this.night){this.Street.Pools(s.Dist,this.Fx);
}this.Fx.Tick(dt);
this.Fx.Draw();
this.Street.Flush();
this.gate.Draw();
this.giant.Draw();
this.maw.Draw();
this.bruz.Draw();
for(let i=1;i<=5;i++){this.sol[i].Draw();
this.solN[i].Draw();
}
for(const q of this.hand){if(q!=null){q.Draw();
}}for(let i=0;i<4;i++){this.zom[i].Draw();
this.zomN[i].Draw();
this.zomF[i].Draw();
}
}
Ruins(dist,time,h){let burn=((this.theme!==3)&&(this.theme!==6))&&(this.theme!==11);
let c0=Math.trunc(Mathf.Floor((dist-8)/9));
for(let c=c0;c<(c0+7);c++){let z=((c*9)-dist)+5,r1=WorldView.H(c,61),r2=WorldView.H(c,62);
let side=((c&1)===0)?((-1)):1;
if(this.theme!==3){this.Fx.Ground(((r1-0.5)*1.5)*h,z,0.7+r2,0.55+(r2*0.7),13,(r2<0.45)?new Color(0.22,0.02,0.015,0.5):new Color(0.04,0.035,0.03,0.42),0,0.022);
this.Fx.Ground(((r2-0.5)*1.6)*h,z+4.4,1.3,1.1,9,new Color(0.03,0.025,0.02,0.4),0,0.021);
}
if((!burn)||(((c%2)!==0)&&(r1<0.55))){continue;}let x=side*(h+(((this.theme===7)||(this.theme===9))?0.75:0.95)),f=(0.85+(0.15*Mathf.Sin((time*11)+(c*3))))+(0.1*Mathf.Sin((time*23)+c));
if(z<((-6))){continue;}this.Street.Put(43,x,0,z,c*50,1.15);
for(let k=0;k<3;k++){let q=Mathf.Repeat(((time*1.5)+(k*0.333))+r1,1);
this.Fx.Bill(new Vector3(x+(0.1*Mathf.Sin((time*5)+(k*2))),1.25+(q*0.85),z),(0.52*(1-(q*0.55)))*f,2+((k+(Math.trunc((time*9))))%2),new Color(1,0.74-(q*0.35),0.34-(q*0.28),(1-q)*0.95),0.85);
}
for(let k=0;k<2;k++){let q=Mathf.Repeat(((time*0.32)+(k*0.5))+r2,1);
this.Fx.Bill(new Vector3(x+(q*1.1),2+(q*3.4),z),0.45+(q*1.25),4+k,new Color(0.1,0.09,0.085,(0.36*(1-q))*Mathf.Min$Single_Single(1,q*6)),0);
}
this.Fx.Ground(x-(side*0.4),z,2*f,1.7*f,0,new Color(1,0.5,0.16,this.night?0.42:0.2),1,0.034);
}
}
Weather(s,dt){if((((dt<=0)||this.Low)||(this.theme===0))||(this.theme>4)){return;
}let n=(this.theme===3)?2:((Random.value<0.35)?1:0);
for(let i=0;i<n;i++){let p=new Vector3(Random.Range$Single_Single((-9),9),(this.theme===4)?0.3:6.5,Random.Range$Single_Single((-3),16));
if(this.theme===3){this.Fx.Add(p,new Vector3(Random.Range$Single_Single((-0.8),0.4),(-2.4),(-0.4)),Random.Range$Single_Single(0.03,0.07),0,2.6,0,new Color(1,1,1,0.95),new Color(1,1,1,0.5),0,0,0,0,0);
}else {if(this.theme===1){p.y=Random.Range$Single_Single(0.2,1.2);
this.Fx.Add(p,new Vector3(3,0.2,0),0.9,0.7,1.6,4,new Color(0.85,0.7,0.5,0.12),new Color(0.85,0.7,0.5,0),0,0,0,0,0);
}
else {if(this.theme===2){this.Fx.Add(p,new Vector3(Random.Range$Single_Single(0.2,1.2),(-1.8),0),0.06,0,3.2,14,new Color(0.5,0.6,0.15,1),new Color(0.6,0.45,0.1,0.6),0,0,0,0,260);
}else {this.Fx.Add(p,new Vector3(Random.Range$Single_Single((-0.6),0.6),1.3,0),0.035,0,2.2,0,new Color(1,0.6,0.2,1),new Color(1,0.3,0.1,0),1,0,0,0,0);
}}}}
}
Place(s,dt,time){let k=this.snap?1:(1-Mathf.Exp((- dt)*5));
this.bossK+=((((s.Boss!=null)&&s.Boss.Awake)?1:0)-this.bossK)*Mathf.Min$Single_Single(1,dt*2);
this.rows+=(Mathf.Clamp01((s.Figures-3)/26)-this.rows)*Mathf.Min$Single_Single(1,dt*1.6);
let asp=Mathf.Clamp$Single_Single_Single(this.cam.aspect,0.42,0.8),wide=s.K-1,vh=Mathf.Atan2(0.222*(1+(wide*0.45)),asp);
this.cam.fieldOfView=(vh*2)*57.29578;
let far=(1+(wide*0.55))*((1+(this.rows*0.42))+(this.bossK*0.16)),pitch=vh+0.005;
let p=new Vector3(s.X*(0.5-(0.18*this.rows)),8.1*far,(((-9.7))*far)+(this.rows*0.9)),at=Vector3.op_Addition(p,Vector3.op_Multiply$Vector3_Single(new Vector3(0,- Mathf.Sin(pitch),Mathf.Cos(pitch)),12));
if(this.Menu>0){this.cam.fieldOfView=46;
at=new Vector3(s.X,1.12,0);
p=Vector3.op_Addition(at,new Vector3((Mathf.Sin(time*0.25)*1.1)-0.9,0.55,4.1));
}
else {if(s.Won){let e=Mathf.Clamp01(s.OverT/1.3);
e=(e*e)*(3-(2*e));
k=1;
let a=(Mathf.Sin(s.OverT*0.35)*0.22)-0.16,r=7.2+(this.rows*6.8);
this.cam.fieldOfView=Mathf.Lerp(this.cam.fieldOfView,46,e);
let a1=new Vector3(s.X*0.8,2.15+(this.rows*0.9),0),p1=Vector3.op_Addition(a1,new Vector3(Mathf.Sin(a)*r,0.7+(this.rows*2.6),((- Mathf.Cos(a))*r)-(this.rows*1.5)));
at=Vector3.Lerp(at,a1,e);
p=Vector3.Lerp(p,p1,e);
}
else {if((s.Boss!=null)&&(s.Boss.State===3)){let e=Mathf.Clamp01(s.Boss.DeadT/0.8);
at=Vector3.Lerp(at,new Vector3(s.Boss.X*0.7,1,s.Boss.Z),e*0.35);
p=Vector3.Lerp(p,at,e*0.16);
}
}}if(this.IntroT>0){this.IntroT-=dt;
let e=Mathf.Clamp01(this.IntroT/2.2);
e=(e*e)*(3-(2*e));
at=Vector3.Lerp(at,new Vector3(0.2,1.05,15.5),e);
p=Vector3.Lerp(p,new Vector3((-1.3),1.5,10.2),e);
k=1;
}
this.camAt=Vector3.op_Addition(this.camAt,Vector3.op_Multiply$Vector3_Single((Vector3.op_Subtraction(at,this.camAt)),k));
this.camPos=Vector3.op_Addition(this.camPos,Vector3.op_Multiply$Vector3_Single((Vector3.op_Subtraction(p,this.camPos)),k));
this.snap=false;
}
Snap(){this.snap=true;}
Lane(s,time){let e=s.LaneSide*s.LaneEdge,x=s.LaneX;
for(let i=0;i<11;i++){this.Street.Put(68,e,0,5+(i*3.95),90,1);
}this.Street.Put(6,e,0,2.7,0,1.1);
this.Fx.Ground(x,22,1.45,21,14,new Color(0.25,0.85,0.45,0.07),0.2,0.03);
let m=Mathf.Repeat(time*3.2,3.2);
for(let i=0;i<9;i++){let z=(32-(i*3.2))-m,a=Mathf.Clamp01((z-2)/4)*0.5;
if(z<2){continue;}for(let k=(-1);k<=1;k+=2){this.Fx.Line(new Vector3(x+(k*0.62),0.05,z+0.55),new Vector3(x,0.05,z),0.16,12,new Color(0.35,1,0.5,a),0.6);
}}
}
Join(s,t,time){let m=Mathf.Min$Int32_Int32(6,t.Amount),r=(t.Look>0)?5:s.Rank;
let go=t.V>0.4;
let c=go?Clips.RunF:Clips.Aim;
let b=((t.Z<16)&&(!this.Low))?this.solN[r]:this.sol[r];
let q=WorldView.sz[r]*((t.Look>0)?1.06:1);
for(let i=0;i<m;i++){let ax=t.X+(((i%2)-((Mathf.Min$Int32_Int32(2,m)-1)*0.5))*0.95),az=t.Z+((Math.trunc(i/2))*1),f=WorldView.Fr(c,(time*(go?24:20))+(i*5.3));
b.Act(ax,0,az,180,q,f,0,0,0,7);
this.Hand(r,0).Act(ax,0,az,180,q,f,0,0,0,7);
this.Fx.Ground(ax,az,0.45*q,0.38*q,9,new Color(0,0,0,0.4),0,0.028);
}
this.Fx.Ground(t.X,t.Z+0.3,1.3,1.2,6,new Color(0.3,1,0.4,0.5+(0.3*Mathf.Sin(time*5))),1,0.05);
if(t.Look>0){this.Fx.Bill(new Vector3(t.X,1.4,t.Z+0.4),1.7,0,new Color(1,0.6,0.15,0.35),1);
}this.Fx.Number(s.AddText(t.Amount),new Vector3(this.InX(t.X,2.7*q,t.Z,0.7),(2.6*q)+(0.08*Mathf.Sin(time*4)),t.Z),1.05,Vector3.right,new Vector3(0,0.95,0.3),(t.Look>0)?WorldView.amber:WorldView.lime);
}
Play(id,rank,flip){this.Reset();
this.Scene=id;
this.SceneRank=rank;
this.Flip=flip;
this.SceneT=this.ot=0;
this.SceneLen=WorldView.cuts[id][3];
this.SceneEv.length=0;
}
EndScene(){this.Scene=(-1);
this.Reset();
this.IntroT=0;
}
static H(i,k){let v=Mathf.Sin((i*127.1)+(k*311.7))*43758.55;
return v-Mathf.Floor(v);
}
Zm(i,x,z,yaw,c,f,up,near){let k=Math.trunc((WorldView.H(i,3)*3.99));
((near&&(!this.Low))?this.zomN:((((((x*this.Flip)-this.camPos.x)*((x*this.Flip)-this.camPos.x))+((z-this.camPos.z)*(z-this.camPos.z)))>150)?this.zomF:this.zom))[k].Act(x*this.Flip,up,z,yaw*this.Flip,0.95+(WorldView.H(i,5)*0.12),WorldView.Fr(c,f+(c.Loop?(WorldView.H(i,7)*60):0)),0,0,0,(Math.trunc((WorldView.H(i,9)*16)))%16);
if(up>((-0.4))){this.Fx.Ground(x*this.Flip,z,0.45,0.38,9,new Color(0,0,0,0.4),0,0.028);
}}
So(r,x,z,yaw,c,f){r=Mathf.Clamp$Int32_Int32_Int32(r,1,5);
let q=WorldView.sz[r];
(this.Low?this.sol:this.solN)[r].Act(x*this.Flip,0,z,yaw*this.Flip,q,WorldView.Fr(c,f),0,0,0,3);
this.Hand(r,0).Act(x*this.Flip,0,z,yaw*this.Flip,q,WorldView.Fr(c,f),0,0,0,3);
this.Fx.Ground(x*this.Flip,z,0.45*q,0.38*q,9,new Color(0,0,0,0.42),0,0.028);
}
Gi(x,z,yaw,c,f,q){this.Giant.Act(x*this.Flip,0,z,yaw*this.Flip,q,WorldView.Fr(c,f),0,0,0,0);
this.Fx.Ground(x*this.Flip,z,0.55*q,0.42*q,9,new Color(0,0,0,0.5),0,0.028);
}
Gun(r,i,x,z,yaw){x*=this.Flip;
yaw*=this.Flip;
let a=yaw*0.01745329,off=i*0.037,u=Mathf.Repeat(this.SceneT+off,0.13);
let m=new Vector3(x+(Mathf.Sin(a)*1.05),1.42*WorldView.sz[r],z+(Mathf.Cos(a)*1.05));
let d=new Vector3(Mathf.Sin(a),(-0.03),Mathf.Cos(a));
for(let k=0;k<4;k++){this.Fx.Bolt(Vector3.op_Addition(m,Vector3.op_Multiply$Vector3_Single(d,((u+(k*0.13))*44))),Vector3.op_Multiply$Vector3_Single(d,44),WorldView.bolt[r],1.2);
}if(Mathf.Floor((this.SceneT+off)/0.13)!==Mathf.Floor((this.ot+off)/0.13)){this.Fx.Muzzle(m,yaw,(this.camPos.z>(z+2))?0.55:1,WorldView.bolt[r]);
this.at0=m;
this.light0=1;
if((i%3)===0){this.SceneEv.push(Object.assign(new GameEvent(),{Type:8,X:m.x,Y:m.y,Z:m.z,B:r}));
}}
}
At(t){return ((this.SceneT-this.cutT)>=t)&&((this.ot-this.cutT)<t);}
static Ease(k){k=Mathf.Clamp01(k);
return (k*k)*(3-(2*k));
}
See(x,y,z,ax,ay,az,fov){this.camPos=new Vector3(x*this.Flip,y,z);
this.camAt=new Vector3(ax*this.Flip,ay,az);
this.cam.fieldOfView=fov;
}
Lens(s,dt,time){this.ot=this.SceneT;
this.SceneT+=dt;
let c=WorldView.cuts[this.Scene];
this.cut=(this.SceneT>=c[2])?2:((this.SceneT>=c[1])?1:0);
this.cutT=c[this.cut];
let t=this.SceneT-this.cutT,k=t/(c[this.cut+1]-this.cutT),h=s.RoadHalf,e=WorldView.Ease(k);
this.snap=true;
switch((this.Scene*3)+this.cut){case 0:{this.See(0.7,1.15,10.6-(1.4*k),(-0.2),0.75,20,44);
break;}
case 1:{this.See(2.2-(0.5*k),2.5,(-3.3),(-0.5),0.55,9,50);
break;}
case 2:{this.See(((-1))+(0.8*k),2.35,8.4-(0.9*k),0.1,0.8,1,46);
break;}
case 3:{this.See(1.5,0.55,8.4-(0.6*k),(-0.1),2.6,19,54);
break;}
case 4:{this.See(3-(0.4*k),1.5,5.4,(-0.9),2.1,12.5,58);
break;}
case 5:{this.See((-0.8),0.7,6.4+(0.9*k),0,3.3-(0.4*k),13.6,60);
break;}
case 6:{{let a=((-0.5))+(0.8*k);
this.See(5.6*Mathf.Sin(a),1.7,6-(5.6*Mathf.Cos(a)),0,1.05,6,50);
break;}
}
case 7:{this.See(1.7,0.45,2.9+(0.3*k),0.1,1.15,7,52);
break;}
case 8:{this.See(0.6,4.5+(6.5*e),1.6-(2.8*e),0,0.6,6,52);
break;}
case 9:{this.See(((-2.6))+k,11.4,((-5.5))+(9*k),0.3,3.6,10.5+(9*k),56);
break;}
case 10:{this.See(1.1,0.75,11.8+(1.8*k),(-0.3),2.1,3.4+(3*k),56);
break;}
case 11:{this.See((-1.9),2.4+(0.5*k),((-4.2))+(2.6*k),0.4,1.3,11,54);
break;}
case 12:{this.See(2.1,0.8,7.2,((-0.2))+(0.5*k),0.75,26-(12*e),36);
break;}
case 13:{this.See(3.1-(0.6*k),1.35,1.9,(-0.7),0.9,9.5,56);
break;}
case 14:{this.See((-0.6),2.2,((-4.4))-(0.5*k),(-0.1),1.3,8,54);
break;}
case 15:{this.See(0.4,1.05+(6.2*e),((-3))-(2.3*e),0,1.2-(0.2*e),9+(7*e),56);
break;}
case 16:{this.See((- h)+1.1,1.45,14.5+(1.2*k),1.2,1.25,22,46);
break;}
default:{this.See(1.7-(0.5*k),2.55,14.5-(1.4*k),(-0.2),1.2,1,50);
break;}
}
}
Pack(n,z0,gap,per,w,v,c,rate,t,zMin,near){for(let i=0;i<n;i++){let x=((((((i%per)+0.5)/per)-0.5)*2)*w)+((WorldView.H(i,1)-0.5)*0.7),z=((z0+((Math.trunc(i/per))*gap))+(((WorldView.H(i,2)-0.5)*gap)*1.3))-((v*(0.88+(0.24*WorldView.H(i,4))))*t);
if(z<zMin){continue;}this.Zm(i,x,z,180+((WorldView.H(i,6)-0.5)*26),c,t*rate,0,z<near);
}
}
Act(s,dt,time){this.alt=(s.Lv.Boss===2)||((s.Lv.N%6)===5);
let t=this.SceneT-this.cutT,h=s.RoadHalf,w=h-0.6;
let r=this.SceneRank;
this.hits=0;
if((dt>0)&&(Random.value<0.3)){this.Fx.Dust(new Vector3(Random.Range$Single_Single(- h,h),0.1,Random.Range$Single_Single(9,26)),0.5,new Color(0.6,0.56,0.5,1));
}switch(this.Scene){case 0:{if(this.cut===0){this.Pack(56,21,1.5,7,w,5.4,Clips.Run,34,t,10.4,15);
if(t<0.05){this.Shake(0.2);
}break;}
for(let i=0;i<5;i++){let x=(i-2)*1.35,z=0.4+((i&1)*0.5),y=(i-2)*3.5;
this.So((i===2)?(r+1):r,x,z,y,Clips.Fire,(time+(i*0.1))*20);
this.Gun(Mathf.Min$Int32_Int32(5,(i===2)?(r+1):r),i,x,z,y);
}
this.Bags(h,1.7);
if(this.cut===1){this.Pack(63,14,1.4,7,w,3.6,Clips.Run,30,t,4,11);
}else {for(let i=0;i<26;i++){let x=((WorldView.H(i,1)-0.5)*2)*w,z=(5.2+(i*0.28))-(3.6*t),m=2.75+(WorldView.H(i,2)*0.8);
let at=z<m;
if((Mathf.Abs(x)<0.9)&&(z>5.4)){x+=(x<0)?((-1)):1;
}if(z<8.4){this.Zm(i,x,Mathf.Max$Single_Single(z,m),180,at?Clips.Attack:Clips.Run,t*(at?26:32),0,true);
}}
for(let i=0;i<8;i++){let q=t-(i*0.2);
if(q>0){this.Zm(i+80,((WorldView.H(i,21)-0.5)*2)*w,6.4-(WorldView.H(i,22)*3),180,Clips.Fall,q*34,0,false);
}}
}
break;}
case 1:{this.Street.Put(42,2.4*this.Flip,0,17.5,70,1);
this.Street.Put(48,((-2.6))*this.Flip,0,13,40,0.8);
if((dt>0)&&(Random.value<0.5)){this.Fx.Add(new Vector3(2.4*this.Flip,1.1,17),new Vector3(0,1.6,0),0.45,0.9,1,2,new Color(1,0.7,0.3,0.9),new Color(0.4,0.15,0.08,0),0.8,0,0,0,0);
}if(this.cut===0){this.Gi((-0.2),20-(2.9*t),180,Clips.GiantWalk,t*24,3.1);
if((this.At(0.45)||this.At(1.05))||this.At(1.65)){this.Shake(0.75);
for(let i=0;i<5;i++){this.Fx.Dust(new Vector3(Random.Range$Single_Single((-1.5),1.5),0.1,18-(2.9*t)),0.7,new Color(0.6,0.55,0.5,1));
}}
break;}
if(this.cut===1){let hit=t>0.92;
this.Gi((-0.9),14.6,172,Clips.GiantSmash,t*21.7,3.1);
let q=Mathf.Max$Single_Single(0,t-0.92);
this.Street.B[40].Add(Matrix4x4.TRS(new Vector3((((-0.9))-(q*1.2))*this.Flip,Mathf.Max$Single_Single(0,(4.6*q)-((8*q)*q)),11.6-(2.4*q)),Quaternion.Euler(q*150,110,q*40),Vector3.one));
if(this.At(0.92)){this.Boom((-0.9),11.6,2.1);
this.Shake(1);
}
break;}
this.Gi(0,14.4,180,Clips.GiantRoar,4+(t*17),3.1);
if(t<0.7){this.Shake(0.5);
}for(let i=0;i<22;i++){let x=(((i&1)*2)-1)*(1.9+(WorldView.H(i,1)*(w-1.9))),z=(13+(i*0.75))-(6*t);
if(z>6.6){this.Zm(i,x,z,180,Clips.Run,t*36,0,z<13);
}}
break;}
case 2:{for(let i=0;i<3;i++){let y=(i*120)+20,a=y*0.01745329,x=Mathf.Sin(a)*0.7,z=6+(Mathf.Cos(a)*0.7);
let f=this.SceneT>1.9;
this.So(r,x,z,y,f?Clips.Fire:Clips.Aim,(time+(i*0.13))*20);
if(f){this.Gun(r,i,x,z,y);
}}
for(let i=0;i<40;i++){let a=i*2.4,d=3.7+(i*0.11),born=(0.35+(WorldView.H(i,1)*1.7))+(i*0.02),q=this.SceneT-born;
if(q<0){continue;}let up=(((-1.75))*(1-Mathf.Min$Single_Single(1,q/0.8)))*(1-Mathf.Min$Single_Single(1,q/0.8)),go=Mathf.Max$Single_Single(0,q-0.8)*0.75;
d=Mathf.Max$Single_Single(1.7,d-go);
let x=Mathf.Sin(a)*d,z=6+(Mathf.Cos(a)*d);
if(Mathf.Abs(x)>h){continue;}if((q<0.12)&&(dt>0)){this.Fx.Dust(new Vector3(x*this.Flip,0.1,z),0.5,new Color(0.45,0.38,0.3,1));
}this.Zm(i,x,z,(a*57.29578)+180,Clips.Walk,t*40,up,d<5);
}
break;}
case 3:{if(this.cut===0){this.Pack(170,2,1.25,9,w+0.3,0.7,Clips.Walk,40,t,(-8),0);
this.Fly(0.4,7.8,1.5+((9*t)/2),dt);
break;}
if(this.cut===1){this.Fly((-0.5),6.4,((-7))+(9.5*t),dt);
for(let i=0;i<6;i++){this.So((i===0)?(r+1):r,(((i%3)-1)*1.5)+((i>2)?0.5:0),(5.5-((Math.trunc(i/3))*1.7))+(3.4*t),0,Clips.RunF,(time+(i*0.21))*21);
}break;}
this.Fly(0.8,6.8,5+(1.5*t),dt);
for(let i=0;i<6;i++){let x=(((i%3)-1)*1.5)+((i>2)?0.5:0),z=2.4-((Math.trunc(i/3))*1.7);
let q=Mathf.Min$Int32_Int32(5,(i===0)?(r+1):r);
this.So(q,x,z,x*2,Clips.Fire,(time+(i*0.1))*20);
this.Gun(q,i,x,z,x*2);
}
this.Pack(70,13,1.4,7,w,2.2,Clips.Run,26,t,5,10);
break;}
case 4:{if(this.cut===0){let z=44-(19*t);
this.Street.Put(41,0.3*this.Flip,0.02*Mathf.Sin(time*60),z,180+(3*Mathf.Sin(t*5)),1);
this.Fx.Ground(0.3*this.Flip,z,1.1,2.2,9,new Color(0,0,0,0.5),0,0.028);
for(let i=(-1);i<=1;i+=2){this.Fx.Bill(new Vector3((0.3+(i*0.6))*this.Flip,0.7,z-2.1),0.55,0,new Color(1,0.92,0.7,0.8),1);
}if(dt>0){this.Fx.Dust(new Vector3(0.3,0.1,z+2.2),0.5,new Color(0.6,0.56,0.5,1));
}this.Pack(49,47,1.3,7,w,11,Clips.Run,44,t,9,18);
break;}
let wreck=this.SceneT-4.05;
if(wreck<0){this.Street.Put(41,((-0.4))*this.Flip,0,9.2,232,1);
this.Fx.Ground(((-0.4))*this.Flip,9.2,2,1.6,9,new Color(0,0,0,0.5),0,0.028);
if((dt>0)&&(Random.value<0.5)){this.Fx.Add(new Vector3(((-0.9))*this.Flip,1.1,8.4),new Vector3(0,1.5,0),0.3,0.9,1.1,(this.SceneT>2.6)?2:4,(this.SceneT>2.6)?new Color(1,0.7,0.3,0.9):new Color(0.3,0.29,0.28,0.5),new Color(0.2,0.18,0.17,0),(this.SceneT>2.6)?0.8:0,0,0,0,0);
}}
else {this.Street.B[41].Add(Matrix4x4.TRS(new Vector3(((-0.4))*this.Flip,Mathf.Max$Single_Single(0,(5*wreck)-((8*wreck)*wreck)),9.2+(1.2*Mathf.Min$Single_Single(1,wreck))),Quaternion.Euler(Mathf.Min$Single_Single(1,wreck*1.5)*170,232,0),Vector3.one));
}
for(let i=0;i<34;i++){let a=WorldView.H(i,1)*6.283,d=1.7+(WorldView.H(i,2)*2.6),k=WorldView.Ease(((this.SceneT-1.8)-(WorldView.H(i,8)*0.5))/1.5),x=Mathf.Clamp$Single_Single_Single(((-0.4))+(Mathf.Sin(a)*d),- w,w),z=9.4+(Mathf.Cos(a)*d);
if(wreck>0){this.Zm(i,x+((Mathf.Sin(a)*Mathf.Min$Single_Single(0.5,wreck))*4),z+((Mathf.Cos(a)*Mathf.Min$Single_Single(0.5,wreck))*4),(a*57.29578)+180,Clips.Fall,wreck*40,0,false);
}else {this.Zm(i,x,Mathf.Lerp(z+15,z,k),(k<1)?180:((a*57.29578)+180),(k<1)?Clips.Run:Clips.Attack,t*((k<1)?36:22),0,z<10);
}}
if(this.cut===2){for(let i=0;i<4;i++){let x=(i-1.5)*1.5,y=(- x)*5;
this.So(r,x,0.3+((i&1)*0.4),y,(wreck<0)?Clips.Fire:Clips.Aim,(time+(i*0.1))*20);
if(wreck<0){this.Gun(r,i,x,0.3+((i&1)*0.4),y);
}}
if((wreck>0)&&((wreck-dt)<=0)){this.Boom((-0.4),9.2,2.6);
this.Shake(1);
}
}
break;}
default:{this.Bags(h,1.7);
for(let i=0;i<5;i++){let x=(i-2)*1.4,z=0.35+((i&1)*0.45);
let q=Mathf.Min$Int32_Int32(5,(i===2)?(r+1):r);
let f=this.cut===2;
this.So(q,x,z,x*2,f?Clips.Fire:Clips.Aim,(time+(i*0.1))*20);
if(f){this.Gun(q,i,x,z,x*2);
}}
if(this.cut===2){this.Pack(54,6.2,1.2,9,w,0.9,Clips.Walk,42,t,3,13);
for(let i=0;i<7;i++){let q=(t-0.2)-(i*0.2);
if(q>0){this.Zm(i+90,((WorldView.H(i,23)-0.5)*2)*w,5.6+(WorldView.H(i,24)*2),180,Clips.Fall,q*34,0,false);
}}
}
else {this.Pack(this.Low?190:330,9,1.05,9,w,0.85,Clips.Walk,40,this.SceneT,6,24);
this.Gi((-1.8),31-(this.SceneT*0.8),180,Clips.GiantWalk,this.SceneT*20,2.6);
this.Gi(2.4,38-(this.SceneT*0.8),180,Clips.GiantWalk,(this.SceneT*20)+9,2.6);
if((this.cut===1)&&(this.At(0.4)||this.At(1.1))){this.Shake(0.3);
}}
break;}
}
}
Bags(h,z){let m=Math.trunc(Mathf.Floor((h/0.95)+0.5));
for(let i=0;i<m;i++){this.Street.Put(44,(((i-((m-1)*0.5))*2)*h)/m,0,z+((i&1)*0.2),i*7,0.9);
}}
Boom(x,z,r){let p=new Vector3(x*this.Flip,0.5,z);
this.Fx.Boom(p,r);
this.Light(Vector3.op_Addition(p,Vector3.up),new Color(6,3,1,1),1);
for(let i=0;i<9;i++){this.Throw(48,p,Random.Range$Single_Single(0.1,0.22),6);
}this.SceneEv.push(Object.assign(new GameEvent(),{Type:11,X:p.x,Y:0.5,Z:z,A:r,B:1}));
}
Fly(x,y,z,dt){this.spin+=dt*1500;
this.Street.B[19].Add(Matrix4x4.TRS(new Vector3(x*this.Flip,y,z),Quaternion.Euler(12,0,3*Mathf.Sin(this.SceneT*2)),Vector3.op_Multiply$Vector3_Single(Vector3.one,0.62)));
this.Street.B[20].Add(Matrix4x4.TRS(new Vector3(x*this.Flip,y+1.21,z+0.16),Quaternion.Euler(12,this.spin%360,0),Vector3.op_Multiply$Vector3_Single(Vector3.one,0.66)));
}
}
WorldView.Chunk=class{
constructor(){this.P=0;this.Pos=new Vector3();this.Vel=new Vector3();this.Rot=new Vector3();this.Spin=new Vector3();this.S=0;this.T=0;}
};
WorldView.run=[Clips.Fire,Clips.RunF,Clips.RunL,Clips.RunR,Clips.RunB,Clips.Cheer,Clips.Aim];
WorldView.cyan=new Color(0.16,0.62,1,1);
WorldView.amber=new Color(1,0.75,0.2,1);
WorldView.lime=new Color(0.3,1,0.4,1);
WorldView.red=new Color(1,0.2,0.14,1);
WorldView.blue=new Color(0.16,0.42,1,1);
WorldView.bolt=[WorldView.cyan,WorldView.cyan,new Color(0.2,0.85,1,1),new Color(1,0.6,0.12,1),new Color(0.72,0.35,1,1),new Color(1,0.7,0.2,1)];
WorldView.arm=[WorldView.cyan,new Color(1,0.55,0.15,1),new Color(0.75,0.5,1,1),new Color(1,0.85,0.3,1),new Color(1,0.5,0.1,1),WorldView.cyan];
WorldView.sz=[1,0.97,1,1.07,1.13,1.27];
WorldView.paper=[new Color(1,0.3,0.25,1),new Color(1,0.8,0.15,1),new Color(0.25,0.7,1,1),new Color(0.35,0.9,0.4,1),new Color(1,0.5,0.85,1),new Color(1,1,1,1)];
WorldView.cuts=[[0,1.9,3.7,5.4],[0,1.9,3.6,5.5],[0,1.7,3.5,5.4],[0,2,3.6,5.4],[0,1.8,3.4,5.3],[0,2.3,3.9,5.7]];

Fx.Sheet=$Sheet;
// واجهة مكان اللعب الجديد: الناجي بيكلّم الشارع من هنا بس (window.NX)
const NX = { ready: false, failed: null, sim: null, view: null, on: null, low: false };
{
  const holder = document.createElement('div'), cv = document.createElement('canvas'); holder.id = 'nx'; holder.style.cssText = 'position:fixed;inset:0;display:none;background:#8f96a3'; cv.style.cssText = 'position:absolute;top:0;left:50%;transform:translateX(-50%);display:block'; holder.appendChild(cv);
  let q = Math.min(devicePixelRatio || 1, 2), acc = 0, stop = 0, slow = 0, cnt = 0, theme = 0; const STEP = 1 / 50;
  const size = () => { const H = innerHeight, W = Math.min(innerWidth, H * .8), k = Math.min(q, 1700 / H); cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = Math.round(W * k); cv.height = Math.round(H * k); Screen.width = cv.width; Screen.height = cv.height; };
  // درجات الجودة: [دقة، تنعيم الحواف، توهج، نماذج خفيفة]. اللعبة بتقيس السرعة وتنزل درجة لو أقل من 50 صورة في الثانية، وبتفتكر الدرجة للمرة الجاية
  const TIERS = [[2, 4, 1, 0], [1.5, 2, 1, 0], [1.25, 2, 1, 1], [1, 0, 0, 1], [.8, 0, 0, 1]]; let tier = 1, lock = false, sm = 0; try { tier = Math.min(4, Math.max(0, +(localStorage.getItem('boxgames.alnaji-street.v1.nx_tier') ?? 1) || 0)); } catch (e) {}
  const setTier = t => { tier = t; const [r, ms, po, lo] = TIERS[t]; q = Math.min(devicePixelRatio || 1, r); $post.ms = Math.min(ms, $post.mx || 4); $post.on = po; $lite = lo; if (NX.view) NX.view.Low = NX.low || !!lo; size(); };
  // «الجودة: منخفض» اختيار اللاعب: طول ما هو مختارها مفيش أي حاجة ترفع الدرجة عن 3 (من غير توهج ولا تنعيم، ونماذج خفيفة)
  const watch = dt => {
    if (dt > .15) return; slow += dt; if (++cnt < 45) return; const a = slow / 45; slow = cnt = 0; if (lock) return;
    const save = () => { if (!NX.low) try { localStorage.setItem('boxgames.alnaji-street.v1.nx_tier', tier); } catch (e) {} };
    if (a > .0205 && tier < 4) { setTier(tier + 1); save(); }
    else if (tier === 4 && Math.abs(a * 30 - 1) < .05) { lock = true; if (!NX.low) { setTier(2); save(); } }   // حتى أخف درجة ثابتة على 30 بالظبط: الموبايل نفسه محدد السرعة، فنرجّع الشكل
  }; NX.watch = watch; NX.tier = () => tier;
  // ---- الحزم: إيه اللي المرحلة محتاجاه، وترتيب الباقي في الخلفية
  const TH = [[], ['sand'], ['nat'], ['snow'], [], [], ['bridge'], ['port'], ['nat'], ['sand', 'camp'], ['sand', 'temple'], ['metro']], ALL = ['zom2', 'sol1', 'sol2', 'near', 'sol3', 'veh', 'sol4', 'bruz', 'sol5', 'brute', 'maw', 'nat', 'sand', 'snow', 'bridge', 'port', 'camp', 'temple', 'metro'];
  const own = {}, fit = () => {
    const v = NX.view; if (!v) return; if (!own.sol) { for (const k of ['sol', 'solN', 'zom', 'zomF', 'zomN', 'giant', 'maw', 'bruz']) own[k] = Array.isArray(v[k]) ? [...v[k]] : v[k]; own.pz = Street.names.indexOf('pz_s5'); own.B = v.Street.B.slice(own.pz, own.pz + 5); const H = v.Hand; v.Hand = (r, g) => H.call(v, near(r), g); }
    // لحد ما حزمة الرتبة أو الوحش توصل، بنستخدم أقرب واحد جاهز
    for (let r = 1; r <= 5; r++) { const q = near(r); v.sol[r] = own.sol[q]; v.solN[r] = own.solN[q]; v.Street.B[own.pz + r % 5] = own.B[q % 5]; }
    for (let i = 0; i < 4; i++) { const j = $done.zom2 ? i : i & 1; v.zom[i] = own.zom[j]; v.zomF[i] = own.zomF[j]; v.zomN[i] = $done.near ? own.zomN[j] : v.zom[i]; }
    v.giant = $done.brute ? own.giant : own.maw; v.maw = $done.maw ? own.maw : own.giant; v.bruz = $done.bruz ? own.bruz : v.giant;
  }, near = r => { for (let q = r; q > 0; q--) if ($done['sol' + q]) return q; for (let q = r + 1; q < 6; q++) if ($done['sol' + q]) return q; return r; };
  /** الزعيم بتاع المرحلة، وبيظهر في الآخر فبينزل بعد البداية */
  const boss = n => { const L = new Level(); L.N = n; Design.Apply(L); return L.Boss === 2 || n % 6 === 5 ? 'maw' : 'brute'; };
  /** الحزم اللازمة علشان المرحلة تبدأ: المكان ورتبة الجنود. big: محتاجين العملاق من أول لقطة */
  NX.need = (n, rank, extra) => { const L = new Level(); L.N = n; Design.Apply(L); return ['core', 'sol' + Math.min(5, Math.max(L.Rank, rank || 1)), ...TH[Design.Theme(n)], ...(extra || [])]; };
  NX.boss = boss; NX.has = a => a.every(k => $done[k]);
  let chain = Promise.resolve(), gate = 0; const busy = () => NX.ready && NX.play && !gate;
  DATA.cb = k => { const s = DATA.q[k]; if (!s) return; DATA.q[k] = 0; chain = chain.then(() => $glOk).then(() => $open(k, s, busy)).then(() => { fit(); for (const f of ($wait[k] || []).splice(0)) f(); }).catch(e => { console.log('street pack ' + k + ': ' + e); DATA.w[k] = 0; for (const f of ($wait[k] || []).splice(0)) f(e); }); };
  DATA.er = k => { DATA.t[k] = (DATA.t[k] || 0) + 1;
    if (DATA.t[k] >= 3) { const why = Error('Missing street pack: ' + k); for (const f of ($wait[k] || []).splice(0)) f(why); return; }
    setTimeout(() => { if ($wait[k]?.length) DATA.get(k); }, 700 * DATA.t[k]);
  };
  let $glUp; const $glOk = new Promise(r => $glUp = r), one = k => $done[k] ? null : new Promise((y, n) => { const wait = $wait[k] || ($wait[k] = []); if (!wait.length && !DATA.w[k]) DATA.t[k] = 0; wait.push(e => e ? n(e) : y()); if (!DATA.w[k] && wait.length === 1) DATA.get(k); });
  /** يستنى حزم معينة. prog(من 0 لـ1) */
  NX.want = async (a, prog) => { gate++; try { let c = a.filter(k => $done[k]).length; prog && prog(c / a.length); await Promise.all(a.map(async k => { if (!$done[k]) { await one(k); c++; prog && prog(c / a.length); } })); } finally { gate--; } };
  /** باقي الحزم واحدة ورا واحدة: اللي المرحلة دي والجاية محتاجينه الأول */
  let bg = 0; NX.rest = async (n, rank) => { const id = ++bg, r = Math.max(NX.army(n)[0], rank || 1), first = ['zom2', boss(n), 'sol' + Math.min(5, r + 1), 'near', 'veh', 'sol' + Math.min(5, r + 2), ...NX.need(n + 1), ...NX.need(n + 2)]; for (const k of [...first, ...ALL]) { if (id !== bg) return; if ($done[k]) continue; try { await one(k); } catch (e) {} await new Promise(r => setTimeout(r, busy() ? 350 : 30)); } };
  NX.load = async (need, prog) => {
    try {
      if (typeof DecompressionStream === 'undefined') throw Error('old webview'); document.body.insertBefore(holder, document.getElementById('nums') || null); setTier(tier); for (const k in DATA.q) DATA.cb(k); await $init(cv); $glUp(); prog(.12); $post.ms = Math.min($post.ms, $post.mx);
      const c = new GameObject('Camera').AddComponent(Camera); c.fieldOfView = 46; const s = new GameObject('Sun').AddComponent(Light); NX.cam = c; NX.sfx = new Sfx(new GameObject('Sound')); NX.view = new WorldView(c, s); fit(); addEventListener('resize', size); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); window.__fail && window.__fail('E5', window.__i18n('k003'), 'street context lost'); });
      await NX.want(need, p => prog(.12 + .84 * p)); NX.menu(0); holder.style.visibility = 'hidden'; holder.style.display = 'block'; NX.frame(1 / 60, false); holder.style.display = 'none'; holder.style.visibility = ''; NX.ready = true;
    } catch (e) { NX.failed = String(e && e.stack || e); holder.remove(); console.log('street: ' + NX.failed); }
  };
  const fresh = (seed, o, th) => { const L = new Level(); Object.assign(L, o); if (o.N) Design.Apply(L); if (!L.Siege) L.Half = Design.Wide[th] || 4.2; L.Cap = NX.low || tier >= 3 ? 230 : 380; NX.sim = new Sim(seed, L); NX.view.Reset(); acc = stop = 0; };
  /** خلفية القايمة: الجندي واقف في الشارع */
  /** مهمة المستوى: الاسم والمكان والسلاح (Design.cs) */
  NX.design = n => { const L = new Level(); L.N = n; Design.Apply(L); return { title: Design.Title(n), theme: Design.Theme(n), weapon: L.Weapon, acts: L.Acts.length, siege: L.Siege, boss: L.Boss }; };
  NX.menu = th => { fresh(1, {}, th); theme = th; NX.view.SetTheme(th); NX.view.Menu = 1; NX.view.IntroT = 0; NX.play = false; };
  /** بداية مرحلة. o: شوف كلاس Level في game-core.js */
  NX.start = (seed, th, o) => { fresh(seed, o, th); theme = th; NX.view.SetTheme(th); NX.view.Menu = 0; NX.view.Scene = -1; NX.view.IntroT = 1.7; NX.play = true; NX.sim.Step(STEP); };
  /** مشهد تمثيلي قبل المرحلة: id (0-5)، رتبة الجنود، الاتجاه، ودالة بتتنده لما يخلص */
  NX.scene = (id, rank, flip, done) => { NX.view.Play(id, rank, flip); NX.done = done; };
  NX.skipScene = () => { const v = NX.view; if (v && v.Scene >= 0) { v.EndScene(); const d = NX.done; NX.done = null; d && d(); } };
  NX.army = n => [Design.Army(n), Design.ArmyAt];
  NX.move = (d, f) => { if (NX.play && NX.sim) { NX.sim.Move(NX.sim.TX + d * 7.4 * NX.sim.K); if (f) NX.sim.Push(f); } };
  NX.quality = hi => { if (NX.low === !hi && NX.view) return; NX.low = !hi; lock = false; slow = cnt = 0; let t = 1; try { t = Math.min(4, Math.max(0, +(localStorage.getItem('boxgames.alnaji-street.v1.nx_tier') ?? 1) || 0)); } catch (e) {} if (NX.view) setTier(hi ? t : Math.max(t, 3)); else tier = hi ? t : Math.max(t, 3); };
  // ---- حفظ مكان اللعب بالظبط: كل حالة المعركة (الجنود، الزومبي، البوابات، العملاق، المسافة) في نص صغير
  const SV = 3, SKIP = { Events: 1, head: 1, next: 1, bangs: 1, Corpses: 1, Picks: 1, Lv: 1 }, KIND = { Items: () => new Item(), Shots: () => new Shot() }, num = v => Number.isInteger(v) ? v : Math.round(v * 1e3) / 1e3;
  const flat = o => { const r = {}; for (const k in o) { const v = o[k]; if (typeof v === 'number') r[k] = num(v); else if (typeof v === 'boolean' || typeof v === 'string') r[k] = v; else if (Array.isArray(v) && v.every(x => typeof x === 'number')) r[k] = v.map(num); } return r; };
  NX.save = () => {
    const s = NX.sim; if (!NX.play || !s || s.Over) return null; const r = { v: SV, th: theme, L: flat(s.Lv), rnd: s.rnd.s, S: flat(s), a: {} };
    for (const k in s) { const v = s[k]; if (SKIP[k]) { delete r.S[k]; continue; } if (ArrayBuffer.isView(v)) r.a[k] = Array.from(v.subarray(0, k[0] === 'E' ? s.N : 40), num); else if (KIND[k]) { delete r.S[k]; r.a[k] = v.filter(x => k === 'Items' ? !x.Used : x.Kind >= 3).map(flat); } }
    r.boss = s.Boss ? flat(s.Boss) : null; return r;
  };
  /** يرجّع المعركة زي ما كانت. false لو الحفظ من إصدار تاني */
  NX.resume = r => {
    try {
      if (!r || r.v !== SV) return false; const L = Object.assign(new Level(), r.L), s = new Sim(1, L); s.rnd.s = r.rnd; Object.assign(s, r.S); for (const k in r.a) { if (KIND[k]) s[k] = r.a[k].map(o => Object.assign(KIND[k](), o)); else s[k].set(r.a[k]); }
      s.Boss = r.boss ? Object.assign(new Boss(), r.boss) : null; s.BuildGrid(); s.Events.length = 0; NX.sim = s; NX.view.Reset(); acc = stop = 0; theme = r.th; NX.view.SetTheme(theme); NX.view.Menu = 0; NX.view.IntroT = 0; NX.play = true; return true;
    } catch (e) { console.log('resume: ' + e); return false; }
  };
  /** الشارع بيبان وقت اللعب بس، والقايمة ليها صورتها */
  NX.show = on => { holder.style.display = on ? 'block' : 'none'; };
  NX.head = () => { const p = NX.cam.WorldToScreenPoint(NX.view.SquadHead), r = cv.getBoundingClientRect(); return [r.left + p.x / Screen.width * r.width, r.bottom - p.y / Screen.height * r.height]; };
  /** مستوى الصوت العام (0 لـ 1.7) */
  NX.volume = v => { $vol = v; if ($bs) $bs.$m.gain.value = v; };
  NX.audio = (ac, shot) => {
    $ac = ac; if (!shot || NX.gun) return; NX.gun = 1; const G = NX.sfx.Gun, a = shot.getChannelData(0), R = shot.sampleRate, n = Math.min(a.length, R * .22 | 0), d = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / R, f = Math.min(1, (n - i) / (R * .05)); d[i] = Math.tanh((a[i] * 1.5 + Math.sin(6.283 * (62 * t + 95 * (1 - Math.exp(-t * 26)) / 26 * 1.6)) * Math.exp(-t * 24) * .95) * 1.25) * f; }   // طلقة حقيقية وتحتها خبطة واطية
    // تكسير البراميل: تسجيل حقيقي (CC0)
    const c = NX.sfx.Wood, B = window.NXA; c.g = 1; c.v = [];
    if (B) for (const n of ['wood1', 'wood2']) try { const p = ac.decodeAudioData($bytes(B[n]).buffer, b => c.v.push(b), () => {}); p && p.catch && p.catch(() => {}); } catch (e) {}
    G.d = d; G.rate = R; G.b = null; NX.sfx.Guns = [G];
    // رتب السلاح: نفس الطلقة بس أبطأ شوية وأتقل، والرتبة التالتة والرابعة ليها ارتداد قصير وراها
    for (const [sp, amt, f0, echo] of [[.9, 1.05, 58, 0], [.81, 1.15, 54, .22], [.73, 1.25, 50, .34], [.66, 1.32, 47, .4]]) {
      const m = Math.min(a.length / sp, R * .27) | 0, q = new Float32Array(m), at = (i) => { const u = i * sp, k = u | 0; return k + 1 < a.length && i >= 0 ? a[k] + (a[k + 1] - a[k]) * (u - k) : 0; };
      for (let i = 0; i < m; i++) { const t = i / R; q[i] = Math.tanh(((at(i) + echo * at(i - R * .032 | 0)) * 1.5 + Math.sin(6.283 * (f0 * t + 5.6 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 21) * amt) * 1.2) * Math.min(1, (m - i) / (R * .06)); }
      const c = new AudioClip; c.rate = R; c.d = q; NX.sfx.Guns.push(c);
    }
  };
  NX.frame = (dt, paused) => {
    const raw = dt; sm = Math.abs(dt - sm) < .012 ? sm + (dt - sm) * .25 : dt; dt = sm;   // تنعيم الوقت بين الصور
    Time.deltaTime = dt; Time.time += dt; Time.unscaledTime += dt; const s = NX.sim, v = NX.view; let vd = paused ? 0 : dt;
    if (!paused) {
      if (v.Stop > 0) { stop = Math.max(stop, v.Stop); v.Stop = 0; } if (stop > 0) { stop -= dt; vd = dt * .12; }
      if (NX.play && v.IntroT <= .4 && v.Scene < 0) { const n = Math.max(1, Math.ceil(vd / .021)); for (let k = 0; k < n && vd > 0; k++) { s.Step(vd / n); NX.sfx.Size = s.Figures; NX.sfx.Arm = s.Weapon; for (const e of s.Events) { v.OnEvent(e, s); NX.sfx.OnEvent(e); NX.on && NX.on(e); } s.Events.length = 0; } }
    }
    if (NX.skip) { v.IntroT = 0; return; }
    v.Draw(s, vd, Time.time); $flush(NX.cam);
    if (v.Scene >= 0) { NX.sfx.Size = 4; NX.sfx.Arm = 0; for (const e of v.SceneEv) NX.sfx.OnEvent(e); v.SceneEv.length = 0; if (v.SceneT >= v.SceneLen - .02) NX.skipScene(); }
    if (NX.play && !paused && !navigator.webdriver) watch(raw);
  };
}
NX.Ev = Object.fromEntries('Hit EnemyDie Pick Gate GateBad Break Blocked TroopLost Shot Rocket Zap Boom WeaponUp BossRoar BossWindup BossSlam BossHit BossDie Skill ShieldHit Leak WallHit WallBreak GiftDrop Gift LevelUp RankUp HeroHit Strike Win Lose Spit Acid Rise Join Act Rock'.split(' ').map((k, i) => [k, i])); window.NX = NX; DATA.up && DATA.up();

})();
