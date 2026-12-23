/* One simulation for every era. Rendering, sound and input live elsewhere. */
import {LEVEL,plats,climbs,items,surf,ramp,solid,itemZ,EDGE} from './level.js';
/* RUN x airtime gives a 38px reach and a 28px high jump, whatever the speed setting: speed only scales time */
const RUN=54,CLIMB=46,GRAV=457,JUMP=160,AIR=110,EASE=60,COYOTE=.05,BUFFER=.12;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const BODY=13;
const STEP=16; // the highest step up a jump may land on

export class Sim{
  constructor(era){this.era=era;this.ev=[];this.dartOn=true;this.input={x:0,y:0,mx:0,mz:0,jump:0};this.reset()}
  emit(t,d){this.ev.push({t,...d})}
  reset(){
    Object.assign(this,{score:0,bonus:LEVEL.bonus,secs:0,time:0,falls:0,got:items.map(()=>false),lives:this.era.lives,mode:'play',t:0});
    this.spawn();
  }
  get left(){return this.got.filter(g=>!g).length}
  /* change era mid-level: same place, same washers */
  setEra(e){
    const was=this.era,p=this.p;this.era=e;this.lives=e.lives;this.hist=[];this.dart=null;this.wait=3;
    if(this.mode==='dead'){this.mode='play';this.spawn();return}
    if(p.st!=='ground'||p.lad){this.toSafe();return}
    this.settle(p.x,p.y,e.dim===2?0:e.frame==='twin'?(was.frame==='twin'?p.z:p.z<0?-24:24):clamp(p.z,-10,10));
  }
  settle(x,y,z){
    let best=null;
    for(const q of plats){const s=this.at(q,x,z);if(s!==null&&(!best||Math.abs(s-y)<Math.abs(best.s-y)))best={q,s}}
    if(!best){this.spawn();return}
    this.place(clamp(x,best.q.x0+1,best.q.x1-1),best.s,z,best.q.i);
  }
  place(x,y,z,plat){
    this.p={x,y,z,vx:0,vy:0,vz:0,st:'ground',plat,base:y,face:this.p?.face||1,yaw:this.p?.yaw??Math.PI/2,anim:0,coy:0,buf:0,lad:null,cool:0,go:0,air:0};
    this.safe={x,y,z,plat};
  }
  toSafe(){const s=this.safe,z=this.era.dim===2?0:this.era.frame==='twin'?(s.z<0?-24:24):clamp(s.z,-10,10);this.settle(s.x,s.y,z)}
  spawn(){
    const e=this.era,z=e.dim===2?0:e.frame==='twin'?24:0,i=plats.findIndex(p=>surf(p,160)===158);
    this.p=null;this.place(LEVEL.start[0],158,z,i);this.dart=null;this.wait=e.dim===2?4:7;this.hist=[];
  }
  at(p,x,z){return solid(p,x,z,this.era)?(this.era.dim===2?surf(p,x):ramp(p,x)):null}
  press(){this.p.buf=BUFFER}
  release(){const p=this.p;if(this.era.cut&&p.st==='air'&&p.jumped&&p.vy<-70)p.vy=-70}

