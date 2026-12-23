/* 1983: 320 x 240, sixteen colours, square pixels, no scrolling. */
import {plats,climbs,items} from './level.js';
import {glyphs} from './font.js';
export const C={k:'#000000',w:'#ffffff',g:'#b0b0b8',b:'#1c84b8',B:'#0c4c78',c:'#58e8f0',y:'#f0c820',Y:'#a87808',
  p:'#ff78c8',l:'#c8a0ff',v:'#a050f0',u:'#5078ff',G:'#30e040',r:'#f03838',o:'#ff8c28',d:'#3a1048'};
const RAIN=['r','o','y','G','c','u','v'];
export const S={
stand:['..www...','..wgw...','..www...','...w....','..www...','.wwwww..','.w.w.w..','.w.g.w..','...w....','..w.w...','..w.w...','.ww.ww..'],
run0: ['...www..','...wwg..','...www..','...w....','..www...','.w.www..','w..w..w.','...g....','..www...','.w...w..','w.....w.','w.....ww'],
run1: ['...www..','...wwg..','...www..','...w....','...ww...','..www...','..w.ww..','...g....','...ww...','...ww...','..w.w...','..w.ww..'],
jump: ['w.www..w','w.wwg..w','.wwww.w.','...w.w..','..www...','...ww...','...w....','...g....','..wwww..','.w...w..','w....w..','w.....w.'],
climb0:['..www.w.','..www.w.','..www.w.','.w.w.w..','w.www...','w..w....','...w....','...g....','..w.w...','..w.ww..','..w..w..','.ww.....'],
flat: ['........','........','........','........','........','........','........','........','.w....w.','.ww..w..','wwwwgwww','wwwwgwww'],
mini: ['.www.','.www.','..w..','wwwww','..w..','.w.w.','.w.w.'],
nut0: ['..ppp..','.pldlp.','plddd.p','pdddddp','p.dddlp','.pldlp.','..ppp..'],
nut1: ['..lwl..','.lpdpl.','lpdddpl','wdddddw','lpdddpl','.lpdpl.','..lwl..'],
nut2: ['..plp..','.lddpl.','pdddddp','ldddddl','pdddddp','.lpddl.','..pwp..'],
};
S.climb1=S.climb0.map(r=>[...r].reverse().join(''));

