/* 1996: 320 x 240, no depth of colour, vertices that snap, textures that swim, fog to hide the edge of the world. */
import * as THREE from 'three';
import {ERAS,items,itemZ,wx,wy,wz,M} from './level.js';
import {tower,Geo,canvas,rng,tex,TOP} from './build.js';
import {makeHero} from './hero3.js';
import {bulbs,fairy,snow,fir,gift,starGeo,rudolph,sleigh,orbit,LIGHTS} from './xmas.js';
import {glyphs} from './font.js';
const FOG='#3c4c78',W=320,H=240;
const VS=`
varying vec2 vUv;varying float vW;varying vec3 vC;varying float vF,vS;uniform vec3 tint;uniform float snow;uniform float glow,far;uniform vec2 rep;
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
  vS=step(.7,n.y)*snow;vC=mix((vec3(.38,.42,.58)+vec3(.72,.70,.62)*d+vec3(.10,.18,.36)*b),vec3(1.),glow)*tint;
  vF=clamp((-v.z-9.)/far,0.,1.);
  vW=p.w;vUv=uv*rep*p.w; // no perspective correction
}`;
const FS=`
varying vec2 vUv;varying float vW;varying vec3 vC;varying float vF,vS;uniform sampler2D map;uniform vec3 fog;uniform float cut;
float bayer(vec2 p){ivec2 i=ivec2(mod(p,4.));int k=i.x+i.y*4;float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return m[k]/16.;}
void main(){
  vec4 t=texture2D(map,vUv/vW);if(t.a<cut)discard;
  t.rgb=mix(t.rgb,vec3(.86,.92,1.)*(.8+.35*dot(t.rgb,vec3(.33))),vS);
  vec3 c=mix(t.rgb*vC,fog,vF);c=floor(c*31.+bayer(gl_FragCoord.xy))/31.;
  gl_FragColor=vec4(c,1.);
}`;
export async function build({renderer}){
  const e=ERAS[2],scene=new THREE.Scene(),r=rng(7),fogc=new THREE.Color(FOG).convertLinearToSRGB();
  const C=h=>{const c=new THREE.Color();c.setStyle(h,THREE.LinearSRGBColorSpace);return c};
  const fog=C(FOG);
  const mat=(t,o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,side:o.side||THREE.FrontSide,uniforms:{map:{value:t},fog:{value:fog},tint:{value:C(o.tint||'#ffffff')},glow:{value:o.glow||0},far:{value:o.far||44},cut:{value:.5},snow:{value:o.snow||0},rep:{value:new THREE.Vector2(...(o.rep||[1,1]))}}});
  const T=(w,h,f)=>tex(canvas(w,h,f),{nearest:1});
  const grit=(g,w,h,n,cols)=>{for(let i=0;i<n;i++){g.fillStyle=cols[r()*cols.length|0];g.fillRect(r()*w|0,r()*h|0,1+(r()*2|0),1)}};
  const white=T(4,4,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,4,4)});
  const tSteel=T(64,64,(g,w,h)=>{g.fillStyle='#208848';g.fillRect(0,0,w,h);grit(g,w,h,260,['#187038','#30a058','#145c30']);g.fillStyle='#60d080';g.fillRect(0,0,w,3);g.fillStyle='#0c4020';g.fillRect(0,h-3,w,3);for(let x=4;x<64;x+=16){g.fillStyle='#0c4020';g.fillRect(x,8,4,4);g.fillStyle='#b0ffb8';g.fillRect(x,8,2,2);g.fillStyle='#0c4020';g.fillRect(x,50,4,4);g.fillStyle='#b0ffb8';g.fillRect(x,50,2,2)}g.fillStyle='#a06030';for(let i=0;i<5;i++)g.fillRect(r()*60|0,r()*50|0,2,4+r()*8|0)});
  const tDeck=T(64,64,(g,w,h)=>{g.fillStyle='#5888a8';g.fillRect(0,0,w,h);grit(g,w,h,400,['#4c7898','#6898b8','#406888']);g.fillStyle='#88b8d0';for(let y=0;y<64;y+=8)for(let x=0;x<64;x+=8){const o=(x+y)/8%2;g.fillRect(x+2,y+(o?2:4),4,1);g.fillRect(x+3,y+(o?3:3),1,3)}g.fillStyle='#284868';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h)});
  const tHaz=T(16,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=(x+y)%16<8?'#f4f4ff':'#d02030';g.fillRect(x,y,1,1)}});
  const tFrame=T(32,64,(g,w,h)=>{g.fillStyle='#8c2c3c';g.fillRect(0,0,w,h);grit(g,w,h,200,['#7c2434','#9c3848']);g.fillStyle='#c05868';g.fillRect(0,0,3,h);g.fillStyle='#481420';g.fillRect(29,0,3,h);g.fillStyle='#481420';for(let i=0;i<32;i++){g.fillRect(i,i*2,2,2);g.fillRect(31-i,i*2,2,2)}});
  const tCandy=T(16,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=(x+y)%16<8?'#f8f8ff':'#e02030';g.fillRect(x,y,1,1)}});
  const tSlab=T(64,64,(g,w,h)=>{g.fillStyle='#787084';g.fillRect(0,0,w,h);grit(g,w,h,700,['#686074','#888094','#706880']);g.fillStyle='#484058';g.fillRect(0,0,w,1);g.fillRect(0,0,1,h)});
  const tWin=T(64,128,(g,w,h)=>{g.fillStyle='#202848';g.fillRect(0,0,w,h);for(let y=2;y<128;y+=8)for(let x=2;x<64;x+=8){g.fillStyle=r()<.4?['#f0c868','#e8a858','#e85050','#50c868'][r()*4|0]:'#343e6a';g.fillRect(x,y,5,5)}});
  const mk=(g,m)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;scene.add(o);return o};
  const tw=tower(e,0);
  mk(tw.g.deck.geometry,mat(tDeck,{snow:.92}));mk(tw.g.steel.geometry,mat(tSteel,{snow:1}));mk(tw.g.ladder.geometry,mat(tCandy,{rep:[1.6,1.6]}));mk(tw.g.frame.geometry,mat(tFrame,{snow:1}));mk(tw.g.rail.geometry,mat(white,{tint:'#d8c060'}));mk(tw.g.hazard.geometry,mat(tHaz));mk(tw.g.slab.geometry,mat(tSlab,{snow:.92}));
  {const g=new Geo();for(const [x,y,z,o] of tw.links)g.box(x,y,z,o?.07:.2,.28,o?.2:.07);mk(g.geometry,mat(white,{tint:'#f8d048'}))}
  // what the frame stands on, and its neighbours fading into the fog
  {const g=new Geo();g.box(0,-31,0,47,60,9,{uv:.09});mk(g.geometry,mat(tWin,{snow:1}));
   const c=new Geo();for(let i=0;i<70;i++){const a=r()*6.283,d=30+r()*48,w=8+r()*9,h=40+r()*(d>45?62:40);const x=Math.cos(a)*d*1.5,z=Math.sin(a)*d;if(Math.abs(x)<32&&Math.abs(z)<16)continue;c.box(x,-62+h/2,z,w,h,w,{uv:.07})}mk(c.geometry,mat(tWin,{far:64,snow:1}))}
  const sky=T(512,128,(g,w,h)=>{const q=['#080c24','#0c1434','#142048','#1c2c5c','#283c70','#34487c','#384a7a','#3c4c78'];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=y/(h-1)*(q.length-1),k=f|0,t=f-k;g.fillStyle=q[Math.min(q.length-1,k+(t>((x*7+y*13)%8)/8?1:0))];g.fillRect(x,y,1,1)}
    for(let i=0;i<150;i++){g.fillStyle=i%3?'#8898d0':'#f0f0ff';g.fillRect(r()*w|0,r()*84|0,1,1)}
    for(let y=-11;y<=11;y++){const q=Math.sqrt(121-y*y)|0;g.fillStyle='#f4f0d8';g.fillRect(140-(q>>1),40+y,q,1)}
    let x=0;while(x<w){const b=6+r()*16|0,t=10+r()*30|0;g.fillStyle='#283460';g.fillRect(x,h-24-t,b,t+24);for(let y=h-22-t;y<h-20;y+=3)for(let v=x+1;v<x+b-1;v+=2)if(r()<.3){g.fillStyle='#c89868';g.fillRect(v,y,1,1)}x+=b}});
  const dome=mk(new THREE.CylinderGeometry(150,150,130,24,6,true),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{map:{value:sky}},vertexShader:'varying vec2 u;void main(){u=vec2(uv.x*2.,uv.y);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D map;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(map,u).rgb,1.);}'}));dome.renderOrder=-1;{const cap=new THREE.Mesh(new THREE.CircleGeometry(152,24).rotateX(Math.PI/2),new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.031,.047,.141,1.);}'}));cap.position.y=64;dome.add(cap)}
  const w=(tint,t=white)=>mat(t,{tint});
  const face=T(32,32,g=>{g.fillStyle='#e8a878';g.fillRect(0,0,32,32);g.fillStyle='#402018';g.fillRect(8,12,4,5);g.fillRect(20,12,4,5);g.fillStyle='#fff';g.fillRect(8,12,2,2);g.fillRect(20,12,2,2);g.fillStyle='#a05840';g.fillRect(12,23,8,2)});
  const vest=T(32,32,g=>{g.fillStyle='#d02030';g.fillRect(0,0,32,32);g.fillStyle='#208840';g.fillRect(0,0,32,3);g.fillRect(0,28,32,4);for(let x=0;x<32;x++)g.fillRect(x,6+Math.abs(x%8-4)/2|0,1,2);g.fillStyle='#f8f8ff';for(let x=1;x<32;x+=4){g.fillRect(x,11,1,1);g.fillRect(x,25,1,1)}
    ['w.w......','www......','.ww......','wwww....w','..wwwwww.','..wwwwww.','..w.w.w.w','..w.w.w.w'].forEach((q,y)=>[...q].forEach((c,x)=>{if(c==='w')g.fillRect(11+x,14+y,1,1)}))});
  const hero=makeHero('low',{vest:mat(vest),skin:w('#e8a878'),face:mat(face),hair:w('#402018'),trouser:w('#4058b8'),hat:w('#e02030'),fur:w('#ffffff'),shirt:w('#d02030'),boot:w('#805030'),glove:w('#30a050')});scene.add(hero.root);
  const drone=rudolph('low',{fur:w('#a8643a'),red:w('#e02030'),light:w('#fff4e0'),antler:w('#e8c890'),dark:w('#402418'),eye:mat(white,{tint:'#ff3030',glow:1})});scene.add(drone.root);
  const WR=[['#f02838','#ffd840'],['#28b048','#ff4040'],['#4070ff','#ffffff']].map(c=>c.map(q=>mat(white,{tint:q,glow:.25})));
  const lit=bulbs(e,tw.zc,.8);
  for(const [x,z,h] of[[-9,-3.4,6],[10.5,-3.3,5]]){const f=fir(h,{leaf:mat(white,{tint:'#1c7c40'}),snow:w('#f0f6ff'),trunk:w('#704828'),star:mat(white,{tint:'#fff080',glow:1}),ball:[mat(white,{tint:'#ff4048',glow:.4}),mat(white,{tint:'#ffd840',glow:.4})]},true);f.root.position.set(x,-1,z);scene.add(f.root);lit.push(...f.lights(x,-1,z,lit.length))}
  const twinkle=fairy(scene,lit,.075,4,i=>mat(white,{tint:LIGHTS[i],glow:1}),(m,i,k)=>m.uniforms.tint.value.copy(C(LIGHTS[i])).multiplyScalar(k<1?.35:1));
  const topStar=mk(starGeo(1.3),mat(white,{tint:'#fff080',glow:1}));topStar.position.set(0,TOP+1.6,0);
  const flakes=snow(scene,{n:1500,span:34,size:.05,color:[.94,.96,1],square:1});flakes.U.h.value=240;
  const team=sleigh({fur:w('#8c5030'),red:w('#e02030'),gold:w('#f8d048'),white:w('#ffffff')});scene.add(team);
  const rings=items.map((it,i)=>{const m=gift(...WR[i%3],true);m.position.set(wx(it.x),wy(it.y),wz(itemZ(it,e)));scene.add(m);return m});
  const blob=new THREE.Mesh(new THREE.CircleGeometry(.42,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));scene.add(blob);
  const beam=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,1).translate(0,0,.5),mat(white,{tint:'#ff3030',glow:1}));scene.add(beam);
  const bits=[],bitG=new THREE.OctahedronGeometry(.09),bitM=[mat(white,{tint:'#ff5058',glow:1}),mat(white,{tint:'#ffe080',glow:1}),mat(white,{tint:'#b0a8c0'})];
  const burst=(x,y,z,n,m,v)=>{for(let i=0;i<n;i++){const o=new THREE.Mesh(bitG,bitM[m]);o.position.set(x,y,z);const a=r()*6.28,s=v*(.4+r()*.6);bits.push({o,v:[Math.cos(a)*s,v*(.5+r()),Math.sin(a)*s],t:.5+r()*.3});scene.add(o)}};
  /* status display, a 320 x 240 overlay */
  const hc=canvas(W,H,()=>{}),hg=hc.getContext('2d'),ht=new THREE.CanvasTexture(hc);ht.magFilter=ht.minFilter=THREE.NearestFilter;ht.generateMipmaps=false;
  const hs=new THREE.Scene(),hcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);hs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,uniforms:{map:{value:ht}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D map;varying vec2 u;void main(){gl_FragColor=texture2D(map,u);}'})));
  const txt=(s,x,y,k,c,c2)=>{hg.fillStyle='#100818';glyphs(s,0,0,(a,b)=>hg.fillRect(x+a*k+1,y+b*k+1,k,k));glyphs(s,0,0,(a,b,q)=>{hg.fillStyle=q>3&&c2?c2:c;hg.fillRect(x+a*k,y+b*k,k,k)})};
  const mid=(s,y,k,c,c2)=>txt(s,(W-s.length*6*k)/2|0,y,k,c,c2);
  let was='';
  function status(sim,ui){
    const t=sim.time|0,s=[sim.left,sim.lives,t,sim.score,sim.mode,ui.intro>0?Math.ceil(ui.intro*20):0].join();if(s===was)return;was=s;
    hg.clearRect(0,0,W,H);hg.fillStyle='#e02838';hg.fillRect(16,15,14,13);hg.fillStyle='#ffd840';hg.fillRect(21,13,4,15);hg.fillRect(16,20,14,3);hg.fillRect(18,11,3,3);hg.fillRect(25,11,3,3);txt('x'+(12-sim.left),35,13,2,'#ffffff','#ffd0c0');
    txt('TIME '+(t/60|0)+'.'+String(t%60).padStart(2,'0'),W-86,16,1,'#ffffff','#a8c8ff');txt('SCORE '+String(sim.score).padStart(5,'0'),W-86,27,1,'#ffffff','#a8c8ff');
    for(let i=0;i<sim.lives;i++){hg.fillStyle='#100818';hg.fillRect(17+i*13,H-25,10,10);hg.fillStyle='#e02030';hg.fillRect(16+i*13,H-28,10,5);hg.fillStyle='#ffffff';hg.fillRect(16+i*13,H-23,10,2);hg.fillStyle='#e8a878';hg.fillRect(18+i*13,H-21,6,5)}
    if(ui.intro>0){mid('CHRISTMAS EVE',92,3,'#ffe070','#f08030');mid('NOW SNOWING IN THREE DIMENSIONS',120,1,'#ffffff','#a8c8ff')}
    if(sim.mode==='clear')mid('PRESENTS SAVED!',80,3,'#ffe070','#f08030');if(sim.mode==='over')mid('GAME OVER',90,4,'#ff6060','#a02040');
    ht.needsUpdate=true;
  }
  const camera=new THREE.PerspectiveCamera(58,4/3,.2,400);let t=0;
  return{
    scene,camera,cam:{dist:6.4,up:1.5,stiff:7,follow:1.7,pitch:.26},
    enter(){renderer.shadowMap.enabled=false;renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;was=''},
    size(){renderer.setPixelRatio(1);renderer.setSize(W,H,false)},
    on(ev,sim){const p=sim.p;if(ev.t==='get')burst(wx(ev.x),wy(ev.y),wz(ev.z),12,0,3);if(ev.t==='land')burst(wx(p.x),wy(p.y)+.1,wz(p.z),4,2,1);if(ev.t==='death')burst(wx(p.x),wy(p.y)+1,wz(p.z),14,1,4)},
    frame(sim,dt,ui,cam){
      t+=dt;twinkle(t);flakes.U.t.value=t;orbit(team,t,46,18,.07);topStar.rotation.y=t*.8;hero.update(sim,dt,t,1/15);drone.update(sim,dt,t);
      rings.forEach((m,i)=>{m.visible=!sim.got[i];m.rotation.y=t*2.6+i});
      const gy=sim.ground(),h=wy(sim.p.y)-wy(gy);blob.position.set(wx(sim.p.x),wy(gy)+.03,wz(sim.p.z));blob.scale.setScalar(Math.max(.35,1-h*.12));blob.visible=sim.p.st!=='climb'&&sim.mode==='play';
      const d=sim.dart;beam.visible=!!d&&d.st==='lock'&&t*14%2<1.3;if(beam.visible){beam.position.copy(drone.root.position);beam.rotation.y=Math.atan2(d.ax,d.az);beam.scale.z=20}
      for(let i=bits.length;i--;){const b=bits[i];b.t-=dt;b.v[1]-=9*dt;b.o.position.x+=b.v[0]*dt;b.o.position.y+=b.v[1]*dt;b.o.position.z+=b.v[2]*dt;b.o.rotation.x+=dt*9;if(b.t<0){scene.remove(b.o);bits.splice(i,1)}}
      camera.position.set(cam.x,cam.y,cam.z);camera.lookAt(cam.tx,cam.ty,cam.tz);dome.position.set(cam.x,cam.y+18,cam.z);
      status(sim,ui);renderer.setRenderTarget(null);renderer.setClearColor(fog,1);renderer.autoClear=true;renderer.render(scene,camera);if(!ui.bare){renderer.autoClear=false;renderer.render(hs,hcam)}renderer.autoClear=true;
    }};
}
