/* Thumb controls for the phone page: a stick that appears wherever the left thumb lands, and a jump button.
   It writes to `pad` (x right, y down, -1 to 1) and calls down('j') / up('j') like the Space bar does. */
export function makeTouch({stage,down,up,wake,live,flat,turn}){
  const $=id=>document.getElementById(id),zone=$('tzone'),stick=$('tstick'),nub=$('tnub'),jump=$('tjump'),right=$('tright'),R=50;
  const pad={x:0,y:0};let id=null,ox=0,oy=0,axis='',jid=null,look=null;
  const show=(x,y)=>{nub.style.transform=`translate(${x}px,${y}px)`};
  function move(e){
    let dx=e.clientX-ox,dy=e.clientY-oy,d=Math.hypot(dx,dy);
    if(d>R*1.25){const k=(d-R*1.25)/d;ox+=dx*k;oy+=dy*k;place();dx=e.clientX-ox;dy=e.clientY-oy;d=Math.hypot(dx,dy)} // the stick follows a thumb that wanders
    const c=Math.min(1,R/(d||1));show(dx*c,dy*c);
    const x=dx/R,y=dy/R,m=Math.hypot(x,y);
    if(m<.24){pad.x=pad.y=0;axis='';return}
    if(flat()){ // 2D: one direction at a time, so climbing never slides you off the ladder; it leans towards the one in use
      const ax=Math.abs(x)*(axis==='x'?1.25:1),ay=Math.abs(y)*(axis==='y'?1.25:1);
      axis=ax>=ay?'x':'y';pad.x=axis==='x'?Math.sign(x):0;pad.y=axis==='y'?Math.sign(y):0;return}
    const soft=(v,z)=>Math.sign(v)*Math.min(1,Math.max(0,(Math.abs(v)-z)/(.95-z)));
    pad.x=Math.sign(x)*Math.abs(soft(x,.24))**1.5;pad.y=soft(y,.2); // 3D: a thumb that is nearly straight up runs straight
  }
  const place=()=>{const b=stage.getBoundingClientRect();stick.style.left=ox-b.left+'px';stick.style.top=oy-b.top+'px'};
  const endStick=()=>{id=null;axis='';pad.x=pad.y=0;stick.classList.remove('on');stick.style.left=stick.style.top='';show(0,0)};
  zone.addEventListener('pointerdown',e=>{e.preventDefault();wake();if(id!==null)return;id=e.pointerId;try{zone.setPointerCapture(id)}catch{}
    const b=stage.getBoundingClientRect(),m=R+6;ox=Math.max(b.left+m,e.clientX);oy=Math.min(b.bottom-m,Math.max(b.top+m,e.clientY));place();stick.classList.add('on');move(e)});
  zone.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e)});
  for(const n of['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(n,e=>{if(e.pointerId===id)endStick()});
  // right thumb: the button always jumps; around it, a tap jumps in the 2D eras and a drag turns in the 3D ones
  const press=e=>{e.preventDefault();wake();if(jid!==null)return;jid=e.pointerId;jump.classList.add('on');try{e.currentTarget.setPointerCapture(jid)}catch{}down('j')};
  const lift=e=>{if(e.pointerId===jid){jid=null;jump.classList.remove('on');up('j')}};
  jump.addEventListener('pointerdown',press);
  right.addEventListener('pointerdown',e=>{if(flat()){press(e);return}e.preventDefault();wake();if(look)return;look={id:e.pointerId,x:e.clientX,y:e.clientY};try{right.setPointerCapture(e.pointerId)}catch{}});
  right.addEventListener('pointermove',e=>{if(look?.id!==e.pointerId)return;if(live())turn(e.clientX-look.x,e.clientY-look.y);look.x=e.clientX;look.y=e.clientY});
  for(const el of[jump,right])for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,e=>{lift(e);if(look?.id===e.pointerId)look=null});
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('resize',endStick);
  return{pad,release(){pad.x=pad.y=0;axis='';jid=look=null;jump.classList.remove('on')}}; // a thumb still down picks up again on its next move
}
export const buzz=p=>{try{navigator.vibrate?.(p)}catch{}};
