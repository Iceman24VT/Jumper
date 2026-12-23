/* Owns the one WebGL renderer and hands it to whichever 3D era is showing. */
import * as THREE from 'three';
export async function create(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
  renderer.info.autoReset=true;
  const eras={};let cur=null,q='auto',sz=[640,480,1];
  return{
    renderer,eras,
    async load(n){
      if(eras[n])return;
      const m=await import(`./era${n}.js`);const e=await m.build({renderer});eras[n]=e;e.quality?.(q);
      if(e.warm)await e.warm();
    },
    show(n){cur=eras[n];cur.enter?.();cur.size(...sz)},
    size(w,h,d){sz=[Math.max(2,w),Math.max(2,h),d];cur?.size(...sz)},
    quality(v){q=v;for(const k in eras)eras[k].quality?.(v)},
    camOpts(n){return eras[n].cam},
    on(e,sim){cur.on?.(e,sim)},
    frame(sim,dt,ui,cam){cur.frame(sim,dt,ui,cam)},
  };
}
