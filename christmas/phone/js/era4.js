/* 2006: normal maps, one big shadow map, too much bloom, and everything slightly grey. */
import * as THREE from 'three';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {ERAS,items,itemZ,wx,wy,wz,M} from './level.js';
import {PHONE,pacer} from './device.js';
import {tower,Geo,canvas,rng,tex,TOP} from './build.js';
import {surfaces} from './surfaces.js';
import {makeHero} from './hero3.js';
import {bulbs,fairy,snow,snowy,fir,gift,starGeo,rudolph,sleigh,orbit,LIGHTS} from './xmas.js';
import {knit,jumper} from './knit.js';
export async function build({renderer}){
  const e=ERAS[3],scene=new THREE.Scene(),r=rng(41),HAZE=new THREE.Color('#8494a4');
  scene.fog=new THREE.Fog(HAZE,45,330);
  const S=surfaces(256),SN='.50,.54,.60',pm=(s,o={})=>new THREE.MeshPhongMaterial({map:s.map,normalMap:s.normalMap||null,normalScale:new THREE.Vector2(1.5,1.5),specular:o.spec||'#8a8272',shininess:o.shine||34,color:o.color||'#ffffff'});
  const col=(c,shine=20,spec='#444038')=>new THREE.MeshPhongMaterial({color:c,shininess:shine,specular:spec});
  const add=(g,m,cast=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;scene.add(o);return o};
  const tw=tower(e,1),g=tw.g;
  add(g.deck.geometry,snowy(pm(S.plate,{spec:'#303840'}),.8,{col:SN}));add(g.steel.geometry,snowy(pm(S.green),1,{col:SN}));add(g.ladder.geometry,pm(S.candy,{shine:70}));add(g.frame.geometry,snowy(pm(S.red),1,{col:SN}));add(g.hazard.geometry,pm(S.hazard),false);add(g.slab.geometry,snowy(pm(S.concrete,{shine:8,spec:'#2a2824'}),.85,{col:SN}));add(g.rail.geometry,col('#8a8478',50,'#aaa'));
  {const q=new Geo();for(const [x,y,z,o] of tw.links)q.box(x,y,z,o?.03:.1,.17,o?.1:.03);add(q.geometry,col('#c89c38',60,'#ffe'))}
  // sun, sky bounce
  const sun=new THREE.DirectionalLight('#ffe8c8',3.6);sun.position.set(-26,46,30);sun.target.position.set(0,12,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-30,right:30,top:26,bottom:-26,near:5,far:110});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun,sun.target,new THREE.HemisphereLight('#a8b8cc','#50555e',2.1));
  // the city, photographed through smog
  const win=(n,base,lit)=>tex(canvas(128,256,(c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);for(let i=0;i<1400;i++){c.fillStyle=`rgba(${r()<.5?'0,0,0':'255,240,210'},.05)`;c.fillRect(r()*w,r()*h,1+r()*3,2+r()*14)}for(let y=4;y<h;y+=12)for(let x=4;x<w;x+=n){c.fillStyle=lit[r()*lit.length|0];c.fillRect(x,y,n-4,7);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x,y,n-4,2)}}),{srgb:1});
  const wm=[win(12,'#786c5a',['#38383a','#4a4a48','#2c2e32','#c89848','#38383a']),win(16,'#5c5a54',['#5c6c74','#48545c','#7c8c90']),win(8,'#8c7c64',['#2c2824','#3a342c'])].map(t=>snowy(new THREE.MeshLambertMaterial({map:t}),1,{col:SN,f:.12}));
  const cg=[new Geo(),new Geo(),new Geo()];
  cg[1].box(0,-61,0,48,120,14.5,{uv:.045});
  for(let i=0;i<260;i++){const a=r()*6.283,d=42+r()**.7*260,x=Math.cos(a)*d*1.15,z=Math.sin(a)*d;if(Math.abs(x)<42&&Math.abs(z)<26)continue;const w=14+r()*16,dd=14+r()*16,h=50+r()*70+(r()<.16&&d>80?70:0);const q=cg[r()*3|0];q.box(x,-120+h/2,z,w,h,dd,{uv:.045});if(r()<.6)q.box(x+w*.1,-120+h+2,z,w*.5,4,dd*.4,{uv:.045})}
  cg.forEach((q,i)=>{const m=add(q.geometry,wm[i],false);m.receiveShadow=false});
  add(new THREE.PlaneGeometry(1400,1400).rotateX(-Math.PI/2).translate(0,-120,0),new THREE.MeshLambertMaterial({color:'#8c949c'}),false);
  const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:0},sun:{value:sun.position.clone().normalize()}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',fragmentShader:`varying vec3 d;uniform float t;uniform vec3 sun;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*n(p);p=p*2.03+7.;k*=.5;}return a;}
  void main(){vec3 v=normalize(d);vec3 c=mix(vec3(.30,.34,.38),vec3(.20,.24,.29),smoothstep(0.,.5,v.y));vec2 p=v.xz/(abs(v.y)+.12);float q=fb(p*1.1+t*.01);c=mix(c,vec3(.52,.55,.58),smoothstep(.42,.75,q)*smoothstep(.0,.2,v.y)*.8);c=mix(c,vec3(.13,.13,.12),smoothstep(.55,.9,fb(p*.7+3.-t*.008))*smoothstep(.05,.3,v.y)*.7);
  float s=max(0.,dot(v,sun));c+=vec3(1.,.88,.7)*(pow(s,8.)*.35+pow(s,90.)*1.2+pow(s,1500.)*9.);gl_FragColor=vec4(c,1.);}`});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(600,32,20),skyM);sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
  const hero=makeHero('mid',{vest:new THREE.MeshPhongMaterial({map:tex(knit(jumper(),12,14),{srgb:1}),shininess:4,specular:'#222'}),skin:col('#c88a64',26,'#665040'),trouser:col('#38445c',8,'#222'),hat:col('#b8141c',8,'#311'),fur:col('#e8e4da',4,'#222'),scarf:col('#1c6c38',6,'#222'),shirt:col('#a8141c',6,'#222'),boot:col('#5c4028',30),glove:col('#1c6c38',10),dark:col('#28241f',40),metal:col('#a8a8a0',90,'#fff')});scene.add(hero.root);
  const drone=rudolph('mid',{fur:col('#7c4a2a',14,'#4a3828'),light:col('#d8c8a8',10),dark:col('#28180f',50,'#888'),antler:col('#a88a60',20),red:col('#b8141c',30),gold:col('#e0b040',90,'#ffe'),eye:new THREE.MeshBasicMaterial({color:new THREE.Color(7,.5,.3)})});scene.add(drone.root);
  const wrap=(c,g)=>new THREE.MeshPhongMaterial({color:c,emissive:c,emissiveIntensity:g,shininess:90,specular:'#ffffff'}),WR=[['#e01828','#ffc830'],['#189038','#ff3030'],['#2858d8','#f0f0ff']].map(([a,b])=>[wrap(a,.5),wrap(b,.9)]);
  const rings=items.map((it,i)=>{const m=gift(...WR[i%3]);m.position.set(wx(it.x),wy(it.y),wz(itemZ(it,e)));scene.add(m);return m});
  const lit=bulbs(e,tw.zc),basic=(r,g,b)=>new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b)}),starM=basic(4,3,1);
  for(const [x,z,h] of[[-9.5,-5,8],[9.5,-5,7],[0,5.2,5.5]]){const f=fir(h,{leaf:snowy(col('#1c5c30',10),.75,{col:SN,lo:.25,f:5}),trunk:col('#54361c'),star:starM,ball:[col('#d01020',90,'#fff'),col('#e0a828',90,'#fff')]},false);f.root.position.set(x,-1,z);scene.add(f.root);lit.push(...f.lights(x,-1,z,lit.length))}
  const GL=LIGHTS.map(c=>new THREE.Color(c)),twinkle=fairy(scene,lit,.055,8,()=>basic(1,1,1),(m,i,k)=>m.color.copy(GL[i]).multiplyScalar(k<1?.25:4.5));
  const topStar=add(starGeo(1.4),starM,false);topStar.position.set(0,TOP+1.7,0);
  const flakes=snow(scene,{n:4200,span:32,size:.06,color:[1.1,1.14,1.2]}),team=sleigh({fur:col('#5c3820'),red:col('#a01018'),gold:col('#c89838',80,'#fff'),white:col('#e0e0e0')});scene.add(team);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,1,6).rotateX(Math.PI/2).translate(0,0,.5),new THREE.MeshBasicMaterial({color:new THREE.Color(9,.4,.2)}));scene.add(beam);
  const dot=tex(canvas(32,32,c=>{const q=c.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');c.fillStyle=q;c.fillRect(0,0,32,32)}));
  const bits=[],puff=(x,y,z,n,c,v,s,g=6,life=.7)=>{for(let i=0;i<n;i++){const o=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,color:c,transparent:true,depthWrite:false,blending:g>0?THREE.AdditiveBlending:THREE.NormalBlending}));o.position.set(x,y,z);o.scale.setScalar(s);const a=r()*6.28;bits.push({o,g,t:0,l:life*(.6+r()*.6),s,v:[Math.cos(a)*v*r(),v*(r()-.1),Math.sin(a)*v*r()]});scene.add(o)}};
  // pipeline
  const camera=new THREE.PerspectiveCamera(56,16/9,.1,900),rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:2}),bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.62,.75,.78);
  const post=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:rt.texture},px:{value:new THREE.Vector2()},time:{value:0},hurt:{value:0},slow:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D t;uniform vec2 px;uniform float time,hurt,slow;varying vec2 u;
  void main(){vec3 c=texture2D(t,u).rgb;vec3 b=(texture2D(t,u+px*vec2(1,0)).rgb+texture2D(t,u-px*vec2(1,0)).rgb+texture2D(t,u+px*vec2(0,1)).rgb+texture2D(t,u-px*vec2(0,1)).rgb)*.25;
  c+=clamp(c-b,-.12,.12)*.7;c=max(c,0.);c*=1.3;c=c*(1.+c*.12)/(1.+c*.55)*1.12;c=pow(c,vec3(1./2.2));
  float l=dot(c,vec3(.3,.59,.11));vec3 tone=mix(vec3(.12,.15,.20),vec3(.98,1.0,1.02),smoothstep(0.,1.,l));c=mix(c,tone*mix(l,1.,.12),.36);c=mix(vec3(.5),c,1.13);
  vec2 q=u-.5;c*=1.-dot(q,q)*(1.05+slow*1.5);c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.82,.98,1.18),slow*.6);c=mix(vec3(.5),c,1.+slow*.25);c+=(fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.98,78.23)))*43758.5)-.5)*.035;c=mix(c,vec3(l*.8,l*.15,l*.1),hurt);gl_FragColor=vec4(c,1.);}`}));
  let t=0,shake=0,hurt=0,scale=1,sz=[16,9],auto=true,odd=false;const pace=pacer(.5);
  return{
    scene,camera,cam:{dist:4.6,up:1.55,stiff:11,follow:1.5,pitch:.16,breathe:1},
    quality(q){scale=q==='low'?.6:1;auto=q==='auto';pace.reset();sun.shadow.mapSize.set(q==='low'?1024:2048,q==='low'?1024:2048);sun.shadow.map?.dispose();sun.shadow.map=null},
    enter(){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace},
    size(w,h,d=1){sz=[w,h,d];const k=(PHONE?Math.min(d,1.5,720/Math.min(w,h))*(auto?pace.scale:1):Math.min(1,720/h))*scale,W=Math.max(2,w*k|0),H=Math.max(2,h*k|0);renderer.setPixelRatio(1);renderer.setSize(W,H,false);rt.setSize(W,H);bloom.setSize(W,H);post.material.uniforms.px.value.set(1/W,1/H);flakes.U.h.value=H;camera.aspect=w/h;camera.fov=w<h?74:56;camera.updateProjectionMatrix()},
    on(ev,sim){const p=sim.p,X=wx(p.x),Y=wy(p.y),Z=wz(p.z);
      if(ev.t==='get'){puff(wx(ev.x),wy(ev.y),wz(ev.z),22,new THREE.Color(3,1.9,.6),4,.16);puff(wx(ev.x),wy(ev.y),wz(ev.z),1,new THREE.Color(1.5,.9,.4),0,2.2,.01,.35)}
      if(ev.t==='land'){puff(X,Y+.1,Z,ev.hard?12:5,new THREE.Color('#e8f0f8'),1.3,.55,-.2,.8);if(ev.hard)shake=.3}
      if(ev.t==='death'){hurt=1;shake=.5}if(ev.t==='dash')shake=.15},
    frame(sim,dt,ui,cam){
      t+=dt;twinkle(t);flakes.U.t.value=t;orbit(team,t,62,20,.06);topStar.rotation.y=t*.7;hero.update(sim,dt,t);drone.update(sim,dt,t);skyM.uniforms.t.value=t;
      rings.forEach((m,i)=>{m.visible=!sim.got[i];m.rotation.y=t*1.8+i;m.position.y=wy(items[i].y)+Math.sin(t*2+i)*.05});
      const d=sim.dart;beam.visible=!!d&&d.st==='lock';if(beam.visible){beam.position.copy(drone.root.position);beam.rotation.y=Math.atan2(d.ax,d.az);beam.scale.set(1,1,24)}
      for(let i=bits.length;i--;){const b=bits[i];b.t+=dt;if(b.t>b.l){scene.remove(b.o);b.o.material.dispose();bits.splice(i,1);continue}b.v[1]-=b.g*dt;b.o.position.x+=b.v[0]*dt;b.o.position.y+=b.v[1]*dt;b.o.position.z+=b.v[2]*dt;const k=1-b.t/b.l;b.o.material.opacity=k*(b.g<0?.4:1);if(b.g<0)b.o.scale.setScalar(b.s*(1.6-k))}
      shake=Math.max(0,shake-dt);hurt=sim.mode==='dead'?Math.min(.8,hurt):Math.max(0,hurt-dt*2.4);
      camera.position.set(cam.x+Math.sin(t*61)*shake*.25,cam.y+Math.sin(t*53)*shake*.25+Math.sin(t*1.3)*.015,cam.z);camera.lookAt(cam.tx,cam.ty,cam.tz);
      if(PHONE){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=odd=!odd} // shadows at half rate
      renderer.setClearColor(HAZE,1);renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);
      bloom.render(renderer,null,rt,dt,false);post.material.uniforms.time.value=t%10;post.material.uniforms.hurt.value=hurt*.7;post.material.uniforms.slow.value=ui.slow||0;camera.fov=(sz[0]<sz[1]?74:56)-(ui.slow||0)*7;camera.updateProjectionMatrix();renderer.setRenderTarget(null);post.render(renderer);
      if(PHONE&&auto&&dt>0&&pace.tick())this.size(...sz);
    }};
}
