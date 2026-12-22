/* The 2026 worker: shaped body, a face, hands with fingers, layered clothing and a fall-arrest harness.
   Same joints and the same pose data as the older heroes, so every era still moves alike. */
import * as THREE from 'three';
import {pose} from './pose.js';
import {wx,wy,wz} from './level.js';
import {canvas,rng,tex,normalMap} from './build.js';
import {knit,jumper,sleeve} from './knit.js';
import {hat} from './xmas.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),G=()=>new THREE.Group();
/* a skin over elliptical rings [y, rx, rz, cz, cx]; u = .5 faces forward (+z), v runs up */
function loft(rings,seg=28,sq=0){
  rings=[...rings].sort((a,b)=>a[0]-b[0]);
  const pos=[],uv=[],idx=[],n=rings.length,y0=rings[0][0],y1=rings[n-1][0],e=1-sq*.55;
  rings.forEach(([y,rx,rz,cz=0,cx=0])=>{for(let i=0;i<=seg;i++){
    const a=(i/seg-.5)*Math.PI*2,s=Math.sin(a),c=Math.cos(a);
    pos.push(cx+Math.sign(s)*Math.abs(s)**e*rx,y,cz+Math.sign(c)*Math.abs(c)**e*rz);uv.push(i/seg,(y-y0)/(y1-y0));
  }});
  for(let j=0;j<n-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;idx.push(a,a+1,b,a+1,b+1,b)}
  for(const [j,up] of[[0,false],[n-1,true]]){const c=pos.length/3,r=rings[j];pos.push(r[4]||0,r[0],r[3]||0);uv.push(.5,up?1:0);for(let i=0;i<seg;i++){const a=j*(seg+1)+i;up?idx.push(c,a,a+1):idx.push(c,a+1,a)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const N=g.attributes.normal;for(let j=0;j<n;j++){const a=j*(seg+1),b=a+seg,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}
  return g;
}
const grow=(rings,d)=>rings.map(([y,rx,rz,cz=0,cx=0])=>[y,rx+d,rz+d,cz,cx]);
const tube=(pts,r,seg=6)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),pts.length*8,r,seg,false);
/* ---------- painted surfaces ---------- */
function textures(){
  const r=rng(11),N=128,h=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=Math.sin(x/N*Math.PI*32),b=Math.sin(y/N*Math.PI*32);h[y*N+x]=.5+.25*(a>0?Math.abs(b):-Math.abs(a))+.2*Math.sin((x+y)/N*Math.PI*16)}
  const weave=tex(normalMap(h,N,1.6));
  const speck=(g,w,hh,n,cols,s=2)=>{for(let i=0;i<n;i++){g.fillStyle=cols[r()*cols.length|0];g.fillRect(r()*w,r()*hh,1+r()*s,1+r()*s)}};
  const soft=(g,x,y,rx,ry,col,a=1)=>{g.save();g.translate(x,y);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,col);q.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));g.globalAlpha=a;g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()};
  /* the jumper: knitted from a chart, with relief from the same stitches */
  const grey={r:'#ffffff',w:'#ffffff',g:'#ffffff',y:'#ffffff',d:'#ffffff'},relief=(m,x,y,n)=>{const c=canvas(n,n,g=>g.drawImage(knit(m,x,y,grey),0,0,n,n)),d=c.getContext('2d').getImageData(0,0,n,n).data,q=new Float32Array(n*n);for(let i=0;i<n*n;i++)q[i]=d[i*4]/255;return tex(normalMap(q,n,2.2))};
  const vest=tex(knit(jumper(),24,24),{srgb:1}),vestN=relief(jumper(),16,24,1024),arm=tex(knit(sleeve(),24,24),{srgb:1}),armN=relief(sleeve(),24,24,384);
  const denim=tex(canvas(256,256,(g,w,hh)=>{
    g.fillStyle='#22324f';g.fillRect(0,0,w,hh);
    for(let i=-hh;i<w;i+=3){g.strokeStyle=`rgba(${120+r()*60|0},${140+r()*50|0},${190+r()*40|0},.16)`;g.beginPath();g.moveTo(i,0);g.lineTo(i+hh,hh);g.stroke()}
    speck(g,w,hh,2500,['rgba(10,16,34,.5)','rgba(150,170,210,.18)'],2);
    soft(g,w/2,hh*.55,w*.2,hh*.5,'rgba(120,150,200,1)',.3); // wear down the front
    for(const u of[.25,.75]){g.fillStyle='#16223a';g.fillRect(u*w-2,0,4,hh);g.fillStyle='#c79a4a';for(let y=0;y<hh;y+=6){g.fillRect(u*w-5,y,1,3);g.fillRect(u*w+4,y,1,3)}}
  }),{srgb:1});
  const leather=tex(canvas(256,256,(g,w,hh)=>{g.fillStyle='#6a4526';g.fillRect(0,0,w,hh);speck(g,w,hh,2600,['#5a3a1e','#7a5230','#4a2e16'],3);for(let i=0;i<60;i++){g.strokeStyle='rgba(215,185,150,.14)';g.beginPath();const x=r()*w,y=r()*hh;g.moveTo(x,y);g.lineTo(x+r()*26-13,y+r()*10-5);g.stroke()}}),{srgb:1});
  /* the face: u .5 is the nose, v 0 the chin, v 1 the crown */
  const face=tex(canvas(1024,512,(g,w,hh)=>{
    const X=u=>u*w,Y=v=>(1-v)*hh;
    g.fillStyle='#bd805a';g.fillRect(0,0,w,hh);speck(g,w,hh,9000,['rgba(150,90,60,.10)','rgba(225,170,135,.10)'],2);
    soft(g,X(.5),Y(.60),w*.09,hh*.2,'rgba(226,168,130,1)',.5);                        // forehead and nose catch the light
    for(const s of[-1,1]){soft(g,X(.5+s*.085),Y(.36),w*.05,hh*.11,'rgba(222,84,70,1)',.55); // cheeks
      soft(g,X(.5+s*.052),Y(.565),w*.034,hh*.055,'rgba(92,52,40,1)',.5);                    // eye sockets
      soft(g,X(.5+s*.03),Y(.34),w*.012,hh*.07,'rgba(120,70,50,1)',.3)}                      // lines beside the mouth
    soft(g,X(.5),Y(.2),w*.15,hh*.2,'rgba(70,56,52,1)',.42);                                 // stubble
    for(let i=0;i<2600;i++){const u=.5+(r()-.5)*.3,v=.03+r()*.3;if(Math.abs(u-.5)<.05&&v>.24&&v<.31)continue;g.fillStyle='rgba(40,30,28,.35)';g.fillRect(X(u),Y(v),1.4,1.4)}
    g.fillStyle='#f4ece2';g.strokeStyle='#8f4a40';g.lineWidth=7;g.beginPath();g.moveTo(X(.452),Y(.305));g.quadraticCurveTo(X(.5),Y(.262),X(.548),Y(.305));g.quadraticCurveTo(X(.5),Y(.175),X(.452),Y(.305));g.fill();g.stroke(); // a grin
    g.fillStyle='#2a1d18';for(const s of[-1,1])for(let i=0;i<260;i++){const k=r(),u=.5+s*(.02+k*.075),v=.652+Math.sin(k*2.6)*.02+(r()-.5)*.018;g.fillRect(X(u),Y(v),3,2)} // brows
    g.fillStyle='#2a1d18';for(let x=0;x<w;x++){const u=x/w,d=Math.abs(u-.5),line=d>.3?.0:d>.2?.3+(.3-d)*4.5:.86;if(line<.86)g.fillRect(x,0,1,Y(line)+r()*5)} // hair
    for(let i=0;i<5000;i++){const u=r(),d=Math.abs(u-.5);if(d<.2)continue;g.fillStyle=r()<.5?'rgba(70,50,40,.5)':'rgba(10,6,4,.5)';g.fillRect(X(u),r()*hh,1,5)}
  }),{srgb:1});
  const iris=tex(canvas(64,64,g=>{g.fillStyle='#efe9e2';g.fillRect(0,0,64,64);const q=g.createRadialGradient(32,32,2,32,32,15);q.addColorStop(0,'#1a120c');q.addColorStop(.32,'#1a120c');q.addColorStop(.4,'#6a4a2a');q.addColorStop(.9,'#3a2816');q.addColorStop(1,'#efe9e2');g.fillStyle=q;g.beginPath();g.arc(32,32,15,0,7);g.fill();g.fillStyle='#fff';g.fillRect(36,25,4,4)}),{srgb:1});
  return{weave,vest,vestN,arm,armN,denim,leather,face,iris};
}
export function makeHero5(lampMat){
  const T=textures(),P=(o)=>new THREE.MeshPhysicalMaterial(o),rep=(t,x,y)=>{const c=t.clone();c.repeat.set(x,y);c.needsUpdate=true;return c};
  const M={
    vest:P({map:T.vest,normalMap:T.vestN,normalScale:new THREE.Vector2(.9,.9),roughness:.95,sheen:.5,sheenColor:new THREE.Color('#ff9a90'),sheenRoughness:.5}),
    shirt:P({map:rep(T.arm,1,1),normalMap:rep(T.armN,1,1),normalScale:new THREE.Vector2(.9,.9),roughness:.95,sheen:.5,sheenColor:new THREE.Color('#ff9a90'),sheenRoughness:.5}),
    denim:P({map:T.denim,normalMap:rep(T.weave,9,12),normalScale:new THREE.Vector2(.9,.9),roughness:.88,sheen:.6,sheenColor:new THREE.Color('#6f86b8'),sheenRoughness:.6}),
    skin:P({map:T.face,roughness:.5,sheen:.5,sheenColor:new THREE.Color('#ff9a78'),sheenRoughness:.4,clearcoat:.12,clearcoatRoughness:.5}),
    skinPlain:P({color:'#bd805a',roughness:.52,sheen:.5,sheenColor:new THREE.Color('#ff9a78'),sheenRoughness:.4}),
    eye:P({map:T.iris,roughness:.08,clearcoat:1,clearcoatRoughness:.02}),
    hat:P({color:'#c4141e',normalMap:rep(T.weave,6,6),normalScale:new THREE.Vector2(.5,.5),roughness:.85,sheen:1,sheenColor:new THREE.Color('#ff8070'),sheenRoughness:.4}),
    fur:P({color:'#f2efe8',normalMap:rep(T.weave,9,3),normalScale:new THREE.Vector2(1.6,1.6),roughness:1,sheen:1,sheenColor:new THREE.Color('#ffffff'),sheenRoughness:.6}),
    scarf:P({map:tex(canvas(64,256,(g,w,h)=>{for(let y=0;y<h;y+=32){g.fillStyle=y/32%2?'#f2ecdc':'#1c7a3c';g.fillRect(0,y,w,32)}g.fillStyle='rgba(0,0,0,.14)';for(let x=0;x<w;x+=8)g.fillRect(x,0,2,h)}),{srgb:1}),normalMap:rep(T.weave,2,8),roughness:.95,sheen:.5,sheenColor:new THREE.Color('#c0ffc8')}),
    leather:P({map:T.leather,roughness:.55,clearcoat:.35,clearcoatRoughness:.45}),
    glove:P({color:'#1c7a3c',normalMap:rep(T.weave,5,5),normalScale:new THREE.Vector2(.6,.6),roughness:.78,sheen:.6,sheenColor:new THREE.Color('#90e0a0')}),
    gloveGrip:P({color:'#f2ecdc',roughness:.7}),
    web:P({color:'#1d2026',normalMap:rep(T.weave,2,30),roughness:.75}),
    rubber:P({color:'#15161a',roughness:.85}),
    metal:P({color:'#d5d9de',metalness:1,roughness:.22}),
    red:P({color:'#c8281e',roughness:.4,clearcoat:.6}),
    rope:P({color:'#e8d24a',normalMap:rep(T.weave,1,4),roughness:.8}),
  };
  const root=G(),hips=G(),spine=G(),head=G(),world=G();root.add(hips);hips.add(spine);
  const add=(p,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
  /* ---------- torso ---------- */
  const TORSO=[[-.02,.148,.104],[.06,.156,.112,.005],[.16,.162,.118,.012],[.28,.180,.124,.017],[.38,.192,.126,.018],[.455,.190,.112,.008],[.515,.150,.094],[.555,.094,.074,-.004],[.60,.058,.058,-.008]];
  add(spine,loft(TORSO,36),M.shirt);
  add(spine,loft(grow(TORSO.slice(1,7),.011).concat([[.545,.118,.086,-.003]]),36),M.vest);
  add(spine,loft([[.575,.062,.064,-.008],[.6,.064,.064,-.006],[.615,.06,.062,-.006]],24),M.shirt);   // collar
  add(spine,loft([[.56,.05,.052,-.008],[.66,.046,.05,-.004]],20),M.skinPlain);                        // neck
  /* a scarf, one end down the back */
  add(spine,loft([[.545,.085,.08,-.006],[.56,.1,.096,-.004],[.59,.102,.098,-.002],[.615,.094,.09,0],[.63,.074,.072,0]],32),M.scarf);
  const tail=[];{let q=G();q.position.set(-.125,.585,-.06);spine.add(q);for(let i=0;i<3;i++){const s=add(q,new THREE.BoxGeometry(.095,.115,.02).translate(0,-.055,0),M.scarf);s.geometry.attributes.uv.array.forEach((v,j,a)=>{if(j%2)a[j]=(v+i)/4});tail.push(q);const n=G();n.position.y=-.108;q.add(n);q=n}for(let i=0;i<7;i++)add(q,new THREE.CylinderGeometry(.004,.003,.05,5),M.fur,-.042+i*.014,-.02,0)}
  /* ---------- hips, belt and what hangs from it ---------- */
  add(hips,loft([[-.15,.06,.075],[-.11,.135,.102],[-.04,.162,.114],[.03,.158,.112],[.075,.150,.106]],32),M.denim);
  add(hips,loft([[.022,.168,.12],[.03,.172,.123],[.07,.172,.123],[.078,.166,.118]],32),M.leather);
  add(hips,new THREE.BoxGeometry(.052,.044,.012),M.metal,0,.05,.126);
  add(hips,loft([[-.11,.04,.05],[-.1,.046,.056],[.02,.048,.058],[.03,.04,.05]],12,.8),M.leather,.185,-.01,.03); // pouch
  add(hips,loft([[-.08,.03,.04],[.02,.034,.044],[.03,.028,.036]],12,.8),M.leather,-.19,.0,.02);
  add(hips,new THREE.TorusGeometry(.022,.005,8,16).rotateY(Math.PI/2),M.metal,-.2,.01,-.04);
  {const h=G();h.position.set(.2,-.02,-.05);h.rotation.set(.25,0,-.08);hips.add(h);add(h,new THREE.CylinderGeometry(.012,.014,.26,8),M.leather,0,-.1,0);add(h,new THREE.BoxGeometry(.03,.034,.1),M.metal,0,.045,.012)} // hammer
  /* ---------- legs ---------- */
  const J={};
  const THIGH=[[.05,.05,.055],[.0,.088,.094],[-.1,.086,.091,.004],[-.25,.074,.079,.002],[-.38,.063,.068],[-.43,.058,.063]];
  const SHIN=[[.04,.05,.054],[0,.061,.065,.004],[-.06,.057,.061,-.002],[-.15,.06,.067,-.012],[-.26,.05,.054,-.004],[-.325,.05,.054],[-.335,.054,.058]];
  const foot=(()=>{const g=loft([[-.085,.026,.03],[-.065,.045,.044],[0,.05,.048],[.08,.054,.04,-.006],[.15,.052,.034,-.012],[.19,.034,.026,-.018]],20,.25);g.rotateX(Math.PI/2);
    const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,Math.max(p.getY(i),-.034));g.computeVertexNormals();return g})();
  for(const [k,s] of[['l',1],['r',-1]]){
    const th=G(),sh=G(),ft=G();th.position.set(s*.09,-.04,0);hips.add(th);add(th,loft(THIGH,24),M.denim);
    sh.position.y=-.42;th.add(sh);add(sh,loft(SHIN,24),M.denim);
    add(sh,loft([[-.04,.036,.012],[-.01,.046,.02],[.035,.046,.02],[.06,.036,.012]],14,.3),M.rubber,0,.0,.05).rotation.x=-.08; // knee pad
    ft.position.y=-.36;sh.add(ft);
    add(ft,loft([[.07,.05,.054],[.0,.05,.056,.004],[-.03,.05,.058,.01]],20),M.leather);
    add(ft,foot,M.leather,0,-.035,.004);
    add(ft,loft([[-.083,.056,.135,.05],[-.066,.058,.14,.05]],20,.35),M.rubber);                                  // sole
    add(ft,new THREE.BoxGeometry(.1,.022,.075),M.rubber,0,-.073,-.05);
    for(let i=0;i<4;i++)add(ft,new THREE.CylinderGeometry(.003,.003,.05,5).rotateZ(Math.PI/2),M.rope,0,-.005+i*.017,.058-i*.004); // laces
    J['t'+k]=th;J['k'+k]=sh;J['f'+k]=ft;
  }
  /* ---------- arms and hands ---------- */
  const UPPER=[[.05,.04,.042],[.0,.067,.07],[-.06,.062,.064],[-.16,.052,.054],[-.26,.046,.048],[-.29,.043,.045]];
  const FORE=[[.03,.042,.044],[-.04,.05,.05],[-.12,.044,.044],[-.19,.037,.035],[-.2,.041,.039],[-.215,.041,.039],[-.22,.036,.033]];
  const fingerG=(r,l)=>new THREE.CapsuleGeometry(r,l,3,8).translate(0,-l/2,0),curls=[];
  for(const [k,s] of[['l',1],['r',-1]]){
    const up=G(),fo=G(),hand=G();up.position.set(s*.2,.455,0);spine.add(up);add(up,loft(UPPER,22),M.shirt);
    fo.position.y=-.28;up.add(fo);add(fo,loft(FORE,20),M.shirt);
    hand.position.y=-.22;hand.rotation.y=-s*Math.PI/2;fo.add(hand);
    add(hand,loft([[.012,.036,.032],[-.03,.035,.026],[-.045,.04,.022]],16),M.glove);                              // cuff
    add(hand,loft([[-.03,.034,.02],[-.06,.044,.019],[-.1,.043,.016],[-.115,.038,.013]],16,.3),M.glove);
    add(hand,loft([[-.04,.034,.006],[-.1,.038,.006]],10,.5),M.gloveGrip,0,0,.014);                               // palm patch
    [-.03,-.01,.01,.03].forEach((x,i)=>{const a=G(),b=G(),l=[.034,.04,.038,.03][i];a.position.set(x,-.112,0);hand.add(a);add(a,fingerG(.0105,l),M.glove);b.position.y=-l-.004;a.add(b);add(b,fingerG(.0095,l*.85),M.glove);curls.push([a,b,1])});
    {const a=G(),b=G();a.position.set(s*.04,-.055,.008);a.rotation.z=s*.75;hand.add(a);add(a,fingerG(.012,.034),M.glove);b.position.y=-.038;a.add(b);add(b,fingerG(.0105,.026),M.glove);curls.push([a,b,.5])}
    J['a'+k]=up;J['e'+k]=fo;
  }
  /* ---------- head ---------- */
  head.position.y=.64;spine.add(head);
  add(head,loft([[-.012,.03,.034,.038],[.006,.054,.062,.026],[.04,.073,.085,.014],[.08,.085,.097,.006],[.12,.089,.101,.0],[.155,.087,.103,-.004],[.19,.078,.096,-.008],[.215,.055,.07,-.01],[.229,.02,.03,-.01]],40),M.skin);
  {const n=add(head,loft([[-.03,.016,.012,-.002],[-.018,.02,.02],[.0,.013,.014,-.004],[.03,.009,.008,-.008]],12),M.skinPlain,0,.098,.103);n.rotation.x=-.2}
  const lids=[];
  for(const s of[-1,1]){
    const e=add(head,new THREE.SphereGeometry(.0145,16,12),M.eye,s*.033,.122,.084);e.rotation.y=-Math.PI/2+s*.06;e.castShadow=false;
    const lid=add(head,new THREE.SphereGeometry(.016,14,8,0,Math.PI*2,0,Math.PI*.52),M.skinPlain,s*.033,.122,.084);lid.castShadow=false;lids.push(lid);
    const low=add(head,new THREE.SphereGeometry(.016,14,6,0,Math.PI*2,Math.PI*.72,Math.PI*.28),M.skinPlain,s*.033,.122,.084);low.castShadow=false;
    add(head,new THREE.CapsuleGeometry(.0052,.03,3,6).rotateZ(Math.PI/2),M.rubber,s*.034,.144,.0975).rotation.set(0,s*.25,-s*.1); // brow
    const ear=add(head,new THREE.SphereGeometry(.026,12,10),M.skinPlain,s*.089,.1,-.004);ear.scale.set(.35,1,.62);ear.rotation.y=s*.3;
  }
  /* a red hat, with the headlamp clipped to the fur */
  hat(head,M.hat,M.fur,.18,.117);
  add(head,new THREE.CylinderGeometry(.021,.024,.02,16).rotateX(Math.PI/2),M.metal,0,.187,.158);
  add(head,new THREE.CircleGeometry(.018,16),lampMat,0,.187,.1685);
  const cur={};let blink=2,lookY=0,grip=.4,sway=0;
  return{root,world,head,spine,
    /* look: a world position worth glancing at, or null */
    update(sim,dt,t,look){
      const p=sim.p,Q=pose(sim,t);
      root.position.set(wx(p.x),wy(p.y),wz(p.z));root.rotation.set(0,p.yaw,0);root.visible=world.visible=sim.mode!=='over';
      if(Q.climb)root.position.z+=(p.z>0?1:-1)*.27; // outside the ladder, hands on the rungs
      const k=Math.min(1,dt*20);
      for(const q in Q)if(typeof Q[q]==='number')cur[q]=cur[q]===undefined?Q[q]:cur[q]+(Q[q]-cur[q])*k;
      for(const q of['twist','crouch','look'])if(Q[q]===undefined)cur[q]=(cur[q]||0)*(1-k);
      const c=cur,grounded=p.st==='ground'&&!Q.dead,low=Math.max(Math.cos(c.tl)*.42+Math.cos(c.tl+c.kl)*.42,Math.cos(c.tr)*.42+Math.cos(c.tr+c.kr)*.42);
      hips.position.y=(grounded?low+.075:.92)-c.bob*.5;
      if(Q.dead){const f=sim.fall;root.rotation.x=f.rest?-Math.PI/2:-f.rot*.55;root.position.y+=f.rest?.2:.9;hips.position.y=f.rest?.9:0}
      const breath=Math.sin(t*1.7);
      spine.rotation.set(c.lean,c.twist||0,0);spine.scale.set(1,1,1+breath*.012);hips.rotation.y=-(c.twist||0)*.6;
      // glance at the nearest present or at Rudolph
      let want=0;if(look&&grounded){const a=Math.atan2(look.x-root.position.x,look.z-root.position.z)-p.yaw,b=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(b)<1.9)want=Math.max(-.95,Math.min(.95,b))}
      lookY+=(want-lookY)*Math.min(1,dt*4);
      head.rotation.set(-c.lean*.7+c.head,(c.look||0)*.4+lookY*.75,0);spine.rotation.y+=lookY*.2;
      J.tl.rotation.set(-c.tl,0,c.spread*.35);J.tr.rotation.set(-c.tr,0,-c.spread*.35);J.kl.rotation.x=-c.kl;J.kr.rotation.x=-c.kr;
      // ankles keep a planted boot flat and let it hang when it is off the ground
      const w=grounded?.85:.3;J.fl.rotation.x=(c.tl+c.kl)*w+(grounded?0:.3);J.fr.rotation.x=(c.tr+c.kr)*w+(grounded?0:.3);
      J.al.rotation.set(-c.al,0,c.spread);J.ar.rotation.set(-c.ar,0,-c.spread);J.el.rotation.x=-c.el;J.er.rotation.x=-c.er;
      grip+=((Q.hang||Q.climb?1.35:p.st==='air'?.15:Math.hypot(p.vx,p.vz)>20?.9:.45)-grip)*Math.min(1,dt*10);
      for(const [a,b,g] of curls){a.rotation.x=-grip*g*.8;b.rotation.x=-grip*g}
      blink-=dt;if(blink<-.13)blink=2+Math.random()*3.5;
      for(const l of lids)l.rotation.x=blink<0?.95:-.32;
      {const v=Math.min(1.6,Math.hypot(p.vx,p.vz)/54+Math.max(0,p.vy)/110);sway+=(v-sway)*Math.min(1,dt*6);tail.forEach((q,i)=>q.rotation.set((i?.02:.1)+sway*(i?.16:.5)+Math.sin(t*8-i)*.1*sway,0,Math.sin(t*1.8-i*.6)*.05))}
    }};
}
