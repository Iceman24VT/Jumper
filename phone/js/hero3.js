/* The worker in 3D. One skeleton, three wardrobes. */
import * as THREE from 'three';
import {pose} from './pose.js';
import {wx,wy,wz} from './level.js';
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
  const root=G(),hips=G(),spine=G(),head=G();root.add(hips);hips.add(spine);
  // torso
  if(kind==='low'){add(spine,new THREE.BoxGeometry(.4,.5,.25),mat.vest,0,.3,0);add(hips,new THREE.BoxGeometry(.34,.18,.24),mat.trouser,0,.02,0)}
  else{
    const t=add(spine,lathe([[.001,-.05],[.13,-.05],[.158,.04],[.165,.14],[.185,.28],[.2,.4],[.185,.48],[.12,.545],[.06,.57],[.055,.62]]),mat.vest);t.scale.z=.68;
    const h=add(hips,lathe([[.001,-.13],[.1,-.12],[.165,-.04],[.165,.05],[.13,.08]]),mat.trouser);h.scale.z=.76;
    for(const y of[.13,.27]){const s=add(spine,lathe([[.19-(y<.2?.016:0),y],[.196-(y<.2?.016:0),y+.004],[.2-(y<.2?.014:0),y+.05],[.192-(y<.2?.012:0),y+.054]]),mat.stripe);s.scale.z=.69}
    for(const x of[-.095,.095]){const s=add(spine,new THREE.BoxGeometry(.045,.3,.012),mat.stripe,x,.4,.112);s.rotation.x=-.12;const b=add(spine,new THREE.BoxGeometry(.045,.3,.012),mat.stripe,x,.4,-.115);b.rotation.x=.1}
    const belt=add(hips,lathe([[.172,.035],[.18,.04],[.18,.085],[.17,.09]]),mat.dark);belt.scale.z=.78;
    add(hips,new THREE.BoxGeometry(.07,.13,.11),mat.dark,.185,-.01,.02);add(hips,new THREE.BoxGeometry(.05,.1,.1),mat.dark,-.18,0,-.03);
    const w=add(hips,new THREE.CylinderGeometry(.012,.012,.24,6),mat.metal,.2,-.06,.05);w.rotation.x=.2;
    add(spine,new THREE.TorusGeometry(.03,.007,6,12),mat.metal,0,.36,-.15); // harness ring
  }
  // head
  head.position.y=kind==='low'?.62:.64;spine.add(head);
  if(kind==='low'){add(head,new THREE.BoxGeometry(.24,.26,.25),[mat.skin,mat.skin,mat.skin,mat.skin,mat.face,mat.hair],0,.1,0);add(head,new THREE.CylinderGeometry(.12,.18,.13,6),mat.helmet,0,.27,0);add(head,new THREE.BoxGeometry(.3,.03,.2),mat.helmet,0,.215,.13)}
  else{
    const f=add(head,new THREE.SphereGeometry(.108,seg,seg),mat.skin,0,.09,.004);f.scale.set(.92,1.18,1);
    add(head,new THREE.SphereGeometry(.02,8,8),mat.skin,0,.075,.112);
    for(const x of[-.036,.036]){add(head,new THREE.SphereGeometry(.0125,8,8),mat.dark,x,.1,.097)}
    for(const x of[-.1,.1]){const e=add(head,new THREE.SphereGeometry(.026,8,8),mat.skin,x,.085,0);e.scale.x=.5}
    const hair=add(head,new THREE.SphereGeometry(.112,seg,seg,0,6.3,0,1.9),mat.dark,0,.096,-.012);hair.scale.set(.95,1.1,1);
    const s=add(head,new THREE.SphereGeometry(.142,seg*1.5|0,seg,0,6.3,0,Math.PI/2),mat.helmet,0,.13,-.004);s.scale.set(.93,.98,1.08);
    const brim=add(head,lathe([[.13,.0],[.158,-.004],[.16,.004],[.13,.012]]),mat.helmet,0,.128,.012);brim.scale.set(.95,1,1.18);
    const ridge=add(head,new THREE.TorusGeometry(.141,.012,6,20,Math.PI),mat.helmet,0,.13,-.004);ridge.rotation.y=Math.PI/2;ridge.scale.set(1.08,1,1);
    for(const x of[-.108,.108])add(head,new THREE.TorusGeometry(.004,.003,4,8),mat.dark,x,.02,.03);
    add(head,new THREE.CylinderGeometry(.026,.03,.03,12).rotateX(Math.PI/2),mat.dark,0,.195,.142);
    if(mat.lamp)add(head,new THREE.CircleGeometry(.022,14),mat.lamp,0,.195,.159);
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
    else{const h=add(fo,new THREE.SphereGeometry(.047,10,10),mat.glove,0,-.285,.004);h.scale.set(.75,1.2,1);const t=add(fo,new THREE.CapsuleGeometry(.014,.04,3,6),mat.glove,-s*.03,-.275,.03);t.rotation.x=-.6;add(fo,lathe([[.045,-.225],[.05,-.22],[.046,-.19]]),mat.glove);add(up,lathe([[.06,-.14],[.0625,-.135],[.061,-.1],[.058,-.095]]),mat.stripe)}
    J['t'+k]=th;J['k'+k]=sh;J['a'+k]=up;J['e'+k]=fo;
  }
  const cur={};let hold=0;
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
    }};
}
/* the dart, grown up */
export function makeDrone(kind,mat){
  const r=G(),body=G();r.add(body);const add=(g,m,x=0,y=0,z=0,p=body)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=kind!=='low';p.add(o);return o};
  const rot=[];
  if(kind==='low'){
    add(new THREE.ConeGeometry(.2,.6,4).rotateX(Math.PI/2),mat.body,0,0,.35);add(new THREE.BoxGeometry(.32,.26,.5),mat.body);add(new THREE.BoxGeometry(1.1,.03,.3),mat.wing,0,.05,-.05);add(new THREE.BoxGeometry(.03,.4,.25),mat.wing,0,.2,-.22);add(new THREE.OctahedronGeometry(.1),mat.eye,0,.08,.62);
  }else{
    const s=add(new THREE.SphereGeometry(.24,20,14),mat.body);s.scale.set(1,.62,1.35);add(new THREE.SphereGeometry(.1,16,12),mat.dark,0,-.03,.26);add(new THREE.SphereGeometry(.062,16,12),mat.eye,0,-.03,.325);
    add(new THREE.BoxGeometry(.1,.05,.36),mat.dark,0,.14,-.05);
    for(const [x,z] of[[1,1],[-1,1],[1,-1],[-1,-1]]){
      const a=add(new THREE.CapsuleGeometry(.028,.42,3,8).rotateZ(Math.PI/2),mat.dark,x*.3,.02,z*.24);a.rotation.y=-x*z*.65;
      const c=G();c.position.set(x*.48,.06,z*.38);body.add(c);add(new THREE.TorusGeometry(.215,.018,8,28).rotateX(Math.PI/2),mat.body,0,0,0,c);add(new THREE.CylinderGeometry(.035,.045,.09,10),mat.dark,0,0,0,c);
      const b=add(new THREE.BoxGeometry(.39,.006,.035),mat.blade||mat.dark,0,.04,0,c);b.castShadow=false;const b2=add(new THREE.BoxGeometry(.035,.006,.39),mat.blade||mat.dark,0,.04,0,c);b2.castShadow=false;rot.push(b,b2);
      add(new THREE.SphereGeometry(.018,8,8),z>0?mat.eye:mat.green||mat.eye,0,-.05,0,c);
    }
  }
  return{root:r,body,update(sim,dt,t){
    const d=sim.dart;r.visible=!!d;if(!d)return;
    r.position.set(wx(d.x),wy(d.y),wz(d.z));const a=d.st==='drift'?Math.atan2(sim.p.x-d.x,sim.p.z-d.z):Math.atan2(d.ax,d.az);r.rotation.y=a;
    body.rotation.x=d.st==='dash'?.6:Math.sin(t*2.3)*.06;body.rotation.z=d.st==='drift'?Math.sin(t*1.7)*.12:0;body.position.y=Math.sin(t*4)*.03;
    if(d.st==='lock')body.position.x=Math.sin(t*70)*.012;for(const b of rot)b.rotation.y+=dt*47;
  }};
}
