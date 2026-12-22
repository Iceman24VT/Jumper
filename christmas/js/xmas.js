/* Christmas in three dimensions: snow, fairy lights, firs, presents, a star, the sleigh, a hat and Rudolph. Each era brings its own materials. */
import * as THREE from 'three';
import {plats,ramp,wx,wy,M} from './level.js';
import {Geo,COLS,TOP,rng} from './build.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),G=()=>new THREE.Group();
export const LIGHTS=['#ff2a24','#ffc02a','#28e050','#2a74ff'];
/* where the bulbs hang: swags under the walkway edges, and garlands wound round the columns */
export function bulbs(e,zc,step=.62){
  const out=[],H=e.half*M+.13,zs=e.frame==='twin'?[-H,H,-(e.gap*M)+.13,e.gap*M-.13]:[-H,H];let n=0;
  for(const p of plats){if(p.i===plats.length-1)continue;
    for(const z of zs){if(p.cross==='solid'&&Math.abs(z)<H)continue;const L=(p.x1-p.x0)*M,k=Math.max(2,Math.round(L/step));for(let i=0;i<=k;i++){const x=p.x0+(p.x1-p.x0)*i/k;out.push([wx(x),wy(ramp(p,x))-.62-.13*Math.abs(Math.sin(i*Math.PI/4)),z,n++])}}}
  for(const cx of COLS)for(const s of[-1,1])for(let y=1,i=0;y<TOP;y+=step*.8,i++){const a=i*.9+cx;out.push([wx(cx)+Math.cos(a)*.27,y,s*zc+Math.sin(a)*.27,n++])}
  return out;
}
/* mk(i) gives the material of colour i, set(m,on) lights or dims it */
export function fairy(scene,list,r,seg,mk,set){
  const g=new THREE.SphereGeometry(r,seg,Math.max(3,seg-2)),mm=new THREE.Matrix4(),sets=[];
  for(let c=0;c<8;c++){const L=list.filter(b=>b[3]%8===c);if(!L.length)continue;const m=mk(c%4),o=new THREE.InstancedMesh(g,m,L.length);L.forEach((b,i)=>o.setMatrixAt(i,mm.makeTranslation(b[0],b[1],b[2])));o.frustumCulled=false;scene.add(o);sets.push(m)}
  return t=>sets.forEach((m,i)=>{const k=(t*.9+i*.25)%1;set(m,i%4,k<.72?1:.12)});
}
/* snowfall that wraps round the camera, so a few thousand flakes fill the world */
export function snow(scene,o){
  const n=o.n,S=o.span,p=new Float32Array(n*3),q=new Float32Array(n),r=rng(5);for(let i=0;i<n;i++){p[i*3]=r()*S;p[i*3+1]=r()*S;p[i*3+2]=r()*S;q[i]=r()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('k',new THREE.BufferAttribute(q,1));
  const U={t:{value:0},h:{value:240},col:{value:new THREE.Color(...o.color)},size:{value:o.size}};
  const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:!o.square,depthWrite:false,uniforms:U,vertexShader:`attribute float k;uniform float t,h,size;varying float a;void main(){
    vec3 w=position+vec3(sin(t*.7+k*40.)*.5+t*.5,-t*(1.+k*1.1),cos(t*.6+k*70.)*.5+t*.2);w=mod(w-cameraPosition+${(S/2).toFixed(1)},${S.toFixed(1)})-${(S/2).toFixed(1)}+cameraPosition;
    vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;float d=-v.z;gl_PointSize=clamp(h*size*(.6+k*.8)/max(d,.1),1.,h*.03);a=smoothstep(.7,2.2,d)*smoothstep(${(S/2).toFixed(1)},${(S*.3).toFixed(1)},d);}`,
    fragmentShader:o.square?'uniform vec3 col;varying float a;void main(){if(a<.3)discard;gl_FragColor=vec4(col,1.);}':'uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,a*smoothstep(.5,.12,d)*.9);}'}));
  m.frustumCulled=false;m.renderOrder=3;scene.add(m);return{U,mesh:m};
}
/* lay snow on whatever faces up in a built-in material */
let id=0;
export function snowy(m,k=1,o={}){
  const was=m.onBeforeCompile,key='snow'+id++;
  m.onBeforeCompile=(q,r)=>{was.call(m,q,r);
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 snW,snN;').replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec4 a=vec4(transformed,1.);vec3 b=objectNormal;
      #ifdef USE_INSTANCING
      a=instanceMatrix*a;b=mat3(instanceMatrix)*b;
      #endif
      snW=(modelMatrix*a).xyz;snN=mat3(modelMatrix)*b;}`);
    q.fragmentShader=q.fragmentShader.replace('#include <clipping_planes_pars_fragment>',`#include <clipping_planes_pars_fragment>\nvarying vec3 snW,snN;
      float snH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float snV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(snH(i),snH(i+vec2(1,0)),f.x),mix(snH(i+vec2(0,1)),snH(i+vec2(1,1)),f.x),f.y);}
      float snK(){float n=snV(snW.xz*${(o.f||2.2).toFixed(2)}+snW.y)*.6+snV(snW.xz*${((o.f||2.2)*3.7).toFixed(2)})*.4;return smoothstep(${(o.lo??.45).toFixed(2)},${((o.lo??.45)+.3).toFixed(2)},normalize(snN).y+(n-.5)*.5)*smoothstep(${(1-k).toFixed(2)}-.12,${(1-k).toFixed(2)}+.12,n+.001)${o.bare?'*(1.-'+o.bare+')':''};}`)
      .replace('#include <map_fragment>',`#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(${o.col||'.80,.85,.92'})*(.93+.1*snV(snW.xz*9.)),snK());`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),snK()*.88));')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.78,snK());')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-snK();')};
  m.customProgramCacheKey=()=>key;return m;
}
const merge=(gs)=>{const p=[],n=[],u=[],ix=[];for(const g of gs){const b=p.length/3,P=g.attributes.position,N=g.attributes.normal,T=g.attributes.uv;for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));u.push(T?T.getX(i):0,T?T.getY(i):0)}if(g.index)for(const i of g.index.array)ix.push(b+i);else for(let i=0;i<P.count;i++)ix.push(b+i)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g};
export const starGeo=(R,d=.3)=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?R*.42:R;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}s.closePath();return new THREE.ExtrudeGeometry(s,{depth:R*d,bevelEnabled:false}).translate(0,0,-R*d/2)};
/* a fir h metres tall. low: stacked cones. otherwise hundreds of drooping boughs */
export function fir(h,mat,low){
  const g=G(),add=(q,m)=>{const o=new THREE.Mesh(q,m);o.castShadow=o.receiveShadow=!low;g.add(o);return o},pts=[];
  add(new THREE.CylinderGeometry(h*.02,h*.035,h*.2,low?5:10).translate(0,h*.1,0),mat.trunk);
  if(low){const L=[],C=[];for(let i=0;i<4;i++){const R=h*(.27-.058*i),H=h*.32,y=h*(.1+i*.2);L.push(new THREE.ConeGeometry(R,H,7).rotateY(i).translate(0,y+H/2,0));C.push(new THREE.ConeGeometry(R*.62,H*.6,7).rotateY(i).translate(0,y+H*.72,0))}add(merge(L),mat.leaf);add(merge(C),mat.snow)}
  else{const n=low===0?820:360,b=new THREE.ConeGeometry(.16,1,5,1).rotateX(Math.PI/2).translate(0,0,.5).scale(1,.42,1),o=new THREE.InstancedMesh(b,mat.leaf,n),q=new THREE.Object3D(),r=rng(3);q.rotation.order='YXZ';
    for(let i=0;i<n;i++){const k=i/n,y=h*(.12+.84*k),R=h*.3*(1-k)**.85+h*.015;q.position.set(0,y,0);q.rotation.set(.32+.25*r()-.5*k*k,i*2.39996,0);const wd=h*(low===0?.21:.33)*(1-k*.6);q.scale.set(wd,wd,R*(.85+.3*r()));q.updateMatrix();o.setMatrixAt(i,q.matrix)}
    o.receiveShadow=true;g.add(o);add(new THREE.ConeGeometry(h*.2,h*.85,12).translate(0,h*.53,0),mat.leaf)}
  for(let i=0,n=low?26:90;i<n;i++){const k=(i+.5)/n,R=h*.29*(1-k)**.85*(low?.86:.93)+h*.01,a=i*2.4;pts.push([Math.cos(a)*R,h*((low?.14:.1)+.8*k),Math.sin(a)*R,i])}
  if(mat.ball)for(let c=0;c<2;c++){const B=pts.filter(p=>p[3]%3===c),o=new THREE.InstancedMesh(new THREE.SphereGeometry(h*.02,low?5:16,low?4:12),mat.ball[c],B.length),mm=new THREE.Matrix4();B.forEach((p,i)=>o.setMatrixAt(i,mm.makeTranslation(p[0]*1.02,p[1]-h*.025,p[2]*1.02)));g.add(o)}
  const s=add(starGeo(h*.06),mat.star);s.position.y=h*1.02;s.castShadow=false;
  return{root:g,lights:(x,y,z,n0=0)=>pts.map(p=>[p[0]+x,p[1]+y,p[2]+z,p[3]+n0]),star:s};
}
/* a wrapped present about half a metre across, centred on the origin */
export function gift(paper,ribbon,low){
  const g=G(),s=.44,P=[new THREE.BoxGeometry(s,s*.86,s),new THREE.BoxGeometry(s*1.05,s*.2,s*1.05).translate(0,s*.36,0)],
    R=[new THREE.BoxGeometry(s*.2,s*.94,s*1.07),new THREE.BoxGeometry(s*1.07,s*.94,s*.2),new THREE.SphereGeometry(.036,low?4:10,low?3:8).translate(0,s*.5+.02,0)];
  for(const k of[-1,1])R.push(new THREE.TorusGeometry(.085,.024,low?3:8,low?5:18).scale(1,1,1.7).rotateZ(k*-.7).rotateY(.3*k).translate(k*.08,s*.5+.06,0));
  for(const [q,m] of[[P,paper],[R,ribbon]]){const o=new THREE.Mesh(merge(q),m);o.castShadow=!low;g.add(o)}return g;
}
/* a tube that narrows along its path */
export function taper(pts,rad,seg=20,rows=18){
  const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),F=c.computeFrenetFrames(rows,false),p=[],u=[],ix=[],P=V(0,0,0);let N=V(1,0,0);
  for(let i=0;i<=rows;i++){const k=i/rows;c.getPointAt(k,P);const T=F.tangents[i];N.addScaledVector(T,-N.dot(T)).normalize();const B=V(0,0,0).crossVectors(T,N),f=k*(rad.length-1),a=Math.min(rad.length-2,f|0),r=rad[a]+(rad[a+1]-rad[a])*(f-a);
    for(let j=0;j<=seg;j++){const w=j/seg*Math.PI*2,x=Math.cos(w)*r,y=Math.sin(w)*r;p.push(P.x+N.x*x+B.x*y,P.y+N.y*x+B.y*y,P.z+N.z*x+B.z*y);u.push(j/seg,k)}}
  for(let i=0;i<rows;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;ix.push(a,a+1,b,b,a+1,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
/* the red hat. y is where its brim sits on the head */
export function hat(head,red,fur,y,r=.118,low){
  const add=(q,m)=>{const o=new THREE.Mesh(q,m);o.castShadow=o.receiveShadow=!low;head.add(o);return o};
  const R=r/.118;add(taper([[0,y,-.004],[0,y+.08*R,-.012],[.02,y+.135*R,-.05],[.06,y+.125*R,-.12],[.095,y+.05*R,-.165],[.105,y-.04*R,-.175]],[r,r*.95,r*.76,r*.52,r*.32,r*.17],low?6:24,low?5:22),red);
  if(low)add(new THREE.BoxGeometry(r*2.5,.075,r*2.5),fur).position.set(0,y,0);
  else{const b=add(new THREE.TorusGeometry(r*.99,.03,12,40).rotateX(Math.PI/2),fur);b.position.set(0,y+.005,-.003);b.scale.set(.96,1.15,1.1)}
  add(low?new THREE.BoxGeometry(.1,.1,.1):new THREE.SphereGeometry(.042,18,14),fur).position.set(.108,y-.075*R,-.178);
}
/* ---------- Rudolph, loose from the sleigh: his nose is the thing to dodge, so it sits at the origin ---------- */
export function rudolph(kind,mat){
  const r=G(),body=G(),rump=G();r.add(body);body.add(rump);const low=kind==='low';
  const add=(g,m,x=0,y=0,z=0,p=rump)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!low;p.add(o);return o};
  const nose=add(low?new THREE.OctahedronGeometry(.11):new THREE.SphereGeometry(.075,18,14),mat.eye,0,0,0,body),legs=[];
  if(low){
    add(new THREE.BoxGeometry(.2,.18,.3),mat.fur,0,.03,-.2);add(new THREE.BoxGeometry(.16,.4,.18),mat.fur,0,-.14,-.42);add(new THREE.BoxGeometry(.32,.32,.72),mat.fur,0,-.32,-.78);add(new THREE.BoxGeometry(.2,.08,.22),mat.red,0,-.2,-.44);add(new THREE.BoxGeometry(.12,.12,.12),mat.light,0,-.2,-1.18);
    for(const s of[-1,1]){const a=add(new THREE.BoxGeometry(.04,.36,.04),mat.antler,s*.12,.28,-.28);a.rotation.z=-s*.4;add(new THREE.BoxGeometry(.18,.04,.04),mat.antler,s*.24,.3,-.28)}
  }else{
    const e=(rx,ry,rz,x,y,z,m=mat.fur)=>{const o=add(new THREE.SphereGeometry(1,22,16),m,x,y,z);o.scale.set(rx,ry,rz);return o};
    e(.085,.075,.13,0,0,-.11);e(.105,.115,.15,0,.045,-.25);e(.07,.05,.05,0,-.035,-.06,mat.light);
    add(taper([[0,.02,-.28],[0,-.14,-.42],[0,-.3,-.56]],[.09,.105,.16],16,8),mat.fur);
    add(new THREE.CapsuleGeometry(.185,.46,8,20).rotateX(Math.PI/2),mat.fur,0,-.34,-.8);e(.15,.12,.3,0,-.42,-.78,mat.light);e(.05,.07,.09,0,-.24,-1.21,mat.light);
    const c=add(new THREE.TorusGeometry(.125,.026,10,28),mat.red,0,-.17,-.45);c.rotation.x=-.85;e(.035,.035,.035,0,-.29,-.36,mat.gold);
    for(const s of[-1,1]){e(.022,.026,.02,s*.082,.085,-.17,mat.dark);const q=e(.03,.02,.085,s*.14,.11,-.31);q.rotation.y=s*1.1;
      add(taper([[s*.05,.13,-.27],[s*.12,.26,-.31],[s*.2,.36,-.33],[s*.19,.5,-.3]],[.018,.016,.013,.006],8,10),mat.antler);
      add(taper([[s*.12,.26,-.31],[s*.1,.34,-.24],[s*.12,.4,-.2]],[.014,.011,.005],7,6),mat.antler);add(taper([[s*.19,.35,-.33],[s*.29,.39,-.31],[s*.32,.46,-.29]],[.013,.01,.005],7,6),mat.antler)}
  }
  for(const [x,z,f] of[[1,-.55,0],[-1,-.55,.5],[1,-1.02,2.9],[-1,-1.02,3.4]]){
    const a=G(),b=G();a.position.set(x*.11,-.42,z);rump.add(a);b.position.y=-.26;a.add(b);
    if(low){add(new THREE.BoxGeometry(.09,.28,.09),mat.fur,0,-.13,0,a);add(new THREE.BoxGeometry(.08,.28,.08),mat.fur,0,-.12,0,b);add(new THREE.BoxGeometry(.09,.08,.1),mat.dark,0,-.28,0,b)}
    else{add(new THREE.CapsuleGeometry(.05,.22,4,10),mat.fur,0,-.12,0,a);add(new THREE.CapsuleGeometry(.03,.24,4,10),mat.fur,0,-.13,0,b);add(new THREE.CylinderGeometry(.032,.042,.065,10),mat.dark,0,-.29,0,b)}
    legs.push([a,b,f]);
  }
  return{root:r,body,nose,update(sim,dt,t){
    const d=sim.dart;r.visible=!!d;if(!d)return;
    r.position.set(wx(d.x),wy(d.y),d.z*M);r.rotation.y=d.st==='drift'?Math.atan2(sim.p.x-d.x,sim.p.z-d.z):Math.atan2(d.ax,d.az);
    const k=d.st==='dash'?19:d.st==='lock'?15:8;body.rotation.x=Math.sin(t*k*.5)*.07;body.rotation.z=d.st==='drift'?Math.sin(t*1.7)*.08:0;body.position.y=d.st==='dash'?0:Math.sin(t*4)*.03;body.position.x=d.st==='lock'?Math.sin(t*70)*.012:0;
    nose.scale.setScalar(d.st==='drift'?1:1.25+.25*Math.sin(t*30));
    for(const [a,b,f] of legs){const s=Math.sin(t*k+f);a.rotation.x=-s*.75;b.rotation.x=.55+.5*Math.cos(t*k+f)}
  }};
}
/* ---------- the sleigh and the rest of the team, a long way off ---------- */
export function sleigh(mat){
  const g=G(),B=new Geo(),R=new Geo(),Y=new Geo(),W=new Geo(),L=(q,a,b,t)=>q.bar(V(...a),V(...b),t),legs=[];
  R.box(0,.9,-1,1.5,.7,2.2);R.box(0,1.6,-2,1.5,1,.3);R.box(0,1.1,.35,1.4,.9,.25,{rx:-.4});W.box(0,1.33,-1,1.56,.12,2.25);
  for(const s of[-1,1]){L(Y,[s*.7,.1,-2.3],[s*.7,.1,1],.12);L(Y,[s*.7,.1,1],[s*.7,.8,1.7],.12);for(const z of[-1.8,.2])L(Y,[s*.7,.1,z],[s*.7,.6,z],.1)}
  B.box(0,1.7,-1.5,1.1,.9,.9);R.box(0,1.75,-.35,.8,1,.6);W.box(0,2.35,-.2,.5,.45,.45);R.box(0,2.75,-.3,.5,.45,.5);W.box(0,2.52,-.25,.6,.14,.6);W.box(0,2.95,-.65,.18,.18,.18); // sack, driver
  for(let i=0;i<4;i++)for(const s of[-1,1]){const x=s*.7,z=3.2+i*2.3,k=B;k.box(x,1.25,z,.45,.5,1.3);L(k,[x,1.4,z+.55],[x,2,z+.95],.24);k.box(x,2.1,z+1.1,.26,.28,.5);for(const q of[-1,1]){L(k,[x+q*.08,2.2,z+.95],[x+q*.35,2.75,z+.85],.06);L(k,[x+q*.22,2.5,z+.9],[x+q*.2,2.8,z+1.15],.05)}
    for(const [dz,f] of[[.5,.4],[.35,-.3],[-.45,.45],[-.6,-.35]])L(k,[x+(dz>0?.12:-.12)*s,1.1,z+dz],[x+(dz>0?.12:-.12)*s,.45,z+dz+f],.12);R.box(x,1.3,z+.35,.5,.56,.12)}
  L(Y,[0,1.1,.4],[0,1.25,12],.06);
  for(const [q,m] of[[B,mat.fur],[R,mat.red],[Y,mat.gold],[W,mat.white]]){const o=new THREE.Mesh(q.geometry,m);o.frustumCulled=false;g.add(o)}
  return g;
}
/* it circles the tower */
export const orbit=(g,t,R,y,w=.045)=>{const a=t*w+2.2;g.position.set(Math.cos(a)*R,y+Math.sin(t*.4)*2.5,Math.sin(a)*R);g.rotation.set(-Math.cos(t*.4)*.1,-a,0,'YXZ')};
