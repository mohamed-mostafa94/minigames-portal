// Original baked detail for the existing colour textures. Rendering still samples
// one base map per material. No extra normal map, mesh, shader, or GPU allocation.
const mix = (a,b,t) => a+(b-a)*t;
const smooth = v => v*v*(3-2*v);
const hash = (x,y) => {
    let n=Math.imul(x+137,0x71f3a23b)^Math.imul(y+257,0x2c1b3c6d);
    n=Math.imul(n^(n>>>15),0x45d9f3b);
    return ((n^(n>>>16))>>>0)/4294967296;
};
// Use separate knots per scale; grid wraps cleanly across the colour tile.
function field(w,h,nx,ny) {
    const a=new Float32Array(nx*ny);
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)a[x+y*nx]=hash(x+nx*31,y+ny*71);
    const makeAxis=(n,grid)=>{
        const i=new Uint16Array(n),j=new Uint16Array(n),k=new Float32Array(n);
        for(let p=0;p<n;p++){
            const t=p/n*grid,q=Math.floor(t);
            i[p]=q;j[p]=(q+1)%grid;k[p]=smooth(t-q);
        }
        return [i,j,k];
    };
    const [ax,bx,tx]=makeAxis(w,nx),[ay,by,ty]=makeAxis(h,ny);
    return (x,y)=>mix(mix(a[ax[x]+ay[y]*nx],a[bx[x]+ay[y]*nx],tx[x]),mix(a[ax[x]+by[y]*nx],a[bx[x]+by[y]*nx],tx[x]),ty[y]);
}

export function ageSurface(ctx,w,h,kind='stone') {
    const image=ctx.getImageData(0,0,w,h),data=image.data;
    const vertical=kind==='wood',horizontal=kind==='timber',wood=vertical||horizontal;
    const streak=field(w,h,vertical?48:horizontal?5:23,vertical?5:horizontal?48:27);
    const coarse=field(w,h,wood?6:4,wood?6:5);
    const mottles=field(w,h,11,13);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4;
        const f=streak(x,y),m=mottles(x,y),b=coarse(x,y);
        const dark=data[i]<112;
        const detail=wood ? (f-.5)*39+(m-.5)*13+(b-.5)*18 : (f-.5)*11+(m-.5)*23+(b-.5)*27;
        const wear=wood?0:Math.max(0,m-.65)*(kind==='plaster'?66:42);
        const pit=wood?Math.min(0,f-.25)*15:Math.min(0,f-.25)*26;
        const scale=dark?.65:1;
        data[i]+=(detail+wear+pit)*scale;
        data[i+1]+=(detail+wear*.85+pit*.91)*scale;
        data[i+2]+=(detail+wear*.7+pit*.79)*scale;
    }
    ctx.putImageData(image,0,0);
}
