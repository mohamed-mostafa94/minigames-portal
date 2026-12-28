import * as THREE from '../three.module.js?v=b11dec-a';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
// Story-only reconstruction: known landmarks and relationships, not a literal survey of 1187.
export function makeJerusalem1187(w,d,ground){
 const city=new THREE.Group(),enclosure=new THREE.Group(),rock=new THREE.Group(),qibli=new THREE.Group();
 city.name='Jerusalem-1187-reconstruction';enclosure.name='Haram-al-Sharif-SE';rock.name='Dome-of-the-Rock-octagonal';qibli.name='Al-Aqsa-Qibli-south';
 city.add(enclosure,rock,qibli);
 const mat=(color,metalness=0,roughness=.88)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const ivory=mat('#d7bd93'),pale=mat('#e8d3a8'),mortar=mat('#b09b76'),ash=mat('#bbb4a7'),lead=mat('#56616a',.28,.62),oldGold=mat('#c8a361',.58,.51),wood=mat('#5b3c26'),shade=mat('#372c20'),glass=[mat('#386753'),mat('#295e5a'),mat('#9b7b43'),mat('#b88c48'),mat('#537759')];
 let seed=12587;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 // One small shared texture adds masonry courses without adding individual meshes or draw calls.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#a29a8c';ctx.fillRect(0,0,256,256);
 for(let row=0;row<8;row++)for(let col=-1;col<4;col++){
    const x=col*64+(row%2)*32,y=row*32,mix=(Math.abs(col*53+row*71)%17)-8;
    const grad=ctx.createLinearGradient(0,y,0,y+32);grad.addColorStop(0,`rgb(${239+mix} ${233+mix} ${222+mix})`);grad.addColorStop(1,`rgb(${221+mix} ${215+mix} ${202+mix})`);
    ctx.fillStyle=grad;ctx.fillRect(x+1,y+1,62,30);
 }
 const masonry=new THREE.CanvasTexture(canvas);masonry.colorSpace=THREE.SRGBColorSpace;masonry.wrapS=masonry.wrapT=THREE.RepeatWrapping;masonry.anisotropy=2;
 for(const m of [ivory,pale,mortar])m.map=masonry;

 const batches=new Map();
 function add(g,m,x,y,z,root=city,angle=0){
   const vertices=g.index?g.toNonIndexed():g; if(vertices!==g)g.dispose();
   if(angle)vertices.rotateY(angle);vertices.translate(x,y,z);
   if(!batches.has(root))batches.set(root,new Map());const mats=batches.get(root);if(!mats.has(m))mats.set(m,[]);mats.get(m).push(vertices);
 }
 const box=(a,b,c,m,x,z,base=ground(x,z),o=city,angle=0)=>{
    const g=new THREE.BoxGeometry(a,b,c);
    if(m.map===masonry){const pos=g.attributes.position,normal=g.attributes.normal,uv=g.attributes.uv;
      for(let i=0;i<pos.count;i++){
        const floor=Math.abs(normal.getY(i))>.8,side=Math.abs(normal.getX(i))>.8;
        uv.setXY(i,(side?pos.getZ(i)+z:pos.getX(i)+x)/3.25,(floor?pos.getZ(i)+z:pos.getY(i)+base+b/2)/2.45);
      }
    }
    add(g,m,x,base+b/2,z,o,angle);
 };

 const cyl=(rTop,rBot,h,n,m,x,z,y,o,az=0)=>add(new THREE.CylinderGeometry(rTop,rBot,h,n),m,x,y+h/2,z,o,az);
 const hemi=(r,squash,m,x,z,y,o)=>{const g=new THREE.SphereGeometry(r,36,16,0,Math.PI*2,0,Math.PI/2);g.scale(1,squash,1);add(g,m,x,y,z,o);};
 const pitched=(width,length,eave,rise,x,z,m,o,base)=>{
   const shape=new THREE.Shape();shape.moveTo(-width/2,0);shape.lineTo(0,rise);shape.lineTo(width/2,0);shape.closePath();
   const g=new THREE.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false});g.translate(0,0,-length/2);add(g,m,x,base+eave,z,o);
 };
 const arch=(r,posts,m,x,z,y,o)=>{
   const curve=new THREE.CatmullRomCurve3(Array.from({length:10},(_,i)=>{const a=i*Math.PI/9;return new THREE.Vector3(r*Math.cos(a),posts+r*Math.sin(a),0);}));
   add(new THREE.TubeGeometry(curve,12,.09,5,false),m,x,y,z,o);box(.13,posts,.19,m,x-r,z,y,o);box(.13,posts,.19,m,x+r,z,y,o);
 };
 const hw=w/2,hd=d/2,gateX=-9;
 function wall(x1,z1,x2,z2,gate=false){
   const len=Math.hypot(x2-x1,z2-z1),az=-Math.atan2(z2-z1,x2-x1),count=Math.ceil(len/2.5);
   for(let i=0;i<count;i++){
      const t=(i+.5)/count,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t,y=ground(x,z)-.25;
      if(gate&&Math.abs(x-gateX)<2.51)continue;
      box(len/count+.16,5.6,1.33,i%4===0?mortar:ivory,x,z,y,city,az);
      if(i%2===0)box(.91,.75,1.12,pale,x,z,y+5.6,city,az);
      if(i%9===2){box(3.45,7.7,3.45,ivory,x,z,y);box(3.7,.28,3.7,mortar,x,z,y+7.7);}
   }
 }
 wall(-hw,-hd,hw,-hd);wall(hw,-hd,hw,hd);wall(hw,hd,-hw,hd,true);wall(-hw,hd,-hw,-hd);
 // Keep the playable opening west of the raised sanctuary, with a clear lane behind it.
 const south=ground(gateX,hd)-.1;
 box(1.75,8,3.2,ivory,gateX-2.2,hd,south);box(1.75,8,3.2,ivory,gateX+2.2,hd,south);
 box(4.55,3,2.45,mortar,gateX,hd,south+4.65);
 const southDoors=new THREE.Group();city.add(southDoors);
 box(2.78,4.12,.45,wood,gateX,hd-.75,south,southDoors);
 city.userData.southEntry=hd;city.userData.southEntryX=gateX;
 city.userData.setEntryOpen=part=>{southDoors.position.y=-4.45*part;};
 arch(1.39,2.72,pale,gateX,hd+1.26,south,city);
 // The western citadel and the main northern/western urban area are separate from the sanctuary.
 const cx=-hw+5,cz=hd-6,castleY=ground(cx,cz);
 box(7,11.5,6.7,ivory,cx,cz,castleY);box(7.45,.46,7.1,mortar,cx,cz,castleY+11.5);
 for(const x of [cx-3,cx+3])for(const z of [cz-2.75,cz+2.75])box(1.2,1.2,1.2,ivory,x,z,castleY+11.9);
 // Ordered wards behind the wall. Keep the southeast sanctuary and the central gate approach open.
 const inner=new THREE.Group();inner.name='ordered-inner-wards';city.add(inner);
 let innerCount=0;
 for(const [anchorX,anchorZ,cols,rows] of [[-17,-15,4,3],[-17,1,4,4],[-13,16,3,2],[10,-15,5,3]]){
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
     const x=anchorX+(c-(cols-1)/2)*4.45,z=anchorZ+(r-(rows-1)/2)*4.25;
     if(z>=hd-2||z< -hd+2||x<=-hw+2||x>=hw-2||Math.abs(x-gateX)<3.05&&z>hd-13||x>-5&&z>-8||Math.abs(x-cx)<5.4&&Math.abs(z-cz)<5.2)continue;
     const wide=1.86+rand()*.96,deep=1.85+rand()*.87,h=1.6+rand()*1.94,y=ground(x,z),tone=(r+c)%4;
     box(wide,h,deep,tone===0?ivory:pale,x,z,y-.25,inner);
     box(wide+.1,.18,deep+.1,tone===1?ash:mortar,x,z,y+h-.25,inner);
     box(.34,.78,.08,wood,x+.17,z+deep/2+.04,y-.11,inner);
     if(tone===2){box(wide,.22,.10,ivory,x,z-deep*.46,y+h-.12,inner);box(.12,.22,deep,ivory,x-wide*.47,z,y+h-.12,inner);}
     if(tone===1)box(.37,.36,.39,mortar,x+wide*.25,z-deep*.2,y+h-.11,inner);
     innerCount++;
   }
 }
 city.userData.innerBuildingCount=innerCount;
 // A continuous stone-supported terrace follows the eastern hill. The congregational hall
 // sits directly on its southern end; only the Dome has a separate shallow upper platform.
 const px=10,pz=8,plat=ground(px,pz)+.68;
 const terrace=new THREE.Group();terrace.name='Continuous-precinct-retaining-foundation';enclosure.add(terrace);
 const boundary=[[-4,-6],[24,-6],[24,hd+.15],[-4,hd+.15]];
 const fill=boundary.flatMap(([x,z])=>[[x,z],[x*.75+px*.25,z*.75+pz*.25]]);
 const floor=Math.min(...fill.map(([x,z])=>ground(x,z)),...Array.from({length:18},(_,j)=>Array.from({length:15},(_,i)=>ground(-4+i*2,-6+j*2))).flat())-.65;
 const length=hd+6.15,czTerrace=(hd+.15-6)/2;
 box(28,plat-floor,length,mortar,px,czTerrace,floor,terrace);
 const stone=[ivory,mortar,mat('#a79372'),mat('#bba57a')];
 for(let i=0;i<boundary.length;i++){
    const [ax,az]=boundary[i],[bx,bz]=boundary[(i+1)%boundary.length],dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz),n=Math.ceil(d/1.82),ang=-Math.atan2(dz,dx),nx=dz/d,nz=-dx/d;
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,x=ax+dx*t,z=az+dz*t,surface=ground(x,z),toe=Math.min(surface,plat-.5)-.44;
      const count=Math.max(1,Math.ceil((plat-toe)/.63)),layer=(plat-toe)/count;
      for(let k=0;k<count;k++)box(d/n+.055,layer+.025,.26,stone[(j+k*3+i)%stone.length],x+nx*.07,z+nz*.07,toe+k*layer,terrace,ang);
    }
 }
 city.userData.sanctuaryFoundation={top:plat,bottom:floor,footprint:[-4,24,-6,hd+.15]};
 for(let r=0;r<12;r++)for(let c=0;c<12;c++)if((r+2*c)%4===0)box(2.21,.056,2.22,c%2?ash:pale,px-12.2+2.2*c,pz-12.2+2.2*r,plat,enclosure);
 const rx=px+.1,rz=pz-5.1,ry=plat+.33;
 box(12.9,.32,12.9,pale,rx,rz,plat,rock);
 cyl(5.25,5.25,1.82,8,pale,rx,rz,ry,rock,Math.PI/8);
 cyl(5.17,5.17,2.45,8,glass[0],rx,rz,ry+1.82,rock,Math.PI/8);
 for(let j=0;j<8;j++){
   const a=j*Math.PI/4,sx=rx+Math.sin(a)*4.82,sz=rz+Math.cos(a)*4.82;
   for(let k=-2;k<=2;k++)for(let l=0;l<2;l++){
      const dx=Math.cos(a)*k*.66,dz=-Math.sin(a)*k*.66;
      box(.48,.29,.09,glass[(j+k+5+l)%5],sx+dx,sz+dz,ry+2.0+l*.48,rock,a);
   }
   if(j%2===0){box(1.07,1.65,.12,wood,sx,sz,ry+.02,rock,a);box(1.66,.19,.4,pale,sx,sz,ry+1.83,rock,a);}
 }
 cyl(5.35,5.35,.19,8,mortar,rx,rz,ry+4.29,rock,Math.PI/8);
 cyl(3.14,3.21,1.62,24,ivory,rx,rz,ry+4.46,rock);
 for(let i=0;i<16;i++){const a=i*Math.PI/8;box(.31,.93,.09,shade,rx+Math.sin(a)*3.176,rz+Math.cos(a)*3.176,ry+4.83,rock,a);}
 hemi(3.29,1.15,oldGold,rx,rz,ry+6.02,rock);
 cyl(.078,.13,.74,8,oldGold,rx,rz,ry+9.65,rock);
 // Lead-covered dome, long prayer hall and raised central nave. No 1217 porch or later minarets.
 const qx=px+.4,qz=pz+10.7,qy=plat-.025;
 for(let j=0;j<6;j++)for(let i=0;i<12;i++)if((j+i)%3===0)box(2.16,.05,1.35,i%2?pale:ash,px-12.1+2.2*i,pz+13.7+j*1.15,plat-.025,enclosure);
 box(12.5,2.1,13.8,ivory,qx,qz,qy,qibli);box(3.55,1.2,14.0,pale,qx,qz,qy+2.08,qibli);
 pitched(3.8,14.24,3.21,.76,qx,qz,lead,qibli,qy);
 for(let k=-3;k<=3;k++)if(k){pitched(1.65,14.04,2.06,.31,qx+k*1.77,qz,k%2?ash:lead,qibli,qy);}
 const fz=qz-7.01;
 for(let k=-3;k<=3;k++){const x=qx+k*1.74;box(k===0?.76:.57,k===0?1.45:1.06,.11,wood,x,fz,qy+.06,qibli);arch(k===0?.51:.37,k===0?1.18:.86,pale,x,fz-.08,qy+.06,qibli);}
 const dz=qz+4.6;cyl(2.20,2.24,1.18,12,ivory,qx,dz,qy+3.22,qibli);hemi(2.27,1.08,lead,qx,dz,qy+4.37,qibli);cyl(.060,.082,.47,8,mortar,qx,dz,qy+6.72,qibli);
 for(const x of [px-6,px+6])for(let i=0;i<4;i++)box(2.9,.10,.42,pale,x,pz-14.3-i*.37,plat-.12-i*.11,enclosure);
 // Extra-mural neighborhoods are illustrative. Terraces and gaps are arranged around
 // clear lanes, without inventing named buildings or crowding the envoy's south approach.
 const quarters=new THREE.Group();quarters.name='illustrated-extramural-neighborhoods';city.add(quarters);
 const paving=mat('#b8a780'),brick=mat('#957653'),plaster=mat('#d6c5a3');
 const pave=(x1,z1,x2,z2,wide)=>{
   const dx=x2-x1,dz=z2-z1,dist=Math.hypot(dx,dz),n=Math.ceil(dist/.8),ux=-dz/dist*wide/2,uz=dx/dist*wide/2,pos=[],uv=[];
   for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,x=x1+dx*a,z=z1+dz*a,ex=x1+dx*b,ez=z1+dz*b;
      for(const [px,pz] of [[x-ux,z-uz],[x+ux,z+uz],[ex-ux,ez-uz],[x+ux,z+uz],[ex+ux,ez+uz],[ex-ux,ez-uz]]){
         pos.push(px,ground(px,pz)+.10,pz);uv.push(px*.125,pz*.125);
      }
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,paving,0,0,0,quarters);
 };
 paving.side=THREE.DoubleSide;
 let buildingCount=0;
 for(const [bx,bz,rows,cols] of [[-hw-14,5,4,3],[hw+13,0,5,3],[-hw-15,-23,3,3],[hw+13,-25,4,3],[-11,-hd-12,3,4],[11,-hd-13,3,3]]){
   const lane=5.8;
   pave(bx-(cols-1)*lane*.5-2,bz,bx+(cols-1)*lane*.5+2,bz,1.42);
   pave(bx,bz-(rows-1)*lane*.5-3,bx,bz+(rows-1)*lane*.5+3,1.50);
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const x=bx+(c-(cols-1)/2)*lane+(c%2?.16:-.16),z=bz+(r-(rows-1)/2)*lane+(r%2?.08:-.08);
      if(Math.abs(z)<hd+2&&Math.abs(x)<hw+4||Math.abs(x-bx)<.9||Math.abs(z-bz)<.9||Math.abs(x-gateX)<9&&z>hd-1)continue;
      const bw=2.75+rand()*1.28,bd=2.45+rand()*1.32,bh=1.55+rand()*2.18,base=ground(x,z),tag=(r*3+c+buildingCount)%6;
      if(base<-.3)continue;
      box(bw,bh,bd,tag===1?plaster:tag===3?mortar:ivory,x,z,base-.28,quarters);
      box(bw+.1,.13,bd+.12,tag===4?wood:ash,x,z,base+bh-.23,quarters);
      box(.51,.97,.085,wood,x+.27,z+bd/2+.042,base-.13,quarters);
      if(tag!==4){
        box(.31,.46,.045,shade,x-bw*.24,z+bd/2+.035,base+bh*.52,quarters);
        box(.46,.075,.14,pale,x-bw*.24,z+bd/2+.065,base+bh*.51,quarters);
      }
      if(tag===0||tag===5){
        box(bw*.70,.11,bd*.43,brick,x,z+bd*.20,base+bh-.14,quarters);
        box(bw*.76,.25,.16,ivory,x,z-bd*.43,base+bh-.13,quarters);
      }

      if(tag===1||tag===4){
        box(bw,.32,.12,pale,x,z-bd/2+.05,base+bh-.10,quarters);
        box(.13,.31,bd,pale,x-bw/2+.06,z,base+bh-.10,quarters);
        box(.31,.35,.31,brick,x+bw/3,z-bd*.25,base+bh-.03,quarters);
      }
      if(tag===3){box(2.08,.13,1.24,wood,x-.2,z+bd/2+.56,base+1.36,quarters);for(const dx of [-1,1])box(.12,1.5,.12,wood,x+dx-.2,z+bd/2+1.04,base,quarters);}
      buildingCount++;
   }
 }
 city.userData.outerBuildingCount=buildingCount;
 // Only a nearby citadel flag changes ownership. No banners above either sanctuary roof.
 const flagMat=new THREE.MeshStandardMaterial({color:'#923a31',roughness:.9,side:THREE.DoubleSide});
 cyl(.045,.045,3.4,6,wood,cx,cz,castleY+12,city);add(new THREE.PlaneGeometry(2.15,1.26),flagMat,cx+1.09,castleY+14.7,cz,city);
 city.userData.setOwner=color=>flagMat.color.set(color);
 city.userData.period=1187;city.userData.landmarkAnchors={dome:[rx,rz],aqsa:[qx,qz],citadel:[cx,cz]};
 for(const [root,mats] of batches)for(const [m,geos] of mats){const g=mergeGeometries(geos,false);for(const x of geos)x.dispose();const mesh=new THREE.Mesh(g,m);mesh.castShadow=m!==flagMat;mesh.receiveShadow=true;root.add(mesh);}
 return city;
}
