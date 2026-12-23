/* The opening, in the 1983 style: the worker sends each letter of the name down its chain.
   The last one will not go until he rides it. */
import {C,S,BULB} from './era1.js';
import {flakes,sleigh} from './xmas2d.js';
import {glyphs} from './font.js';
const WORD='JUMPER',K=4,LW=5*K,LH=7*K,TOP=84,HANG=150,CX=[40,84,128,172,216,260],HOME=296,
  COL=['r','G','y','r','G','y'],LX=20,RX=304;
export function makeIntro(canvas,beep,tap){
  const g=canvas.getContext('2d');let t=0,done=false,q=[],cur=null,flash=0,shake=0,stars=false,credit=false;
  const man={x:RX,y:206,pose:'climb0',flip:false,a:0,vy:0,ride:-1};
  const L=[...WORD].map((ch,i)=>({ch,x:HOME+i*3,y:TOP-LH,vy:0,st:'top',vx:0,sh:0,sq:0}));
  const box=(x,y,w,h,c)=>{g.fillStyle=C[c]||c;g.fillRect(Math.round(x),Math.round(y),w,h)};
  function spr(name,x,y,flip){const m=S[name];x=Math.round(x);y=Math.round(y);for(let r=0;r<m.length;r++)for(let c=0;c<m[0].length;c++){const ch=m[r][c];if(ch!=='.')box(x+(flip?m[0].length-1-c:c),y+r,1,1,ch)}}
  const text=(s,x,y,col)=>glyphs(s,0,0,(a,b)=>box(x+a,y+b,1,1,col));
  function girder(x0,x1,y,h){box(x0,y,x1-x0,1,'w');box(x0,y+h-1,x1-x0,1,'e');for(let x=x0;x<x1;x++){if(x%5===0||x===x0||x===x1-1)box(x,y+1,1,h-2,x%5?'e':'E');if(x*7%11<5)box(x,y+1,1,1,'w')}
    for(let x=x0+4;x<x1;x+=10)if((t*2+x*.05|0)%4)box(x,y+h+(x%20===2?1:0),1,1,BULB[(x/10|0)%4])}
  function ladder(x){for(let y=TOP;y<206;y++){const a=y%4<2?'r':'w',b=(y+1)%4<2?'r':'w';box(x-5,y,1,1,a);box(x-4,y,1,1,b);box(x+3,y,1,1,a);box(x+4,y,1,1,b);if((y-TOP)%4===2)box(x-3,y,6,1,'w')}}
  function chain(x,y1){for(let y=TOP+5;y<y1;y+=4){box(x-1,y,3,1,'y');box(x-1,y+1,1,1,'y');box(x+1,y+1,1,1,'y');box(x-1,y+2,3,1,'y');box(x,y+3,1,1,'Y')}}
  function letter(l,i){ // sq squashes it against the wall (narrower, as tall), or stretches it when negative
    const kx=K*(1-Math.max(-.5,Math.min(.6,l.sq))),x=l.x-(l.sq>0?LW/2-(LW-5*kx):5*kx-LW/2)+(l.sh?Math.sin(t*60)*l.sh:0),y=Math.round(l.y),w=Math.ceil(kx);
    glyphs(l.ch,0,0,(a,b)=>{box(x+a*kx+1,y+b*K+1,w,K,'d')});glyphs(l.ch,0,0,(a,b)=>{box(x+a*kx,y+b*K,w,K,COL[i]);box(x+a*kx,y+b*K,w,1,'w')})}
  /* ---- the script: each step runs until it returns true ---- */
  const walk=(to,sp=58)=>dt=>{const x=typeof to==='function'?to():to,d=Math.sign(x-man.x);man.flip=d<0;man.x+=d*Math.min(Math.abs(x-man.x),sp*dt);man.a+=dt*11;man.pose=['run0','run1'][(man.a|0)%2];if(Math.abs(x-man.x)<.01){man.pose='stand';return true}};
  const wait=s=>{let n=s;return dt=>(n-=dt)<=0};
  const grip=l=>l.x-LW/2-5;
  /* walk backwards, dragging letter i from the pile to its chain */
  const drag=(i,sp)=>dt=>{const l=L[i];man.flip=false;man.a+=dt*11;man.pose=['run0','run1'][(man.a|0)%2];l.x-=Math.min(l.x-CX[i],sp*dt);man.x=grip(l);if(l.x<=CX[i]+.01){l.x=CX[i];man.pose='stand';return true}};
  const push=i=>{let n=.3,hit=false;return dt=>{n-=dt;man.flip=false;man.pose=n>.1?'run0':'stand';L[i].sh=1;if(!hit){hit=true;beep(330,.05)}if(n<=0){L[i].sh=0;L[i].st='fall';L[i].vy=20;beep(660,.5,220);return true}}};
  /* the last letter is on a spring: the further it is dragged, the harder it pulls back */
  const R=L[5];
  const strain=(to,sp)=>dt=>{const k=(HOME-R.x)/(HOME-CX[5]);man.flip=false;man.a+=dt*(11-k*6);man.pose=['run0','run1'][(man.a|0)%2];
    R.x-=Math.min(R.x-to,sp*(1-k*.72)*dt);R.sq=-k*.28;R.sh=k*.8;man.x=grip(R)-k*3;if((man.a*2|0)%3===0&&k>.5)beep(90+k*60,.03);if(R.x<=to+.01){man.pose='stand';return true}};
  const tremble=s=>{let n=s;return dt=>{n-=dt;R.sh=1.6;R.x+=Math.sin(t*40)*.3;return n<=0}};
  /* let go: it whips back, flattens on the wall and rattles to rest. held: he is carried with it */
  const spring=held=>{let s=0,n=0,thrown=null;return dt=>{
    if(s===0){s=1;R.vx=30;R.sh=0;beep(200,.3,1100)}
    if(s===1){R.vx+=(HOME-R.x)*95*dt+500*dt;R.x+=R.vx*dt;R.sq=-Math.min(.4,R.vx/900);if(held){man.x=grip(R);man.pose='jump';man.y=TOP-2}
      if(R.x>=HOME+3){R.x=HOME+3;s=2;n=0;R.vx=-R.vx*.32;flash=.14;shake=.35;beep(70,.25,40);
        if(held){thrown={vx:-95,vy:-150}}else{man.pose='jump';thrown={vx:-40,vy:-90}}}
    }else{n+=dt;R.sq=.55*Math.exp(-n*7)*Math.cos(n*30);R.vx+=(HOME+3-R.x)*240*dt;R.vx*=Math.exp(-dt*5);R.x=Math.min(HOME+3,R.x+R.vx*dt);if(R.x>=HOME+3&&R.vx>0){R.vx*=-.5;if(R.vx<-25)beep(120,.05)}}
    if(thrown){thrown.vy+=420*dt;man.x+=thrown.vx*dt;man.y+=thrown.vy*dt;man.pose='jump';man.flip=false;if(man.y>=TOP){man.y=TOP;thrown=null;man.pose=held?'flat':'stand';beep(100,.08)}}
    if(s===2&&n>1.1&&!thrown){R.sq=0;R.x=HOME+3;return true}}};
  const getup=()=>{let n=.9;return dt=>{n-=dt;man.pose=n>.25?'flat':'stand';stars=n>.25;return n<=0}};
  const hop=(tx,ty)=>{let a=0,x0,y0;return dt=>{if(a===0){x0=man.x;y0=man.y;beep(440,.12,880)}a=Math.min(1,a+dt*2.6);man.pose='jump';man.flip=tx<x0;man.x=x0+(tx-x0)*a;man.y=y0+(ty-y0)*a-Math.sin(a*Math.PI)*16;if(a>=1){man.pose='stand';return true}}};
  /* standing on it: it strains towards the wall, gives up and goes down under his weight */
  const ride=()=>{let n=0;return dt=>{n+=dt;if(R.st==='top'){man.ride=5;if(n<.9){R.x=CX[5]+Math.max(0,Math.sin(n*14))*5*(1-n);R.sh=1;if((n*14/Math.PI|0)!==((n-dt)*14/Math.PI|0))beep(160,.05)}else{R.x=CX[5];R.sh=0;R.st='fall';R.vy=6;R.heavy=1;beep(660,.7,120)}}return R.st==='hung'}};
  const climb=()=>dt=>{man.y-=70*dt;man.a+=dt*9;man.pose=(man.a|0)%2?'climb1':'climb0';if(man.y<=TOP){man.y=TOP;man.pose='stand';return true}};
  q=[wait(.4),climb(),wait(.15)];
  for(let i=0;i<5;i++)q.push(walk(grip(L[i]),175),wait(.06),drag(i,160),push(i),wait(.2));
  q.push(walk(()=>grip(R),175),wait(.2),strain(CX[5],100),wait(.12),tremble(.3),spring(false),wait(.5),
    walk(()=>grip(R),110),wait(.2),strain(CX[5]-4,120),tremble(.45),spring(true),getup(),wait(.3),
    walk(()=>grip(R),70),wait(.35),strain(CX[5],85),tremble(.15),hop(CX[5],TOP-LH),ride(),wait(.5),
    ()=>{credit=true;beep(523,.1);setTimeout(()=>beep(659,.1),110);setTimeout(()=>beep(784,.25),220);return true},wait(4));
  function step(dt){
    t+=dt;if(flash>0)flash-=dt;if(shake>0)shake-=dt;
    for(const l of L)if(l.st==='fall'){l.vy+=420*dt;l.y+=l.vy*dt;if(l.y>=HANG){l.y=HANG;if(l.vy>60){l.vy*=l.heavy?-.42:-.3;beep(140,.06);if(l.heavy)shake=.2}else{l.vy=0;l.st='hung'}}}
    if(man.ride>=0){const l=L[man.ride];man.x=l.x;man.y=l.y}
    while(!done){if(!cur)cur=q.shift();if(!cur){done=true;break}if(cur(dt)){cur=null;dt=0;continue}break}
  }
  const snow=flakes(80,320,240),night=flakes(24,320,80,11);
  function draw(){
    g.setTransform(1,0,0,1,0,0);box(0,0,320,240,flash>0?'B':'k');if(shake>0)g.setTransform(1,0,0,1,Math.round(Math.sin(t*70)*shake*8),Math.round(Math.cos(t*90)*shake*4));
    night(0,(x,y,k)=>{if((t*.7+k*9)%1>.12)box(x,y,1,1,k<.5?'B':'g')});
    {const x=(t*30)%620-150;if(x<330)sleigh((a,b,c)=>box(a,b,1,1,{b:'n',n:'Y',s:'r',g:'y'}[c]||c),x|0,48+Math.sin(t)*3|0,t)}
    [...'CHRISTMAS'].forEach((ch,i)=>{const X=80+i*18,Y=16+Math.round(Math.sin(t*2+i*.7));glyphs(ch,0,0,(a,b)=>box(X+a*3+1,Y+b*3+1,3,3,'d'));glyphs(ch,0,0,(a,b)=>{box(X+a*3,Y+b*3,3,3,['r','G','y'][(i+(t*2|0))%3]);if(b===0)box(X+a*3,Y,3,1,'w')})});
    for(let i=0;i<6;i++)chain(CX[i],HANG);
    for(let i=5;i>=0;i--)if(L[i].st==='top')letter(L[i],i);
    girder(8,312,TOP,5);girder(8,312,206,8);ladder(LX);ladder(RX);
    L.forEach((l,i)=>{if(l.st!=='top')letter(l,i)});
    spr(man.pose,man.x-4,man.y-12,man.flip);
    if(stars&&t*4%1<.6)for(const a of[-6,0,6])box(man.x+a,man.y-13-(a?0:3),1,1,'y');
    g.setTransform(1,0,0,1,0,0);
    snow(t,(x,y,k)=>box(x,y,1,1,k<.6?'g':'w'));
    if(credit){const s='CREATED BY: CLAUDE';text(s,160-(s.length*6-1)/2,221,'w')}
    if(t%1<.6){const s=tap?(credit?'TAP TO PLAY':'TAP SKIPS'):credit?'PRESS SPACE TO PLAY':'SPACE SKIPS';text(s,160-(s.length*6-1)/2,232,'e')}
  }
  return{step,draw,get done(){return done},get t(){return t},L,man};
}
