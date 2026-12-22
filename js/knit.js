/* Knitting: a chart of letters, one per stitch, drawn as rows of little Vs. The jumper and the Christmas card share it. */
import {glyphs} from './font.js';
export const WOOL={r:'#c4161f',w:'#f4efe2',g:'#1c7a3c',y:'#f2bf38',d:'#8e0f18'};
export function knit(chart,sx,sy,wool=WOOL){
  const H=chart.length,W=chart[0].length,c=document.createElement('canvas');c.width=Math.round(W*sx);c.height=Math.round(H*sy);const g=c.getContext('2d');
  const shade=(h,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
  g.fillStyle=shade(wool.r,.42);g.fillRect(0,0,c.width,c.height);
  for(let y=H-1;y>=0;y--)for(let x=0;x<W;x++){
    const k=wool[chart[y][x]]||wool.r,X=x*sx,Y=y*sy,j=.94+((x*7+y*13)%5)*.03;
    for(const s of[-1,1]){g.save();g.translate(X+sx*(.5+s*.235),Y+sy*.42);g.rotate(s*.42);
      g.fillStyle=shade(k,.68*j);g.beginPath();g.ellipse(0,sy*.06,sx*.27,sy*.72,0,0,7);g.fill();
      g.fillStyle=shade(k,j);g.beginPath();g.ellipse(-sx*.03,0,sx*.21,sy*.64,0,0,7);g.fill();
      if(sx>5){g.fillStyle=shade(k,1.13*j);g.beginPath();g.ellipse(-sx*.07,-sy*.06,sx*.07,sy*.45,0,0,7);g.fill()}g.restore()}
  }
  return c;
}
const DEER=['w.w.w..........','w.www..........','.ww............','..www..........','ywwwww.........','.wwwww.......w.','...www......ww.','...wwwwwwwwww..','...wwwwwwwwww..','...wwwwwwwwww..','...www....www..','...w.w....w.w..','...w.w....w.w..','...w.w....w.w..'];
const TREE=['....y....','....g....','...ggg...','....g....','...ggg...','..ggggg..','...ggg...','..ggggg..','.ggggggg.','ggggggggg','....w....','....w....'];
const FLAKE=['w.w','.w.','w.w'];
/* the body of the jumper: a reindeer front and back, firs at the sides */
export function jumper(){
  const W=64,H=42,m=Array.from({length:H},()=>Array(W).fill('r')),put=(x,y,c)=>{if(y>=0&&y<H)m[y][((x%W)+W)%W]=c};
  const map=(q,cx,y)=>q.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.')put(cx-(r.length>>1)+i,y+j,c)}));
  for(let x=0;x<W;x++){for(const y of[0,1])put(x,y,x%2?'g':'r');for(const y of[37,38,39,40,41])put(x,y,x%2?'g':'d');
    if(x%4===0){put(x,4,'w');put(x,10,'w');put(x,28,'w');put(x,35,'w')}
    const z=Math.abs((x+4)%8-4);put(x,5+z,'g');put(x,6+z,'g');if(x%8===4)put(x,5,'y');
    put(x,30+Math.abs((x+3)%6-3),'g');put(x,31+Math.abs((x+3)%6-3),'g');if(x%6===0)put(x,30,'w')}
  for(const c of[0,32]){map(DEER,c,12);map(TREE,c+16,13);map(FLAKE,c+9,14);map(FLAKE,c-9,14);map(FLAKE,c+9,22)}
  return m;
}
export function sleeve(){
  const W=16,H=16,m=Array.from({length:H},()=>Array(W).fill('r'));
  for(let x=0;x<W;x++){if(x%4===0)m[1][x]=m[7][x]='w';m[3+Math.abs((x+4)%8-4)>>0][x]='g';if(x%8===0){m[11][x]='w'}if(x%8===4)m[14][x]='w'}
  return m;
}
/* words in the 1983 lettering, knitted */
export function banner(lines,W,pad=3,gap=3){
  const H=pad*2+lines.length*7+(lines.length-1)*gap,m=Array.from({length:H},()=>Array(W).fill('r'));
  lines.forEach((s,i)=>glyphs(s,Math.round((W-s.length*6+1)/2),pad+i*(7+gap),(x,y)=>{if(m[y]&&x>=0&&x<W)m[y][x]='w'}));
  return m;
}
