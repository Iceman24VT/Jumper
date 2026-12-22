/* 1991: 320 x 224 window on a world drawn at twice the detail, with parallax and hand-shaded sprites. */
import {plats,climbs,items} from './level.js';
import {glyphs} from './font.js';
import {pose} from './pose.js';
import {sleigh,flakes,tree} from './xmas2d.js';
const W=320,H=224,WW=640,WH=460;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const rnd=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296;
/* vertical gradient through a short palette, ordered-dithered between neighbours */
function dither(w,h,cols){
  const c=cv(w,h),g=c.getContext('2d'),d=g.createImageData(w,h),q=cols.map(rgb);
  for(let y=0;y<h;y++){const f=y/(h-1)*(q.length-1),i=Math.min(q.length-2,f|0),k=f-i;
    for(let x=0;x<w;x++){const p=(BAY[(y&3)*4+(x&3)]+.5)/16<k?q[i+1]:q[i],o=(y*w+x)*4;d.data[o]=p[0];d.data[o+1]=p[1];d.data[o+2]=p[2];d.data[o+3]=255}}
  g.putImageData(d,0,0);return c;
}
function city(seed,w,h,base,lo,hi,body,lit,win,edge){
  const c=cv(w,h),g=c.getContext('2d'),r=rnd(seed);let x=0;
  while(x<w){
    const bw=14+(r()*26|0),bh=lo+(r()*(hi-lo)|0),y=h-bh,ww=Math.min(bw,w-x);
    g.fillStyle=body;g.fillRect(x,y,ww,bh);g.fillStyle=edge;g.fillRect(x+ww-2,y,2,bh);g.fillStyle='#e8f0ff';g.fillRect(x,y-1,ww,win);for(let k=0;k<ww;k+=3)if(r()<.5)g.fillRect(x+k,y+win-1,2,1+(r()*2|0)); // snow on the roofs
    
    if(r()<.45){g.fillStyle=body;g.fillRect(x+(ww>>2),y-6,ww>>1,6);g.fillStyle='#e8f0ff';g.fillRect(x+(ww>>2),y-7,ww>>1,2);g.fillStyle=body;if(r()<.6)g.fillRect(x+(ww>>1),y-18,1,14)}
    for(let wy=y+4;wy<h-3;wy+=win+3)for(let wx=x+3;wx<x+ww-4;wx+=win+2)if(r()<.42){g.fillStyle=lit[r()*lit.length|0];g.fillRect(wx,wy,win,win)}
    x+=ww+(r()<.2?3:0);
  }
  return c;
}
/* ---------- the hero, posed from joint angles and rasterised without smoothing ---------- */
const HC={o:'#1c1030',h:['#ff6860','#e02028','#901020'],f:['#ffffff','#f0f4ff','#b0b8d8'],s:['#f8c898','#e09868','#a86048'],v:['#ff5850','#d81c28','#881020'],t:['#6080e0','#3850b0','#243078'],b:['#a06038','#704020','#482818'],y:['#ffffff','#b8ffb0','#58b060'],g:['#60e070','#209840','#106028']};
const cache=new Map();
function hero(P,key){
  if(cache.has(key))return cache.get(key);
  const N=44,px=new Array(N*N).fill(null),ox=22,oy=40;
  const seg=(x0,y0,x1,y1,r,c)=>{const dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1;
    for(let y=Math.floor(Math.min(y0,y1)-r-1);y<=Math.max(y0,y1)+r+1;y++)for(let x=Math.floor(Math.min(x0,x1)-r-1);x<=Math.max(x0,x1)+r+1;x++){
      const t=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/l)),ex=x-x0-dx*t,ey=y-y0-dy*t;
      if(ex*ex+ey*ey<=r*r&&x>=0&&y>=0&&x<N&&y<N)px[y*N+x]=c[(ex-ey)/r>.55?0:(ex-ey)/r<-.5?2:1];
    }};
  const J=(x,y,a,l)=>[x+Math.sin(a)*l,y+Math.cos(a)*l];
  if(P.climb){ // seen from behind
    const s=P.bobS,up=s>0?3:0,dn=s>0?0:3;
    seg(ox-3,oy-12,ox-4,oy-7-up,2,HC.t);seg(ox-4,oy-7-up,ox-3,oy-2-up,1.8,HC.t);seg(ox+3,oy-12,ox+4,oy-7-dn,2,HC.t);seg(ox+4,oy-7-dn,ox+3,oy-2-dn,1.8,HC.t);
    seg(ox-4,oy-1-up,ox-3,oy-1-up,1.6,HC.b);seg(ox+3,oy-1-dn,ox+4,oy-1-dn,1.6,HC.b);
    seg(ox-1,oy-19,ox+1,oy-13,3.6,HC.v);seg(ox-3,oy-16,ox+3,oy-16,.7,HC.y);seg(ox-3,oy-18,ox+3,oy-18,.6,HC.g);seg(ox-3,oy-14,ox+3,oy-14,.6,HC.g);
    seg(ox-4,oy-20,ox-5,oy-26-dn,1.7,HC.v);seg(ox+4,oy-20,ox+5,oy-26-up,1.7,HC.v);seg(ox-5,oy-28-dn,ox-5,oy-28-dn,1.5,HC.s);seg(ox+5,oy-28-up,ox+5,oy-28-up,1.5,HC.s);
    seg(ox,oy-24,ox,oy-24,2.6,HC.s);seg(ox-1,oy-26,ox+1,oy-26,3,HC.h);seg(ox+1,oy-28,ox+4,oy-26,1.6,HC.h);seg(ox-3,oy-24,ox+3,oy-24,1,HC.f);seg(ox+5,oy-24,ox+5,oy-24,1.6,HC.f);
  }else{
    const hy=oy-13-(P.bob||0)*20+(P.crouch||0)*18,hx=ox,sh=J(hx,hy,Math.PI-P.lean,8),hd=J(sh[0],sh[1],Math.PI-P.lean*.6,5);
    const arm=(a,e,c)=>{const m=J(sh[0],sh[1]+1,a+P.lean,4.6),h=J(m[0],m[1],a+e+P.lean,4.4);seg(sh[0],sh[1]+1,m[0],m[1],1.8,c);seg(m[0],m[1],h[0],h[1],1.5,c);seg(h[0],h[1],h[0],h[1],1.6,HC.s)};
    const leg=(a,k,c)=>{const m=J(hx,hy,a,6),f=J(m[0],m[1],a+k,6);seg(hx,hy,m[0],m[1],2.1,c);seg(m[0],m[1],f[0],f[1],1.8,c);const w=a+k;seg(f[0],f[1],f[0]+Math.cos(w)*2.4,f[1]-Math.sin(w)*2.4,1.6,HC.b)};
    const dk=c=>[c[1],c[2],c[2]];
    arm(P.ar,P.er,dk(HC.v));leg(P.tr,P.kr,dk(HC.t));
    seg(hx,hy-1,sh[0],sh[1]+1,3.2,HC.v);{const m=[(hx+sh[0])/2,(hy+sh[1])/2+1];seg(m[0]-2.4,m[1],m[0]+2.4,m[1],.8,HC.y);seg(m[0]-2.4,m[1]-2,m[0]+2.4,m[1]-2,.6,HC.g);seg(m[0]-2.4,m[1]+2,m[0]+2.4,m[1]+2,.6,HC.g)}
    leg(P.tl,P.kl,HC.t);
    seg(hd[0],hd[1],hd[0]+.6,hd[1],2.7,HC.s);seg(hd[0]-.6,hd[1]-3,hd[0]+.8,hd[1]-3,2.6,HC.h);seg(hd[0]-1,hd[1]-5,hd[0]-4,hd[1]-4.4,1.7,HC.h);seg(hd[0]-2.4,hd[1]-1.6,hd[0]+3,hd[1]-1.6,1,HC.f);seg(hd[0]-5.4,hd[1]-2.6,hd[0]-5.4,hd[1]-2.6,1.6,HC.f);
    const ex=Math.round(hd[0]+2),ey=Math.round(hd[1]+.4);if(px[ey*N+ex])px[ey*N+ex]=HC.o;
    arm(P.al,P.el,HC.v);
  }
  const c=cv(N,N),g=c.getContext('2d');
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let k=px[y*N+x];
    if(!k&&((x&&px[y*N+x-1])||(x<N-1&&px[y*N+x+1])||(y&&px[y*N+x-N])||(y<N-1&&px[y*N+x+N])))k=HC.o;
    if(k){g.fillStyle=k;g.fillRect(x,y,1,1)}}
  cache.set(key,c);return c;
}
const WRAP=[['#ff8880','#e02030','#981020','#fff080','#f8c820'],['#80f080','#20a040','#106028','#ff7070','#e02030'],['#90b8ff','#3860d8','#203890','#ffffff','#d0d8f0']];
function present(f,q){ // eight frames: the ribbon slides round a turning box
  const c=cv(18,20),g=c.getContext('2d'),R=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x|0,y|0,w,h)},[a,b,d,l,m]=WRAP[q],u=f/8,w=7+Math.round(Math.abs(Math.sin(u*Math.PI*2))*2),x0=9-w,W=w*2,ed=Math.round(W*(1-u*2%1));
  R(x0-1,6,W+2,13,'#1c1030');R(x0,7,W,11,b);R(x0+ed,7,W-ed,11,d);R(x0,7,W,2,a);R(x0,11,W,3,m);R(x0,11,W,1,l);
  for(const o of[ed-W/2,ed+W/2]){const x=x0+o-1;if(x>=x0&&x+3<=x0+W){R(x,7,3,11,m);R(x,7,1,11,l)}}
  R(4,1,4,5,'#1c1030');R(10,1,4,5,'#1c1030');R(5,2,2,3,l);R(11,2,2,3,l);R(8,3,2,4,m);return c;
}
/* Rudolph at a gallop, facing right. He has slipped his harness and his nose is what hurts. */
function rudolph(fr,hot){
  const c=cv(36,26),g=c.getContext('2d'),B='#a86030',D='#683418',H='#d89058',O='#1c1030',P=[];const R=(x,y,w,h,k)=>P.push([x,y,w,h,k]);
  const k=fr%2;
  if(k){R(5,17,2,6,D);R(2,21,3,2,D);R(19,17,2,5,D);R(21,21,4,2,D)}else{R(8,17,2,7,D);R(16,17,2,7,D)}
  R(6,10,16,7,B);R(6,10,16,2,H);R(6,15,14,2,D);R(3,9,4,3,'#f8f0e0');
  if(k){R(8,17,2,5,B);R(4,20,4,2,B);R(20,17,2,3,B);R(22,18,4,2,B)}else{R(6,17,2,5,B);R(7,21,3,2,B);R(19,17,2,5,B);R(17,21,3,2,B)}
  R(19,6,5,7,B);R(18,10,5,2,'#e02030');R(20,12,2,2,'#f8c820');
  R(21,4,8,6,B);R(21,4,8,1,H);R(27,6,4,4,H);R(25,5,1,2,O);R(18,5,3,2,H);
  R(21,0,1,4,'#e8c890');R(19,1,2,1,'#e8c890');R(24,0,1,4,'#e8c890');R(25,1,2,1,'#e8c890');
  R(30,5,4,4,hot?'#ffffff':'#ff2830');R(31,5,1,1,hot?'#ff8080':'#ffd0d0');
  for(const [x,y,w,h] of P){g.fillStyle=O;g.fillRect(x,y+1,w+2,h)}for(const [x,y,w,h,k] of P){g.fillStyle=k;g.fillRect(x+1,y+1,w,h)}
  return c;
}
export function era2(canvas){
  const g=canvas.getContext('2d');let clock=0,camx=null,camy=0,shake=0,parts=[],trail=[];
  /* ---------- background layers ---------- */
  const sky=dither(W,H,['#060820','#0c1038','#141c58','#203078','#344c98','#5070b0','#88a0d0','#c0d0ec']);
  {const s=sky.getContext('2d'),r=rnd(9);for(let i=0;i<90;i++){s.fillStyle=['#ffffff','#a8b8f0','#7080c8'][i%3];s.fillRect(r()*W|0,r()*130|0,1,1)}
   for(let y=-26;y<=26;y++){const w=Math.sqrt(26*26-y*y)|0;s.fillStyle='#f8f4d8';s.fillRect(214-w,62+y,w*2,1);s.fillStyle='#d8d4c0';s.fillRect(214-w,62+y,Math.max(2,w>>2),1)}
   s.fillStyle='#e0dcc4';for(const [x,y,q] of[[206,54,4],[220,70,5],[224,50,3],[208,74,3]])for(let v=-q;v<=q;v++){const w=Math.sqrt(q*q-v*v)|0;s.fillRect(x-w,y+v,w*2,1)}}
  const clouds=cv(640,90);{const c=clouds.getContext('2d'),r=rnd(5);for(let i=0;i<15;i++){const x=r()*600,y=12+r()*62,n=3+(r()*4|0);for(let k=0;k<n;k++){const q=5+r()*8,a=x+k*9;for(const [o,col] of[[2,'#28388c'],[0,'#4058a8'],[-2,'#7890d0']]){c.fillStyle=col;const e=q-(o<0?3:0);for(let v=-e;v<=Math.min(3,e);v++){const w=Math.sqrt(e*e-v*v)|0;c.fillRect((a-w)|0,(y+v+o)|0,w*2,1)}}}}}
  const far=city(11,640,130,0,40,112,'#2c3c80',['#f8d070','#5068b0'],2,'#4860a8'),near=city(29,768,170,0,50,150,'#141c48',['#f8c860','#f04848','#48c860','#283870','#283870'],3,'#28387c');
  /* a wood of snowy firs along the bottom */
  const pines=cv(480,60);{const q=pines.getContext('2d'),r=rnd(17);for(let i=0;i<34;i++){const x=i*14+(r()*8|0),h=24+(r()*26|0);for(let j=0;j<h;j++){const w=1+((j%9)*.5+j*.17|0);q.fillStyle='#0c3c30';q.fillRect(x-w,60-h+j,w*2,1);q.fillStyle=j%9<2?'#ffffff':'#c0d8f0';q.fillRect(x-w,60-h+j,Math.max(1,w>>1),1)}}}
  /* ---------- steel ---------- */
  const world=cv(WW,WH),L=world.getContext('2d');
  const R=(x,y,w,h,c)=>{L.fillStyle=c;L.fillRect(x|0,y|0,w,h)};
  for(const x of[14,100,208,320,432,540,626]){ // columns behind the walkways
    const top=x===320?176:x===100||x===540?92:78;for(let y=top;y<420;y++){R(x-6,y,12,1,'#141c48');R(x-6,y,2,1,'#40589c');R(x+4,y,2,1,'#0c1030');const k=(y-top)%24;if(k<12)R(x-4+k*.66,y,2,1,'#2c4080');else R(x+4-(k-12)*.66,y,2,1,'#2c4080')}
    for(let y=top+12;y<420;y+=48){R(x-8,y,16,3,'#40589c');R(x-8,y+3,16,1,'#0c1030')}
  }
  function beam(x0,x1,y,h){
    const w=x1-x0;
    R(x0,y,w,3,'#ffffff');R(x0,y+3,w,1,'#a8c8f0'); // snow
    
    R(x0,y+4,w,h-8,'#187038');R(x0,y+h-4,w,1,'#083818');R(x0,y+h-3,w,2,'#38a850');R(x0,y+h-1,w,1,'#0c4020');
    for(let x=x0;x<x1;x++){const k=((x%16)+16)%16;if(k<h-8+2)R(x,y+4+Math.min(h-9,k),2,1,'#58c870');if(k===12){R(x,y+4,1,h-8,'#083818');}const s=(x*37)%17;if(s<9)R(x,y+3,1,1+(s>>1),s<5?'#ffffff':'#d0e4ff');if(k===8){R(x,y+h-2,1,1,'#b0ffb0')}}
  }
  for(const p of plats){
    for(const c of p.c)beam(c[0]*2,c[1]*2,c[2]*2,p.i===plats.length-1?26:12);
    for(const [x,d] of[[p.x0*2,1],[p.x1*2,-1]]){if(p.x0<=13&&d>0||p.x1>=307&&d<0)continue;const y=(d>0?p.c[0]:p.c[p.c.length-1])[2]*2;for(let k=0;k<8;k++)for(let v=0;v<12;v++)R(d>0?x+k:x-1-k,y+v,1,1,v<3?'#ffffff':(k+v)%6<3?'#f0f0ff':'#d81c28')}
  }
  R(0,444,WW,16,'#0c1030');
  const fir=tree(R,320,412,2,{trunk:'#704020',leaf:'#189040',dark:'#0c5028',snow:'#e8f4ff',star:'#fff080'}),BULB=['#ff4040','#ffe040','#40e860','#50a0ff'],bulbs=[];
  for(const p of plats)if(p.i<plats.length-1){const X0=p.c[0][0]*2,X1=p.c[p.c.length-1][1]*2;for(let x=X0+6;x<X1-3;x+=12){const c=p.c.find(c=>x<c[1]*2)||p.c[p.c.length-1];bulbs.push([x,c[2]*2+13+((x-X0)%24===6?2:0),bulbs.length])}}
  for(const l of climbs){
    const x=l.x*2;
    if(l.chain){for(let y=l.t*2;y<l.b*2+8;y+=8){R(x-3,y,6,5,'#604008');R(x-2,y+1,4,3,'#f8d850');R(x-1,y+2,2,1,'#604008');R(x-1,y+5,2,3,'#c89020')}continue}
    for(let y=l.t*2;y<l.b*2;y++)for(const o of[-11,6])for(let k=0;k<5;k++){const r=((y+k)%8)<4;R(x+o+k,y,1,1,k===0?(r?'#881020':'#9098b8'):k===4?(r?'#a01424':'#b0b8d8'):r?'#e82434':'#ffffff')} // candy canes
    for(let y=l.t*2+3;y<l.b*2;y+=8){R(x-6,y,12,1,'#ffffff');R(x-6,y+1,12,1,'#e0e8ff');R(x-6,y+2,12,1,'#7880a8')}
  }
  const gifts=[0,1,2].map(q=>Array.from({length:8},(_,i)=>present(i,q))),wasps=[rudolph(0),rudolph(1),rudolph(0,1),rudolph(1,1)],snowA=flakes(60,W,H,5),snowB=flakes(34,W,H,8);
  const flipped=new Map(),flip=c=>{if(!flipped.has(c)){const f=cv(c.width,c.height),q=f.getContext('2d');q.translate(c.width,0);q.scale(-1,1);q.drawImage(c,0,0);flipped.set(c,f)}return flipped.get(c)};
  /* outlined, gradient-filled lettering, drawn once per string */
  const words=new Map();
  function word(s,k,cols){
    const id=s+k+cols[0];if(words.has(id))return words.get(id);if(words.size>300)words.clear();
    const c=cv(s.length*6*k+k+2,8*k+3),q=c.getContext('2d');
    q.fillStyle='#180830';glyphs(s,0,0,(x,y)=>q.fillRect(x*k,y*k,k+2,k+3));glyphs(s,0,0,(x,y,r)=>{q.fillStyle=cols[Math.min(cols.length-1,r*cols.length/7|0)];q.fillRect(x*k+1,y*k+1,k,k)});
    words.set(id,c);return c;
  }
  const GOLD=['#fffce0','#fff080','#f8c820','#f09010'],ICE=['#ffffff','#ffffff','#d0e8ff','#90b8f0'];
  const text=(s,x,y,k=1,c=ICE)=>g.drawImage(word(s,k,c),x|0,y|0),mid=(s,y,k,c,dx=0)=>text(s,160-(s.length*6*k)/2+dx,y,k,c);
  const strip=(im,off,y)=>{const w=im.width;let x=-(((off%w)+w)%w)|0;for(;x<W;x+=w)g.drawImage(im,x,y|0)};
  const puff=(x,y,n,cols,v,gr=60)=>{for(let i=0;i<n;i++){const a=Math.random()*6.28,s=v*(.4+Math.random()*.6);parts.push({x:x*2,y:y*2,vx:Math.cos(a)*s,vy:Math.sin(a)*s-v*.4,t:0,l:.3+Math.random()*.4,c:cols,g:gr})}};
  return{
    w:W,h:H,reset(){camx=null;trail=[]},
    on(e,sim){
      const p=sim.p;
      if(e.t==='get'){puff(e.x,e.y,16,['#ffffff','#fff080','#f03040','#30c050'],110);parts.push({x:e.x*2,y:e.y*2-10,vx:0,vy:-30,t:0,l:.8,txt:'100',g:0})}
      if(e.t==='land')puff(p.x,p.y,5,['#e8d8f8','#a890c8'],40,20);
      if(e.t==='jump')puff(p.x,p.y,3,['#e8d8f8','#a890c8'],25,10);
      if(e.t==='death'){shake=.4;puff(p.x,p.y-6,18,['#ffffff','#f8d830','#f06818'],150)}
      if(e.t==='bonk')shake=.18;
    },
    frame(sim,dt,ui){
      clock+=dt;const p=sim.p,px=p.x*2,py=p.y*2;
      const tx=Math.max(0,Math.min(WW-W,px-W/2+p.face*26)),ty=Math.max(0,Math.min(WH-H,py-H*.6));
      if(camx===null){camx=tx;camy=ty}camx+=(tx-camx)*Math.min(1,dt*4);camy+=(ty-camy)*Math.min(1,dt*(p.st==='ground'?5:3));
      shake=Math.max(0,shake-dt);const sx=Math.round(camx+(shake?(Math.random()-.5)*8*shake*4:0)),sy=Math.round(camy+(shake?(Math.random()-.5)*6*shake*4:0));
      g.drawImage(sky,0,0);{const x=(clock*20)%620-120;if(x<W)sleigh((a,b,c)=>{g.fillStyle={b:'#0c1030',n:'#0c1030',r:'#401028',w:'#a8b0d0',y:'#806020',s:'#201028',g:'#605030'}[c];g.fillRect(a,b,1,1)},x|0,(50+Math.sin(clock*.8)*4)|0,clock)}strip(clouds,sx*.12+clock*5,20-sy*.08);strip(far,sx*.22,H-128+36-sy*.14);strip(near,sx*.42+90,H-160+70-sy*.28);strip(pines,sx*.6,H-34+60-sy*.28);snowA(clock,(x,y,k)=>{g.fillStyle='#90a8e0';g.fillRect(x|0,y|0,1,1)},sx*.4,sy*.4);
      g.drawImage(world,-sx,-sy);
      const lamp=(x,y,i,on)=>{x=x-sx|0;y=y-sy|0;if(x<-4||x>W+4||y<-4||y>H+4)return;g.fillStyle='#0c3018';g.fillRect(x,y-1,2,1);g.fillStyle=on?BULB[i%4]:['#802028','#806820','#207038','#285088'][i%4];g.fillRect(x,y,2,3);if(on){g.fillStyle='#ffffff';g.fillRect(x,y,1,1);g.globalAlpha=.3;g.fillStyle=BULB[i%4];g.fillRect(x-1,y-1,4,5);g.globalAlpha=1}};
      for(const [x,y,i] of bulbs)lamp(x,y,i,(clock*2.5+i*.5|0)%3);for(const [x,y,i] of fir)lamp(x-1,y,i*3,(clock*3+i*1.7|0)%3);
      items.forEach((it,i)=>{if(sim.got[i])return;const c=gifts[i%3][(clock*8+i*3|0)%8];g.drawImage(c,it.x*2-9-sx|0,it.y*2-10-sy+Math.round(Math.sin(clock*3+i))|0);
        if((clock*1.3+i*.37)%1<.12){const a=it.x*2+4-sx|0,b=it.y*2-5-sy|0;g.fillStyle='#fff';g.fillRect(a-3,b,7,1);g.fillRect(a,b-3,1,7)}});
      const d=sim.dart;
      if(d){
        trail.push([d.x*2,d.y*2]);if(trail.length>9)trail.shift();
        if(d.st==='dash')trail.forEach(([x,y],i)=>{g.fillStyle=['#a02810','#f06818','#f8c820','#fff8c0'][Math.min(3,i>>1)];const s=2+(i>>1);g.fillRect(x-s/2-sx|0,y-s/2-sy|0,s,s)});
        if(d.st==='lock'&&clock*16%2<1){g.fillStyle='#ff3838';for(let k=16;k<300;k+=8)g.fillRect(d.x*2+d.ax*k-sx|0,d.y*2+d.ay*k-sy|0,d.ax?4:1,d.ay?4:1)}
        const c=wasps[(clock*24|0)%2+(d.st==='lock'?2:0)],fl=(d.st==='drift'?p.x<d.x:d.ax<0);g.drawImage(fl?flip(c):c,d.x*2-(fl?3:33)-sx|0,d.y*2-8-sy|0);
      }else trail=[];
      /* hero */
      let P=pose(sim,clock),key;
      if(P.dead)key='d'+((sim.fall.rot*1.5|0)%4);
      else if(P.climb){P={climb:1,bobS:(p.anim|0)%2?1:-1};key='c'+P.bobS}
      else if(p.st==='air')key='a'+Math.round(p.vy/45);
      else if(p.landed>0)key='l'+Math.ceil(p.landed*20)+(p.vx?'r'+((p.anim*4|0)%16):'');
      else if(p.vx)key='r'+((p.anim*4|0)%16);else key='i'+Math.round(Math.sin(clock*2.1));
      const him=hero(P,key),show=sim.mode!=='over';
      if(show){const im=p.face<0?flip(him):him;
        if(P.dead){g.save();g.translate(px-sx|0,py-14-sy|0);g.rotate(sim.fall.rest?Math.PI/2:(sim.fall.rot|0)*Math.PI/2);g.drawImage(im,-22,-26);g.restore()}
        else g.drawImage(im,Math.round(px-22-sx),Math.round(py-41-sy))}
      parts=parts.filter(q=>(q.t+=dt)<q.l);
      for(const q of parts){q.vy+=q.g*dt*3;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.txt){text(q.txt,q.x-9-sx,q.y-sy,1,GOLD);continue}g.fillStyle=q.c[Math.min(q.c.length-1,q.t/q.l*q.c.length|0)];const s=q.t/q.l<.5?3:2;g.fillRect(q.x-sx|0,q.y-sy|0,s,s)}
      snowB(clock,(x,y,k)=>{g.fillStyle=k<.4?'#c8d8ff':'#ffffff';g.fillRect(x|0,y|0,k<.6?2:1,k<.6?2:1)},sx*1.3,sy*1.3);
      /* status */
      if(ui.bare)return;
      const t=sim.time|0;
      text('SCORE',10,8,1,GOLD);text(String(sim.score).padStart(6,'0'),52,8);
      text('TIME',10,19,1,GOLD);text((t/60|0)+'.'+String(t%60).padStart(2,'0'),52,19);
      g.drawImage(gifts[0][0],W-62,3);text(String(12-sim.left).padStart(2,'0')+'/12',W-42,10);
      g.save();g.beginPath();g.rect(8,H-22,20,16);g.clip();g.drawImage(hero({...pose({p:{st:'ground',vx:0,vz:0},mode:''},0)},'i0'),-4,H-32);g.restore();text('X '+Math.max(0,sim.lives),30,H-15);
      if(ui.intro>0){ // title card slides through
        const k=1-ui.intro/2,s=k<.2?(1-k/.2)**2:k>.8?-(((k-.8)/.2)**2):0;
        g.fillStyle='#180830';g.fillRect(-s*W,88,W,2);g.fillStyle='#c01828';g.fillRect(s*W,90,W,38);g.fillStyle='#107030';g.fillRect(-s*W,120,W,12);g.fillStyle='#180830';g.fillRect(s*W,132,W,2);
        mid('CHRISTMAS EVE',95,3,GOLD,s*340);mid('LEVEL ONE',122,1,ICE,-s*340);
      }
      if(sim.mode==='clear'){const s=Math.max(0,1-sim.t*2.5)**2;mid('PRESENTS SAVED!',60,2,GOLD,s*300);if(sim.t>.6)mid('TIME BONUS '+sim.bonus,90,1,ICE);if(sim.t>.9)mid('TOTAL '+sim.final,104,1,ICE)}
      if(sim.mode==='over')mid('GAME OVER',90,3,GOLD);
    }};
}
