import * as THREE from '../three.module.js?v=b11dec-a';

// Smooth tapered anatomical pieces. Geometry is built once, then instanced by the existing rig.
export function livingCurve(points, radius, paint, sides=10, sections=12, squash=1) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const positions=[], shades=[], indices=[], side=new THREE.Vector3(), across=new THREE.Vector3(), up=new THREE.Vector3(1,0,0);
    for(let j=0;j<=sections;j++){
        const t=j/sections,p=path.getPoint(t),tangent=path.getTangent(t);
        side.crossVectors(up,tangent).normalize();across.crossVectors(tangent,side).normalize();
        for(let i=0;i<sides;i++){
            const a=i/sides*2*Math.PI,r=radius(t),d=Math.sin(a),k=Math.cos(a),x=r*k,y=r*d*squash;
            positions.push(p.x+side.x*x+across.x*y,p.y+side.y*x+across.y*y,p.z+side.z*x+across.z*y);
            const c=paint(t,k,d);shades.push(c.r,c.g,c.b);
            if(j){const u=(j-1)*sides+i,v=(j-1)*sides+(i+1)%sides;indices.push(u,v,u+sides,v,v+sides,u+sides);}
        }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

const surfaces=new Map();
// Small tileable original canvas plates. Paint variance uses a private seed so game RNG is untouched.
export function maritimeTexture(kind,stripe=null){
    const key=kind+'|'+(stripe||'');if(surfaces.has(key))return surfaces.get(key);
    const c=document.createElement('canvas');c.width=256;c.height=256;
    const g=c.getContext('2d'),w=c.width,h=c.height;let seed=63401;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    if(kind==='wood'){
        for(let j=0;j<7;j++){
            const y=j*h/7,b=168+Math.round(rnd()*68);g.fillStyle=`rgb(${b},${b-5},${b-13})`;g.fillRect(0,y,w,h/7+1);
            const lip=g.createLinearGradient(0,y,0,y+h/7);lip.addColorStop(0,'rgba(47,29,18,.73)');lip.addColorStop(.075,'rgba(57,32,18,.58)');lip.addColorStop(.14,'rgba(252,233,199,.36)');lip.addColorStop(.30,'rgba(250,233,209,0)');lip.addColorStop(.94,'rgba(60,35,24,0)');lip.addColorStop(1,'rgba(43,29,20,.51)');g.fillStyle=lip;g.fillRect(0,y,w,h/7+1);
            const joint=(67+j*105)%w;g.fillStyle='rgba(52,33,25,.43)';g.fillRect(joint,y+3,1.3,h/7-4);
            for(const off of [-5,5]){g.fillStyle='rgba(41,32,23,.68)';g.beginPath();g.ellipse(joint+off,y+9,1.35,.95,0,0,7);g.ellipse(joint+off,y+24,1.1,.8,0,0,7);g.fill();}
        }
        for(let i=0;i<950;i++){
            const x=rnd()*w,y=rnd()*h,n=5+rnd()*62;g.strokeStyle=`rgba(${i%3===0?'88,51,26':'255,241,207'},${.041+rnd()*.16})`;g.lineWidth=.45+rnd()*.6;
            g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+n*.25,y+.8,x+n*.68,y-.85,x+n,y);g.stroke();
        }
        for(let i=0;i<12;i++){
            const x=rnd()*w,y=rnd()*h;g.strokeStyle='rgba(57,33,22,.24)';for(let k=1;k<4;k++){g.beginPath();g.ellipse(x,y,k*3.2,k*.68,.07,0,7);g.stroke();}
        }
    }else{
        g.fillStyle='#efe0c1';g.fillRect(0,0,w,h);
        if(stripe){
            g.globalAlpha=.92;g.fillStyle=stripe;for(const x of [54,170])g.fillRect(x,0,25,h);
            g.fillRect(0,19,w,4);g.fillRect(0,h-23,w,4);
            g.globalAlpha=.69;g.fillStyle='#a97535';for(const x of [51,81,167,197])g.fillRect(x,0,2,h);g.globalAlpha=1;
        }else{
            g.fillStyle='rgba(110,64,37,.52)';g.fillRect(0,27,w,3);g.fillRect(0,251,w,3);
        }
        for(let j=0;j<8;j++){
            const y=Math.round(j*h/7),q=g.createLinearGradient(0,y-3,0,y+9);q.addColorStop(0,'rgba(81,63,43,0)');q.addColorStop(.26,'rgba(92,72,47,.47)');q.addColorStop(.36,'rgba(249,230,204,.47)');q.addColorStop(1,'rgba(225,207,178,0)');g.fillStyle=q;g.fillRect(0,y-3,w,12);
            g.fillStyle='rgba(85,70,55,.46)';for(let x=1;x<w;x+=5)g.fillRect(x,y+.35,1.5,.6);
        }
        for(let i=0;i<75;i++){
            const x=rnd()*w,y=rnd()*h,r=4+rnd()*38,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(122,86,53,${.012+rnd()*.105})`);q.addColorStop(1,'rgba(120,80,44,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);
        }
        g.fillStyle='rgba(56,49,39,.11)';for(let x=0;x<w;x+=3)g.fillRect(x,0,.5,h);
        for(let i=0;i<3900;i++){const x=rnd()*w,y=rnd()*h;g.fillStyle=i%2?'rgba(248,229,201,.24)':'rgba(103,80,57,.20)';g.fillRect(x,y,.44,1.75+rnd()*4);}
        g.fillStyle='rgba(108,77,44,.42)';g.fillRect(0,0,w,3);g.fillRect(0,h-3,w,3);g.fillRect(0,0,3,h);g.fillRect(w-3,0,3,h);
    }
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
    if(kind==='wood')map.wrapS=map.wrapT=THREE.RepeatWrapping;
    surfaces.set(key,map);return map;
}

// Neutral fine-grain plates; the anatomical colour and markings are painted into the mesh below.
export function pelageTexture(kind){
    const key='pelage|'+kind;if(surfaces.has(key))return surfaces.get(key);
    const c=document.createElement('canvas'),n=c.width=c.height=256,g=c.getContext('2d');let sd=10783;
    const rnd=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296);
    if(kind==='scales'){
        g.fillStyle='#d7dbd0';g.fillRect(0,0,n,n);
        for(let y=-1;y<=26;y++)for(let x=-1;x<=32;x++){
            const xx=x*8+(y%2)*4,yy=y*10;
            const tone=Math.floor(167+rnd()*65);
            g.fillStyle=`rgb(${tone},${tone+5},${tone+1})`;g.strokeStyle='rgba(49,58,51,.47)';g.lineWidth=.55;
            g.beginPath();g.moveTo(xx+4,yy);g.quadraticCurveTo(xx+4,yy+9,xx,yy+12);g.quadraticCurveTo(xx-4,yy+9,xx-4,yy);g.quadraticCurveTo(xx,yy-4,xx+4,yy);g.fill();g.stroke();
            g.strokeStyle='rgba(248,250,237,.7)';g.beginPath();g.moveTo(xx+3,yy+3);g.quadraticCurveTo(xx+3,yy+7,xx,yy+9);g.stroke();
        }
    }else{
        g.fillStyle='#dcd7ca';g.fillRect(0,0,n,n);
        for(let i=0;i<23500;i++){
            const x=rnd()*n,y=rnd()*n,len=kind==='camel'?2+rnd()*11:1+rnd()*7,a=.13+rnd()*.42;
            g.strokeStyle=`rgba(${i%3===0?'55,49,39':'251,249,233'},${a})`;g.lineWidth=.42+rnd()*.55;g.beginPath();g.moveTo(x,y);
            g.quadraticCurveTo(x-len*.66,y+.52,x-len,y+1.4+(rnd()-.5)*2.7);g.stroke();
        }
    }
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=2;
    surfaces.set(key,map);return map;
}
export function surfaceCoords(geo, mode='fur'){
    const pos=geo.attributes.position,uv=new Float32Array(pos.count*2);
    for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        uv[i*2]=(z+Math.abs(x)*.18)*(mode==='fur'?1.6:.94)+.5;
        uv[i*2+1]=(y+(mode==='fur'?Math.abs(x)*.26:0))*(mode==='fur'?1.55:2.2)+.5;
    }
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));return geo;
}