  step(dt){ // dt in real seconds
    this.t+=dt;
    if(this.mode==='play'){
      this.time+=dt;
      if(this.bonus>0&&(this.secs+=dt)>=5){this.secs-=5;this.bonus-=100}
      const sp=dt*this.era.speed;
      for(let i=0;i<2&&this.mode==='play';i++){
        this.era.dim===2?this.move2(sp/2):this.move3(sp/2);
        if(this.mode!=='play')break;
        this.collect();if(this.mode!=='play')break;
        if(this.dartOn){this.era.dim===2?this.dart2(sp/2):this.dart3(sp/2);this.nearMiss();if(this.hit()&&this.mode==='play')this.die('dart')}
      }
      if(this.era.rewind&&this.mode==='play'){
        const p=this.p;this.hist.push([p.x,p.y,p.z,p.yaw,p.st,p.anim,p.plat,p.vy]);if(this.hist.length>360)this.hist.shift();
      }
    }else if(this.mode==='dead')this.tumble(dt*this.era.speed);
    else if(this.mode==='rewind')this.rewinding(dt);
  }
  collect(){
    const p=this.p,d3=this.era.dim===3,r=d3?9:7;
    items.forEach((it,i)=>{
      if(this.got[i]||it.y<p.y-(d3?17:15)||it.y>p.y+2)return;
      const dx=it.x-p.x,dz=itemZ(it,this.era)-p.z;
      if(d3?dx*dx+dz*dz>r*r:Math.abs(dx)>r)return;
      this.got[i]=true;this.score+=100;this.emit('get',{x:it.x,y:it.y,z:itemZ(it,this.era),i});
    });
    if(this.left===0){this.dart=null;this.mode='clear';this.t=0;this.final=this.score+this.bonus;this.emit('clear')}
  }

  /* ---------- 2D, exactly as in 1983 ---------- */
  near2(want){
    const p=this.p;
    for(const l of climbs){
      if(Math.abs(p.x-l.x)>(p.st==='air'?5:6))continue;
      if(p.st==='ground'){
        if(want<0&&!l.chain&&p.y<=l.bot+1&&p.y>l.top+1)return l;
        if(want>0&&p.y>=l.top-1&&p.y<l.bot-1)return l;
      }else if(p.y>l.top+1&&p.y<=l.bot+(l.chain?4:0))return l;
    }
    return null;
  }
  attach(l){const p=this.p;p.st='climb';p.lad=l;p.x=l.x;p.y=Math.min(p.y,l.bot);p.vx=p.vy=p.vz=0;p.buf=0;this.emit('grab')}
  leap(vx,vz=0,k=1){
    const p=this.p;p.st='air';p.vy=-JUMP*k;p.vx=vx;p.vz=vz;p.base=p.y;p.buf=0;p.coy=0;p.lad=null;p.cool=.22;p.jumped=true;p.fell=false;p.air=0;this.emit('jump');
  }
  drop(){const p=this.p;p.st='air';p.vy=0;p.base=p.y;p.lad=null;p.jumped=false;p.fell=false;p.air=0}
  land(i,y){const p=this.p,hard=y-p.base>20;p.st='ground';p.plat=i;p.y=y;p.vy=0;p.landed=hard?.5:.18;this.emit('land',{hard})}
  move2(dt){
    const p=this.p,dx=this.input.x,dy=this.input.y;
    if(dx){p.face=dx;p.yaw=dx>0?Math.PI/2:-Math.PI/2}
    p.buf-=dt;p.cool-=dt;p.landed-=dt;
    if(p.st==='ground'){
      p.vx=dx*RUN;p.x=clamp(p.x+p.vx*dt,13,307);
      const s=surf(plats[p.plat],p.x);
      if(s===null){this.drop();p.coy=COYOTE}
      else{
        p.y=s;this.keepSafe();
        if(dx){const a=p.anim;p.anim+=dt*9;if((a>>1)!==(p.anim>>1))this.emit('step',{n:(p.anim>>1)%2})}else p.anim=0;
        if(p.buf>0)this.leap(dx*RUN);
        else if(dy){const l=this.near2(dy);if(l&&(!dx||Math.abs(p.x-l.x)<=2))this.attach(l)}
      }
    }else if(p.st==='climb'){
      const l=p.lad;
      if(dy){
        const y=p.y;p.y=clamp(p.y+dy*CLIMB*dt,l.top,l.bot);
        if(p.y!==y){const a=p.anim;p.anim+=dt*8;if((a|0)!==(p.anim|0))this.emit('climb',{n:(p.anim|0)%2})}
      }
      if(p.buf>0){this.leap(dx*RUN,0,dx?1:.6);return}
      if(dx||(dy<0&&p.y===l.top)||(dy>0&&p.y===l.bot&&!l.chain)){
        const s=l.stops.find(s=>Math.abs(s-p.y)<=(dx?4:0));
        if(s!==undefined){p.st='ground';p.y=s;p.lad=null;p.plat=plats.findIndex(q=>surf(q,p.x)===s)}
      }
    }else{
      p.coy-=dt;p.air+=dt;
      if(p.coy>0&&p.buf>0){p.y=p.base;this.leap(dx*RUN);return}
      if(dx)p.vx=clamp(p.vx+dx*AIR*dt,-RUN,RUN);
      else p.vx=Math.sign(p.vx)*Math.max(0,Math.abs(p.vx)-EASE*dt);
      const ox=p.x,oy=p.y;
      p.x=clamp(p.x+p.vx*dt,13,307);
      p.y+=p.vy*dt+GRAV*dt*dt/2;p.vy+=GRAV*dt;
      if(!p.fell&&p.vy>0&&p.y>p.base+3){p.fell=true;this.emit('fall')}
      this.ceiling(oy);if(this.touchdown(ox,p.z,oy))return;
      if(p.cool<=0){const l=this.near2(0);if(l&&(l.chain||dy)){this.attach(l);return}}
      if(p.y>p.base+this.era.fatal)this.die('fall');
    }
  }
  /* A jump tops out about as high as the next floor in a few places where two floors run close together.
     He must not end up on the floor above that way, so a deck more than STEP above where the jump began
     cannot be risen through from underneath, nor landed on. A small step up (10 px at most in this level) is fine. */
  ceiling(oy){
    const p=this.p;if(p.y>=oy)return;
    for(const q of plats){const s=this.at(q,p.x,p.z);if(s===null||s>=p.base-STEP||oy<=s)continue;
      if(p.y<s+3){p.y=Math.min(oy,s+3);if(p.vy<0)p.vy=0}}
  }
  touchdown(ox,oz,oy){
    const p=this.p;if(p.vy<0)return false;
    for(const q of plats){
      const s=this.at(q,p.x,p.z);if(s===null||s<p.base-STEP)continue;
      const was=this.at(q,ox,oz);
      if(oy<=(was===null?s:was)+2&&p.y>=s){this.land(q.i,s);return true}
    }
    return false;
  }
  keepSafe(){
    const p=this.p,q=plats[p.plat],e=this.era;
    if(p.x<q.x0+3||p.x>q.x1-3)return;
    if(e.dim===3&&e.frame==='twin'&&q.cross!=='solid'&&Math.abs(p.z)<e.gap+3)return;
    this.safe={x:p.x,y:p.y,z:p.z,plat:p.plat};
  }

