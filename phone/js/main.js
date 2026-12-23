import {ERAS,plats} from './level.js';
import {Sim} from './sim.js';
import {makeAudio} from './audio.js';
import {makeIntro} from './intro.js';
import {makeMap} from './map.js';
import {makeCam} from './camera.js';
import {era1} from './era1.js';
import {era2} from './era2.js';
import {PHONE} from './device.js';
import {makeTouch,buzz} from './touch.js';
const $=id=>document.getElementById(id),body=document.body;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const c2=$('c2'),glc=$('gl'),old=$('old'),stage=$('stage');
const audio=makeAudio(),map=makeMap($('map')),cam=makeCam();
const sim=new Sim(ERAS[0]);
const low=document.createElement('canvas'),flat={1:era1(low),2:era2(low)};
let gl=null,glLoading=null,view=null,era=ERAS[0],state='title',paused=false,ui={intro:0},morph=0,busy=false,shown=false,behind=true,cut=null,slowT=0; // 1996 locks the camera to the player's back; V frees it

/* ---------- saved on this device only ---------- */
const KEY='christmas-jumper-v1';let store={best:{},sound:true,quality:'auto'};
try{store={...store,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}};
/* ---------- the journey: a version of the page that starts in 1983 and moves on a decade as presents are collected ---------- */
const story=body.dataset.story==='1',AT=[0,3,5,7,9]; // presents held when era n gives way to the next
let journey=story,entry=null,ripe=0; // every visit to the journey page starts the journey; finishing it opens the main screen until the page is reloaded
if(!journey)delete body.dataset.journey;
const mark=()=>{entry={got:sim.got.slice(),score:sim.score,time:sim.time,bonus:sim.bonus}};
const again=()=>{const e0=entry;return journey&&e0&&era.n>1?go(era.n,true).then(()=>{Object.assign(sim,{got:e0.got.slice(),score:e0.score,time:e0.time,bonus:e0.bonus});mark()}):go(journey?1:era.n,true)}; // a retry starts the decade again with the washers held on arriving
const clock=s=>(s/60|0)+':'+String((s%60).toFixed(1)).padStart(4,'0');
function bests(){for(const e of ERAS){const b=store.best[e.n];document.querySelectorAll(`[data-best="${e.n}"]`).forEach(n=>n.textContent=b?'Best '+clock(b):'')}}

/* ---------- moving between eras ---------- */
async function need3D(n){
  if(!gl){glLoading=glLoading||import('./gl.js').then(m=>m.create(glc));try{gl=await glLoading}catch(e){glLoading=null;throw e}}
  gl.quality(store.quality);await gl.load(n);
}
const note=t=>{$('note').textContent=t;$('note').hidden=!t};
async function go(n,fresh){
  if(busy)return;endIntro();busy=true;const e=ERAS[n-1],from=state==='play'?era:null;
  audio.unlock();
  if(e.dim===3){
    note(journey?'One moment…':`Building ${e.year}…`);await new Promise(r=>setTimeout(r,40));
    try{await need3D(n)}catch(err){console.error(err);busy=false;note('');fail(e);return}
    note('');
  }
  if(from)grab();
  era=e;state='play';paused=false;shown=false;body.dataset.state='play';body.dataset.era=n;body.dataset.dim=e.dim;
  if(fresh){sim.era=e;sim.reset();cam.yaw=Math.PI;cam.pitch=.2}else sim.setEra(e);
  sim.ev.length=0;cam.fresh=true;cam.idle=9;ui.intro=fresh?2:0;cut=(fresh||journey)&&e.cine&&!calm?{t:0}:null;body.dataset.cut=cut?'1':'';slowT=0;ui.slow=0;
  if(journey&&n>3)new Image().src=CARD; // have the card ready
  view=e.dim===2?flat[n]:gl;
  if(e.dim===2){low.width=view.w;low.height=view.h;view.reset?.()}else gl.show(n);
  for(const b of document.querySelectorAll('[data-era-tab]'))b.setAttribute('aria-pressed',String(+b.dataset.eraTab===n));
  $('done').hidden=$('pausebox').hidden=true;$('caption').textContent=`${e.year}  ${e.tag}`;$('caption').classList.remove('on');void $('caption').offsetWidth;$('caption').classList.add('on');
  fit();draw(0);
  audio.era(n);audio.music(true);if(from){audio.fx('morph');const arrive=journey&&n===from.n+1;wipe(arrive?{2:'tv',3:'fold',4:'shatter',5:'iris'}[n]:'beam');if(arrive){const y=$('year');y.firstChild.textContent=e.year;y.lastChild.textContent=e.name;y.classList.remove('on');void y.offsetWidth;y.classList.add('on')}}
  release();labels();stage.focus({preventScroll:true});busy=false;ripe=0;if(journey)mark();
}
function fail(e){$('failt').textContent=`${e.year} needs 3D graphics, and this browser could not start them.`;$('fail').hidden=false}
/* keep the last frame of the old era and wipe it away */
function grab(){
  const s=stage.getBoundingClientRect(),q=old.getContext('2d');old.width=s.width;old.height=s.height;
  draw(0);const src=era.dim===2?c2:glc,r=src.getBoundingClientRect();
  q.imageSmoothingEnabled=era.n>3;q.fillStyle=getComputedStyle(stage).backgroundColor;q.fillRect(0,0,s.width,s.height);q.drawImage(src,r.left-s.left,r.top-s.top,r.width,r.height);
}
/* How the old picture leaves. Switching by hand is a quick wipe; in the journey each decade arrives its own way:
   tv (1991): the set switches off to a dot and back on.  fold (1996): the flat screen tips over backwards into depth.
   shatter (2006): the low-polygon picture cracks into triangles and falls away.  iris (2026): light opens from the middle. */
