/* Turns the shared level data into steelwork, in metres. Each era picks its own materials and level of detail. */
import * as THREE from 'three';
import {plats,climbs,ramp,wx,wy,M,BEAM} from './level.js';
const _m=new THREE.Matrix4(),_v=new THREE.Vector3(),_n=new THREE.Vector3(),_e=new THREE.Euler(),_q=new THREE.Quaternion(),_o=new THREE.Vector3(1,1,1);
const FACES=[[0,1,2,1],[0,-1,2,1],[1,1,0,2],[1,-1,0,2],[2,1,0,1],[2,-1,0,1]]; // axis, sign, u axis, v axis
export class Geo{
  constructor(){this.p=[];this.n=[];this.t=[];this.i=[]}
  /* box with texture coordinates in metres; o: rz, ry, uv (repeats per metre), skip (faces left out) */
  box(cx,cy,cz,sx,sy,sz,o={}){
    _m.compose(_v.set(cx,cy,cz),_q.setFromEuler(_e.set(o.rx||0,o.ry||0,o.rz||0,'YXZ')),_o);
    const s=[sx,sy,sz],k=o.uv??1;
    FACES.forEach(([a,g,u,v],f)=>{
      if(o.skip&&o.skip.includes(f))return;
      const b=this.p.length/3;
      for(const [i,j] of[[-1,-1],[1,-1],[1,1],[-1,1]]){
        const c=[0,0,0];c[a]=g*s[a]/2;c[u]=i*s[u]/2;c[v]=j*s[v]/2;
        const w=_n.set(...c).applyMatrix4(_m);this.p.push(w.x,w.y,w.z);
        // lay textures by world position along the long axis so they run on from piece to piece
        const wu=u===0?cx+c[0]:c[u],wv=v===2?cz+c[2]:c[v];
        if(o.fit)this.t.push((i+1)/2,(j+1)/2);else this.t.push(wu*k,wv*k);
        const nn=[0,0,0];nn[a]=g;_n.set(...nn).applyQuaternion(_q);this.n.push(_n.x,_n.y,_n.z);
      }
      const q=windOut(this.p,b,this.n);q?this.i.push(b,b+1,b+2,b,b+2,b+3):this.i.push(b,b+2,b+1,b,b+3,b+2);
    });
    return this;
  }
  /* bar between two points */
  bar(a,b,t,o={}){
    const d=new THREE.Vector3().subVectors(b,a),L=d.length(),c=new THREE.Vector3().addVectors(a,b).multiplyScalar(.5);d.normalize();
    return this.box(c.x,c.y,c.z,t,t,L,{...o,ry:Math.atan2(d.x,d.z),rx:-Math.asin(d.y)});
  }
  get geometry(){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.t,2));g.setIndex(this.i);return g;
  }
}
function windOut(p,b,n){
  const a=b*3,ux=p[a+3]-p[a],uy=p[a+4]-p[a+1],uz=p[a+5]-p[a+2],vx=p[a+6]-p[a],vy=p[a+7]-p[a+1],vz=p[a+8]-p[a+2];
  return (uy*vz-uz*vy)*n[a]+(uz*vx-ux*vz)*n[a+1]+(ux*vy-uy*vx)*n[a+2]>0;
}
export const COLS=[8,62,112,208,258,312],TOP=wy(-6);
/* detail 0: 1996, 1: 2006, 2: 2026 */
export function tower(e,detail){
  const g={};for(const k of['deck','steel','ladder','frame','rail','hazard','slab'])g[k]=new Geo();
  const bolts=[],links=[],H=e.half*M,G=(e.gap||0)*M,B=BEAM*M,fine=detail>0,deep=fine?.5:.42;
  const strips=p=>e.frame==='single'||p.cross==='solid'?[[-H,H]]:[[-H,-G],[G,H]];
  const ladderAt=(x,y)=>climbs.some(l=>!l.chain&&Math.abs(l.x-x)<8&&l.stops3.some(s=>Math.abs(s-y)<9));
  for(const p of plats){
    const base=p.i===plats.length-1;
    for(const [z0,z1] of strips(p)){
      const zc=(z0+z1)/2,W=z1-z0;
      for(let i=1;i<p.pts.length;i++){
        const [a,b]=p.pts[i-1],[c,d]=p.pts[i];if(a===c)continue;
        const X0=wx(a),X1=wx(c),Y0=wy(b),Y1=wy(d),L=Math.hypot(X1-X0,Y1-Y0),rz=Math.atan2(Y1-Y0,X1-X0),n=Math.max(1,Math.round(L/(detail===0?1.05:3)));
        const nx=-Math.sin(rz),ny=Math.cos(rz);
        for(let s=0;s<n;s++){
          const k=(s+.5)/n,x=X0+(X1-X0)*k,y=Y0+(Y1-Y0)*k,l=L/n+(rz?.02:0),at=(o,v)=>[x+nx*v+Math.cos(rz)*o,y+ny*v+Math.sin(rz)*o];
          if(base){g.slab.box(x,y-.5,zc,l,1,W+.8,{uv:.25});continue}
          let [px,py]=at(0,-.04);
          if(detail===0)for(const o of[-W/4,W/4])g.deck.box(px,py,zc+o,l,.08,W/2,{rz,uv:.5});
          else g.deck.box(px,py,zc,l,.08,W,{rz,uv:.5});
          for(const z of[z0+.13,z1-.13]){
            const T=(o,v,h,w)=>{const [q,r]=at(0,v);g.steel.box(q,r,z,l+(fine?-v*.42:0),h,w,{rz,uv:.5})}; // longer underneath, so bends close
            if(detail===0)T(0,-.08-deep/2,deep,.2);
            else{T(0,-.1,.045,.26);T(0,-.08-deep/2,deep-.05,.035);T(0,-.08-deep,.045,.26)}
          }
          if(fine){
            const j=Math.max(1,Math.round(l/1.5));
            for(let v=0;v<j;v++){const [q,r]=at((v+.5)/j*l-l/2,-.2);g.steel.box(q,r,zc,.05,.2,W-.3,{rz,uv:.5});
              for(const z of[z0,z1])for(const o of[-.1,.1])for(const h of[-.2,-.44]){const [u,w]=at((v+.5)/j*l-l/2+o,h);bolts.push([u,w,z+(z===z0?.105:-.105),z===z0?-1:1])}}
          }
        }
      }
      // striped edges where the walkway simply stops
      for(const [x,s] of[[p.x0,1],[p.x1,-1]]){if(base||x<=13||x>=307)continue;const X=wx(x),Y=wy(ramp(p,x));g.hazard.box(X+s*.16,Y+.004,zc,.32,.012,W,{uv:1});g.hazard.box(X-s*.01,Y-.12,zc,.03,.24,W,{uv:1})}
      if(!base&&W<H*1.9)for(const z of[z0,z1]){if(Math.abs(z)>H-.01)continue;for(let i=1;i<p.pts.length;i++){const [a,b]=p.pts[i-1],[c,d]=p.pts[i];if(a===c)continue;const X0=wx(a),X1=wx(c),Y0=wy(b),Y1=wy(d),r=Math.atan2(Y1-Y0,X1-X0);g.hazard.box((X0+X1)/2,(Y0+Y1)/2+.004,z-Math.sign(z)*-.07,Math.hypot(X1-X0,Y1-Y0),.012,.14,{rz:r,uv:1})}}
    }
    if(e.frame==='twin'&&p.cross!=='solid')for(const c of p.cross){ // bridges between the frames
      const X=wx(c),Y=wy(ramp(p,c));g.deck.box(X,Y-.045,0,B*2,.08,G*2,{uv:.5});
      for(const s of[-1,1]){g.steel.box(X+s*(B-.1),Y-.33,0,.035,.45,G*2,{uv:.5});g.steel.box(X+s*(B-.1),Y-.56,0,.22,.045,G*2,{uv:.5});g.hazard.box(X+s*(B-.05),Y+.004,0,.1,.012,G*2,{uv:1})}
    }
    // outer guard cables, open where a ladder lands
    const zs=[H-.06,-H+.06];
    for(const z of zs)for(let i=1;i<p.pts.length;i++){
      const [a,b]=p.pts[i-1],[c,d]=p.pts[i];if(a===c)continue;
      const n=Math.max(1,Math.round((c-a)/(detail?13:16)));
      for(let s=0;s<n;s++){
        const u=a+(c-a)*s/n,v=a+(c-a)*(s+1)/n,yu=b+(d-b)*s/n,yv=b+(d-b)*(s+1)/n;
        if(ladderAt((u+v)/2,(yu+yv)/2)&&(z>0||e.frame==='twin'))continue;
        const U=new THREE.Vector3(wx(u),wy(yu),z),V=new THREE.Vector3(wx(v),wy(yv),z);
        for(const q of[U,V])g.rail.box(q.x,q.y+.5,q.z,.05,1,.05);
        for(const h of fine?[.55,1]:[.95])g.rail.bar(U.clone().setY(U.y+h),V.clone().setY(V.y+h),fine?.022:.05);
      }
    }
  }
  // columns stand just outside the walkways and carry them on brackets
  const zc=H+(detail?.95:.8),low=detail?-.5:-1.2;
  for(const cx of COLS)for(const s of e.frame==='single'?[-1,1]:[-1,1]){
    const X=wx(cx),Z=s*zc,h=TOP-low,y=low+h/2;
    if(detail===0)for(let k=0;k<12;k++)g.frame.box(X,low+h*(k+.5)/12,Z,.36,h/12,.36,{uv:.5});
    else{g.frame.box(X,y,Z,.045,h,.36,{uv:.5});for(const q of[-1,1])g.frame.box(X,y,Z+q*.18,.36,h,.045,{uv:.5})}
    for(const p of plats){const r=p.i===plats.length-1?null:ramp(p,cx);if(r===null||cx<p.x0-2||cx>p.x1+2)continue;g.frame.box(X,wy(r)-.35,s*(H+zc)/2,.18,.3,zc-H+.3,{uv:.5});if(fine)g.frame.box(X,wy(r)-.35,Z-s*.2,.5,.5,.03,{uv:.5})}
  }
  for(const s of[-1,1])for(let i=1;i<COLS.length;i++)g.frame.box((wx(COLS[i-1])+wx(COLS[i]))/2,TOP-.2,s*zc,wx(COLS[i])-wx(COLS[i-1]),.35,.25,{uv:.5});
  for(const cx of COLS)g.frame.box(wx(cx),TOP-.2,0,.25,.35,zc*2,{uv:.5});
  for(const cx of[COLS[0],COLS[5]])for(let k=0;k<4;k++){const X=wx(cx),a=k*TOP/4,b=(k+1)*TOP/4;g.frame.bar(new THREE.Vector3(X,a,-zc),new THREE.Vector3(X,b,zc),.12);if(fine)g.frame.bar(new THREE.Vector3(X,a,zc),new THREE.Vector3(X,b,-zc),.12)}
  // ladders and chains hang on the outer faces
  for(const l of climbs)for(const s of e.frame==='twin'?[-1,1]:[1]){
    const X=wx(l.x),Z=s*(e.half+3)*M,y0=wy(l.b),y1=wy(l.t);
    if(l.chain){for(let y=wy(l.t)-.1,i=0;y>wy(l.bot);y-=detail?.17:.34,i++)links.push([X,y,Z,i%2]);g.frame.box(X,wy(122)-.3,Z-s*.3,.1,.1,.8);continue}
    for(const q of[-1,1])g.ladder.box(X+q*.29,(y0+y1)/2,Z,.06,y1-y0,.09,{uv:1});
    for(let y=y0+.25;y<y1;y+=detail?.3:.5)g.ladder.box(X,y,Z,.56,detail?.035:.07,detail?.035:.07,{uv:1});
    for(const t of l.stops3)if(wy(t)>y0+.3)for(const q of[-1,1])g.ladder.box(X+q*.29,wy(t)-.25,Z-s*.22,.05,.05,.4,{uv:1});
  }
  return{g,bolts,links,zc};
}
/* ---------- canvas helpers for textures ---------- */
export function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c}
export function rng(s){return()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296}
/* tileable value noise, several octaves, 0..1 */
export function noiseField(n,cells,oct,seed=1){
  const out=new Float32Array(n*n);let amp=1,sum=0;const r=rng(seed);
  for(let o=0;o<oct;o++){
    const c=cells<<o,l=new Float32Array(c*c).map(r);
    for(let y=0;y<n;y++){const v=y/n*c,yi=v|0,yf=v-yi,sy=yf*yf*(3-2*yf),y1=(yi+1)%c;for(let x=0;x<n;x++){const u=x/n*c,xi=u|0,xf=u-xi,sx=xf*xf*(3-2*xf),x1=(xi+1)%c;
      const a=l[yi*c+xi],b=l[yi*c+x1],d=l[y1*c+xi],e=l[y1*c+x1];out[y*n+x]+=amp*(a+(b-a)*sx+(d-a+(a-b-d+e)*sx)*sy)}}
    sum+=amp;amp*=.5;
  }
  for(let i=0;i<out.length;i++)out[i]/=sum;return out;
}
export function normalMap(h,n,k){ // height field to tangent-space normals
  const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*k,dy=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*k,l=1/Math.hypot(dx,dy,1),o=(y*n+x)*4;
    d.data[o]=(-dx*l*.5+.5)*255;d.data[o+1]=(dy*l*.5+.5)*255;d.data[o+2]=(l*.5+.5)*255;d.data[o+3]=255}
  g.putImageData(d,0,0);return c;
}
export function paint(n,f){ // f(x,y,i) -> [r,g,b] 0..255
  const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n);
  for(let i=0;i<n*n;i++){const q=f(i%n,i/n|0,i);d.data[i*4]=q[0];d.data[i*4+1]=q[1];d.data[i*4+2]=q[2];d.data[i*4+3]=255}
  g.putImageData(d,0,0);return c;
}
export function tex(c,o={}){
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(o.srgb)t.colorSpace=THREE.SRGBColorSpace;
  if(o.nearest){t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false}else t.anisotropy=o.aniso||8;
  return t;
}
