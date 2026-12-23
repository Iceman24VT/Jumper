/* The phone page (phone/index.html) marks its body; everything phone-only hangs off this one flag. */
export const PHONE=document.body.dataset.phone==='1';
/* Hold the frame rate by trading resolution. tick() returns a new scale when it should change. */
export function pacer(min){
  let slow=0,seen=0,cool=2000,scale=1;
  return{get scale(){return scale},reset(){slow=seen=0;scale=1},
    tick(){const now=performance.now(),f=now-seen;seen=now;if(f>1000)return false;slow+=(Math.min(f,100)-slow)*.05;cool-=f;
      if(cool<0&&slow>21&&scale>min){scale=Math.max(min,scale-.12);cool=1200;return true}return false}};
}
