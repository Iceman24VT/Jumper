/* The one level every era shares. Units are 1983 pixels: x to the right, y DOWN, z towards the viewer.
   The 2D eras use only x and y. The 3D eras give the same elevation real depth. */
const mir=pts=>pts.map(([x,y])=>[320-x,y]).reverse();
export const both=a=>[...a,...a.filter(e=>e[0]!==160).map(e=>[320-e[0],...e.slice(1)])];
export const LEVEL={
  name:'Christmas Eve',start:[160,158],bonus:1500,
  half:[
    [[13,42],[42,42],[62,53],[72,53],[92,43],[134,43],[134,41],[144,41]],
    [[13,89],[51,89]],
    [[13,122],[51,122]],
    [[73,122],[91,122]],
  ],
  full:[
    [[83,79],[104,79],[146,91],[174,91],[216,79],[237,79]],
    [[112,122],[208,122]],
    [[13,175],[51,175],[112,158],[208,158],[269,175],[307,175]],
    [[13,209],[144,209],[144,206],[176,206],[176,209],[307,209]],
  ],
  ladders:[[35,36,130],[96,36,82],[160,77,122],[128,113,158],[35,166,209]],
  chains:[[82,127,147]],
  items:[[16,38],[141,34],[16,72],[77,106],[131,180],[16,204]],
};
function chunks(pts){
  const out=[];
  for(let i=1;i<pts.length;i++){
    const [x0,y0]=pts[i-1],[x1,y1]=pts[i];if(x0===x1)continue;
    const n=Math.max(1,Math.round(Math.abs(y1-y0)/2));
    for(let s=0;s<n;s++)out.push([Math.round(x0+(x1-x0)*s/n),Math.round(x0+(x1-x0)*(s+1)/n),Math.round(y0+(y1-y0)*(n>1?s/(n-1):0))]);
  }
  return out;
}
/* cross: where a twin-frame era bridges the two frames. solid: one deck, no gap between the frames. */
const CROSS=[[[24,100]],[[46]],[[46]],['solid']];
const half=LEVEL.half.map((p,i)=>({pts:p,cross:CROSS[i][0]}));
export const plats=[
  ...half,
  ...half.map(h=>({pts:mir(h.pts),cross:h.cross==='solid'?'solid':h.cross.map(x=>320-x)})),
  {pts:LEVEL.full[0],cross:[92,160,228]},
  {pts:LEVEL.full[1],cross:[160]},
  {pts:LEVEL.full[2],cross:[46,160,274]},
  {pts:LEVEL.full[3],cross:'solid'},
].map((p,i)=>{const c=chunks(p.pts);return{...p,i,c,x0:c[0][0],x1:c[c.length-1][1]}});
export const EDGE=3,BEAM=6; // toes over an edge; half-width of a bridging beam
/* stepped surface, as the 2D eras draw it */
export function surf(p,x){
  if(x<p.x0-EDGE||x>p.x1+EDGE)return null;
  for(const c of p.c)if(x<c[1])return c[2];
  return p.c[p.c.length-1][2];
}
/* smooth surface for the 3D eras */
export function ramp(p,x){
  if(x<p.x0-EDGE||x>p.x1+EDGE)return null;
  const q=p.pts;
  for(let i=1;i<q.length;i++){const [a,b]=q[i-1],[c,d]=q[i];if(a!==c&&x<c)return b+(d-b)*Math.max(0,(x-a)/(c-a))}
  return q[q.length-1][1];
}
export const climbs=[
  ...both(LEVEL.ladders).map(([x,t,b])=>({x,t,b})),
  ...both(LEVEL.chains).map(([x,t,b])=>({x,t,b,chain:true})),
].map(l=>{
  l.stops=plats.map(p=>surf(p,l.x)).filter(y=>y!==null&&y>=l.t-6&&y<=l.b).sort((a,b)=>a-b);
  l.stops3=plats.map(p=>ramp(p,l.x)).filter(y=>y!==null&&y>=l.t-6&&y<=l.b+2).sort((a,b)=>a-b);
  l.top=l.stops[0];l.bot=l.chain?l.b+9:l.stops[l.stops.length-1];
  return l;
});
const ZF=[1,-1,1,0,-1,1];
export const items=both(LEVEL.items).map(([x,y],i)=>({x,y,zf:i<6?ZF[i]:-ZF[i-6]}));

/* ---------- the five eras: what changes and what the rules of the day were ---------- */
export const ERAS=[
  {n:1,year:'1983',name:'Home computer',tag:'16 colours, one screen, seven lives',dim:2,frame:'flat',speed:1.2,lives:7,fatal:30},
  {n:2,year:'1991',name:'16-bit console',tag:'Scrolling, parallax, a proper soundtrack',dim:2,frame:'flat',speed:1.3,lives:5,fatal:30,cut:1},
  {n:3,year:'1996',name:'First 3D',tag:'Polygons, fog and a camera at your back',dim:3,frame:'single',half:14,speed:1.25,lives:5,fatal:44,cut:1},
  {n:4,year:'2006',name:'HD console',tag:'Cutscenes, bloom, slow motion',dim:3,frame:'single',half:14,speed:1.25,lives:0,fatal:52,cut:1,check:1,cine:1},
  {n:5,year:'2026',name:'Today',tag:'A rising sun, ledge grabs, time rewinds',grab:1,dim:3,frame:'twin',half:35,gap:14,speed:1.25,lives:0,fatal:52,cut:1,rewind:1},
];
export const itemZ=(it,e)=>e.dim===2?0:it.zf*(e.frame==='twin'?24:8);
/* is there deck underfoot at x,z? */
export function solid(p,x,z,e){
  if(e.dim===2)return true;
  if(e.frame==='single'||p.cross==='solid')return true;
  if(Math.abs(z)>=e.gap-EDGE)return true;
  return p.cross.some(c=>Math.abs(x-c)<=BEAM+EDGE);
}
/* world metres for the 3D eras: the player is 12 pixels, 1.8 m */
export const M=.15,wx=x=>(x-160)*M,wy=y=>(209-y)*M,wz=z=>z*M;