  /* ---------- 3D: the same reach and the same jump, with depth ---------- */
  /* ladders stand on the outer faces of the frame; returns {l,z} for the one within reach */
  ladZ(l){const e=this.era,h=e.half+3;return e.frame==='twin'&&this.p.z<0?-h:h}
  near3(up){
    const p=this.p;
    for(const l of climbs){
      if(l.chain&&up>=0&&p.st==='ground')continue; // the chain is caught in mid-air
      const z=this.ladZ(l);if(Math.abs(p.x-l.x)>8||Math.abs(p.z-z)>14)continue;
      const st=l.stops3,n=up>0?st.filter(s=>s<p.y-4).pop():st.find(s=>s>p.y+4);
      if(n===undefined||p.y<st[0]-4||p.y>(l.chain?l.bot:st[st.length-1]+4))continue;
      return {l,z,to:n};
    }
    return null;
  }
  /* is there a ladder within reach that the body is turned towards ? */
  faces(up){
    const p=this.p;if(this.mode!=='play'||this.era.dim!==3||p.st!=='ground')return false;
    const c=this.near3(up);if(!c)return false;
    const dx=c.l.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz)||1;return (Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz)/d>.82; // within about 35 degrees
  }
  climb(up){ // one press takes you to the next floor
    const p=this.p;if(this.mode!=='play'||this.era.dim!==3)return false;
    if(p.st==='climb'){const st=p.lad.stops3,n=up>0?st.filter(s=>s<p.y-.5).pop():st.find(s=>s>p.y+.5);if(n===undefined)return false;p.to=n;return true}
    const c=p.st==='ground'&&this.near3(up);if(!c)return false;
    this.attach(c.l);p.lz=c.z;p.to=c.to;p.lad=c.l;p.lx=c.l.x;return true;
  }
  move3(dt){
    const p=this.p,e=this.era,I=this.input,m=Math.min(1,Math.hypot(I.mx,I.mz)),W=e.half-1;
    p.buf-=dt;p.cool-=dt;p.landed-=dt;
    if(m>.1&&p.st!=='climb'&&p.st!=='hang'&&!I.tank){
      let d=Math.atan2(I.mx,I.mz)-p.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));p.yaw+=d*Math.min(1,dt*(p.st==='air'?5:14));p.face=Math.sin(p.yaw)>=0?1:-1;
    }
    const tx=I.mx*RUN,tz=I.mz*RUN;
    if(p.st==='ground'){
      const k=Math.min(1,dt*13);p.vx+=(tx-p.vx)*k;p.vz+=(tz-p.vz)*k;
      if(m<.1&&Math.hypot(p.vx,p.vz)<2)p.vx=p.vz=0;
      const ox=p.x,oz=p.z;
      p.x=clamp(p.x+p.vx*dt,13,307);p.z=clamp(p.z+p.vz*dt,-W,W);
      const s=this.at(plats[p.plat],p.x,p.z);
      if(s===null){this.drop();p.coy=.1}
      else{
        p.y=s;this.keepSafe();
        const v=Math.hypot(p.x-ox,p.z-oz)/dt;
        if(v>4){const a=p.anim;p.anim+=dt*9*v/RUN;if((a>>1)!==(p.anim>>1))this.emit('step',{n:(p.anim>>1)%2})}
        if(p.buf>0)this.leap(tx,tz);
      }
    }else if(p.st==='climb'){
      const l=p.lad;
      // played by hand, he only moves while up or down is held, towards the next floor that way; the bots still climb floor to floor
      if(I.manual){const st=l.stops3,n=I.cy>0?st.filter(s=>s<p.y-.01).pop():I.cy<0?st.find(s=>s>p.y+.01):undefined;p.to=n===undefined?p.y:n}
      const d=Math.sign(p.to-p.y),going=!I.manual||d!==0;
      p.z+=(p.lz-p.z)*Math.min(1,dt*14);p.x+=(l.x-p.x)*Math.min(1,dt*14);
      p.yaw=p.lz>0?Math.PI:0; // facing the frame
      p.y+=d*Math.min(Math.abs(p.to-p.y),CLIMB*1.25*dt);
      if(d){const a=p.anim;p.anim+=dt*9;if((a|0)!==(p.anim|0))this.emit('climb',{n:(p.anim|0)%2})}
      if(p.buf>0){const o=m>.1;this.leap(tx,o?tz:0,o?1:.6);p.z=clamp(p.z,-W,W);return}
      if(going&&Math.abs(p.y-p.to)<.01){
        p.st='ground';p.lad=null;p.z=Math.sign(p.lz)*(W-3);p.plat=plats.findIndex(q=>{const s=this.at(q,p.x,p.z);return s!==null&&Math.abs(s-p.to)<.5});p.y=p.to;this.emit('land',{});
      }
    }else if(p.st==='hang'){ // hold for a beat, then pull up and step onto the deck
      const h=p.hang;h.t+=dt;const k=Math.max(0,Math.min(1,(h.t-.22)/.5)),u=k*k*(3-2*k),v=Math.max(0,(k-.45)/.55);
      p.y=h.y0+(h.s-h.y0)*Math.min(1,u*1.35);p.x=h.x0+(h.x1-h.x0)*v;p.z=h.z0+(h.z1-h.z0)*v;p.pull=k;
      if(k>=1){p.st='ground';p.plat=h.q;p.y=this.at(plats[h.q],p.x,p.z)??h.s;p.hang=null;p.pull=0;p.landed=.18;this.emit('land',{})}
    }else{
      p.coy-=dt;p.air+=dt;
      if(p.coy>0&&p.buf>0){p.y=p.base;this.leap(tx,tz);return}
      const a=(m>.1?190:EASE)*dt,dx=tx-p.vx,dz=tz-p.vz,dl=Math.hypot(dx,dz);
      if(dl>0){const k=Math.min(1,a/dl);p.vx+=dx*k;p.vz+=dz*k}
      const ox=p.x,oy=p.y,oz=p.z;
      p.x=clamp(p.x+p.vx*dt,13,307);p.z=clamp(p.z+p.vz*dt,-W,W);
      p.y+=p.vy*dt+GRAV*dt*dt/2;p.vy+=GRAV*dt;
      if(!p.fell&&p.vy>0&&p.y>p.base+6){p.fell=true;this.emit('fall')}
      this.ceiling(oy);if(this.touchdown(ox,oz,oy))return;
      if(this.ledge())return;
      if(p.cool<=0)for(const l of climbs)if(l.chain&&Math.abs(p.x-l.x)<8&&Math.abs(p.z-this.ladZ(l))<16&&p.y>l.top+4&&p.y<l.bot+6){
        const z=this.ladZ(l);this.attach(l);p.lz=z;p.to=l.stops3[0];return;
      }
      if(p.y>p.base+e.fatal)this.die('fall');
    }
  }
  /* camera-behind controls: left and right turn the body, up runs the way it faces, down backs away */
  tank(sx,sy,dt){
    const p=this.p,I=this.input;I.tank=true;
    if(this.mode==='play'&&p.st!=='climb'&&p.st!=='hang'){p.yaw-=sx*dt*2.7;p.face=Math.sin(p.yaw)>=0?1:-1}
    const f=sy<0?-sy:-sy*.5;I.mx=Math.sin(p.yaw)*f;I.mz=Math.cos(p.yaw)*f;
  }
  /* 2026: a jump that falls just short catches the edge instead. Feet may be 3 to 15 px below the deck. */
  ledge(){
    const p=this.p,e=this.era,W=e.half-1;if(!e.grab||p.vy<-40)return false;
    let dx=p.vx,dz=p.vz,l=Math.hypot(dx,dz);if(l<8){dx=Math.sin(p.yaw);dz=Math.cos(p.yaw);l=1}dx/=l;dz/=l;
    for(const q of plats){
      if(q.i===plats.length-1||this.at(q,p.x,p.z)!==null)continue;
      for(let d=1;d<=7;d++){
        const s=this.at(q,p.x+dx*d,p.z+dz*d);if(s===null)continue;
        if(p.y<=s+3||p.y>=s+15||s<p.base-8)break; // never a deck well above where the jump began
        let t=d+5;while(t>d&&this.at(q,p.x+dx*t,p.z+dz*t)===null)t--;
        Object.assign(p,{st:'hang',vx:0,vy:0,vz:0,yaw:Math.atan2(dx,dz),face:dx>=0?1:-1,lad:null,buf:0,pull:0,
          hang:{q:q.i,s,t:0,y0:p.y,x0:p.x,z0:p.z,x1:clamp(p.x+dx*t,13,307),z1:clamp(p.z+dz*t,-W,W)}});
        this.emit('ledge');return true;
      }
    }
    return false;
  }
  /* the dart is about to pass, or has just passed, within arm's reach without hitting */
  nearMiss(){
    const d=this.dart,p=this.p;if(!d||d.st!=='dash'||d.near||this.era.dim!==3||this.mode!=='play')return;
    const rx=p.x-d.x,rz=p.z-d.z,along=rx*d.ax+rz*d.az,side=Math.abs(rx*d.az-rz*d.ax),over=!(d.y>p.y-13&&d.y<p.y+1);
    if(along>-6&&along<22&&(over?side<10:side>5.5&&side<26)||along<=0&&along>-6&&side<16){d.near=true;this.emit('near',{over})}
  }
  /* where the player's shadow falls */
  ground(){
    const p=this.p;let y=Infinity;
    for(const q of plats){const s=this.at(q,p.x,p.z);if(s!==null&&s>=p.y-3&&s<y)y=s}
    return y===Infinity?209:y;
  }

  /* ---------- the dart ---------- */
  dart2(dt){
    const p=this.p,cy=p.y-6;let d=this.dart;
    if(!d){
      if((this.wait-=dt)>0)return;
      const e=Math.random()*4|0,r=Math.random(),V=30;
      d=this.dart=e<2?{x:e?318:2,y:14+r*192,vx:e?-V:V,vy:0}:{x:14+r*292,y:e===2?2:212,vx:0,vy:e===2?V:-V};
      Object.assign(d,{z:0,vz:0,az:0,st:'drift',t:0});this.emit('dart');return;
    }
    d.t+=dt;
    if(d.st==='lock'){if(d.t>.36){d.st='dash';d.vx=d.ax*165;d.vy=d.ay*165;this.emit('dash')}return}
    d.x+=d.vx*dt;d.y+=d.vy*dt;
    // It notices him whenever it is on screen and level with any part of his body, or straight above or below him,
    // from 18 px away or more. (It used to wait 1.2 s, ignore the screen's margins and need 40 px, so it missed him
    // on the bottom floor, near the side walls and at close range.)
    if(d.st==='drift'&&d.t>.35&&d.x>=2&&d.x<=318&&d.y>=2&&d.y<=212){
      const dx=p.x-d.x,dy=cy-d.y;
      if(Math.abs(dy)<=6&&Math.abs(dx)>=18)Object.assign(d,{st:'lock',t:0,ax:Math.sign(dx),ay:0});
      else if(Math.abs(dx)<=4&&Math.abs(dy)>=18)Object.assign(d,{st:'lock',t:0,ax:0,ay:Math.sign(dy)});
      if(d.st==='lock')this.emit('lock');
    }
    if(d.x<-4||d.x>324||d.y<-4||d.y>214){this.dart=null;this.wait=1+Math.random()*2.2}
  }
  /* it circles at your height, shows its line for .8 s, then flies straight down it. Sidestep or jump. */
  dart3(dt){
    const p=this.p,cy=p.y-7;let d=this.dart;
    if(!d){
      if((this.wait-=dt)>0)return;
      const a=Math.random()*6.283,s=p.x>160?-1:1;
      d=this.dart={x:p.x+s*150,y:cy-20,z:Math.cos(a)*110,vx:0,vy:0,vz:0,ax:0,ay:0,az:0,st:'drift',t:0,o:Math.random()*6.283};this.emit('dart');return;
    }
    d.t+=dt;
    if(d.st==='drift'){
      const a=d.o+d.t*.5,tx=p.x+Math.cos(a)*62,tz=p.z+Math.sin(a)*62,ty=cy+Math.sin(d.t*3)*1.5,k=Math.min(1,dt*1.6);
      d.vx=(tx-d.x)*k/dt;d.vz=(tz-d.z)*k/dt;d.x+=(tx-d.x)*k;d.z+=(tz-d.z)*k;d.y+=(ty-d.y)*Math.min(1,dt*2.4);
      const q=Math.hypot(p.x-d.x,p.z-d.z);
      if(d.t>3&&Math.abs(d.y-cy)<4&&q>44&&q<85&&p.st!=='climb'){d.st='lock';d.t=0;this.emit('lock')}
    }
    if(d.st==='lock'){
      if(d.t<.5){const q=Math.hypot(p.x-d.x,p.z-d.z)||1;d.ax=(p.x-d.x)/q;d.az=(p.z-d.z)/q}
      if(d.t>.95){d.st='dash';d.t=0;d.vx=d.ax*165;d.vz=d.az*165;this.emit('dash')}
    }else if(d.st==='dash'){
      d.x+=d.vx*dt;d.z+=d.vz*dt;
      if(d.t>1.3){this.dart=null;this.wait=3.5+Math.random()*4}
    }
  }
  hit(){
    const d=this.dart,p=this.p;if(!d)return false;
    if(this.era.dim===2)return Math.abs(d.x-p.x)<4&&d.y>p.y-13&&d.y<p.y+1;
    return d.st==='dash'&&Math.hypot(d.x-p.x,d.z-p.z)<5&&d.y>p.y-13&&d.y<p.y+1;
  }

  /* ---------- losing ---------- */
  die(why){
    const p=this.p;this.dart=null;this.mode='dead';this.t=0;this.falls++;p.st='air';p.lad=null;this.emit('death',{why});
    const d3=this.era.dim===3;
    this.fall={vx:d3?p.vx*.6:(p.vx?Math.sign(p.vx):p.face)*22,vz:d3?p.vz*.6:0,vy:why==='dart'?-70:Math.max(-70,Math.min(p.vy,d3?170:-70)),rot:0,hit:new Set(),rest:0,n:0};
  }
  tumble(dt){
    const p=this.p,f=this.fall,W=this.era.dim===3?this.era.half-1:0;
    if(this.era.rewind&&this.t>.75){this.mode='rewind';this.t=0;this.emit('rewind');return}
    if(f.rest){
      f.rest+=dt;if(f.rest<(this.era.check?.7:1.3))return;
      if(this.era.check){this.mode='play';this.toSafe();this.wait=4;this.emit('respawn');return}
      this.lives--;if(this.lives>0){this.spawn();this.mode='play';this.emit('respawn')}else{this.mode='over';this.t=0;this.emit('over')}
      return;
    }
    const oy=p.y;f.rot+=dt*9;
    p.x+=f.vx*dt;p.z=clamp(p.z+f.vz*dt,-W,W);if(p.x<14||p.x>306){f.vx*=-1;p.x=clamp(p.x,14,306)}
    f.vy=Math.min(this.era.dim===3?260:150,f.vy+(this.era.dim===3?GRAV:260)*dt);p.y+=f.vy*dt;
    if(f.vy>0)for(const q of plats){
      const s=this.at(q,p.x,p.z);if(s===null||f.hit.has(q.i)||oy>s+2||p.y<s)continue;
      f.hit.add(q.i);this.emit('bonk',{n:f.n++});p.y=s;
      if(q.i===plats.length-1||this.era.dim===3){f.rest=.01;return}
      f.vy=-62;f.vx*=-1.15;
    }
    if(p.y>209){p.y=209;f.rest=.01}
  }
  /* 2026 rule: a mistake costs you two or three seconds, not the level */
  rewinding(dt){
    const p=this.p,h=this.hist;let k=Math.max(1,Math.round(dt*60*2.4));
    this.back=(this.back||0)+dt;
    while(k-->0&&h.length>1){const s=h.pop();[p.x,p.y,p.z,p.yaw,p.st,p.anim,p.plat,p.vy]=s}
    const ok=p.st==='ground'&&this.back>.7&&!this.holding&&this.edgeClear();
    if(ok||h.length<=1){
      this.back=0;this.mode='play';p.vx=p.vz=p.vy=0;p.lad=null;p.buf=0;this.wait=4;this.dart=null;
      if(p.st!=='ground')this.toSafe();this.emit('respawn');
    }
  }
  edgeClear(){const p=this.p,q=plats[p.plat];return p.x>q.x0+4&&p.x<q.x1-4&&(q.cross==='solid'||Math.abs(p.z)>this.era.gap+3||q.cross.some(c=>Math.abs(c-p.x)<4))}
  startRewind(){if(this.era.rewind&&this.mode==='play'&&this.hist.length>30){this.mode='rewind';this.back=.4;this.holding=true;this.emit('rewind')}}
}
