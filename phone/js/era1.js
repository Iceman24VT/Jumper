/* 1983: 320 x 240, sixteen colours, square pixels, no scrolling. */
import {plats,climbs,items} from './level.js';
import {glyphs} from './font.js';
import {sleigh,flakes,tree} from './xmas2d.js';
export const C={k:'#000000',w:'#ffffff',g:'#b0b0b8',b:'#1c84b8',B:'#0c4c78',c:'#58e8f0',y:'#f0c820',Y:'#a87808',
  p:'#ff78c8',l:'#c8a0ff',v:'#a050f0',u:'#5078ff',G:'#30e040',r:'#f03838',o:'#ff8c28',d:'#3a1048',e:'#20a048',E:'#0c5828',n:'#a86030'};
const RAIN=['r','w','G','y'];
export const BULB=['r','y','G','u'];
export const S={
stand:['..www...','..wgw...','..www...','...w....','..www...','.wwwww..','.w.w.w..','.w.g.w..','...w....','..w.w...','..w.w...','.ww.ww..'],
run0: ['...www..','...wwg..','...www..','...w....','..www...','.w.www..','w..w..w.','...g....','..www...','.w...w..','w.....w.','w.....ww'],
run1: ['...www..','...wwg..','...www..','...w....','...ww...','..www...','..w.ww..','...g....','...ww...','...ww...','..w.w...','..w.ww..'],
jump: ['w.www..w','w.wwg..w','.wwww.w.','...w.w..','..www...','...ww...','...w....','...g....','..wwww..','.w...w..','w....w..','w.....w.'],
climb0:['..www.w.','..www.w.','..www.w.','.w.w.w..','w.www...','w..w....','...w....','...g....','..w.w...','..w.ww..','..w..w..','.ww.....'],
flat: ['........','........','........','........','........','........','........','........','.w....w.','.ww..w..','wwwwgwww','wwwwgwww'],
mini: ['.www.','.www.','..w..','wwwww','..w..','.w.w.','.w.w.'],
nut0: ['..y.y..','...y...','rrryrrr','rrryrrr','yyyyyyy','rrryrrr','rrryrrr'],
nut1: ['..r.r..','...r...','GGGrGGG','GGGrGGG','rrrrrrr','GGGrGGG','GGGrGGG'],
nut2: ['..w.w..','...w...','uuuwuuu','uuuwuuu','wwwwwww','uuuwuuu','uuuwuuu'],
deer: ['.n.n.','..nn.','nnnnn','nnnn.'],
};
/* dress the worker: a red hat with a bobble, and a red jumper with a green band */
for(const n of['stand','run0','run1','jump','climb0'])S[n]=S[n].map((r,i)=>i===0?r.replace('.www','wrrr'):i<4||i>6?r:[...r].map((c,x)=>c==='w'?(i===5&&x%2?'G':'r'):c).join(''));
S.flat[10]=S.flat[11]='wrwwgrrr';S.mini=['.rrr.','.www.','..r..','rGrGr','..r..','.w.w.','.w.w.'];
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
  box(x0,y,x1-x0,1,'w');box(x0,y+h-1,x1-x0,1,'e'); // snow lies on the top edge
  for(let x=x0;x<x1;x++){if(x%5===0||x===x0||x===x1-1)box(x,y+1,1,h-2,x%5?'e':'E');if(x*7%11<5)box(x,y+1,1,1,'w')}
}
function ladder(l){
  if(l.chain){for(let y=l.t;y<l.b;y+=4){box(l.x-1,y,3,1,'y');box(l.x-1,y+1,1,1,'y');box(l.x+1,y+1,1,1,'y');box(l.x-1,y+2,3,1,'y');box(l.x,y+3,1,1,'Y')}return}
  for(let y=l.t;y<l.b;y++){
    const a=y%4<2?'r':'w',b=(y+1)%4<2?'r':'w'; // candy canes
    box(l.x-5,y,1,1,a);box(l.x-4,y,1,1,b);box(l.x+3,y,1,1,a);box(l.x+4,y,1,1,b);
    if((y-l.t)%4===2)box(l.x-3,y,6,1,'w');
  }
}
const levelImg=mk();ctx=levelImg.getContext('2d');
for(const p of plats)for(const c of p.c)girder(c[0],c[1],c[2],c[2]===206?8:5);
const fir=tree(box,160,206,1,{trunk:'n',leaf:'e',dark:'E',snow:'w',star:'y'});
climbs.forEach(ladder);ctx=g;
/* fairy lights under every girder */
const bulbs=[];for(const p of plats)if(p.i<plats.length-1)for(const c of p.c)for(let x=c[0];x<c[1];x++)if(x%10===4)bulbs.push([x,c[2]+5+(x%20===4?1:0),bulbs.length]);
const snow=flakes(70,320,214),stars=flakes(26,320,120,11);
const pad=(n,w)=>String(n).padStart(w,'0');
function banner(rows,y){const h=rows.length*13+7;box(90,y,140,h,'k');box(90,y,140,1,'G');box(90,y+h-1,140,1,'G');rows.forEach(([s,c],i)=>mid(s,y+7+i*13,c))}
function dart(d){
  const hot=d.st!=='drift';
  // Rudolph, slipped his harness. The nose is the dart.
  if(d.st==='dash')for(let i=1;i<5;i++)box(d.x-1-d.ax*i*3,d.y-1-d.ay*i*3,2,2,i<3?'y':'r');
  const L=d.st==='drift'?d.x>160:d.ax<0;spr('deer',L?d.x+1:d.x-5,d.y-2,L);
  box(d.x-1,d.y-1,2,2,d.st==='lock'?(d.t*20%2<1?'w':'r'):hot?'w':(clock*5%2<1?'r':'o'));
}
return{
  w:320,h:240,
  on(e){if(e.t==='get')pop={t:.6,x:e.x,y:e.y}},
  frame(sim,dt,ui){
    clock+=dt;const p=sim.p;
    box(0,0,320,240,'k');
    stars(0,(x,y,k)=>{if((clock*.7+k*9)%1>.12)box(x,y,1,1,k<.5?'B':'g')});
    {const x=(clock*26)%900-90;if(x<330)sleigh((a,b,c)=>box(a,b,1,1,{b:'n',n:'Y',s:'r',g:'y'}[c]||c),x|0,14+Math.sin(clock)*3|0,clock)}
    g.drawImage(levelImg,0,0);
    for(const [x,y,i] of bulbs)if((clock*2+i*.5|0)%4)box(x,y,1,2,BULB[i%4]);
    for(const [x,y,i] of fir)if((clock*2.5+i|0)%3)box(x,y,1,1,BULB[(i*3)%4]);
    snow(clock,(x,y,k)=>box(x,y,1,1,k<.6?'g':'w'));
    items.forEach((it,i)=>{if(!sim.got[i]){spr('nut'+i%3,it.x-3,it.y-3);if((clock*1.3+i*.37)%1<.1)box(it.x+2,it.y-2,1,1,'w')}});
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
    text('CHRISTMAS EVE',8,230,'l');text('SCORE',104,230,'G');text(pad(sim.score,6),140,230,'w');
    text('BONUS',226,230,'c');text(pad(sim.bonus,4),262,230,sim.bonus>0?'w':'r');
    if(ui.intro>0)banner([['LEVEL 01','c'],['CHRISTMAS EVE','w'],['GET READY',clock*3%1<.6?'y':'k']],94);
    if(sim.mode==='clear'&&sim.t>.2)banner([['PRESENTS SAVED!',RAIN[Math.floor(clock*8)%7]],['BONUS '+pad(sim.bonus,4),'c'],['SCORE '+pad(sim.final,6),'w']],94);
    if(sim.mode==='over')mid('GAME OVER',90,'r',4);
  }};
}