const FXT={beam:1.1,fade:.25,tv:1.7,fold:1.6,shatter:1.9,iris:1.9},snap=document.createElement('canvas');let fx='beam',mdur=1,shards=[];
const ease=k=>k*k*(3-2*k);
function wipe(kind='beam'){
  fx=calm?'fade':kind;mdur=morph=FXT[fx];old.hidden=false;$('beam').hidden=fx!=='beam';
  if(fx==='tv'||fx==='shatter'||fx==='iris'){snap.width=old.width;snap.height=old.height;snap.getContext('2d').drawImage(old,0,0)}
  if(fx==='shatter'){shards=[];const W=old.width,H=old.height,nx=11,ny=7,P=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)P.push([(i+(i&&i<nx?(Math.random()-.5)*.7:0))*W/nx,(j+(j&&j<ny?(Math.random()-.5)*.7:0))*H/ny]);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=P[j*(nx+1)+i],b=P[j*(nx+1)+i+1],c=P[(j+1)*(nx+1)+i],d=P[(j+1)*(nx+1)+i+1];
      for(const t of(i+j)%2?[[a,b,c],[b,d,c]]:[[a,b,d],[a,d,c]]){const cx=(t[0][0]+t[1][0]+t[2][0])/3,cy=(t[0][1]+t[1][1]+t[2][1])/3,ox=cx-W/2,oy=cy-H/2,l=Math.hypot(ox,oy)||1;
        shards.push({t,cx,cy,vx:ox/l*(120+Math.random()*260),vy:oy/l*160-120-Math.random()*200,vr:(Math.random()-.5)*7,wait:l/Math.hypot(W,H)*.5+Math.random()*.08})}}}
  wiping(0);
}
function wiping(dt){
  morph-=dt;const k=1-Math.max(0,morph)/mdur,W=old.width,H=old.height,q=old.getContext('2d');
  if(fx==='beam'){const x=100*ease(k);old.style.clipPath=`inset(0 0 0 ${x}%)`;$('beam').style.left=x+'%'}
  else if(fx==='fade')old.style.opacity=1-k;
  else if(fx==='fold'){const e=ease(Math.min(1,k/.85));old.style.transformOrigin='50% 100%';old.style.transform=`perspective(900px) rotateX(${e*86}deg) scale(${1-e*.2})`;old.style.opacity=k<.55?1:Math.max(0,1-(k-.55)/.4);old.style.filter=`brightness(${1+e*.6})`}
  else if(fx==='tv'){
    q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.fillStyle='#000';q.fillRect(0,0,W,H);
    if(k<.26){const a=ease(k/.26),h=Math.max(3,H*(1-a));q.filter=`brightness(${1+a*2.5})`;q.drawImage(snap,0,H/2-h/2,W,h);q.filter='none'}
    else if(k<.4){const a=ease((k-.26)/.14),w=Math.max(6,W*(1-a));q.fillStyle='#fff';q.fillRect(W/2-w/2,H/2-2,w,4)}
    else if(k<.52){const a=(k-.4)/.12,r=7*(1-a)+1;q.fillStyle=`rgba(255,255,255,${1-a*.7})`;q.beginPath();q.arc(W/2,H/2,r,0,7);q.fill()}
    else{const a=ease((k-.52)/.48),h=H*a;q.clearRect(0,H/2-h/2,W,h);q.fillStyle=`rgba(255,255,255,${(1-a)*.9})`;q.fillRect(0,H/2-h/2-3,W,3);q.fillRect(0,H/2+h/2,W,3);
      q.fillStyle=`rgba(255,255,255,${Math.max(0,.5-a)*1.2})`;q.fillRect(0,H/2-h/2,W,h)}
  }else if(fx==='shatter'){
    q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,W,H);const T=k*mdur;
    for(const s of shards){const u=Math.max(0,T-.28-s.wait),al=Math.max(0,1-u/1.1);if(al<=0)continue;
      q.save();q.globalAlpha=al;q.translate(s.cx+s.vx*u,s.cy+s.vy*u+520*u*u);q.rotate(s.vr*u);const z=1-Math.min(.5,u*.35);q.scale(z,z);
      q.beginPath();q.moveTo(s.t[0][0]-s.cx,s.t[0][1]-s.cy);q.lineTo(s.t[1][0]-s.cx,s.t[1][1]-s.cy);q.lineTo(s.t[2][0]-s.cx,s.t[2][1]-s.cy);q.closePath();
      q.save();q.clip();q.drawImage(snap,-s.cx,-s.cy);q.restore();
      const crack=Math.min(1,T/.28);if(crack>0){q.strokeStyle=`rgba(255,255,255,${u>0?.5*al:crack*.85})`;q.lineWidth=u>0?1:1.5;q.stroke()}
      q.restore()}
  }else if(fx==='iris'){
    q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.clearRect(0,0,W,H);q.drawImage(snap,0,0);
    const cx=W/2,cy=H*.55,R=ease(k)*Math.hypot(W,H)*.72,soft=40+R*.18;
    let g=q.createRadialGradient(cx,cy,Math.max(0,R-soft),cx,cy,R+1);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');
    q.globalCompositeOperation='destination-out';q.fillStyle=g;q.fillRect(0,0,W,H);
    g=q.createRadialGradient(cx,cy,Math.max(0,R-soft*1.6),cx,cy,R+soft*.6);const a=Math.sin(Math.min(1,k*1.15)*Math.PI);
    g.addColorStop(0,'rgba(255,220,150,0)');g.addColorStop(.6,`rgba(255,226,170,${.85*a})`);g.addColorStop(.8,`rgba(255,250,235,${a})`);g.addColorStop(1,'rgba(255,200,120,0)');
    q.globalCompositeOperation='lighter';q.fillStyle=g;q.fillRect(0,0,W,H);q.globalCompositeOperation='source-over';
  }
  if(morph<=0){old.hidden=$('beam').hidden=true;old.width=1;snap.width=1;shards=[];Object.assign(old.style,{clipPath:'',opacity:'',transform:'',filter:'',transformOrigin:''})}
}
/* ---------- 2006's opening cutscene: three shots, the last one settling behind the player ---------- */
const CUT=8.6,SHOTS=[[0,3.3,[-36,31,34,0,15,0],[-23,24,30,0,13,0]],[3.3,5.9,[21,27.6,8.5,8,25.3,1],[3,26.6,7.5,-10,24.6,0]],[5.9,CUT,[8,13.5,16,0,9.2,3.6],null]];
function cutCam(t){
  const s=SHOTS.find(s=>t<s[1])||SHOTS[2],k=Math.min(1,(t-s[0])/(s[1]-s[0])),e=s[3]||[cam.x,cam.y,cam.z,cam.tx,cam.ty,cam.tz],u=s[3]?k:k*k*(3-2*k),v=s[2].map((a,i)=>a+(e[i]-a)*u);
  return{x:v[0],y:v[1],z:v[2],tx:v[3],ty:v[4],tz:v[5]};
}
function endCut(){cut=null;body.dataset.cut='';cam.idle=9;stage.focus({preventScroll:true})}
function home(){cut=null;body.dataset.cut='';audio.music(false);state='title';paused=false;body.dataset.state='title';document.exitPointerLock?.();bests()}

