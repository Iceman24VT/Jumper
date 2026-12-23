/* Procedural surfaces for the two HD eras: colour, relief and roughness drawn from noise at load. */
import {noiseField,normalMap,paint,tex} from './build.js';
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),st=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export function surfaces(N){
  const a=noiseField(N,4,6,3),b=noiseField(N,16,4,9),c=noiseField(N,3,5,21),f=noiseField(N,64,2,33);
  /* old paint on steel: chips, rust bleeding down, grime. blue/yellow/grey share it */
  const painted=(col,wear)=>{
    const h=new Float32Array(N*N),chip=new Float32Array(N*N);
    for(let i=0;i<N*N;i++){chip[i]=st(wear,wear+.035,a[i]*.6+b[i]*.4);h[i]=b[i]*.18+f[i]*.12-chip[i]*.55}
    return{
      map:tex(paint(N,(x,y,i)=>{
        const run=st(.5,.72,c[((y>>3)*N+x)%(N*N)])*st(.45,.6,a[i]);let q=mix(col.map(v=>v*(.78+.34*b[i])),[74,48,34],run*.4);
        q=mix(q,mix([92,50,28],[58,40,34],f[i]),chip[i]);return q;
      }),{srgb:1}),
      normalMap:tex(normalMap(h,N,3.2)),
      roughnessMap:tex(paint(N,(x,y,i)=>{const r=Math.max(.2,Math.min(1,.36+.3*b[i]+chip[i]*.45))*255;return[0,r,chip[i]*30]})),
    };
  };
  /* raised-lozenge walkway plate */
  const plate=()=>{
    const h=new Float32Array(N*N),k=16,s=N/k;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const cx=x/s|0,cy=y/s|0,u=(x/s%1-.5),v=(y/s%1-.5),r=(cx+cy)%2?1:-1,p=(u+v*r)*.7071,q=(v-u*r)*.7071,d=Math.hypot(p/.44,q/.12);
      h[y*N+x]=Math.max(0,1-st(.55,1,d))+b[y*N+x]*.22;
      const e=Math.min(x,y,N-x,N-y);if(e<N/110)h[y*N+x]-=.8;
    }
    return{
      map:tex(paint(N,(x,y,i)=>{const w=st(.52,.7,a[i]),t=h[i]>.6?1:0;let q=mix([58,88,108],[92,122,140],t*.6+b[i]*.4);q=mix(q,[82,62,50],w*.55);const e=Math.min(x,y,N-x,N-y);return e<N/110?mix(q,[14,20,26],.85):q.map(v=>v*(.82+.3*f[i]))}),{srgb:1}),
      normalMap:tex(normalMap(h,N,2.6)),
      roughnessMap:tex(paint(N,(x,y,i)=>[0,Math.max(.22,Math.min(1,.5+.3*b[i]-(h[i]>.6?.16:0)))*255,h[i]>.6?150:90])),
    };
  };
  const concrete=()=>{
    const h=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,e=Math.min(x,y,N-x,N-y);h[i]=a[i]*.5+f[i]*.3-(e<N/140?.7:0)-(b[i]>.78?.3:0)}
    return{map:tex(paint(N,(x,y,i)=>{const e=Math.min(x,y,N-x,N-y);const v=104+60*(a[i]-.5)+34*(f[i]-.5)-st(.5,.7,c[i])*26;return e<N/140?[38,38,40]:[v,v*.985,v*.95]}),{srgb:1}),normalMap:tex(normalMap(h,N,2.2)),roughnessMap:tex(paint(N,(x,y,i)=>[0,(.62+.3*b[i])*255,0]))};
  };
  const hazard=()=>({map:tex(paint(N,(x,y,i)=>{const s=((x+y)/N*4%1)<.5,w=st(.56,.66,a[i]*.6+b[i]*.4),q=s?[232,230,226]:[190,20,30];return mix(q.map(v=>v*(.75+.35*b[i])),[88,66,52],w*.8)}),{srgb:1}),roughnessMap:tex(paint(N,(x,y,i)=>[0,(.45+.3*b[i])*255,0]))});
  const candy=()=>({map:tex(paint(N,(x,y,i)=>{const q=((x+y)/N*3%1)<.5?[238,236,232]:[200,18,30];return q.map(v=>v*(.92+.1*b[i]))}),{srgb:1}),roughnessMap:tex(paint(N,(x,y,i)=>[0,(.2+.15*b[i])*255,0]))});
  return{green:painted([18,112,56],.64),red:painted([150,24,32],.64),candy:candy(),yellow:painted([236,180,22],.63),plate:plate(),concrete:concrete(),hazard:hazard()};
}
