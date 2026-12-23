/* 2026: physically based light, a city of 2,000 buildings, wet steel that reflects the frame on screen,
   ambient occlusion, light that hangs in the air, and a clock you can wind back. */
import * as THREE from 'three';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {ERAS,items,itemZ,wx,wy,wz,M,plats} from './level.js';
import {PHONE} from './device.js';
import {tower,Geo,canvas,rng,tex,COLS,TOP} from './build.js';
import {surfaces} from './surfaces.js';
import {bulbs as strings,fairy,snow,snowy,fir,gift,starGeo,rudolph,sleigh,orbit,LIGHTS} from './xmas.js';
import {makeHero5} from './hero5.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const SUN=V(-.42,.035,-1).normalize(),STREET=-190,dayU={value:0};
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;k*=.5;}return a;}
/* standing water: one function, so the material and the reflections agree on where it lies */
float puddle(vec2 p){return smoothstep(.44,.56,vn(p*.55)*.62+vn(p*1.7+9.)*.38);}`;
const SKY=NOISE+`
uniform vec3 sun;uniform float day;
vec3 skyBase(vec3 v){
  float y=max(v.y,0.),a=max(0.,dot(normalize(v.xz+1e-5),normalize(sun.xz)))*.5+.5;a*=a;
  vec3 c=mix(vec3(.030,.055,.135),vec3(.010,.020,.062),smoothstep(.1,.9,y));
  c=mix(c,vec3(.085,.12,.26),exp(-y*4.2)*.75);
  c=mix(c,mix(vec3(.085,.125,.25),vec3(.72,.24,.10),a),exp(-y*10.5)*(.35+.65*a));
  c+=vec3(.95,.34,.09)*exp(-y*26.)*pow(a,5.)*.95;
  vec3 dc=mix(vec3(.50,.70,1.02),vec3(.07,.21,.62),pow(smoothstep(0.,1.,y),.5));dc+=vec3(1.,.82,.6)*pow(a,6.)*exp(-y*5.)*.35;
  return mix(c,dc,day);
}`;
export async function build({renderer}){
  const e=ERAS[4],scene=new THREE.Scene(),far=new THREE.Group(),r=rng(77),t0={value:0},sunU={value:SUN};scene.add(far);
  /* ---------- sky ---------- */
  const dome=new THREE.Mesh(new THREE.SphereGeometry(3000,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:sunU,day:dayU,t:t0},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',fragmentShader:`varying vec3 d;uniform float t;${SKY}
  void main(){vec3 v=normalize(d);vec3 c=skyBase(v);float s=max(0.,dot(v,sun));
    if(v.y>0.){vec2 g=v.xz/(v.y+.3)*90.;vec2 q=floor(g);float k=h21(q);float st=step(.985,k)*smoothstep(.5,.0,length(fract(g)-.5))*(.5+.5*sin(t*2.+k*900.));c+=st*vec3(.7,.8,1.)*smoothstep(.15,.6,v.y)*.8*(1.-day);
      vec2 p=v.xz/(v.y+.09);float a=fbm(p*vec2(.55,1.5)+vec2(t*.004,0.)),b=fbm(p*vec2(1.4,3.6)+a*2.);float m=smoothstep(.50,.80,a*.7+b*.35)*smoothstep(.0,.10,v.y);
      vec3 lit=mix(vec3(.10,.10,.19),vec3(1.5,.45,.24),pow(max(0.,dot(normalize(v.xz),normalize(sun.xz)))*.5+.5,3.)*exp(-v.y*2.6));lit=mix(lit,vec3(1.05,1.05,1.1),day);c=mix(c,lit,m*.75);}
    c+=vec3(1.,.42,.14)*(pow(s,24.)*.10+pow(s,260.)*.7)*(1.-.6*day)+mix(vec3(1.,.66,.36),vec3(1.,.95,.85),day)*smoothstep(.99962,.99978,s)*34.;
    gl_FragColor=vec4(c,1.);}`}));dome.frustumCulled=false;dome.renderOrder=-2;far.add(dome);
  /* ---------- city ---------- */
  const cityU={sun:sunU,day:dayU,t:t0},B=46,N=46,box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),inst=[];
  for(let i=-N/2;i<N/2;i++)for(let j=-N/2;j<N/2;j++){
    const x=(i+.5)*B,z=(j+.5)*B,d=Math.hypot(x,z);if(Math.abs(x)<B*.9&&Math.abs(z)<B*.6||d>N/2*B)continue;
    const core=Math.exp(-(((x+150)/420)**2)-((z+190)/360)**2),tall=r()<.10+core*.16;
    let h=26+r()*46+core*60*r()+(tall?70+r()*(d>130?150:45):0);const w=B*(.5+r()*.24),q=B*(.5+r()*.24);if(d<110)h=Math.min(h,165);{const a=Math.atan2(x,-z)-Math.atan2(SUN.x,-SUN.z);if(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.17+18/d)h=Math.min(h,70+r()*70)} // keep the sunrise clear
    inst.push([x,STREET,z,w,h,q,r()]);if(r()<.55){const k=.45+r()*.3;inst.push([x+(r()-.5)*w*.2,STREET+h,z+(r()-.5)*q*.2,w*k,4+r()*(tall?34:9),q*k,r()])}
  }
  const cityM=new THREE.ShaderMaterial({uniforms:cityU,vertexShader:`attribute float seed;varying vec3 w,n,c;varying float s,top;void main(){s=seed;vec3 k=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));c=position*k;top=k.y;vec4 q=instanceMatrix*vec4(position,1.);w=(modelMatrix*q).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`varying vec3 w,n,c;varying float s,top;uniform float t;${SKY}
  void main(){
    vec3 V=normalize(w-cameraPosition);float dist=length(w-cameraPosition);vec3 base=mix(vec3(.010,.014,.024),vec3(.032,.030,.036),fract(s*7.));
    vec3 col=base*(vec3(.35,.45,.8)*(.5+.5*n.y)+vec3(2.6,.85,.3)*max(0.,dot(n,normalize(vec3(sun.x,.0,sun.z)))));
    {vec3 dal=mix(vec3(.30,.31,.34),vec3(.50,.45,.40),fract(s*7.));col=mix(col,dal*(vec3(.45,.6,.9)*(.6+.4*n.y)+vec3(2.6,2.2,1.65)*max(0.,dot(n,sun))),day);}
    if(n.y>.5)col=mix(vec3(.075,.10,.18)+vec3(.5,.18,.07)*.12,vec3(.62,.68,.78)*(.55+.9*max(0.,sun.y)),day)*(.85+.3*vn(w.xz*.12)); // snow on every roof
    if(n.y<.5){
      float glass=step(.55,fract(s*13.));vec2 f=vec2(abs(n.x)>.5?c.z:c.x,c.y);vec2 cell=mix(vec2(1.5,3.1),vec2(1.15,3.5),glass);vec2 g=f/cell,id=floor(g),q=fract(g);
      vec2 fw=fwidth(g);float aa=clamp(max(fw.x,fw.y)*1.1,0.,1.);
      vec2 e=smoothstep(vec2(.12,.2)-fw,vec2(.12,.2)+fw,q)*smoothstep(vec2(.12,.16)-fw,vec2(.12,.16)+fw,1.-q);float pane=mix(e.x*e.y,.5,aa);
      float k=h21(id+floor(s*991.)+n.xz*17.),fl=h21(vec2(id.y,floor(s*771.)));float occ=mix(.05,.24,fract(s*29.))+step(.9,fl)*.45;float on=mix(step(1.-occ,k),occ*.8,aa);
      float wk=fract(k*57.+s*3.);vec3 warm=mix(vec3(1.,.55,.22),mix(vec3(1.,.12,.07),vec3(.14,.95,.3),step(.87,wk)),step(.74,wk));
      col*=mix(1.,mix(1.,.5,pane),day);col+=(1.-.93*day)*warm*on*pane*(.12+.85*pow(fract(k*91.),2.2))*(1.-.3*step(.98,fract(k*31.+t*.02)));
      vec3 R=reflect(V,n);float fr=.06+.94*pow(1.-abs(dot(V,n)),5.);col+=skyBase(normalize(vec3(R.x,abs(R.y)+.02,R.z)))*fr*mix(.35,1.1,glass)*(.4+.6*pane);
      float crown=smoothstep(top-2.2,top-1.6,c.y)*step(120.,top);col+=mix(vec3(.15,1.1,.3),vec3(1.5,.16,.1),step(.5,fract(s*37.)))*crown*.8*step(.62,fract(s*53.))*(1.-day);
      col+=vec3(1.,.5,.2)*exp(-(w.y-(${STREET}.))*.055)*.16*(1.-day);
    }
    float hz=1.-exp(-dist*.00072),low=exp(-max(0.,w.y+150.)*.017);vec3 air=skyBase(normalize(vec3(V.x,.045,V.z)))*.62;col=mix(col,air,clamp(hz+low*.34*smoothstep(120.,600.,dist),0.,.96));gl_FragColor=vec4(col,1.);}`});
  const city=new THREE.InstancedMesh(box,cityM,inst.length),mm=new THREE.Matrix4();box.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(inst.map(q=>q[6])),1));
  inst.forEach((q,i)=>city.setMatrixAt(i,mm.makeScale(q[3],q[4],q[5]).setPosition(q[0],q[1],q[2])));city.frustumCulled=false;far.add(city);
  const street=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000).rotateX(-Math.PI/2).translate(0,STREET,0),new THREE.ShaderMaterial({uniforms:cityU,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`varying vec3 w;uniform float t;${SKY}
  vec3 lane(vec2 p,float dir,float id){float sp=(9.+h21(vec2(id,3.))*8.)*dir;float u=(p.x-sp*t)/7.;float k=h21(vec2(floor(u),id));float a=smoothstep(.32,.0,abs(fract(u)-.5))*smoothstep(1.3,.2,abs(p.y));return (dir>0.?vec3(1.,.86,.62):vec3(1.,.07,.03))*a*step(.42,k);}
  void main(){vec3 V=normalize(w-cameraPosition);float d=length(w-cameraPosition);vec2 g=mod(w.xz+${B}.*.5,${B}.)-${B}.*.5,id=floor((w.xz+${B}.*.5)/${B}.);vec3 c=mix(vec3(.030,.036,.06),vec3(.42,.46,.52)*(.5+1.2*sun.y),day)*(.8+.4*vn(w.xz*.3));
    float rx=smoothstep(7.,5.,abs(g.y)),rz=smoothstep(7.,5.,abs(g.x));c+=vec3(.9,.42,.14)*(rx+rz)*.10*(1.-day);
    c+=(lane(vec2(w.x,g.y-2.2),1.,id.y)+lane(vec2(w.x,g.y+2.2),-1.,id.y+50.)+lane(vec2(w.z,g.x+2.2),1.,id.x+90.)+lane(vec2(w.z,g.x-2.2),-1.,id.x+140.))*1.9*(1.-.75*day);
    vec2 L=mod(w.xz,11.5)-5.75;c+=vec3(1.,.55,.2)*exp(-dot(L,L)*.5)*(step(abs(abs(g.x)-7.5),1.5)+step(abs(abs(g.y)-7.5),1.5))*1.1*(1.-day);
    vec3 air=skyBase(normalize(vec3(V.x,.045,V.z)))*.62;c=mix(c,air,clamp(1.-exp(-d*.00105)+.42*smoothstep(150.,600.,d),0.,.97));gl_FragColor=vec4(c,1.);}`}));far.add(street);
  // low cloud drifting between the towers
  const mist=[];for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(4200,4200,1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{sun:sunU,day:dayU,t:t0,k:{value:i}},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`varying vec3 w;uniform float t,k;${SKY}
    void main(){float d=length(w-cameraPosition);vec2 p=w.xz*.0052+vec2(t*.006,k*5.3+t*.002);float a=smoothstep(.47+k*.02,.86,fbm(p+fbm(p*1.7)*.6))*.62;a*=smoothstep(35.,150.,d)*smoothstep(2000.,900.,d);vec3 V=normalize(w-cameraPosition);
    vec3 c=mix(vec3(.10,.10,.18),skyBase(normalize(vec3(V.x,.03,V.z)))*.8,.55)+vec3(.35,.16,.07)*.35;c=mix(c,vec3(.85,.9,1.),day);gl_FragColor=vec4(c,a);}`}));m.position.y=-74-i*19;m.renderOrder=2;m.frustumCulled=false;mist.push(m);far.add(m)}
  /* ---------- everything shiny is lit by the sky and the city around it ---------- */
  const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
  pm.dispose();let envRT=null,envDay=-1;
  function bake(){const g=new THREE.PMREMGenerator(renderer),old=envRT;es.add(far);envRT=g.fromScene(es,0,.5,5000,{size:256,position:V(0,14,0)});scene.environment=envRT.texture;scene.add(far);g.dispose();old?.dispose();envDay=day}
  let day=0,fresh=true;bake();scene.environmentIntensity=1.05;
  /* ---------- steel ---------- */
  const S=surfaces(512),std=(s,o={})=>new THREE.MeshStandardMaterial({map:s.map,normalMap:s.normalMap||null,roughnessMap:s.roughnessMap,metalnessMap:o.metal?s.roughnessMap:null,metalness:o.metal??.15,roughness:o.rough??1,color:o.color||'#fff',normalScale:new THREE.Vector2(o.n??1,o.n??1),envMapIntensity:o.env??1});
  const wet=(m,k)=>{m.onBeforeCompile=q=>{q.uniforms.uT=t0;
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying float vUp;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vUp=normalize(mat3(modelMatrix)*objectNormal).y;');
    q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWP;varying float vUp;uniform float uT;${NOISE}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float wetK=puddle(vWP.xz)*smoothstep(.9,.98,vUp);
        if(wetK>0.){vec2 rp=vec2(0.);for(int i=0;i<2;i++){vec2 g=vWP.xz*(1.1+float(i)*.5)+float(i)*3.3,id=floor(g);float ph=h21(id),tt=fract(uT*.45+ph);vec2 c=fract(g)-.5-(vec2(h21(id+7.),h21(id+3.))-.5)*.5;float d=length(c);rp+=normalize(c+1e-4)*sin((d-tt*.5)*60.)*smoothstep(.09,.0,abs(d-tt*.5))*(1.-tt)*step(.55,ph);}
        normal=normalize(mix(normal,normalize(vNormal+(viewMatrix*vec4(rp.x,0.,rp.y,0.)).xyz*.09),wetK));}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n{float w=puddle(vWP.xz)*smoothstep(.9,.98,vUp);roughnessFactor=mix(roughnessFactor*${k},.035,w);diffuseColor.rgb*=mix(.82,.42,w);}`)};return m};
  const add=(g,m,cast=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;scene.add(o);return o};
  const tw=tower(e,2),g=tw.g;
  const steelM=snowy(std(S.green,{rough:.7,env:1.25}));const IP='smoothstep(.55,.8,puddle(snW.xz))'; // where the ice shows through
  add(g.deck.geometry,snowy(wet(std(S.plate,{metal:.8,rough:.8,n:1.1}),.8),.95,{bare:IP}));add(g.steel.geometry,steelM);add(g.ladder.geometry,new THREE.MeshPhysicalMaterial({map:S.candy.map,roughness:.28,clearcoat:1,clearcoatRoughness:.08}));add(g.frame.geometry,snowy(std(S.red,{rough:.8})));add(g.hazard.geometry,wet(std(S.hazard),.75),false);const slabM=snowy(wet(std(S.concrete),.85),.95,{bare:IP});add(g.slab.geometry,slabM);
  add(new THREE.BoxGeometry(47.4,.12,31),snowy(std(S.concrete),1.1)).position.y=-1.06; // the terrace the firs stand on
  const cable=new THREE.MeshStandardMaterial({color:'#d8b45a',metalness:1,roughness:.3}),dark=new THREE.MeshStandardMaterial({color:'#15161a',metalness:.5,roughness:.5});add(g.rail.geometry,cable);
  {const m=new THREE.InstancedMesh(new THREE.CylinderGeometry(.026,.03,.022,6).rotateX(Math.PI/2),steelM,tw.bolts.length);tw.bolts.forEach((b,i)=>m.setMatrixAt(i,mm.makeTranslation(b[0],b[1],b[2])));scene.add(m);
   const c=new THREE.InstancedMesh(new THREE.TorusGeometry(.062,.017,8,14).scale(1,1.6,1),cable,tw.links.length),q=new THREE.Object3D();tw.links.forEach((b,i)=>{q.position.set(b[0],b[1],b[2]);q.rotation.y=b[3]*Math.PI/2+.4;q.updateMatrix();c.setMatrixAt(i,q.matrix)});c.castShadow=true;scene.add(c)}
  // the finished floors below
  {const q=new THREE.InstancedMesh(box,cityM,1),b2=box.clone();b2.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array([.6123]),1));q.geometry=b2;q.setMatrixAt(0,mm.makeScale(47,-STREET-1.1,30.6).setPosition(0,STREET,0));q.frustumCulled=false;scene.add(q)}
  /* tower crane, turning slowly */
  const crane=new THREE.Group(),jib=new THREE.Group();{
    const m=new Geo(),j=new Geo(),L=(G,a,b,t)=>G.bar(a,b,t);
    for(let y=-60;y<46;y+=3){for(const [x,z] of[[-1,-1],[1,-1],[1,1],[-1,1]])m.box(x,y+1.5,z,.18,3,.18);const f=y/3%2?1:-1;for(const s of[-1,1]){L(m,V(-f,y,s),V(f,y+3,s),.09);L(m,V(s,y,-f),V(s,y+3,f),.09)}}
    for(let x=-15;x<48;x+=2.5){for(const z of[-.8,.8]){j.box(x+1.25,0,z,2.5,.16,.16);L(j,V(x,0,z),V(x+1.25,1.7,0),.08);L(j,V(x+1.25,1.7,0),V(x+2.5,0,z),.08)}j.box(x+1.25,1.7,0,2.5,.15,.15);L(j,V(x,0,-.8),V(x+2.5,0,.8),.07)}
    j.box(-12.5,-1.5,0,4,3,2.4);j.box(1.4,-1.4,1.4,1.8,2,1.6);j.box(0,4,0,.3,8,.3);L(j,V(0,8,0),V(40,1.7,0),.06);L(j,V(0,8,0),V(-13,1.7,0),.06);
    const y=std(S.yellow,{rough:.8});crane.add(new THREE.Mesh(m.geometry,y));jib.add(new THREE.Mesh(j.geometry,y));jib.position.y=47;
    const rope=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,24,5).translate(30,-12,0),dark);jib.add(rope);const load=gift(new THREE.MeshPhysicalMaterial({color:'#b80f1c',roughness:.35,clearcoat:1}),new THREE.MeshPhysicalMaterial({color:'#ffc848',metalness:1,roughness:.25}));load.scale.setScalar(11);load.position.set(30,-26.4,0);jib.add(load); // tonight the crane is delivering
    crane.add(jib);crane.position.set(44,0,-34);scene.add(crane);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(14,.7,.4)}));ball.position.set(47.6,.6,0);jib.add(ball);const b2=ball.clone();b2.position.set(0,8.3,0);jib.add(b2);crane.userData.blink=[ball,b2];
  }
  /* ---------- lights: one low sun, floodlights on the columns, and a pool that follows the action ---------- */
  const sun=new THREE.DirectionalLight('#ff9a52',2.5);sun.position.copy(SUN).multiplyScalar(60).setY(16);sun.target.position.set(0,13,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-27,right:27,top:20,bottom:-20,near:5,far:110});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
  const lamps=[],lampG=new Geo(),bulbs=[];
  [[62,60,1,-1],[112,132,1,1],[208,60,1,-1],[258,132,1,-1],[62,132,-1,1],[112,60,-1,1],[208,132,-1,-1],[258,60,-1,1],[8,150,1,1],[312,150,-1,-1],[112,186,-1,1],[208,186,1,-1]].forEach(([cx,y,s,d],i)=>{
    const p=V(wx(cx)+d*.3,wy(y)+2.6,s*(tw.zc-.34)),c=i%3===2?new THREE.Color('#bcd4ff'):new THREE.Color('#ffc27a');lamps.push({p,c,i:1,d:V(d*.55,-1,-s*.75).normalize()});
    lampG.box(p.x-d*.12,p.y+.05,p.z+s*.12,.44,.32,.2,{ry:d*s*-.5,rx:.4*s});const b=new THREE.Mesh(new THREE.PlaneGeometry(.38,.25),new THREE.MeshBasicMaterial({color:c.clone().multiplyScalar(10),side:THREE.DoubleSide}));b.position.copy(p);b.lookAt(p.clone().add(lamps[i].d));bulbs.push(b);scene.add(b)});
  add(lampG.geometry,dark,false);
  const pool=[];for(let i=0;i<4;i++){const l=new THREE.SpotLight('#fff',0,22,1.05,.7,1.7);scene.add(l,l.target);pool.push({l,k:-1,a:0})}
  const pinks=[0,1].map(()=>{const l=new THREE.PointLight('#ffb648',0,7,1.8);scene.add(l);return{l,k:-1,a:0}});
  const headL=new THREE.SpotLight('#dfeaff',26,20,.42,.75,1.6);headL.castShadow=true;headL.shadow.mapSize.set(512,512);headL.shadow.camera.near=.35;headL.shadow.bias=-.002;scene.add(headL,headL.target);
  const fillL=new THREE.PointLight('#8fb4ff',2.4,6,1.6);scene.add(fillL);
  const eyeL=new THREE.PointLight('#ff2a18',0,12,1.6),weldL=new THREE.PointLight('#ffd890',0,30,1.5);scene.add(eyeL,weldL);
  /* ---------- people and things ---------- */
  const P=(c,rough,metal=0,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:rough,metalness:metal,...o});
  const cloth=(c,sheen)=>P(c,.86,0,{sheen:1,sheenColor:new THREE.Color(sheen),sheenRoughness:.5});
  const headlamp=new THREE.MeshBasicMaterial({color:new THREE.Color(5,5.5,6.5)});
  const hero=makeHero5(headlamp);scene.add(hero.root,hero.world);
  const drone=rudolph('high',{fur:cloth('#7a4526','#e0a070'),light:cloth('#e2cfae','#fff0d8'),dark:P('#1c120c',.25,0,{clearcoat:1}),antler:P('#b99a6c',.6),red:P('#b80f1c',.5,0,{sheen:1}),gold:P('#ffc848',.2,1),eye:new THREE.MeshBasicMaterial({color:new THREE.Color(18,.7,.3)})});scene.add(drone.root);
  const WR=[['#d01020','#ffc848'],['#0f8038','#e8202c'],['#1c4cc8','#f4f4fa']].map(([a,b],i)=>[P(a,.3,.25,{clearcoat:1,clearcoatRoughness:.1,emissive:a,emissiveIntensity:.45}),P(b,.22,i===0?.8:.1,{clearcoat:.6,emissive:b,emissiveIntensity:.5})]);
  const rings=items.map((it,i)=>{const o=new THREE.Group(),m=gift(...WR[i%3]);o.add(m);const h=new THREE.Mesh(new THREE.TorusGeometry(.5,.008,6,48),new THREE.MeshBasicMaterial({color:new THREE.Color(3,1.8,.5)}));o.add(h);o.userData={m,h};o.position.set(wx(it.x),wy(it.y),wz(itemZ(it,e)));scene.add(o);return o});
  /* fairy lights, firs on the terrace, the star, the snow and the sleigh */
  const lit=strings(e,tw.zc,.7),starM=new THREE.MeshBasicMaterial({color:new THREE.Color(9,6,1.8)}),leaf=snowy(P('#174a28',.8,0,{sheen:.5,sheenColor:new THREE.Color('#60a070')}),.8,{lo:.2,f:5});
  for(const [x,z,h] of[[-11,-11,14],[9,-11.5,12],[-2,-12,8.5],[12,11,13],[-10,11.5,11]]){const f=fir(h,{leaf,trunk:P('#4a3020',.9),star:starM,ball:[P('#c80f1c',.12,.6,{clearcoat:1}),P('#ffc040',.15,1)]},0);f.root.position.set(x,-1,z);scene.add(f.root);lit.push(...f.lights(x,-1,z,lit.length))}
  const GL=LIGHTS.map(c=>new THREE.Color(c)),twinkle=fairy(scene,lit,.045,7,()=>new THREE.MeshBasicMaterial(),(m,i,k)=>m.color.copy(GL[i]).multiplyScalar(k<1?.2:9-5*dayU.value));
  const topStar=new THREE.Mesh(starGeo(1.6),starM);topStar.position.set(0,TOP+1.9,0);scene.add(topStar);
  const flakes=snow(scene,{n:5200,span:32,size:.042,color:[.5,.56,.7]}),team=sleigh({fur:P('#5a3620',.8),red:P('#a80f1a',.4,0,{clearcoat:1}),gold:P('#ffc848',.25,1),white:P('#f0f0f0',.9)});scene.add(team);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,1,6).rotateX(Math.PI/2).translate(0,0,.5),new THREE.MeshBasicMaterial({color:new THREE.Color(7,.25,.12)}));scene.add(beam);
  /* where you will land: a soft ring, only in the air */
  const mark=new THREE.Mesh(new THREE.RingGeometry(.34,.4,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.8,2),transparent:true,depthWrite:false}));scene.add(mark);
  /* sparks, embers and drips share one point cloud */
  const PN=520,pp=new Float32Array(PN*3),pc=new Float32Array(PN*3),pv=[],pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));for(let i=0;i<PN;i++){pp[i*3+1]=-999;pv.push({l:0,v:[0,0,0],c:[0,0,0],g:0,f:0})}
  const cloud=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{h:{value:700}},vertexShader:'attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(h*.034/-v.z,1.,26.);}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,0.,d),1.);}'}));cloud.frustumCulled=false;scene.add(cloud);
  let pi=0;const emit=(x,y,z,v,c,l,gr=9)=>{const q=pv[pi];q.l=q.L=l;q.v=v;q.c=c;q.g=gr;pp[pi*3]=x;pp[pi*3+1]=y;pp[pi*3+2]=z;pi=(pi+1)%PN};
  const burst=(x,y,z,n,c,s,l,gr)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,b=Math.random()*2-1,q=Math.sqrt(1-b*b),k=s*(.4+Math.random()*.6);emit(x,y,z,[Math.cos(a)*q*k,b*k+s*.3,Math.sin(a)*q*k],c,l*(.5+Math.random()*.7),gr)}};
  // drips off the walkway edges
  const drops=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:new THREE.Color(.55,.62,.8),transparent:true,opacity:.5})),DN=90,dp=new Float32Array(DN*6),dq=[];
  const drip=q=>{const p=plats[Math.random()*(plats.length-1)|0],x=p.x0+Math.random()*(p.x1-p.x0),s=Math.random()<.5?-1:1;let y=0;for(let i=1;i<p.pts.length;i++)if(x>=p.pts[i-1][0]&&x<=p.pts[i][0])y=p.pts[i-1][1]+(p.pts[i][1]-p.pts[i-1][1])*(x-p.pts[i-1][0])/Math.max(1,p.pts[i][0]-p.pts[i-1][0]);q.x=wx(x);q.y=wy(y)-.6;q.z=s*(Math.random()<.5?e.half:e.gap)*M;q.v=0;q.w=Math.random()*3};
  for(let i=0;i<DN;i++){const q={};drip(q);dq.push(q)}drops.geometry.setAttribute('position',new THREE.BufferAttribute(dp,3));drops.frustumCulled=false;scene.add(drops);
  const weldAt=V(0,TOP+1.9,0); // the star lights the top deck
  /* ---------- the picture ---------- */
  const camera=new THREE.PerspectiveCamera(58,16/9,.12,6000);
  const depth=new THREE.DepthTexture(4,4,THREE.UnsignedIntType),rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:PHONE?2:4,depthTexture:depth}),rt2=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});
  const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.34,.7,1.0),QV='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const LN=lamps.length,res=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:QV,defines:{LN,HQ:1},uniforms:{tC:{value:rt.texture},tD:{value:depth},P:{value:camera.projectionMatrix},iP:{value:camera.projectionMatrixInverse},iV:{value:camera.matrixWorld},Vm:{value:camera.matrixWorldInverse},cp:{value:camera.position},t:t0,sun:sunU,day:dayU,sp:{value:V(0,0,0)},px:{value:new THREE.Vector2()},
    L:{value:lamps.map(l=>l.p)},Lc:{value:lamps.map(l=>l.c)},R:{value:rings.map(o=>new THREE.Vector4(o.position.x,o.position.y,o.position.z,1))},E:{value:new THREE.Vector4(0,-99,0,0)},W:{value:new THREE.Vector4(weldAt.x,weldAt.y,weldAt.z,0)}},fragmentShader:`
  uniform sampler2D tC,tD;uniform mat4 P,iP,iV,Vm;uniform vec3 cp,sp;uniform vec2 px;uniform float t;uniform vec3 L[LN],Lc[LN];uniform vec4 R[12],E,W;varying vec2 u;${SKY}
  vec3 vp(vec2 q){vec4 c=iP*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return c.xyz/c.w;}
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  float glow(vec3 d,float T,vec3 l){vec3 q=l-cp;float b=dot(q,d),h=sqrt(max(dot(q,q)-b*b,.012));return (atan((T-b)/h)+atan(b/h))/h;}
  void main(){
    float z=texture2D(tD,u).r;vec3 c=texture2D(tC,u).rgb,v=vp(u);vec3 w=(iV*vec4(v,1.)).xyz,d=normalize(w-cp);float T=length(w-cp);bool sky=z>.99999;float n0=ign(gl_FragCoord.xy);
  #if HQ
    if(!sky&&T<90.){
      vec3 a=vp(u+vec2(px.x,0.))-v,b=v-vp(u-vec2(px.x,0.)),e=vp(u+vec2(0.,px.y))-v,f=v-vp(u-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(f.z)?e:f));
      float rad=.7,s=0.,rr=rad*P[1][1]/-v.z*.5;rr=min(rr,.16);
      for(int i=0;i<9;i++){float k=(float(i)+.5+n0*.6)/9.,q=n0*6.283+float(i)*2.39996;vec2 o=vec2(cos(q)*px.x/px.y,sin(q))*k*rr;vec3 g=vp(u+o)-v;float l=length(g);s+=max(0.,dot(n,g/max(l,1e-3))-.12)*smoothstep(rad*1.4,rad*.2,l);}
      float ao=clamp(1.-s/9.*2.1,0.,1.);c*=mix(1.,ao,.85*smoothstep(90.,40.,T));
      vec3 wn=mat3(iV)*n;
      if(wn.y>.93&&T<55.){ // wet floor: march the reflection through this very frame
        float m=puddle(w.xz);float fr=.05+.95*pow(1.-max(0.,dot(-normalize(v),n)),5.);m*=smoothstep(55.,30.,T);
        if(m*fr>.012){vec3 rd=reflect(normalize(v),normalize((Vm*vec4(0.,1.,0.,0.)).xyz));float st=.09+T*.012;vec3 p=v+rd*st*(.6+n0*.6);float hit=0.;vec2 q=u;
          for(int i=0;i<34;i++){vec4 h=P*vec4(p,1.);q=h.xy/h.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float dz=vp(q).z-p.z;if(dz>0.&&dz<st*2.2+.15){vec3 lo=p-rd*st,hi=p;for(int j=0;j<5;j++){vec3 md=(lo+hi)*.5;h=P*vec4(md,1.);vec2 k=h.xy/h.w*.5+.5;if(vp(k).z>md.z)hi=md;else lo=md;}h=P*vec4(hi,1.);q=h.xy/h.w*.5+.5;hit=1.;break;}st*=1.09;p+=rd*st;}
          if(hit>0.){vec2 ed=smoothstep(vec2(0.),vec2(.08),q)*smoothstep(vec2(0.),vec2(.08),1.-q);c=mix(c,min(texture2D(tC,q).rgb,vec3(9.)),m*min(1.,fr*1.7+.14)*ed.x*ed.y);}}
      }
    }
  #endif
    if(!sky){float k=1.-exp(-max(0.,T-20.)*.004);if(T<120.)c=mix(c,skyBase(normalize(vec3(d.x,.08,d.z)))*.5,k*.4*(1.-.5*day));}
    float TT=min(T,400.);vec3 g=vec3(0.);
    for(int i=0;i<LN;i++)g+=Lc[i]*glow(d,TT,L[i])*.0055*(1.-.9*day);
    for(int i=0;i<12;i++)if(R[i].w>0.)g+=vec3(1.,.62,.18)*glow(d,TT,R[i].xyz)*.0065*R[i].w;
    if(E.w>0.)g+=vec3(1.,.08,.04)*glow(d,TT,E.xyz)*.014*E.w;if(W.w>0.)g+=vec3(1.,.72,.3)*glow(d,TT,W.xyz)*.022*(1.-.8*day)*W.w;
    c+=g*(.75+.5*vn(w.xz*.4+t*.2));
    if(sp.z>0.){vec2 s=(sp.xy-u)/22.;vec2 q=u+s*n0;float a=0.,k=1.;for(int i=0;i<22;i++){a+=step(.99999,texture2D(tD,q).r)*k;k*=.95;q+=s;}vec2 o=(sp.xy-u)*vec2(px.y/px.x,1.);c+=mix(vec3(1.,.40,.13),vec3(1.,.9,.7),day)*a/14.*(1.-.8*day)*exp(-dot(o,o)*4.5)*.13*sp.z;}
    gl_FragColor=vec4(max(c,0.),1.);}`});
  const fin=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:QV,uniforms:{t:{value:rt2.texture},px:{value:new THREE.Vector2()},time:t0,rw:{value:0},hurt:{value:0},ex:{value:1.45}},fragmentShader:`uniform sampler2D t;uniform vec2 px;uniform float time,rw,hurt,ex;varying vec2 u;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 agx(vec3 c){c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;c=clamp((log2(max(c,1e-7))+12.47393)/16.5,0.,1.);vec3 a=c*c,b=a*a;c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
    float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.3));c=l+1.38*(c-l);c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;return pow(max(c,0.),vec3(2.2));}
  void main(){vec2 q=u-.5;float r2=dot(q,q);vec2 v=u;if(rw>0.){float y=floor(u.y*90.);v.x+=(h(vec2(y,floor(time*30.)))-.5)*.018*rw*step(.6,h(vec2(y*.2,floor(time*17.))));v.y+=sin(u.y*8.+time*9.)*.0015*rw;}
    vec2 ca=q*r2*(.006+.05*rw+.03*hurt);vec3 c=vec3(texture2D(t,v+ca).r,texture2D(t,v).g,texture2D(t,v-ca).b);
    // edge-aware smoothing for what multisampling cannot see
    vec3 a=texture2D(t,v+px*vec2(.5,.5)).rgb,b=texture2D(t,v-px*vec2(.5,.5)).rgb,d=texture2D(t,v+px*vec2(.5,-.5)).rgb,e=texture2D(t,v+px*vec2(-.5,.5)).rgb;if(rw+hurt<=0.){float lo=dot(min(min(a,b),min(d,e)),vec3(.33)),hi=dot(max(max(a,b),max(d,e)),vec3(.33));c=mix(c,(a+b+d+e)*.25,smoothstep(.08,.5,(hi-lo)/(hi+.05))*.6);}
    c=agx(c*ex);c=pow(c,vec3(1./2.2));c*=1.-r2*.62;
    if(rw>0.){float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l)*vec3(1.05,.88,1.08),.6*rw);c+=(sin(u.y*900.)*.025+.02)*rw;}
    c=mix(c,c*vec3(1.1,.45,.4),hurt*.7);c+=(h(gl_FragCoord.xy+fract(time)*91.)-.5)*.018;gl_FragColor=vec4(c,1.);}`});
  const q1=new FullScreenQuad(res),q2=new FullScreenQuad(fin);
  const dawnC=new THREE.Color('#ff9a52'),noonC=new THREE.Color('#ffe6bf');
  /* Christmas morning comes a little nearer with every present */
  function daylight(sim,dt){
    const tgt=(12-sim.left)/12;day=fresh?tgt:day+(tgt-day)*Math.min(1,dt*1.2);fresh=false;if(Math.abs(tgt-day)<.004)day=tgt;
    const e=day*day*(3-2*day);if(dayU.value!==e||envDay<0){dayU.value=e;SUN.set(-.42,.035+.6*e,-1).normalize();sun.position.set(SUN.x*60,16+e*40,SUN.z*60);sun.color.lerpColors(dawnC,noonC,e);sun.intensity=2.5+4.2*e;fin.uniforms.ex.value=1.45-.75*e;bloom.strength=.34-.14*e}
    if(day===tgt&&envDay!==day)bake();
  }
  let t=0,shake=0,hurt=0,rw=0,q='auto',sz=[4,4,1],scale=1,slow=0,seen=0,flash=0;const snowDay=new THREE.Color(1.5,1.6,1.7);
  const cpv=V(0,0,0),fw=V(0,0,0);
  function resize(){
    const [w,h,d]=sz,k=(q==='low'?.6:q==='high'?Math.min(d,1.5):Math.min(d,PHONE?1.5:1.25)*scale),W=Math.max(2,w*k|0),H=Math.max(2,h*k|0);
    renderer.setPixelRatio(1);renderer.setSize(W,H,false);rt.setSize(W,H);rt2.setSize(W,H);bloom.setSize(W,H);res.uniforms.px.value.set(1/W,1/H);fin.uniforms.px.value.set(1/W,1/H);cloud.material.uniforms.h.value=flakes.U.h.value=H;camera.aspect=w/h;camera.fov=w<h?76:58;camera.updateProjectionMatrix();
  }
  /* keep each pooled light on one source until it has faded, so nothing pops */
  function follow(set,list,p,peak,dt){
    const near=list.map((l,i)=>[l.on===false?1e9:l.p.distanceToSquared(p),i]).sort((a,b)=>a[0]-b[0]).slice(0,set.length).filter(a=>a[0]<900).map(a=>a[1]);
    for(const s of set){const keep=near.includes(s.k);s.a=Math.max(0,Math.min(1,s.a+(keep?dt*3:-dt*4)));if(!keep&&s.a===0){const n=near.find(i=>!set.some(o=>o.k===i));s.k=n===undefined?-1:n;if(s.k>=0)s.new=true}
      if(s.k>=0){const o=list[s.k];s.l.position.copy(o.p);if(o.c&&s.l.isSpotLight){s.l.color.copy(o.c);s.l.target.position.copy(o.p).add(o.d)}s.l.intensity=peak*s.a}else s.l.intensity=0}
  }
  const ringL=rings.map(o=>({p:o.position,on:true}));
  return{
    scene,camera,cam:{dist:4.5,up:1.5,stiff:13,follow:1.5,pitch:.15,breathe:1},
    async warm(){resize();try{await renderer.compileAsync(scene,camera)}catch(x){}},
    quality(v){q=v;scale=1;const lite=v==='low'||PHONE&&v!=='high';res.defines.HQ=lite?0:1;res.needsUpdate=true;const s=lite?1024:2048;sun.shadow.mapSize.set(s,s);sun.shadow.map?.dispose();sun.shadow.map=null;if(sz[0]>4)resize()},
    enter(){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;slow=seen=0;fresh=true;for(const s of pool)s.a=0,s.k=-1},
    size(w,h,d){sz=[w,h,d];resize()},
    on(ev,sim){const p=sim.p,X=wx(p.x),Y=wy(p.y),Z=wz(p.z);
      if(ev.t==='get'){burst(wx(ev.x),wy(ev.y),wz(ev.z),70,[5,3,.8],4.5,.9,3);flash=1;fw.set(wx(ev.x),wy(ev.y),wz(ev.z))}
      if(ev.t==='land'){burst(X,Y+.05,Z,ev.hard?34:12,[.5,.6,.8],ev.hard?2.4:1.3,.35,9);if(ev.hard)shake=.35}
      if(ev.t==='ledge'){burst(X,Y+2,Z,12,[.5,.6,.8],1.1,.3,9);shake=.14}
      if(ev.t==='step')burst(X,Y+.03,Z,3,[.3,.36,.5],.8,.22,9);
      if(ev.t==='death'){hurt=1;shake=.5}if(ev.t==='dash')shake=.2},
    frame(sim,dt,ui,cam){
      t+=dt;t0.value=t;daylight(sim,dt);
      {const d=sim.dart;let best=null,bd=144;if(d)best=lookV.set(wx(d.x),wy(d.y),wz(d.z));else rings.forEach((o,i)=>{if(sim.got[i])return;const q=o.position.distanceToSquared(hero.root.position);if(q<bd){bd=q;best=o.position}});hero.update(sim,dt,t,best)}drone.update(sim,dt,t);const p=sim.p,X=wx(p.x),Y=wy(p.y),Z=wz(p.z);
      rings.forEach((o,i)=>{const on=!sim.got[i];o.visible=ringL[i].on=on;o.position.y=wy(items[i].y)+Math.sin(t*1.8+i)*.07;o.userData.m.rotation.set(.25,t*1.7+i,0);o.userData.h.rotation.set(1.57+Math.sin(t+i)*.3,t*.6,0);const v=res.uniforms.R.value[i];v.y=o.position.y;v.w=on?1:0});
      // drone: aim line, searchlight, glow
      const d=sim.dart;beam.visible=!!d&&d.st==='lock';if(beam.visible){beam.position.copy(drone.root.position);beam.position.y-=.03;beam.rotation.y=Math.atan2(d.ax,d.az);beam.scale.set(1+Math.sin(t*50)*.4,1+Math.sin(t*50)*.4,30)}
      const E=res.uniforms.E.value;if(d){eyeL.position.copy(drone.root.position);const k=d.st==='drift'?.35:1;eyeL.intensity=k*8;E.set(eyeL.position.x,eyeL.position.y,eyeL.position.z,k);if(d.st==='dash')burst(eyeL.position.x,eyeL.position.y,eyeL.position.z,3,[4,.8,.2],.8,.4,1)}else{eyeL.intensity=0;E.w=0}
      // light pool
      cpv.set(X,Y+1.4,Z);follow(pool,lamps,cpv,150*(1-.85*dayU.value),dt||.016);follow(pinks,ringL,cpv,9,dt||.016);
      if(flash>0){flash=Math.max(0,flash-dt*2.2);pinks[0].l.position.copy(fw);pinks[0].l.intensity=flash*28}
      const yw=p.yaw+(hero.head.rotation.y||0);headL.position.set(X+Math.sin(yw)*.3,Y+1.72,Z+Math.cos(yw)*.3);headL.target.position.set(X+Math.sin(yw)*6,Y+.35,Z+Math.cos(yw)*6);headL.visible=true;headL.intensity=(p.st==='climb'||sim.mode==='over'?6:26)*(1-.8*dayU.value);
      fillL.position.set(cam.x+(X-cam.x)*.45,Y+2.5,cam.z+(Z-cam.z)*.45);
      // the star on top, shedding a little gold
      const wk=(.8+.2*Math.sin(t*2.6))*(1-.7*dayU.value);weldL.position.copy(weldAt);weldL.intensity=wk*60;res.uniforms.W.value.w=wk;topStar.rotation.y=t*.5;if(dt&&Math.random()<.25)emit((Math.random()-.5)*2,weldAt.y+(Math.random()-.5)*2,(Math.random()-.5)*2,[(Math.random()-.5)*.8,-.3,(Math.random()-.5)*.8],[4,2.6,.8],1.5+Math.random()*2,.5);
      twinkle(t);flakes.U.t.value=t;flakes.U.col.value.setRGB(.5,.56,.7).lerp(snowDay,dayU.value);orbit(team,t,85,24,.05);
      for(let i=0;i<PN;i++){const b=pv[i];if(b.l<=0)continue;b.l-=dt;const k=i*3;if(b.l<=0){pp[k+1]=-999;continue}b.v[1]-=b.g*dt;pp[k]+=b.v[0]*dt;pp[k+1]+=b.v[1]*dt;pp[k+2]+=b.v[2]*dt;const f=b.l/b.L;pc[k]=b.c[0]*f;pc[k+1]=b.c[1]*f;pc[k+2]=b.c[2]*f}
      pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
      dq.forEach((o,i)=>{if((o.w-=dt)<0){o.v+=9.8*dt;o.y-=o.v*dt;if(o.y<-6)drip(o)}const l=o.w>0?0:Math.min(.5,o.v*.03);dp.set([o.x,o.y,o.z,o.x,o.y+l,o.z],i*6)});drops.geometry.attributes.position.needsUpdate=true;
      const gy=wy(sim.ground()),air=p.st==='air'&&sim.mode==='play';mark.visible=air;if(air){mark.position.set(X,gy+.02,Z);const k=1+(Y-gy)*.12;mark.scale.set(k,1,k);mark.material.opacity=.75}
      jib.rotation.y=2.5+Math.sin(t*.05)*.5;for(const b of crane.userData.blink)b.visible=t%1.6<.8;
      // camera
      shake=Math.max(0,shake-dt);hurt=sim.mode==='dead'?Math.max(.4,hurt):Math.max(0,hurt-dt*3);rw+=((sim.mode==='rewind'?1:0)-rw)*Math.min(1,dt*9);if(rw<.01)rw=0;
      const s2=shake*shake*2.4;camera.position.set(cam.x+Math.sin(t*47)*s2*.4+Math.sin(t*.9)*.012,cam.y+Math.sin(t*39)*s2*.4+Math.sin(t*1.2)*.014,cam.z);camera.lookAt(cam.tx,cam.ty,cam.tz);camera.updateMatrixWorld();
      const sp=fw2.copy(SUN).multiplyScalar(1000).add(camera.position).project(camera),front=SUN.dot(camera.getWorldDirection(fw3))>0;res.uniforms.sp.value.set(sp.x*.5+.5,sp.y*.5+.5,front?Math.max(0,1-Math.max(Math.abs(sp.x),Math.abs(sp.y))*.5):0);
      fin.uniforms.rw.value=rw;fin.uniforms.hurt.value=hurt;
      if(PHONE){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=odd=!odd} // shadows at half rate
      renderer.setClearColor(0,1);renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);
      renderer.setRenderTarget(rt2);q1.render(renderer);bloom.render(renderer,null,rt2,dt,false);renderer.setRenderTarget(null);q2.render(renderer);
      // hold the frame rate by trading resolution, only on auto
      if(q==='auto'&&dt>0){const now=performance.now(),f=now-seen;seen=now;if(f<1000){slow+=(Math.min(f,100)-slow)*.04;cool-=f;if(cool<0&&slow>21&&scale>FLOOR){scale=Math.max(FLOOR,scale-.12);cool=1200;resize()}else if(cool<0&&slow<11&&scale<1){scale=Math.min(1,scale+.06);cool=3000;resize()}}}
    }};
}
let cool=2500,odd=false;const FLOOR=PHONE?.4:.5;const lookV=new THREE.Vector3();const fw2=new THREE.Vector3(),fw3=new THREE.Vector3();
