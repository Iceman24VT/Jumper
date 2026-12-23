/* Christmas pieces shared by the pixel-art eras, the opening and the corner map. All deterministic, nothing random per frame. */
/* a letter is a colour code, resolved by whoever draws it */
const DEER=['...b.b...','...bbb...','.....bb..','......bbn','b....bb..','bbbbbbb..','bbbbbbb..','b.b.b.b..','.b.b.b.b.'];
const DEER2=['...b.b...','...bbb...','.....bb..','......bbn','b....bb..','bbbbbbb..','bbbbbbb..','.b.b.b.b.','b...b...b'];
const SLED=['......r.......','.....rrr..y...','.....www.yyy..','....rrrr.yyyy.','s...rrrrryyyy.','ss..rrrrrssss.','.ssssssssssss.','..ssssssssss..','...g......g...','gggggggggggggg'];
const flip=m=>m.map(r=>[...r].reverse().join(''));
/* the sleigh with its team, flying right. One harness at the front is empty: Rudolph is loose in the level. */
export function sleigh(put,x,y,t,n=3){
  const map=(m,ox,oy)=>m.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.')put(ox+i,oy+j,c)}));
  map(flip(flip(SLED)).map(r=>r),x,y+2);
  for(let i=0;i<n;i++){const d=(t*7+i|0)%2;map(d?DEER:DEER2,x+18+i*12,y+(d?0:1));for(let k=0;k<3;k++)put(x+15+i*12+k,y+7,'g')}
  for(let k=0;k<7;k++)put(x+17+n*12+k,y+7+(k>4?1:0),'g'); // the empty harness
}
/* n flakes falling through a w x h window */
export function flakes(n,w,h,seed=3){
  const f=[];let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<n;i++)f.push({x:r()*w,y:r()*h,v:10+r()*22,a:r()*6.3,k:r()});
  return(t,put,ox=0,oy=0)=>{for(const q of f)put((((q.x+Math.sin(t*.8+q.a)*5-t*4*q.k-ox)%w)+w)%w,(((q.y+t*q.v-oy)%h)+h)%h,q.k)};
}
/* a decorated tree standing on (x,y); b is a filled box, k the scale. Returns where its lights are. */
export function tree(b,x,y,k,C){
  const L=[],rows=[[4,10],[4,8],[4,6],[4,4]];b(x-k,y-4*k,2*k,4*k,C.trunk);let Y=y-4*k;
  rows.forEach(([h,w],i)=>{const H=h*2;for(let j=0;j<H;j++){const v=Math.max(1,Math.round((w+1)*(1-j/H*.62)));b(x-v*k,Y-(j+1)*k,v*2*k,k,j===0?C.dark:C.leaf);b(x-v*k,Y-(j+1)*k,k,k,C.snow);if(j%3===1)b(x+(v-1)*k,Y-(j+1)*k,k,k,C.dark)}
    for(let c=-w+3;c<=w-3;c+=4)L.push([x+c*k,Y-(3+((c+w)>>2)%2)*k,L.length]);Y-=(H-2)*k});
  Y-=2*k;
  b(x-k/2,Y-5*k,k,5*k,C.star);b(x-2.5*k,Y-3.5*k,5*k,k,C.star);b(x-1.5*k,Y-2*k,3*k,k,C.star);
  return L;
}
