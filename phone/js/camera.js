/* Third-person camera shared by the 3D eras. Works in metres. */
import {plats,ramp,wx,wy,wz,M} from './level.js';
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function makeCam(){
  return{yaw:Math.PI,pitch:.2,idle:9,x:0,y:0,z:0,tx:0,ty:0,tz:0,fresh:true,dist:5.4,sway:0,
    look(dx,dy){this.yaw-=dx;this.pitch=Math.max(-.45,Math.min(1.2,this.pitch+dy));this.idle=0},
    update(sim,dt,o){
      const p=sim.p;this.idle+=dt;
      const climbing=p.st==='climb',v=Math.hypot(p.vx,p.vz);
      if(o.lock){this.yaw=this.fresh?p.yaw:this.yaw+ang(p.yaw-this.yaw)*Math.min(1,dt*18);this.pitch=o.pitch}
      else if(this.idle>1.1&&sim.mode!=='rewind'){
        if(climbing){this.yaw+=ang(p.yaw+(o.tilt||.35)-this.yaw)*Math.min(1,dt*2.2);this.pitch+=(.1-this.pitch)*Math.min(1,dt*2)}
        else if(v>12){const d=ang(Math.atan2(p.vx,p.vz)-this.yaw);this.yaw+=Math.sin(d)*Math.min(1,dt*(o.follow||1.5));this.pitch+=((o.pitch??.2)-this.pitch)*Math.min(1,dt*.8)}
      }
      const lift=p.st==='air'&&sim.mode==='play'?Math.max(0,wy(p.y)-wy(p.base)):0; // follow under half of a jump, so the view stays below the deck above
      const X=wx(p.x),Y=wy(p.y)-lift*.58+(o.up||1.45),Z=wz(p.z),k=this.fresh?1:Math.min(1,dt*(o.stiff||12)),ky=this.fresh?1:Math.min(1,dt*(p.st==='air'?6:8));
      this.tx+=(X-this.tx)*k;this.ty+=(Y-this.ty)*ky;this.tz+=(Z-this.tz)*k;
      let D=(o.dist||this.dist)*(climbing?1.05:1)+(o.breathe?v*.006:0);
      const c=Math.cos(this.pitch),dx=-Math.sin(this.yaw)*c,dz=-Math.cos(this.yaw)*c,dy=Math.sin(this.pitch);
      // stay under the deck above and over the deck below
      for(let s=1;s<=10;s++){
        const q=D*s/10,cx=this.tx+dx*q,cy=this.ty+dy*q,cz=this.tz+dz*q,lx=cx/M+160,lz=cz/M;
        if(Math.abs(lz)>sim.era.half+4)break;
        let bad=false;for(const f of plats){const r=ramp(f,lx);if(r===null)continue;if(sim.era.frame==='twin'&&f.cross!=='solid'&&Math.abs(lz)<sim.era.gap-2)continue;const h=wy(r);if(Math.abs(this.ty-h+.4)<1)continue; // jumping up through a deck
          if(cy>h-1&&cy<h+.35){bad=true;break}}
        if(bad){D=Math.max(2,q-D/10);break}
      }
      this.cur=this.fresh?D:this.cur+(D-this.cur)*Math.min(1,dt*(D<this.cur?14:3));
      this.x=this.tx+dx*this.cur;this.y=this.ty+dy*this.cur;this.z=this.tz+dz*this.cur;this.fresh=false;
    }};
}
