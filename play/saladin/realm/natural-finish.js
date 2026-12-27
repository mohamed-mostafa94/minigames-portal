import * as T from '../three.module.js?v=b11dec-a';

// Bundled, original texture atlases. If either image cannot be decoded in time,
// leave its existing art active. Gameplay does not depend on either asset.
function localTexture(file, isColour) {
    return new Promise(resolve => {
        const image = new Image();
        let expired = false;
        const timer = setTimeout(() => { expired = true; resolve(null); }, 2500);
        image.onerror = () => { clearTimeout(timer); resolve(null); };
        image.onload = () => {
            clearTimeout(timer);
            if (expired) return;
            const tex = new T.Texture(image);
            if (isColour) tex.colorSpace = T.SRGBColorSpace;
            else tex.wrapS = tex.wrapT = T.RepeatWrapping;
            tex.anisotropy = 2;
            tex.needsUpdate = true;
            resolve(tex);
        };
        image.src = new URL(`../img/natural-finish/${file}`, import.meta.url).href;
    });
}
export const naturalTextures = Promise.all([localTexture('foliage-v2.png',true), localTexture('ground-v2.png',false)]);

// Each sprite owns one quadrant. Keep UVs inside the padded cell for mipmaps.
function remap(g, cell, u0=0, v0=0, su=1, sv=1) {
    const u=g.attributes.uv, x=cell%2*.5, y=cell<2?.5:0, g0=10/512, span=.5-g0*2;
    for(let i=0;i<u.count;i++)u.setXY(i,x+g0+span*(u0+u.getX(i)*su),y+g0+span*(v0+u.getY(i)*sv));
    return g;
}
function groups(count, callback) {return Array.from({length:count},(_,i)=>callback(i));}

// Canopy cards are arranged in radial boughs with open gaps, not upright crossed
// billboard planes. The camera can circle above and the canopy keeps volume.
export function naturalCanopy(merge, cell) {
    const pine=cell===0, parts=[];
    function ring(count,h,outer,w,l,tilt,twist) {
        for(let i=0;i<count;i++){
            const a=(i/count)*Math.PI*2+twist, off=Math.sin(i*2.1)*.14;
            const f=remap(new T.PlaneGeometry(w*(1+off),l*(1-off)),cell);
            f.rotateZ(Math.PI);
            f.rotateX(-Math.PI/2+tilt+Math.sin(i*1.6)*.17);
            f.translate(Math.sin(i*4)*.21,h+Math.cos(i*2)*.20,outer+Math.cos(i*3)*.25);
            f.rotateY(a);
            parts.push(f);
        }
    }
    if(pine){ring(8,3.88,1.00,2.5,2.8,.31,.16);ring(6,4.67,.60,2.4,2.7,.42,.56);}
    else{ring(10,3.58,1.07,2.5,2.7,.47,.14);ring(8,4.48,.78,2.3,2.6,.62,.49);ring(5,5.13,.35,2.0,2.2,.26,.03);}
    const canopy=merge(parts);
    for(const g of parts)g.dispose();
    return canopy;
}

export function naturalPalm(merge) {
    const fronds=groups(13,i=>{
        const l=2.67+(i%4)*.28, rise=i%3;
        const g=new T.PlaneGeometry(1.38,l,2,5), p=g.attributes.position;
        for(let v=0;v<p.count;v++){
            const t=p.getY(v)/l+.5;
            p.setXYZ(v,p.getX(v)*(1-.30*t),Math.sin(t*Math.PI)*(.46+rise*.13)+t*(rise*.48-.93),(t-.07)*l);
        }
        g.rotateY((i/13)*Math.PI*2+.29*(i%2));g.translate(.65,5.36,0);
        g.computeVertexNormals();return remap(g,2);
    });
    const crown=merge(fronds);for(const g of fronds)g.dispose();
    return crown;
}

export function naturalPalmTrunk() {
    const g=new T.CylinderGeometry(.18,.31,5.47,8,12), p=g.attributes.position;
    g.translate(0,2.735,0);
    for(let i=0;i<p.count;i++){
        const t=p.getY(i)/5.47, r=1+.08*Math.sin(t*Math.PI*30);
        p.setXYZ(i,p.getX(i)*r+t*t*.65,p.getY(i),p.getZ(i)*r);
    }
    g.computeVertexNormals();return remap(g,3);
}