/* ---------- size ---------- */
function enlarge(){const g=c2.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(low,0,0,c2.width,c2.height)}
function fit(){
  const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(!w||!h)return;
  const box=(cw,ch)=>{const k=Math.min(w/cw,h/ch);return[cw*k,ch*k]};
  // draw low, enlarge by a whole step, let the browser shrink the last fraction: every pixel stays the same size
  if(era.dim===2){const lw=view?.w||320,lh=view?.h||240,[a,b]=box(lw,lh),k=Math.max(1,Math.ceil(a/lw*dpr-.02));c2.width=lw*k;c2.height=lh*k;c2.style.width=a+'px';c2.style.height=b+'px';enlarge()}
  else if(era.n===3){const [a,b]=box(4,3);glc.style.width=a+'px';glc.style.height=b+'px';gl?.size(a,b,1)}
  else{glc.style.width=w+'px';glc.style.height=h+'px';gl?.size(w,h,dpr)}
}
const ro=new ResizeObserver(fit);ro.observe(stage);

/* ---------- input ---------- */
const held={l:0,r:0,u:0,d:0,j:0},stick={x:0,y:0,rx:0,ry:0};
let thumb=null; // the phone page's stick
const release=()=>{thumb?.release();for(const k in held)held[k]=0;stick.x=stick.y=stick.rx=stick.ry=0;sim.holding=false};
const KEYS={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',Space:'j'};
const live=()=>state==='play'&&!paused&&!busy&&morph<=0&&!cut;
function down(k){
  if(cut){if(k==='j'&&state==='play'&&!paused&&morph<=0)endCut();return}
  if(!live())return;
  if(k==='j'){if(sim.mode==='play')sim.press();return}
}
function up(k){if(k==='j')sim.release()}
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.code==='Tab')return;
  const btn=e.target.closest?.('button');if(btn&&(e.code==='Enter'||e.code==='Space')&&!stage.contains(btn))return;
  if(state!=='play')return;
  audio.unlock();const k=KEYS[e.code];if(k)e.preventDefault();if(e.repeat)return;
  if(k){held[k]=1;down(k);return}
  if(e.code==='KeyP'||e.code==='Escape')pause(!paused);
  else if(/^Digit[1-5]$/.test(e.code)&&!journey){const n=+e.code[5];if(n!==era.n)go(n,sim.mode==='clear'||sim.mode==='over')}
  else if(e.code==='KeyR'){if(live())sim.startRewind()}
  else if(e.code==='KeyV'){if(era.dim===3)setCam(!behind)}
  else if(e.code==='KeyM')$('map').classList.toggle('big');
  else if(e.code==='KeyZ')held.zl=1;else if(e.code==='KeyC')held.zr=1;
});
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k){held[k]=0;up(k)}if(e.code==='KeyR')sim.holding=false;if(e.code==='KeyZ')held.zl=0;if(e.code==='KeyC')held.zr=0});
addEventListener('blur',()=>{release();if(live()&&sim.mode==='play'&&!window.JT?.manual)pause(true)});
/* look around: drag, or click once to steer with the mouse */
let drag=null;
stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('button,.panel')||state!=='play')return;audio.unlock();if(PHONE&&!cut)return;if(cut){if(!paused&&morph<=0)endCut();return}
  if(era.dim===2){if(e.pointerType==='mouse')return}else{drag={id:e.pointerId,x:e.clientX,y:e.clientY};if(e.pointerType==='mouse'&&era.n>3)try{glc.requestPointerLock()?.catch?.(()=>{})}catch(x){}}
});
addEventListener('pointermove',e=>{
  if(!live()||era.dim!==3)return;
  if(locked()){ // from 2006 on, the mouse turns the character and the camera follows
    if(era.n>3&&sim.mode==='play'&&sim.p.st!=='climb'&&sim.p.st!=='hang'){const dx=document.pointerLockElement===glc?e.movementX*.0026:drag&&drag.id===e.pointerId?(e.clientX-drag.x)*.006:0;sim.p.yaw-=dx;if(drag){drag.x=e.clientX;drag.y=e.clientY}}
    return}
  if(document.pointerLockElement===glc){cam.look(e.movementX*.0026,e.movementY*.002);return}
  if(drag&&drag.id===e.pointerId){cam.look((e.clientX-drag.x)*.006,(e.clientY-drag.y)*.004);drag.x=e.clientX;drag.y=e.clientY}
});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(drag&&drag.id===e.pointerId)drag=null});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&live()&&era.n>3&&sim.mode==='play'&&!window.JT?.manual)pause(true)});
for(const b of document.querySelectorAll('#pad button')){
  const k=b.dataset.k,off=()=>{if(held[k]){held[k]=0;up(k)}b.classList.remove('on')};
  b.addEventListener('pointerdown',e=>{e.preventDefault();audio.unlock();held[k]=1;b.classList.add('on');down(k)});
  for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,off);
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
for(const k of['cu','cd']){const b=$(k),off=()=>{held[k]=0};b.addEventListener('pointerdown',e=>{e.preventDefault();audio.unlock();held[k]=1;try{b.setPointerCapture(e.pointerId)}catch{}});for(const n of['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,off);b.addEventListener('contextmenu',e=>e.preventDefault())}
if(PHONE)thumb=makeTouch({stage,down,up,wake:()=>audio.unlock(),live,flat:()=>era.dim===2,turn:(dx,dy)=>{
  if(!locked())cam.look(dx*.006,dy*.004);else if(sim.mode==='play'&&sim.p.st!=='climb'&&sim.p.st!=='hang')sim.p.yaw-=dx*.007}});
const was={};
function gamepad(){
  let p=null;try{p=[...navigator.getGamepads()].find(Boolean)}catch(e){}
  if(!p){return}
  const b=i=>!!p.buttons[i]?.pressed,dz=v=>Math.abs(v||0)<.18?0:v;
  stick.x=dz(p.axes[0])||(b(15)-b(14));stick.y=dz(p.axes[1])||(b(13)-b(12));stick.rx=dz(p.axes[2]);stick.ry=dz(p.axes[3]);
  const now={j:b(0),cu:b(2),cd:b(1),st:b(9),rw:b(4)};
  for(const k in now)if(now[k]!==!!was[k]){was[k]=now[k];if(k==='j')now[k]?down('j'):up('j');else if(k==='rw'){if(now[k]){if(live())sim.startRewind()}else sim.holding=false}else if(now[k]){if(k==='st')state==='play'&&pause(!paused);}else if(k==='cu'||k==='cd')held[k]=0;if(now[k]&&(k==='cu'||k==='cd'))held[k]=1}
}
const locked=()=>behind&&era.dim===3;
function setCam(b){behind=b;cam.idle=9;labels()}
let rung=false;
function steer(dt){
  let sx=held.r-held.l||stick.x||thumb?.pad.x||0,sy=held.d-held.u||stick.y||thumb?.pad.y||0,I=sim.input;
  if(era.dim===2){I.x=Math.abs(sx)>.4?Math.sign(sx):0;I.y=Math.abs(sy)>.5?Math.sign(sy):0;return}
  const turn=(held.zr||0)-(held.zl||0);if(turn)cam.look(turn*dt*2.4,0);
  if(stick.rx||stick.ry)cam.look(stick.rx*dt*3,stick.ry*dt*2);
  // pushing up or down while turned towards a ladder climbs it, one floor for each push
  const btn=held.cu?1:held.cd?-1:0,want=btn||(sy<-.5?1:sy>.5?-1:0);I.manual=true;I.cy=0; // the on-screen Climb buttons work from any angle
  if(live()){if(!want)rung=false;else if(sim.p.st==='climb'){rung=true;I.cy=want}else if(!rung&&(btn?sim.p.st==='ground':sim.faces(want))){if(sim.climb(want))rung=true}}
  if(rung&&sim.p.st!=="climb"){if(locked()){sim.tank(sx,0,dt);return}I.tank=false;I.mx=I.mz=0;return}
  if(locked()){sim.tank(sx,sy,dt);return}I.tank=false;
  const l=Math.max(1,Math.hypot(sx,sy)),fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),a=sx/l,b=-sy/l;
  I.mx=fx*b-fz*a;I.mz=fz*b+fx*a;
}

/* ---------- pause and results ---------- */
function pause(b){
  if(state!=='play'||busy||sim.mode==='clear'||sim.mode==='over')return;paused=b;release();$('pausebox').hidden=!b;audio.pause(b);labels();
  if(b){document.exitPointerLock?.();$('resume').focus()}else stage.focus({preventScroll:true});
}
function labels(){
  $('pause').textContent=paused?'Resume':'Pause';$('sound').textContent='Sound: '+(store.sound?'on':'off');
  $('cam').textContent='Camera: '+(behind?'always behind':'free');$('cam').hidden=era.dim!==3;
  $('quality').textContent='Graphics: '+store.quality;
  const d3=era.dim===3;$('help').innerHTML=(PHONE?[['Left thumb',!d3?'run and climb':behind?'up runs, sideways turns, down backs away':'run'],['Jump',d3?'hold for higher':'or tap anywhere on the right'],...(d3?[['Ladders','face one and push up or down, or hold a Climb button'],['Drag on the right',behind?'turn':'turn the camera']]:[]),...(era.n>3?[['Tap the map','make it bigger']]:[])]:locked()?[['Left / Right','turn'],['Up / Down','run forward / back away'],['Up / Down facing a ladder','climb up / down'],['Space','jump, hold for higher'],...(era.n>3?[['Mouse','turn'],['M','bigger map']]:[]),...(era.rewind?[['R','rewind time']]:[]),['V','free camera'],...(journey?[]:[['1 to 5','change era on the spot']])]:d3?[['Arrow keys','run'],['Up / Down facing a ladder','climb up / down'],['Space','jump, hold for higher'],[era.n>3?'Mouse':'Drag, or Z / C','turn the camera'],['V','camera always behind'],...(era.rewind?[['R','rewind time']]:[]),['M','bigger map'],...(journey?[]:[['1 to 5','change era on the spot']])]:[['Arrow keys','run and climb'],['Space','jump'],...(journey?[]:[['1 to 5','change era on the spot']])]).filter(r=>!(r[0]==='M'&&era.n<4)).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
}
function results(){
  shown=true;document.exitPointerLock?.();const last=era.n===5,win=sim.mode==='clear';
  const bk=era.n;let rec=false;if(win&&!journey&&(!store.best[bk]||sim.time<store.best[bk])){store.best[bk]=sim.time;save();rec=true}
  $('donet').textContent=win?`${era.year} complete`:'Out of lives';
  $('dones').textContent=win?`${clock(sim.time)}${rec?', your best yet':''}. Score ${sim.final.toLocaleString('en-US')}.`:`${sim.left} present${sim.left===1?'':'s'} still to save.`;
  $('nextera').textContent=win&&!last?`Evolve to ${ERAS[era.n].year}`:win?'Back to all five':'Try again';
  if(journey&&win){card(`All 12 presents saved, from 1983 to 2026, in ${clock(sim.time)}.`);return}
  $('again').hidden=!win||journey;$('done').hidden=false;bests();$('nextera').focus();
}
/* the end of the journey: a picture message from the Jumper */
const CARD='../img/christmas-card.jpg';
function card(text){$('cardimg').src=CARD;$('cardt').textContent=text;$('card').hidden=false;bests();$('cardgo').focus({preventScroll:true})}
$('cardgo')?.addEventListener('click',()=>{$('card').hidden=true;$('cardgo').textContent='See all five eras';if(state!=='play'){delete body.dataset.peek;if(journey)startIntro();return}journey=false;delete body.dataset.journey;labels();home()});
$('nextera').addEventListener('click',()=>{const win=sim.mode==='clear';if(!win)again();else if(era.n<5)go(era.n+1,true);else{$('done').hidden=true;home()}});
$('again').addEventListener('click',()=>go(era.n,true));
$('cam').addEventListener('click',()=>{setCam(!behind);stage.focus({preventScroll:true})});
$('pause').addEventListener('click',()=>pause(!paused));$('resume').addEventListener('click',()=>pause(false));
$('restart').addEventListener('click',()=>{audio.pause(false);again()});
$('sound').addEventListener('click',()=>{store.sound=!store.sound;audio.mute(!store.sound);save();labels()});
$('quality').addEventListener('click',()=>{store.quality={auto:'high',high:'low',low:'auto'}[store.quality]||'auto';gl?.quality(store.quality);save();labels();fit()});
$('full').addEventListener('click',()=>{const d=document;try{(d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen())?.catch(()=>{})}catch(e){}});
$('home').addEventListener('click',()=>{audio.pause(false);$('pausebox').hidden=$('done').hidden=true;home()});
$('failx').addEventListener('click',()=>{$('fail').hidden=true});
for(const b of document.querySelectorAll('[data-go]'))b.addEventListener('click',()=>go(+b.dataset.go,true));
for(const b of document.querySelectorAll('[data-era-tab]'))b.addEventListener('click',()=>{const n=+b.dataset.eraTab;if(journey)return;if(n!==era.n){audio.pause(false);$('pausebox').hidden=true;go(n,sim.mode==='clear'||sim.mode==='over')}b.blur()});

/* ---------- the loop ---------- */
const BUZZ={get:14,ledge:18,death:[40,40,70],clear:[30,50,30,50,90]};
function tick(dt){
  if(morph>0){wiping(dt);return}
  if(paused||busy)return;
  if(cut){if((cut.t+=dt)>=CUT)endCut();return}
  steer(dt);if(ui.intro>0){ui.intro-=dt;if(era.dim===2)return}
  // 2006: the world slows to a fifth while the dart goes by
  let k=1;if(slowT>0){slowT-=dt;k=slowT>.3?.2:1-.8*slowT/.3}
  ui.slow+=((slowT>.15?1:0)-ui.slow)*Math.min(1,dt*9);
  sim.step(dt*k);
  for(const e of sim.ev){if(e.t==='near'&&era.n===4&&slowT<=0){slowT=1.2;const d=$('dodge');d.textContent=e.over?'Clean jump':'Near miss';d.classList.remove('on');void d.offsetWidth;d.classList.add('on')}audio.fx(e.t,e);if(PHONE&&BUZZ[e.t])buzz(BUZZ[e.t]);view.on?.(e,sim)}sim.ev.length=0;
  audio.mood((12-sim.left)/12,sim.dart?1:0);
  // the journey: enough washers, feet on the deck, a beat for the pickup to land, then the next decade
  if(journey&&era.n<5&&sim.mode==='play'&&12-sim.left>=AT[era.n]){ripe=sim.p.st==='ground'?ripe+dt:0;if(ripe>.45){go(era.n+1,false);return}}
  if((sim.mode==='clear'&&sim.t>(era.dim===2?2.6:2.4)||sim.mode==='over'&&sim.t>1.6)&&!shown)results();
}
let hudT=0;
function hud(dt){
  if(era.dim!==3)return;
  let a=null,b=null;const p=sim.p;
  if(sim.mode==='play'){if(p.st==='ground'){a=sim.near3(1);b=sim.near3(-1)}else if(p.st==='climb'){const st=p.lad.stops3;a=st.some(s=>s<p.y-.01);b=st.some(s=>s>p.y+.01)}}
  $('cu').hidden=!a;$('cd').hidden=!b;$('climb').classList.toggle('facing',!!(a||b)&&(sim.faces(1)||sim.faces(-1)));
  if(era.n<4)return;
  $('got').textContent=12-sim.left;$('clk').textContent=(sim.time/60|0)+':'+String(sim.time%60|0).padStart(2,'0');
  map(sim,dt,era.n===5);
  $('rw').hidden=sim.mode!=='rewind';if(PHONE)$('trew').hidden=era.n!==5||sim.mode!=='play'&&!sim.holding;
}
function draw(dt){if(era.dim===3){const o=gl.camOpts(era.n);cam.update(sim,Math.max(dt,1e-4),locked()?{...o,lock:true,stiff:12}:o);}view.frame(sim,dt,ui,cut?cutCam(cut.t):cam);if(era.dim===2)enlarge();hud(dt)}
let last=0,acc=0;
function frame(now){
  requestAnimationFrame(frame);
  if(intro){const dt=Math.min(.05,(now-last)/1000||0);last=now;intro.step(dt);intro.draw();if(intro.done&&!journey)endIntro();return} // in the journey the last frame waits for Space
  if(JT.manual||state!=='play'||!view)return;
  const dt=Math.min(.1,(now-last)/1000||0);last=now;gamepad();
  acc+=dt;while(acc>=1/60){tick(1/60);acc-=1/60}
  if(!busy)draw(paused?0:dt);
}
/* hook for the automated playtest */
const JT=window.JT={sim,endCut,get cut(){return cut},low,get view(){return view},cam,go,tick,draw,get morph(){return morph},startIntro,endIntro,get journey(){return journey},get intro(){return intro},manual:false,get gl(){return gl},get era(){return era},held,ui,store};
audio.mute(!store.sound);bests();labels();requestAnimationFrame(frame);
/* ---------- the opening, which plays before the title and can be watched again from it ---------- */
let intro=null,ac=null;
function beep(f,d,to){
  if(!store.sound)return;try{ac=ac||new AudioContext();if(ac.state!=='running')return;const o=ac.createOscillator(),v=ac.createGain(),n=ac.currentTime;o.type='square';o.frequency.setValueAtTime(f,n);if(to)o.frequency.exponentialRampToValueAtTime(to,n+d);v.gain.setValueAtTime(.05,n);v.gain.linearRampToValueAtTime(0,n+d);o.connect(v).connect(ac.destination);o.start(n);o.stop(n+d)}catch{}
}
function startIntro(){intro=makeIntro($('ic'),beep,PHONE);$('intro').hidden=false;ac?.resume?.();intro.draw()}
function endIntro(){if(!intro)return;intro=null;$('intro').hidden=true;if(journey&&state==='title'&&!busy)go(1,true)}
function startJourney(){journey=true;body.dataset.journey='1';try{ac=ac||new AudioContext();ac.resume()}catch{}startIntro()}
if(story){$('replay').hidden=false;$('replay').addEventListener('click',startJourney)}
$('watch').addEventListener('click',()=>{try{ac=ac||new AudioContext();ac.resume()}catch{}startIntro()});
$('iskip').addEventListener('click',endIntro);$('ic').addEventListener('click',endIntro);
addEventListener('keydown',e=>{if(intro&&(e.code==='Space'||e.code==='Enter'||e.code==='Escape')){e.preventDefault();e.stopImmediatePropagation();endIntro()}},true);
/* ---------- the phone page: a tap starts it, which also allows sound and full screen ---------- */
if(PHONE){
  const root=document.documentElement,full=()=>{if(!document.fullscreenElement)try{root.requestFullscreen?.({navigationUI:'hide'})?.catch(()=>{})}catch{}};
  const open=()=>{full();audio.unlock();delete body.dataset.gate;import('./gl.js').then(()=>Promise.all([3,4,5].map(n=>import(`./era${n}.js`)))).catch(()=>{})}; // fetch the 3D eras while 1983 is being played
  $('gojourney').addEventListener('click',()=>{open();startJourney();if(calm)for(let i=0;i<4000&&!intro.done;i++)intro.step(1/60)});
  $('godecade').addEventListener('click',()=>{open();journey=false;delete body.dataset.journey;labels()});
  $('resume').addEventListener('click',full);
  $('intro').addEventListener('click',endIntro);
  if(!root.requestFullscreen)$('full').hidden=true;
  $('map').addEventListener('click',()=>$('map').classList.toggle('big'));
  const w=$('trew');w.addEventListener('pointerdown',e=>{e.preventDefault();try{w.setPointerCapture(e.pointerId)}catch{}if(live())sim.startRewind()});
  for(const n of['pointerup','pointercancel','lostpointercapture'])w.addEventListener(n,()=>{sim.holding=false});
  // a call, a notification or another app: stop the clock and the music
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play'&&!JT.manual){if(!paused)pause(true);audio.pause(true)}});
}
const hot=window.claude?.hot;
hot?.snapshot?.(()=>state==='play'&&sim.mode!=='clear'&&!journey?{n:era.n,behind,got:sim.got,score:sim.score,time:sim.time}:{});
const boot=d=>{if(PHONE)return;if(d?.n){behind=d.behind!==false;go(d.n,true).then(()=>{sim.got=d.got;sim.score=d.score;sim.time=d.time})}else if(journey){if(location.hash==='#card'){body.dataset.peek='1';card('');$('cardgo').textContent='Play the game'}else if(!navigator.webdriver){startIntro();if(calm)for(let i=0;i<4000&&!intro.done;i++)intro.step(1/60)}}
  else{hash();if(state==='title'&&!busy&&!navigator.webdriver&&!calm)startIntro()}};
/* #1996-behind opens 1996 directly */
function hash(){if(journey)return;if(location.hash==='#1996-behind'){behind=true;if(state!=='play'||era.n!==3)go(3,true);else labels()}}
addEventListener('hashchange',hash);
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
