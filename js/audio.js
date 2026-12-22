/* One tune, five sound chips. Everything is synthesised, nothing is sampled. */
const TH='67 72 76 72 79:2 76 72 74 77 81 77 79:2 0:2 67 72 76 79 84:2 83 79 81 79 77 74 72:2 0:2 76 77 79 76 81:2 79 77 76 74 72 74 76:2 67:2 69 72 77 76 74 71 67 71 72 76 79 84 72:2 0:2';
const CH='C C F G C C F C C F C G F G C C'.split(' ');
const MEL=[];{let t=0;for(const n of TH.split(' ')){const [m,b=1]=n.split(':').map(Number);if(m)MEL[t]=[m,b];t+=b}}
const MAJ=[0,2,4,5,7,9,11],ROOT={C:48,F:53,G:55};
/* the later eras play the same tune a third lower, which turns it minor */
const minor=m=>{const i=MAJ.indexOf(m%12)-2+7*Math.floor(m/12);return MAJ[((i%7)+7)%7]+12*Math.floor(i/7)};
const hz=m=>440*2**((m-69)/12);
export function makeAudio(){
  let ac=null,out,wet,noiseBuf,era=1,on=true,timer=0,step=0,next=0,playing=false,fallN=null,heat=0,danger=0,duck;
  function unlock(){
    if(!ac){
      try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
      const comp=ac.createDynamicsCompressor();comp.connect(ac.destination);
      out=ac.createGain();out.gain.value=on?.5:0;out.connect(comp);
      duck=ac.createGain();duck.connect(out);
      noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      const ir=ac.createBuffer(2,ac.sampleRate*2.6,ac.sampleRate);
      for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*(1-i/q.length)**3.2}
      const cv=ac.createConvolver();cv.buffer=ir;wet=ac.createGain();wet.gain.value=.35;wet.connect(cv);cv.connect(out);
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{});
  }
  /* one voice: oscillator (optionally frequency-modulated) through a filter with a plain envelope */
  function v(type,f0,f1,at,dur,vol,o={}){
    if(!ac)return null;const t=Math.max(ac.currentTime,at),s=ac.createOscillator(),g=ac.createGain();
    s.type=type;s.frequency.setValueAtTime(f0,t);if(f1!==f0)s.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    if(o.det)s.detune.value=o.det;
    if(o.fm){const m=ac.createOscillator(),mg=ac.createGain();m.frequency.value=f0*o.fm[0];mg.gain.setValueAtTime(f0*o.fm[1],t);mg.gain.exponentialRampToValueAtTime(f0*.05,t+dur);m.connect(mg).connect(s.frequency);m.start(t);m.stop(t+dur+.05)}
    const a=o.a??.004,r=o.r??dur*.25;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);if(o.pluck)g.gain.exponentialRampToValueAtTime(.001,t+dur);else{g.gain.setValueAtTime(vol,t+Math.max(a,dur-r));g.gain.linearRampToValueAtTime(0,t+dur)}
    let n=s;if(o.lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lp2)f.frequency.exponentialRampToValueAtTime(o.lp2,t+dur);f.Q.value=o.q||1;n.connect(f);n=f}
    n.connect(g);
    let end=g;if(o.pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=o.pan;g.connect(p);end=p}
    end.connect(o.music?duck:out);if(o.wet)end.connect(wet);
    s.start(t);s.stop(t+dur+.05);return s;
  }
  function nz(at,dur,vol,type='highpass',f=1000,o={}){
    if(!ac)return;const t=Math.max(ac.currentTime,at),s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=noiseBuf;s.loop=true;q.type=type;q.frequency.setValueAtTime(f,t);if(o.f2)q.frequency.exponentialRampToValueAtTime(o.f2,t+dur);q.Q.value=o.q||.8;
    if(o.a){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+o.a)}else g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.0008,t+dur);
    s.connect(q).connect(g).connect(o.music?duck:out);if(o.wet)g.connect(wet);s.start(t,Math.random()*.5);s.stop(t+dur+.02);
  }
  const kick=(t,k=1)=>v('sine',150,42,t,.2,.7*k,{music:1,pluck:1}),snare=(t,k=1)=>{nz(t,.14,.28*k,'highpass',1400,{music:1});v('triangle',210,120,t,.1,.3*k,{music:1,pluck:1})},hat=(t,k=1,d=.04)=>nz(t,d,.1*k,'highpass',7500,{music:1});
  /* ---------- arrangements: called once per sixteenth ---------- */
  const E8={1:.15,2:.16,3:.176,4:.24,5:.23};
  const ARR={
    1(t,i,b){ // square lead, triangle bass
      if(i%2)return;const e=i/2%64,m=MEL[e];if(m)v('square',hz(m[0]),hz(m[0]),t,m[1]*.15*.88,.09,{music:1});
      const r=ROOT[CH[e>>2]];v('triangle',hz(r+(e%2?7:0)),hz(r+(e%2?7:0)),t,.13,.22,{music:1});
    },
    2(t,i,b){ // FM brass and slap bass over a drum machine
      const e=(i>>1)%64,r=ROOT[CH[e>>2]],q=i%16;
      if(i%2===0){
        const m=MEL[e];if(m){const d=m[1]*b*.9;v('sine',hz(m[0]),hz(m[0]),t,d,.15,{fm:[1,2.2],music:1,pan:.15});v('sine',hz(m[0]+12),hz(m[0]+12),t+b*.75,d*.5,.04,{fm:[2,1],music:1,pan:-.5})}
        if(e%4===0)[0,4,7].forEach((n,k)=>v('sine',hz(r+12+n),hz(r+12+n),t,b*3.4,.045,{fm:[3,1.2],music:1,pan:(k-1)*.6}));
      }
      if([0,3,6,8,11,14].includes(q))v('sine',hz(r-12),hz(r-12),t,b*.8,.36,{fm:[1,3],music:1,pluck:1});
      if(q===0||q===6||q===10)kick(t);if(q===4||q===12)snare(t);hat(t,q%4===2?1.4:.6);
    },
    3(t,i,b){ // breakbeats, warm pads, a flute-ish lead every other pass
      const e=(i>>1)%64,r=ROOT[CH[e>>2]],q=i%32,s=b/2;
      if(i%2===0&&e%4===0)[0,4,7,11].forEach((n,k)=>v('sawtooth',hz(r+n),hz(r+n),t,b*4.1,.032,{lp:900,a:.12,r:.3,wet:1,music:1,pan:(k-1.5)*.5}));
      if([0,10,16,20,26].includes(q))kick(t,.9);if([4,12,20,28].includes(q%32))snare(t,.8);if([7,9,15,23,25,31].includes(q))snare(t+s*.02,.28);hat(t,q%2?.4:.9);
      if([0,6,12,16,22].includes(q))v('triangle',hz(r-12),hz(r-12),t,b*.9,.42,{music:1});
      const m=i%2===0&&MEL[e];if(m&&(i>>7)%2===0)v('triangle',hz(m[0]),hz(m[0]),t,m[1]*b*.95,.15,{wet:1,music:1,a:.02,lp:2600});
    },
    4(t,i,b){ // big drums, low strings, the tune gone minor and serious
      const e=(i>>1)%64,r=minor(ROOT[CH[e>>2]]),q=i%16;
      if(i%2===0&&e%4===0){[0,7,12,15].forEach((n,k)=>[-7,7].forEach(d=>v('sawtooth',hz(r-12+n),hz(r-12+n),t,b*4.2,.03,{lp:620+heat*700,a:.2,r:.4,det:d,wet:1,music:1,pan:(k-1.5)*.4})))}
      if(q%2===0)v('sawtooth',hz(r-12),hz(r-12),t,b*.42,.09,{lp:900,lp2:200,music:1,pluck:1});
      if(q===0||q===10){v('sine',90,32,t,.6,.8,{music:1,pluck:1,wet:1});nz(t,.25,.12,'lowpass',500,{music:1,wet:1})}if(q===8)nz(t,.4,.12,'bandpass',900,{music:1,wet:1});
      const m=i%2===0&&MEL[e];if(m)[-6,6].forEach(d=>v('sawtooth',hz(minor(m[0])-12),hz(minor(m[0])-12),t,m[1]*b,.05,{lp:1500,a:.05,det:d,wet:1,music:1}));
    },
    5(t,i,b){ // adaptive: layers arrive with the washers, the pulse tightens with the drone
      const e=(i>>1)%64,r=minor(ROOT[CH[e>>2]]),q=i%16;
      if(i%2===0&&e%4===0)[0,7,14,15,19].forEach((n,k)=>v('sawtooth',hz(r+n-12),hz(r+n-12),t,b*4.6,.022,{lp:480+heat*900,a:.5,r:.9,det:(k-2)*5,wet:1,music:1,pan:(k-2)*.4}));
      const m=i%2===0&&MEL[e];
      if(m)v('sine',hz(minor(m[0])+12),hz(minor(m[0])+12),t,m[1]*b*1.6,.085,{fm:[3.01,.7],pluck:1,wet:1,music:1,pan:Math.sin(e)*.4});
      if(heat>.15&&q%2===0)v('triangle',hz(r+[0,7,12,15,19,15,12,7][q/2]),hz(r+[0,7,12,15,19,15,12,7][q/2]),t,b*.7,.05+heat*.05,{pluck:1,wet:1,music:1,pan:q%4?.5:-.5});
      if(heat>.35||danger){if(q%8===0)v('sine',95,38,t,.35,.6,{music:1,pluck:1});if(q===8)nz(t,.22,.1,'bandpass',1800,{music:1,wet:1})}
      if(heat>.6||danger)hat(t,q%4===2?1:.45,.03);
      if(danger&&q%2===0)v('sawtooth',hz(r-24),hz(r-24),t,b*.5,.16,{lp:700,lp2:120,music:1,pluck:1});
    },
  };
  function pump(){
    if(!ac||!playing||ac.state!=='running')return;
    if(next<ac.currentTime)next=ac.currentTime+.05;
    while(next<ac.currentTime+.22){ARR[era](next,step,E8[era]);next+=E8[era]/2;step++}
  }
  const stop=n=>{try{n&&n.stop()}catch(e){}};
  const seq=(str,b,type,vol,o={})=>{let t=ac.currentTime;for(const n of str.split(' ')){const [m,k=1]=n.split(':').map(Number);if(m)v(type,hz(m),hz(m),t,k*b*.9,vol,o);t+=k*b}};
  const o5={wet:1};
  const fx={
    step(d){const t=0;if(era===1)v('square',d.n?150:110,d.n?150:110,t,.03,.1);else if(era===2)nz(t,.03,.07,'bandpass',900);else{nz(t,.05,era===3?.12:.1,'bandpass',d.n?1500:1200,{q:2,wet:era>3});v('sine',d.n?420:380,300,t,.07,.05,{fm:[2.7,1.5],pluck:1,wet:era>3})}},
    climb(d){const t=0;if(era===1)v('triangle',d.n?330:262,d.n?349:277,t,.045,.3);else v('sine',d.n?760:680,600,t,.09,.07,{fm:[2.4,1.6],pluck:1,wet:era>3})},
    grab(){},
    jump(){const t=0;if(era===1)v('square',180,720,t,.24,.12);else if(era===2)v('sine',240,820,t,.22,.2,{fm:[1,1]});else if(era===3)v('triangle',220,560,t,.18,.22);else nz(t,.22,.12,'bandpass',500,{f2:1700,wet:1})},
    land(d){const t=0;if(era<3)nz(t,.04,.1);else{v('sine',120,50,t,.16,d.hard?.6:.3,{pluck:1});nz(t,.1,d.hard?.25:.1,'lowpass',1400,{wet:1})}},
    fall(){stop(fallN);fallN=era<3?v('triangle',760,120,0,.7,.25):null;if(era>=3)nz(0,.9,.12,'bandpass',300,{f2:1500,a:.5,wet:1})},
    get(){const t=ac.currentTime;if(era===1){v('square',1047,1047,t,.05,.14);v('square',1319,1319,t+.05,.05,.14);v('square',1760,1760,t+.1,.1,.14)}
      else if(era===2)[1319,1760,2637].forEach((f,i)=>v('sine',f,f,t+i*.05,.25,.13,{fm:[2,1],pluck:1}));
      else [76,81,88,93].forEach((m,i)=>v('sine',hz(m),hz(m),t+i*.045,.6,.11,{fm:[3,.6],pluck:1,wet:1}))},
    dart(){if(era<3)v('triangle',900,960,0,.05,.15);else v('sawtooth',90,130,0,1.4,.05,{lp:900,a:.6,r:.6,wet:1})},
    lock(){const t=ac.currentTime;if(era<3){v('square',2100,2100,t,.05,.1);v('square',2600,2600,t+.08,.05,.1);v('square',1500,3400,t+.16,.3,.08)}
      else for(let i=0;i<6;i++)v('square',1400,1400,t+i*.13-i*i*.006,.05,.07,{lp:3000,wet:1})},
    dash(){if(era>1)nz(0,.7,.25,'bandpass',2400,{f2:300,wet:era>2})},
    bonk(d){v('square',240-d.n*22,90,0,.09,.14);nz(0,.06,.15)},
    death(){stop(fallN);const t=ac.currentTime;duck.gain.setTargetAtTime(.15,t,.05);duck.gain.setTargetAtTime(1,t+1.6,.4);
      if(era<4)seq('60:3 60:2 60 60:3 63:2 62 62:2 60 60:2 59 60:3',.06,era===1?'square':'triangle',era===1?.13:.22);else{v('sine',70,28,0,1.4,.7,{pluck:1,wet:1});nz(0,.6,.2,'lowpass',900,{wet:1})}},
    ledge(){v('sine',140,60,0,.14,.4,{pluck:1});nz(0,.12,.16,'bandpass',900,{q:1.5,wet:1});nz(.3,.3,.08,'bandpass',500,{f2:1400,a:.2,wet:1})},
    near(){if(era!==4)return;const t=ac.currentTime;duck.gain.setTargetAtTime(.25,t,.03);duck.gain.setTargetAtTime(1,t+1,.25);v('sine',420,38,t,1.2,.55,{wet:1});nz(t,1.1,.2,'lowpass',2400,{f2:140,wet:1});v('sine',38,90,t+.95,.35,.4,{pluck:1})},
    rewind(){nz(0,.9,.14,'bandpass',500,{f2:4200,q:4,a:.3,wet:1});v('sawtooth',120,900,0,.8,.05,{lp:1600,wet:1})},
    respawn(){if(era>3)v('sine',880,880,0,.5,.08,{fm:[2,.6],pluck:1,wet:1})},
    clear(){const t=ac.currentTime;stop(fallN);playing=false;const ty=era===1?'square':era===2?'sine':'triangle',o=era===2?{fm:[1,2]}:era>2?{wet:1}:{};
      seq('72 72 72 76:2 79 0 76 79 84:3 0 83 84 86 88:4',.1,ty,era===1?.12:.22,o);seq('48:3 52:3 0 55:3 60:3 0 55:3 60:4',.1,'triangle',.25,o)},
    over(){playing=false;seq('67:2 65:2 63:2 62:2 60:4 55:4',.12,era===1?'square':'triangle',.15)},
    morph(){nz(0,1,.12,'bandpass',300,{f2:5000,q:3,a:.5,wet:1});[48,55,60,67,72,79].forEach((m,i)=>v('triangle',hz(m),hz(m),ac.currentTime+i*.09,.7,.1,{wet:1,pluck:1}))},
  };
  return{
    unlock,
    era(n){era=n;step=0;next=0},
    music(b){playing=b;if(b&&!timer)timer=setInterval(pump,50)},
    mood(h,d){heat=h;danger=d},
    fx(n,d={}){if(ac&&on&&fx[n])try{fx[n](d)}catch(e){}},
    mute(m){on=!m;if(out)out.gain.value=on?.5:0},
    pause(b){if(ac)b?ac.suspend():ac.resume()},
  };
}
