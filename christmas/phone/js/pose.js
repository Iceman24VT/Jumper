/* One set of joint angles drives the hero in 1991, 1996, 2006 and 2026.
   0 hangs straight down, positive swings forward, knees bend negative. */
const S=Math.sin,C=Math.cos;
const POSE={lean:0,bob:0,tl:0,tr:0,kl:0,kr:0,al:0,ar:0,el:0,er:0,head:0,spread:.12};
export function pose(sim,t){
  const p=sim.p,o={...POSE};
  if(sim.mode==='dead'||sim.mode==='over'){const r=sim.fall.rot;return{...o,dead:true,tl:.8+S(r)*.4,tr:-.3,kl:-.9,kr:-.4,al:2.4+S(r*2)*.5,ar:2+C(r*2)*.5,el:.4,er:.5,spread:.7,head:-.3}}
  if(p.st==='climb'){
    const s=S(p.anim*Math.PI/1.6);
    return{...o,climb:true,lean:.05,tl:.95+.45*s,tr:.95-.45*s,kl:-1.5-.4*s,kr:-1.5+.4*s,al:2.35+.4*s,ar:2.35-.4*s,el:.5-.3*s,er:.5+.3*s,spread:.16,bob:Math.abs(s)*.03};
  }
  if(p.st==='hang'){
    const k=p.pull||0,a=S(k*Math.PI);
    return{...o,hang:true,lean:.08+.55*a,al:2.95-2.4*k,ar:2.95-2.4*k,el:.15+1.2*a,er:.15+1.2*a,tl:.1+1.35*a,tr:.05+.35*a,kl:-.3-1.2*a,kr:-.5-.4*a,spread:.12,head:-.25*(1-k)};
  }
  if(p.st==='air'){
    const up=Math.max(-1,Math.min(1,-p.vy/150)),k=(up+1)/2;
    return{...o,lean:.12+.12*k,tl:1.15*k+.35,tr:-.55*k+.15,kl:-1.45*k-.35,kr:-.9*k-.45,al:-.7+2.2*(1-k),ar:1.5+.6*(1-k),el:.9,er:.5,spread:.2+.45*(1-k),head:-.1*k};
  }
  const v=Math.min(1,Math.hypot(p.vx,p.vz)/54);
  if(v>.05){
    const f=p.anim*Math.PI/2,a=S(f),b=S(f+Math.PI),A=.95*v+.05;
    const knee=q=>-(.25+1.25*Math.max(0,C(q)))*v-.05;
    Object.assign(o,{lean:.2*v,bob:Math.abs(C(f))*.05*v,tl:A*a+.18*v,tr:A*b+.18*v,kl:knee(f),kr:knee(f+Math.PI),al:-.85*v*a,ar:-.85*v*b,el:1.35*v+.1,er:1.35*v+.1,twist:a*.18*v,head:-.08});
  }else{
    const b=S(t*2.1);
    Object.assign(o,{al:.06+b*.03,ar:-.04-b*.03,el:.22,er:.24,bob:b*.006,tl:.05,tr:-.06,kl:-.06,kr:-.03,head:S(t*.6)*.05,look:S(t*.45)*.5});
  }
  if(sim.mode==='clear'&&v<=.05)Object.assign(o,{ar:2.75,er:.35+.35*S(t*7),spread:.3,head:.06,look:0}); // a wave once every present is safe
  if(p.landed>0){const q=Math.min(1,p.landed/.18)*(p.landed>.2?1:.55);o.tl+=.75*q;o.tr+=.6*q;o.kl-=1.4*q;o.kr-=1.3*q;o.lean+=.35*q;o.crouch=q*.2}
  return o;
}
