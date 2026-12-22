/* The worker in 3D. One skeleton, three wardrobes. */
import * as THREE from 'three';
import {pose} from './pose.js';
import {wx,wy,wz} from './level.js';
import {hat} from './xmas.js';
const G=()=>new THREE.Group();
export function makeHero(kind,mat,opt={}){
  const seg=kind==='low'?4:kind==='mid'?10:20,shadow=kind!=='low';
  const add=(p,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=shadow;p.add(o);return o};
  const limb=(r0,r1,L)=>{ // hangs down from its joint
    if(kind==='low'){const g=new THREE.CylinderGeometry(r0*1.25,r1*1.25,L,4,1);g.rotateY(Math.PI/4);g.translate(0,-L/2,0);return g.toNonIndexed().computeVertexNormals(),g}
    const pts=[],n=seg;for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;pts.push(new THREE.Vector2(Math.sin(a)*r1,-L-Math.cos(a)*r1))}
    for(let i=1;i<6;i++){const k=i/6;pts.push(new THREE.Vector2((r1+(r0-r1)*k)*(1+.07*Math.sin(k*Math.PI)),-L*(1-k)))}
    for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;pts.push(new THREE.Vector2(Math.max(1e-4,Math.cos(a)*r0),Math.sin(a)*r0))}
    return new THREE.LatheGeometry(pts,n);
  };
  const lathe=(ps,s=seg*1.4|0)=>new THREE.LatheGeometry(ps.map(([r,y])=>new THREE.Vector2(r,y)),kind==='low'?5:s);
  const root=G(),hips=G(),spine=G(),head=G();let tail=null;root.add(hips);hips.add(spine);
  // torso
  if(kind==='low'){add(spine,new THREE.BoxGeometry(.4,.5,.25),mat.vest,0,.3,0);add(hips,new THREE.BoxGeometry(.34,.18,.24),mat.trouser,0,.02,0)}
  else{
    const t=add(spine,lathe([[.001,-.05],[.13,-.05],[.158,.04],[.165,.14],[.185,.28],[.2,.4],[.185,.48],[.12,.545],[.06,.57],[.055,.62]]),mat.vest);t.scale.z=.68;
    const h=add(hips,lathe([[.001,-.13],[.1,-.12],[.165,-.04],[.165,.05],[.13,.08]]),mat.trouser);h.scale.z=.76;
    const belt=add(hips,lathe([[.172,.035],[.18,.04],[.18,.085],[.17,.09]]),mat.dark);belt.scale.z=.78;
    add(hips,new THREE.BoxGeometry(.07,.13,.11),mat.dark,.185,-.01,.02);add(hips,new THREE.BoxGeometry(.05,.1,.1),mat.dark,-.18,0,-.03);
    const w=add(hips,new THREE.CylinderGeometry(.012,.012,.24,6),mat.metal,.2,-.06,.05);w.rotation.x=.2;
    const scarf=add(spine,new THREE.TorusGeometry(.075,.032,10,24).rotateX(Math.PI/2),mat.scarf,0,.575,0);scarf.scale.set(1.1,1.2,1);
    tail=G();tail.position.set(-.13,.57,-.06);spine.add(tail);add(tail,new THREE.BoxGeometry(.075,.3,.022).translate(0,-.15,0),mat.scarf);
  }
  // head
  head.position.y=kind==='low'?.62:.64;spine.add(head);
  if(kind==='low'){add(head,new THREE.BoxGeometry(.24,.26,.25),[mat.skin,mat.skin,mat.skin,mat.skin,mat.face,mat.hair],0,.1,0);hat(head,mat.hat,mat.fur,.22,.15,true)}
  else{
    const f=add(head,new THREE.SphereGeometry(.108,seg,seg),mat.skin,0,.09,.004);f.scale.set(.92,1.18,1);
    add(head,new THREE.SphereGeometry(.02,8,8),mat.skin,0,.075,.112);
    for(const x of[-.036,.036]){add(head,new THREE.SphereGeometry(.0125,8,8),mat.dark,x,.1,.097)}
    for(const x of[-.1,.1]){const e=add(head,new THREE.SphereGeometry(.026,8,8),mat.skin,x,.085,0);e.scale.x=.5}
    const hair=add(head,new THREE.SphereGeometry(.112,seg,seg,0,6.3,0,1.9),mat.dark,0,.096,-.012);hair.scale.set(.95,1.1,1);
    hat(head,mat.hat,mat.fur,.135,.122);
  }
  // limbs
  const J={};
  for(const [k,s] of[['l',1],['r',-1]]){
    const th=G(),sh=G(),up=G(),fo=G();
    th.position.set(s*.09,-.04,0);hips.add(th);add(th,limb(.092,.068,.42),mat.trouser);sh.position.y=-.42;th.add(sh);add(sh,limb(.068,.05,.36),mat.trouser);
    if(kind==='low')add(sh,new THREE.BoxGeometry(.13,.1,.27),mat.boot,0,-.4,.05);
    else{add(sh,limb(.06,.055,.12),mat.boot,0,-.27,0);const b=add(sh,new THREE.CapsuleGeometry(.052,.14,4,12).rotateX(Math.PI/2),mat.boot,0,-.4,.055);b.scale.set(1,.86,1);add(sh,new THREE.BoxGeometry(.1,.022,.25),mat.dark,0,-.443,.045);add(th,new THREE.SphereGeometry(.07,10,10),mat.dark,0,-.42,.022).scale.set(.9,1.1,.8)}
    up.position.set(s*(kind==='low'?.25:.205),kind==='low'?.5:.455,0);spine.add(up);add(up,limb(.066,.048,.28),mat.shirt);fo.position.y=-.28;up.add(fo);add(fo,limb(.047,.036,.22),mat.shirt);
    if(kind==='low')add(fo,new THREE.BoxGeometry(.1,.11,.1),mat.glove,0,-.3,0);
    else{const h=add(fo,new THREE.SphereGeometry(.047,10,10),mat.glove,0,-.285,.004);h.scale.set(.75,1.2,1);const t=add(fo,new THREE.CapsuleGeometry(.014,.04,3,6),mat.glove,-s*.03,-.275,.03);t.rotation.x=-.6;add(fo,lathe([[.045,-.225],[.05,-.22],[.046,-.19]]),mat.glove);add(fo,lathe([[.046,-.2],[.049,-.195],[.049,-.16],[.046,-.155]]),mat.fur)}
    J['t'+k]=th;J['k'+k]=sh;J['a'+k]=up;J['e'+k]=fo;
  }
  const cur={};let hold=0,sway=0;
  return{root,head,spine,
    update(sim,dt,t,step=0){ // step: seconds between poses, for the choppier eras
      const p=sim.p,P=pose(sim,t);
      root.position.set(wx(p.x),wy(p.y),wz(p.z));root.rotation.set(0,p.yaw,0);root.visible=sim.mode!=='over';
      if(P.climb)root.position.z+=(p.z>0?1:-1)*.1;
      hold-=dt;if(step&&hold>0)return;hold=step;
      const k=step?1:Math.min(1,dt*20);
      for(const q in P)if(typeof P[q]==='number')cur[q]=cur[q]===undefined?P[q]:cur[q]+(P[q]-cur[q])*k;
      for(const q of['twist','crouch','look'])if(P[q]===undefined)cur[q]=(cur[q]||0)*(1-k);
      const c=cur,low=Math.max(Math.cos(c.tl)*.42+Math.cos(c.tl+c.kl)*.42,Math.cos(c.tr)*.42+Math.cos(c.tr+c.kr)*.42);
      hips.position.y=(p.st==='ground'&&!P.dead?low+.075:.92)-c.bob*.5;
      if(P.dead){const f=sim.fall;root.rotation.x=f.rest?-Math.PI/2:-f.rot*.55;root.position.y+=f.rest?.2:.9;hips.position.y=f.rest?.9:0}
      spine.rotation.set(c.lean,c.twist||0,0);hips.rotation.y=-(c.twist||0)*.6;head.rotation.set(-c.lean*.7+c.head,c.look||0,0);
      J.tl.rotation.set(-c.tl,0,c.spread*.35);J.tr.rotation.set(-c.tr,0,-c.spread*.35);J.kl.rotation.x=-c.kl;J.kr.rotation.x=-c.kr;
      J.al.rotation.set(-c.al,0,c.spread);J.ar.rotation.set(-c.ar,0,-c.spread);J.el.rotation.x=-c.el;J.er.rotation.x=-c.er;
      if(tail){const v=Math.min(1.5,Math.hypot(p.vx,p.vz)/54+Math.max(0,p.vy)/120);sway+=(v-sway)*Math.min(1,dt*6);tail.rotation.set(.12+sway*.95+Math.sin(t*9)*.12*sway,0,Math.sin(t*2)*.06)}
    }};
}
