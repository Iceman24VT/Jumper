/* 1996: 320 x 240, no depth of colour, vertices that snap, textures that swim, fog to hide the edge of the world. */
import * as THREE from 'three';
import {ERAS,items,itemZ,wx,wy,wz,M} from './level.js';
import {tower,Geo,canvas,rng,tex} from './build.js';
import {makeHero,makeDrone} from './hero3.js';
import {glyphs} from './font.js';
const FOG='#4b4a72',W=320,H=240;
const VS=`
varying vec2 vUv;varying float vW;varying vec3 vC;varying float vF;uniform vec3 tint;uniform float glow,far;uniform vec2 rep;
void main(){
  #ifdef USE_INSTANCING
  mat4 im=modelMatrix*instanceMatrix;
  #else
  mat4 im=modelMatrix;
  #endif
  vec4 v=viewMatrix*im*vec4(position,1.);vec4 p=projectionMatrix*v;
  vec2 g=vec2(160.,120.);p.xy=floor(p.xy/p.w*g+.5)/g*p.w; // whole-pixel vertices
  gl_Position=p;vec3 n=normalize(mat3(im)*normal);
  float d=max(0.,dot(n,normalize(vec3(-.5,.75,.6))));float b=max(0.,dot(n,normalize(vec3(.6,-.1,-.8))));
  vC=mix((vec3(.40,.38,.52)+vec3(.85,.72,.55)*d+vec3(.10,.16,.32)*b),vec3(1.),glow)*tint;
  vF=clamp((-v.z-9.)/far,0.,1.);
  vW=p.w;vUv=uv*rep*p.w; // no perspective correction
}`;
const FS=`
varying vec2 vUv;varying float vW;varying vec3 vC;varying float vF;uniform sampler2D map;uniform vec3 fog;uniform float cut;
float bayer(vec2 p){ivec2 i=ivec2(mod(p,4.));int k=i.x+i.y*4;float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return m[k]/16.;}
void main(){
  vec4 t=texture2D(map,vUv/vW);if(t.a<cut)discard;
  vec3 c=mix(t.rgb*vC,fog,vF);c=floor(c*31.+bayer(gl_FragCoord.xy))/31.;
  gl_FragColor=vec4(c,1.);
}`;
export async function build({renderer}){
  const e=ERAS[2],scene=new THREE.Scene(),r=rng(7),fogc=new THREE.Color(FOG).convertLinearToSRGB();
  const C=h=>{const c=new THREE.Color();c.setStyle(h,THREE.LinearSRGBColorSpace);return c};
  const fog=C(FOG);
  const mat=(t,o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,side:o.side||THREE.FrontSide,uniforms:{map:{value:t},fog:{value:fog},tint:{value:C(o.tint||'#ffffff')},glow:{value:o.glow||0},far:{value:o.far||44},cut:{value:.5},rep:{value:new THREE.Vector2(...(o.rep||[1,1]))}}});
  const T=(w,h,f)=>tex(canvas(w,h,f),{nearest:1});
  const grit=(g,w,h,n,cols)=>{for(let i=0;i<n;i++){g.fillStyle=cols[r()*cols.length|0];g.fillRect(r()*w|0,r()*h|0,1+(r()*2|0),1)}};
  const white=T(4,4,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,4,4)});
  const tSteel=T(64,64,(g,w,h)=>{g.fillStyle='#2878b8';g.fillRect(0,0,w,h);grit(g,w,h,260,['#2068a8','#3488c8','#1c5890']);g.fillStyle='#58a8e0';g.fillRect(0,0,w,3);g.fillStyle='#103868';g.fillRect(0,h-3,w,3);for(let x=4;x<64;x+=16){g.fillStyle='#103868';g.fillRect(x,8,4,4);g.fillStyle='#90d0f8';g.fillRect(x,8,2,2);g.fillStyle='#103868';g.fillRect(x,50,4,4);g.fillStyle='#90d0f8';g.fillRect(x,50,2,2)}g.fillStyle='#a06030';for(let i=0;i<5;i++)g.fillRect(r()*60|0,r()*50|0,2,4+r()*8|0)});
  const tDeck=T(64,64,(g,w,h)=>{g.fillStyle='#5888a8';g.fillRect(0,0,w,h);grit(g,w,h,400,['#4c7898','#6898b8','#406888']);g.fillStyle='#88b8d0';for(let y=0;y<64;y+=8)for(let x=0;x<64;x+=8){const o=(x+y)/8%2;g.fillRect(x+2,y+(o?2:4),4,1);g.fillRect(x+3,y+(o?3:3),1,3)}g.fillStyle='#284868';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h)});
  const tHaz=T(16,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=(x+y)%16<8?'#f0c820':'#201820';g.fillRect(x,y,1,1)}});
  const tFrame=T(32,64,(g,w,h)=>{g.fillStyle='#584868';g.fillRect(0,0,w,h);grit(g,w,h,200,['#4c3c5c','#685878']);g.fillStyle='#807090';g.fillRect(0,0,3,h);g.fillStyle='#302038';g.fillRect(29,0,3,h);g.fillStyle='#302038';for(let i=0;i<32;i++){g.fillRect(i,i*2,2,2);g.fillRect(31-i,i*2,2,2)}});
  const tSlab=T(64,64,(g,w,h)=>{g.fillStyle='#787084';g.fillRect(0,0,w,h);grit(g,w,h,700,['#686074','#888094','#706880']);g.fillStyle='#484058';g.fillRect(0,0,w,1);g.fillRect(0,0,1,h)});
  const tWin=T(64,128,(g,w,h)=>{g.fillStyle='#2c2844';g.fillRect(0,0,w,h);for(let y=2;y<128;y+=8)for(let x=2;x<64;x+=8){g.fillStyle=r()<.4?['#f0c868','#e8a858','#b8c8e8'][r()*3|0]:'#443e62';g.fillRect(x,y,5,5)}});
  const mk=(g,m)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;scene.add(o);return o};
  const tw=tower(e,0);
  mk(tw.g.deck.geometry,mat(tDeck));mk(tw.g.steel.geometry,mat(tSteel));mk(tw.g.ladder.geometry,mat(white,{tint:'#f8d028'}));mk(tw.g.frame.geometry,mat(tFrame));mk(tw.g.rail.geometry,mat(white,{tint:'#a8a0b8'}));mk(tw.g.hazard.geometry,mat(tHaz));mk(tw.g.slab.geometry,mat(tSlab));
  {const g=new Geo();for(const [x,y,z,o] of tw.links)g.box(x,y,z,o?.07:.2,.28,o?.2:.07);mk(g.geometry,mat(white,{tint:'#90a8f0'}))}
  // what the frame stands on, and its neighbours fading into the fog
  {const g=new Geo();g.box(0,-31,0,47,60,9,{uv:.09});mk(g.geometry,mat(tWin));
   const c=new Geo();for(let i=0;i<70;i++){const a=r()*6.283,d=30+r()*48,w=8+r()*9,h=40+r()*(d>45?62:40);const x=Math.cos(a)*d*1.5,z=Math.sin(a)*d;if(Math.abs(x)<32&&Math.abs(z)<16)continue;c.box(x,-62+h/2,z,w,h,w,{uv:.07})}mk(c.geometry,mat(tWin,{far:64}))}
  const sky=T(512,128,(g,w,h)=>{const q=['#1c1c40','#2c2858','#443c74','#6c4c84','#a06484','#cc8478','#7c6480','#4b4a72'];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=y/(h-1)*(q.length-1),k=f|0,t=f-k;g.fillStyle=q[Math.min(q.length-1,k+(t>((x*7+y*13)%8)/8?1:0))];g.fillRect(x,y,1,1)}
    for(let i=0;i<60;i++){g.fillStyle='#d0c8f0';g.fillRect(r()*w|0,r()*34|0,1,1)}
    let x=0;while(x<w){const b=6+r()*16|0,t=10+r()*30|0;g.fillStyle='#3c3862';g.fillRect(x,h-24-t,b,t+24);for(let y=h-22-t;y<h-20;y+=3)for(let v=x+1;v<x+b-1;v+=2)if(r()<.3){g.fillStyle='#c89868';g.fillRect(v,y,1,1)}x+=b}});
  const dome=mk(new THREE.CylinderGeometry(150,150,130,24,6,true),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{map:{value:sky}},vertexShader:'varying vec2 u;void main(){u=vec2(uv.x*2.,uv.y);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D map;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(map,u).rgb,1.);}'}));dome.renderOrder=-1;{const cap=new THREE.Mesh(new THREE.CircleGeometry(152,24).rotateX(Math.PI/2),new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.11,.11,.25,1.);}'}));cap.position.y=64;dome.add(cap)}
  const w=(tint,t=white)=>mat(t,{tint});
  const face=T(32,32,g=>{g.fillStyle='#e8a878';g.fillRect(0,0,32,32);g.fillStyle='#402018';g.fillRect(8,12,4,5);g.fillRect(20,12,4,5);g.fillStyle='#fff';g.fillRect(8,12,2,2);g.fillRect(20,12,2,2);g.fillStyle='#a05840';g.fillRect(12,23,8,2)});
  const vest=T(32,32,g=>{g.fillStyle='#f07820';g.fillRect(0,0,32,32);g.fillStyle='#f8e850';g.fillRect(0,10,32,4);g.fillRect(0,20,32,4);g.fillRect(6,0,3,32);g.fillRect(23,0,3,32)});
  const hero=makeHero('low',{vest:mat(vest),skin:w('#e8a878'),face:mat(face),hair:w('#402018'),trouser:w('#4058b8'),helmet:w('#f4f4ff'),shirt:w('#e07028'),boot:w('#805030'),glove:w('#e8c8a0')});scene.add(hero.root);
  const drone=makeDrone('low',{body:w('#48a850'),wing:w('#c8d0e0'),eye:mat(white,{tint:'#ff4040',glow:1})});scene.add(drone.root);
  const ringM=mat(white,{tint:'#ff70c8',glow:.25}),ringG=new THREE.TorusGeometry(.3,.13,4,8),rings=items.map(it=>{const m=new THREE.Mesh(ringG,ringM);m.position.set(wx(it.x),wy(it.y),wz(itemZ(it,e)));scene.add(m);return m});
  const blob=new THREE.Mesh(new THREE.CircleGeometry(.42,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));scene.add(blob);
  const beam=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,1).translate(0,0,.5),mat(white,{tint:'#ff3030',glow:1}));scene.add(beam);
  const bits=[],bitG=new THREE.OctahedronGeometry(.09),bitM=[mat(white,{tint:'#ffb0e0',glow:1}),mat(white,{tint:'#ffe080',glow:1}),mat(white,{tint:'#b0a8c0'})];
  const burst=(x,y,z,n,m,v)=>{for(let i=0;i<n;i++){const o=new THREE.Mesh(bitG,bitM[m]);o.position.set(x,y,z);const a=r()*6.28,s=v*(.4+r()*.6);bits.push({o,v:[Math.cos(a)*s,v*(.5+r()),Math.sin(a)*s],t:.5+r()*.3});scene.add(o)}};
  /* status display, a 320 x 240 overlay */
  const hc=canvas(W,H,()=>{}),hg=hc.getContext('2d'),ht=new THREE.CanvasTexture(hc);ht.magFilter=ht.minFilter=THREE.NearestFilter;ht.generateMipmaps=false;
  const hs=new THREE.Scene(),hcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);hs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,uniforms:{map:{value:ht}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D map;varying vec2 u;void main(){gl_FragColor=texture2D(map,u);}'})));
  const txt=(s,x,y,k,c,c2)=>{hg.fillStyle='#100818';glyphs(s,0,0,(a,b)=>hg.fillRect(x+a*k+1,y+b*k+1,k,k));glyphs(s,0,0,(a,b,q)=>{hg.fillStyle=q>3&&c2?c2:c;hg.fillRect(x+a*k,y+b*k,k,k)})};
  const mid=(s,y,k,c,c2)=>txt(s,(W-s.length*6*k)/2|0,y,k,c,c2);
  let was='';
  function status(sim,ui){
    const t=sim.time|0,s=[sim.left,sim.lives,t,sim.score,sim.mode,ui.intro>0?Math.ceil(ui.intro*20):0].join();if(s===was)return;was=s;
    hg.clearRect(0,0,W,H);hg.fillStyle='#ff70c8';hg.fillRect(16,14,14,14);hg.fillStyle='#ffc0e8';hg.fillRect(16,14,14,3);hg.clearRect(20,18,6,6);txt('x'+(12-sim.left),35,13,2,'#ffffff','#ffc0e8');
    txt('TIME '+(t/60|0)+'.'+String(t%60).padStart(2,'0'),W-86,16,1,'#ffffff','#a8c8ff');txt('SCORE '+String(sim.score).padStart(5,'0'),W-86,27,1,'#ffffff','#a8c8ff');
    for(let i=0;i<sim.lives;i++){hg.fillStyle='#100818';hg.fillRect(17+i*13,H-25,10,10);hg.fillStyle='#f4f4ff';hg.fillRect(16+i*13,H-26,10,5);hg.fillStyle='#e8a878';hg.fillRect(18+i*13,H-21,6,5)}
    if(ui.intro>0){mid('FIRST SHIFT',92,3,'#ffe070','#f08030');mid('NOW IN THREE DIMENSIONS',120,1,'#ffffff','#a8c8ff')}
    if(sim.mode==='clear')mid('SHIFT COMPLETE!',80,3,'#ffe070','#f08030');if(sim.mode==='over')mid('GAME OVER',90,4,'#ff6060','#a02040');
    ht.needsUpdate=true;
  }
  const camera=new THREE.PerspectiveCamera(58,4/3,.2,400);let t=0;
  return{
    scene,camera,cam:{dist:6.4,up:1.5,stiff:7,follow:1.7,pitch:.26},
    enter(){renderer.shadowMap.enabled=false;renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;was=''},
    size(){renderer.setPixelRatio(1);renderer.setSize(W,H,false)},
    on(ev,sim){const p=sim.p;if(ev.t==='get')burst(wx(ev.x),wy(ev.y),wz(ev.z),12,0,3);if(ev.t==='land')burst(wx(p.x),wy(p.y)+.1,wz(p.z),4,2,1);if(ev.t==='death')burst(wx(p.x),wy(p.y)+1,wz(p.z),14,1,4)},
    frame(sim,dt,ui,cam){
      t+=dt;hero.update(sim,dt,t,1/15);drone.update(sim,dt,t);
      rings.forEach((m,i)=>{m.visible=!sim.got[i];m.rotation.y=t*2.6+i});
      const gy=sim.ground(),h=wy(sim.p.y)-wy(gy);blob.position.set(wx(sim.p.x),wy(gy)+.03,wz(sim.p.z));blob.scale.setScalar(Math.max(.35,1-h*.12));blob.visible=sim.p.st!=='climb'&&sim.mode==='play';
      const d=sim.dart;beam.visible=!!d&&d.st==='lock'&&t*14%2<1.3;if(beam.visible){beam.position.copy(drone.root.position);beam.rotation.y=Math.atan2(d.ax,d.az);beam.scale.z=20}
      for(let i=bits.length;i--;){const b=bits[i];b.t-=dt;b.v[1]-=9*dt;b.o.position.x+=b.v[0]*dt;b.o.position.y+=b.v[1]*dt;b.o.position.z+=b.v[2]*dt;b.o.rotation.x+=dt*9;if(b.t<0){scene.remove(b.o);bits.splice(i,1)}}
      camera.position.set(cam.x,cam.y,cam.z);camera.lookAt(cam.tx,cam.ty,cam.tz);dome.position.set(cam.x,cam.y+18,cam.z);
      status(sim,ui);renderer.setRenderTarget(null);renderer.setClearColor(fog,1);renderer.autoClear=true;renderer.render(scene,camera);if(!ui.bare){renderer.autoClear=false;renderer.render(hs,hcam)}renderer.autoClear=true;
    }};
}
