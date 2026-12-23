/* The corner map. In 2026 it is the 1983 screen itself, tracking you live, with a plan of the two frames underneath. */
import {plats,climbs,items,itemZ} from './level.js';
export const MW=320,MH=262;
export function makeMap(canvas){
  canvas.width=MW*2;canvas.height=MH*2;const g=canvas.getContext('2d');let t=0;
  const base={};
  function paint(old){
    const c=document.createElement('canvas');c.width=MW;c.height=MH;const q=c.getContext('2d');
    const B=(x,y,w,h,k)=>{q.fillStyle=k;q.fillRect(x,y,w,h)};
    for(const p of plats)for(const [a,b,y] of p.c){
      if(old){B(a,y,b-a,1,'#ffffff');B(a,y+4,b-a,1,'#20a048');for(let x=a;x<b;x++)if(x%5===0)B(x,y+1,1,3,'#0c5828')}else B(a,y,b-a,3,'#d8e4c0');
    }
    for(const l of climbs){if(old){for(let y=l.t;y<l.b;y++){if(l.chain){if(y%4<3)B(l.x-1,y,3,1,'#f0c820');continue}const k=y%4<2?'#f03838':'#ffffff';B(l.x-5,y,2,1,k);B(l.x+3,y,2,1,k);if((y-l.t)%4===2)B(l.x-3,y,6,1,'#ffffff')}}else B(l.x-1,l.t+4,2,l.b-l.t-4,'#e08080')}
    return c;
  }
  const PY=238; // plan strip
  return function draw(sim,dt,old){
    t+=dt;const im=base[old]||(base[old]=paint(old)),e=sim.era,p=sim.p,box=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),w,h)};
    g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;g.clearRect(0,0,MW,MH);
    if(old)box(0,0,MW,MH,'rgba(0,0,0,.82)');
    g.drawImage(im,0,0);
    const zy=z=>PY+z*.3;
    if(old){ // plan of the floor you are on
      const q=plats[sim.p.plat]||plats[plats.length-1];
      box(0,PY-15,MW,1,'#0c5828');
      const a=q.x0,w=q.x1-q.x0,h=Math.round(e.gap*.3),H=Math.round(e.half*.3);
      if(q.cross==='solid')box(a,PY-H,w,H*2,'#0c5828');else{box(a,PY-H,w,H-h,'#0c5828');box(a,PY+h,w,H-h,'#0c5828');for(const c of q.cross)box(c-6,PY-h,12,h*2,'#0c5828')}
    }
    const near=z=>Math.abs(z-p.z)<26;
    items.forEach((it,i)=>{if(sim.got[i])return;const z=itemZ(it,e),k=old?(near(z)?'#ffd23c':'#94701c'):'#ffe060',s=old?5:6;box(it.x-s/2,it.y-s/2,s,s,k);if(old){box(it.x-.5,it.y-s/2,1,s,'#e03030');if(Math.abs(it.y-p.y)<24)box(it.x-1.5,zy(z)-1.5,3,3,'#ffd23c')}});
    const d=sim.dart;if(d){const k=d.st==='drift'?'#c07038':t*12%2<1?'#fff':'#f03838';box(d.x-2,d.y-2,4,4,k);if(old)box(d.x-1.5,zy(d.z)-1.5,3,3,k)}
    const on=t*3%1<.75,py=Math.min(p.y,209);
    if(old){box(p.x-3,py-12,6,12,on?'#fff':'#ff5050');box(p.x-2,zy(p.z)-2,4,4,on?'#fff':'#ff5050')}
    else{g.fillStyle='#ffa030';g.beginPath();g.arc(p.x,py-7,7,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke()}
  };
}
