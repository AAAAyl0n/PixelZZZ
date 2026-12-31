// Track a visible ground point during the crouch and the first part of
// flight. Height is purely vertical. The root, shadow and fist landing
// stay in the world's 0.78 ground plane throughout the jump.
const EtherLeap=(()=>{
 const {delta,depth,point,wrap}=EtherMoves;
 function step(v,prev,hero,old,bounds){
   const s=v.spec,t=v.time,reach=Rival.hammer.reach(true);
   if(prev<s.lock){
     const dt=Math.min(t,s.lock)-prev,f=dt/(t-prev);
     const to=delta(v.target,{x:mix(old.x,hero.x,f),y:mix(old.y,hero.y,f)});
     const k=Math.min(1,s.steer*dt/(Math.hypot(to.x,to.y)||1));
     const offset=delta(v.origin,{x:v.target.x+to.x*k,y:v.target.y+to.y*k*depth});
     const a=v.angle+cap(wrap(Math.atan2(offset.y,offset.x)-v.angle),-.63,.63);
     const q=point(v.origin,a,cap(Math.hypot(offset.x,offset.y),reach+32,s.max));
     const foot=point(q,v.angle,-reach);
     if(EtherTactics.inside(q,bounds)&&EtherTactics.inside(foot,bounds))v.target=q;
     v.locked=t>=s.lock-1e-9
   }
   if(prev<s.launch&&t>=s.launch)sound('dash',v.x,.76,1.1);
   if(prev>=s.start)return;
   const u=cap((t-s.launch)/(s.start-s.launch)),k=mix(u,ease(u),.34);
   const foot=point(v.target,v.angle,-reach);
   v.x=mix(v.origin.x,foot.x,k);v.y=mix(v.origin.y,foot.y,k);
   v.lift=4*s.height*u*(1-u);
   v.travel=EtherMoves.dist(v.origin,v)
 }
 const grid=3.4;
 function spark(g,x,y,tint,gain){
   if(gain<.02)return;
   const a=Math.round(x/grid)*grid,b=Math.round(y/grid)*grid;
   g.globalAlpha=gain*.68;g.fillStyle='#36251c';g.fillRect(a,b+grid,grid,grid);
   g.globalAlpha=gain;g.fillStyle=tint;g.fillRect(a,b,grid,grid)
 }
 function takeoff(g,v){
   const u=(v.time-v.spec.launch)/.24;
   if(u<0||u>=1)return;
   g.save();
   for(let i=0;i<16;i++){
     const d=i*2.4,f=23+u*(24+i%4*6);
     spark(g,v.origin.x+f*Math.cos(d),v.origin.y+f*depth*Math.sin(d)-u*(1-u)*75,'#e5f998',1-u)
   }
   g.restore()
 }
 // One small cut of light, only when a damaging shape actually crosses
 // a dodging player. Freeze at the crossing so the escape remains legible.
 function evade(g,mark){
   if(!mark)return;
   const u=cap((clock-mark.at)/.20);
   if(u>=1)return;
   g.save();
   for(let i=-6;i<=6;i++){
     const r=i*grid*(.6+u),a=(1-u*u)*(1-Math.abs(i)*.11);
     spark(g,mark.x+r,mark.y-r*.52,'#dcffff',a);
     if(Math.abs(i)<4)spark(g,mark.x+r*.52,mark.y+r,'#78f9ff',a)
   }
   g.restore()
 }
 return {step,takeoff,evade}
})();