export function era1(canvas){
const g=canvas.getContext('2d');
const mk=()=>{const c=document.createElement('canvas');c.width=320;c.height=240;return c};
let ctx=g,clock=0,pop=null;
const box=(x,y,w,h,c)=>{ctx.fillStyle=C[c]||c;ctx.fillRect(x|0,y|0,w,h)};
function spr(name,x,y,flip,rot=0,tint){
  const m=S[name],h=m.length,w=m[0].length;x=Math.round(x);y=Math.round(y);
  for(let r=0;r<h;r++)for(let c=0;c<w;c++){
    const ch=m[r][c];if(ch==='.')continue;
    let a=flip?w-1-c:c,b=r;
    for(let q=0;q<rot;q++){const t=a;a=h-1-b;b=t;if(q%2)a=a-(h-w)}
    box(x+a,y+b,1,1,tint||ch);
  }
}
function text(s,x,y,col,k=1,rows){glyphs(s,0,0,(a,b,r)=>box(x+a*k,y+b*k,k,k,rows?rows(r):col))}
const mid=(s,y,col,k=1,rows)=>text(s,160-(s.length*6-1)*k/2,y,col,k,rows);
function girder(x0,x1,y,h=5){
  box(x0,y,x1-x0,1,'b');box(x0,y+h-1,x1-x0,1,'b');
  for(let x=x0;x<x1;x++)if(x%5===0||x===x0||x===x1-1)box(x,y+1,1,h-2,x%5?'b':'B');
}
function ladder(l){
  if(l.chain){for(let y=l.t;y<l.b;y+=4){box(l.x-1,y,3,1,'u');box(l.x-1,y+1,1,1,'u');box(l.x+1,y+1,1,1,'u');box(l.x-1,y+2,3,1,'u');box(l.x,y+3,1,1,'b')}return}
  for(let y=l.t;y<l.b;y++){
    const a=y%2?'y':'Y';
    box(l.x-5,y,1,1,a);box(l.x-4,y,1,1,'y');box(l.x+3,y,1,1,'y');box(l.x+4,y,1,1,a);
    if((y-l.t)%4===2)box(l.x-3,y,6,1,'y');
  }
}
const levelImg=mk();ctx=levelImg.getContext('2d');
for(const p of plats)for(const c of p.c)girder(c[0],c[1],c[2],c[2]===206?8:5);
climbs.forEach(ladder);ctx=g;
const pad=(n,w)=>String(n).padStart(w,'0');
function banner(rows,y){const h=rows.length*13+7;box(90,y,140,h,'k');box(90,y,140,1,'G');box(90,y+h-1,140,1,'G');rows.forEach(([s,c],i)=>mid(s,y+7+i*13,c))}
function dart(d){
  const hot=d.st!=='drift';
  if(d.st==='dash')for(let i=1;i<5;i++)box(d.x-1-d.ax*i*3,d.y-1-d.ay*i*3,2,2,i<3?'o':'r');
  box(d.x-1,d.y-1,3,3,d.st==='lock'?(d.t*20%2<1?'w':'r'):hot?'w':(clock*5%2<1?'G':'y'));
}
return{
  w:320,h:240,
  on(e){if(e.t==='get')pop={t:.6,x:e.x,y:e.y}},
  frame(sim,dt,ui){
    clock+=dt;const p=sim.p;
    box(0,0,320,240,'k');g.drawImage(levelImg,0,0);
    items.forEach((it,i)=>{if(!sim.got[i])spr('nut'+((clock*6+i|0)%3),it.x-3,it.y-3)});
    if(sim.dart)dart(sim.dart);
    if(sim.mode==='dead'||sim.mode==='over'){
      const f=sim.fall;
      if(f.rest){spr('flat',p.x-4,p.y-12);if(clock*3%1<.6)for(const a of[-6,0,6])box(p.x+a,p.y-13-(a?0:3),1,1,'y')}
      else spr('jump',p.x-4,p.y-12,false,(f.rot|0)%4);
    }else{
      let s='stand';
      if(p.st==='climb')s=(p.anim|0)%2?'climb1':'climb0';else if(p.st==='air')s='jump';else if(p.vx)s=['run0','run1'][(p.anim|0)%2];
      spr(s,p.x-4,p.y-12,p.face<0);
    }
    if(pop&&(pop.t-=dt)>0)text('100',pop.x-9,pop.y-14+pop.t*10,'y');
    box(0,216,320,24,'k');box(0,216,320,1,'G');
    for(let i=0;i<Math.min(8,sim.lives);i++)spr('mini',8+i*8,220);
    text('PLAYER 1',84,220,'v');text('LEVEL 01',160,220,'u');text('1983',284,220,'c');
    text('FIRST SHIFT',8,230,'l');text('SCORE',104,230,'G');text(pad(sim.score,6),140,230,'w');
    text('BONUS',226,230,'c');text(pad(sim.bonus,4),262,230,sim.bonus>0?'w':'r');
    if(ui.intro>0)banner([['LEVEL 01','c'],['FIRST SHIFT','w'],['GET READY',clock*3%1<.6?'y':'k']],94);
    if(sim.mode==='clear'&&sim.t>.2)banner([['LEVEL COMPLETE!',RAIN[Math.floor(clock*8)%7]],['BONUS '+pad(sim.bonus,4),'c'],['SCORE '+pad(sim.final,6),'w']],94);
    if(sim.mode==='over')mid('GAME OVER',90,'r',4);
  }};
}
