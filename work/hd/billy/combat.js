// Twin pistols. Shot timing is separate from movement, facing and the
// sword combo queue. Hits resolve immediately, only the streak is visual.
const BillyFire=(()=>{
 const unit=3.4,interval=8/60,rad=Math.PI/4;
 let trails=[],showcase;
 const fresh=()=>({ages:[3,3],cool:0,next:0,heat:0,hit:1,queue:0,shots:0,up:0});
 function reset(a){
   a.guns=fresh();a.guns.yaw=(2-a.d)*rad;trails=[];showcase=null;
 }
 function aim(a){
   const q=a.riposte;
   if(q&&q.phase!=='ready'){
     const v=q.target;
     return [v.x,v.y-(v.form==='heavy'?72:56)-(v.lift||0)]
   }
   if(a.target)return a.target;
   const stick=a===hero&&AttackStick.aim;
   if(stick)return [a.x+600*stick.x,a.y-54+600*stick.y];
   const focus=lockedEnemy();
   if(focus)return [focus.x,focus.y-(focus.form==='heavy'?72:56)-(focus.lift||0)];
   if(!cursor){
     const target=joy==null&&a.guns?.lastD===a.aim?a.guns.freeAim:a.aim*rad;
     return [a.x+600*Math.cos(target),a.y-54+600*Math.sin(target)];
   }
   const [l,top,z]=fieldView(a);
   return [l+cursor[0]/z,top+cursor[1]/z];
 }
 function decorate(a,p){
   const state=a.guns,xy=aim(a),x=xy[0]-a.x,y=xy[1]-a.y;
   let angle=Math.hypot(x,y+54)>5?Math.atan2(y+54,x):a.aim*rad;
   const last=Math.min(...state.ages),raise=state.up;
   if(last<.25&&a.act!=='dash'){
     const f=((state.next?0:8)+last*60)%16;
     Object.assign(p,{act:'attack',move:0,u:f/16,frame:f,poseF:f,gaitPhase:a.run})
   }
   p.weapon=1;
   p.fire={angle,ages:state.ages.slice(),raise,next:state.next,target:[x/unit,y/unit],
     yaw:state.yaw,face:state.face,turn:state.turnRate,pivot:state.pivot,weight:state.weight,stop:state.stop,
     strideX:state.mx,strideY:state.my,stance:state.stance,scarf:state.scarf?.slice()};
   return p
 }
 // Solve the forward intersection in screen space, on the same projected
 // silhouettes that Rival draws. Pick the first body, never shoot through it.
 function intersect(a,x,y,ux,uy,limit=1650){
   let best=limit,target=null;
   const targets=Duel.targets();
   for(const p of Quarry.solids)if(p.hp&&p.height>0)targets.push(p);
   for(const v of targets){
     if(Rooftop.enabled&&RoofPath.blocked(a,v))continue;
     const heavy=(v.form??Rival.form)==='heavy';
     const rx=v.stone?v.radius:heavy?51:35,half=v.stone?v.height/2:heavy?72:56;
     const foot=v.y-(v.lift||0),mx=x-v.x,my=y-foot+half;
     if((v.x-a.x)*ux+(foot-half-a.y+54)*uy<-6)continue;
     // The pillar shaft has parallel sides between its projected round
     // caps. Actors retain their original single elliptical silhouette.
     const ry=v.stone?Math.min(half,rx*EtherMoves.depth):half,stem=half-ry;
     if(stem){
       const side=Math.abs(mx)<=rx?0:ux?(Math.sign(mx)*rx-mx)/ux:Infinity;
       if(side>=0&&side<best&&Math.abs(my+side*uy)<=stem){best=side;target=v}
     }
     const dx=ux/rx,dy=uy/ry,aa=dx*dx+dy*dy;
     for(let i=0;i<=(stem?1:0);i++){
       const cy=my+(i?stem:-stem);
       const b=dx*mx/rx+dy*cy/ry,c=(mx/rx)**2+(cy/ry)**2-1,det=b*b-aa*c;
       if(det<0)continue;
       const l=(-b-Math.sqrt(det))/aa,r=(-b+Math.sqrt(det))/aa;
       // At point blank the front sight can already be inside the target.
       if(r<0||l>=best)continue;
       best=Math.max(0,l);target=v
     }
   }
   return {target,best}
 }
 function shoot(a){
   const state=a.guns,hand=state.next;
   state.next=1-hand;state.shots++;state.queue=0;state.cool+=interval;
   state.ages[hand]=0;state.up=1;
   a.d=a.head=a.bearing=a.aim=a.target||a.riposte?.phase==='strike'?a.aim:pointerFacing(a);
   // Match the actual foot plant and exit from Shift, not a fresh stand-in.
   const p=a===hero?freePose(a):decorate(a,point(a.x,a.y,a.d,'run',a.run,0,
     {travel:a.travel,stepWeight:a.stride,sprint:a.sprintBlend}));
   p.t=clock;
   if(a===hero&&Duel.recoil)p.shock=Duel.recoil;
   const blade=Hero.pose(p).blades[hand];
   const chamber=blade.bore||blade.root;
   const gx=a.x+unit*chamber[0],gy=a.y+unit*chamber[1];
   const length=blade.length*unit;
   const muzzleX=a.x+unit*blade.tip[0],muzzleY=a.y+unit*blade.tip[1];
   // The two sight rails stay parallel in the drawing. Apply parallax only
   // to the outgoing ray, at the muzzle. Fade the correction at point blank
   // so the bullet can never turn around to chase a cursor behind the gun.
   const tx=a.x+p.fire.target[0]*unit-muzzleX,ty=a.y+p.fire.target[1]*unit-muzzleY;
   const heading=p.fire.angle,fx=Math.cos(heading),fy=Math.sin(heading);
   const along=tx*fx+ty*fy,side=ty*fx-tx*fy;
   const parallax=Math.atan2(side,Math.max(along,1))*cap(along/46);
   const offset=cone(a)*(Math.random()-Math.random());
   const theta=heading+blade.aimOffset+parallax+offset;
   const ux=Math.cos(theta),uy=Math.sin(theta);
   // Keep the short segment through the barrel for contact shots. A
   // target already between the grip and muzzle must block a farther one.
   const close=intersect(a,gx,gy,blade.axis[0],blade.axis[1],length);
   const {target,best}=close.target?{target:close.target,best:0}:intersect(a,muzzleX,muzzleY,ux,uy);
   // A miss still draws a short departing streak, even if the far end
   // of the collision ray is well beyond the edge of a zoomed viewport.
   const span=target?best:410*viewScale/fieldView(a)[2];
   const line={x:muzzleX,y:muzzleY,gx,gy,ux,uy,hand,angle:theta,age:0,behind:blade.behind,
     ex:muzzleX+ux*span,ey:muzzleY+uy*span,span,hit:!!target,seed:Math.random()};
   trails.push(line);
   state.heat=cap(state.heat+.245);
   billyReport(hand);
   if(target?.stone){
     Quarry.damage(target,1,theta)
   }else if(target){
     state.hit=0;
     impact(clock,theta/rad,1,hits,false,false,target,0,{x:line.ex,y:line.ey});
   }
 }
 function cone(a){return a.guns.heat*(.034+a.stride*.023+(a.sprintBlend||0)*.018)}
 function press(){
   const s=hero.guns;
   if(Duel.ended||Duel.stunned)return;
   // A tap is a request for one shot, even if released before the sights settle.
   if(Duel.active()||hero.act==='dash'||s.cool>1e-6||s.up<1){s.queue=.45;return}
   shoot(hero);
 }
 const arc=r=>Math.atan2(Math.sin(r),Math.cos(r));
 // Track unquantised cursor bearings in simulation time. Let the eyes lead,
 // then the ribcage, then the pelvis. The shot ray never reads these filters.
 function follow(s,a,dt){
   const [x,y]=aim(a),dx=x-a.x,dy=y-a.y+54;
   const angle=Math.hypot(dx,dy)>6?Math.atan2(dy,dx):s.freeAim??a.d*rad;
   s.freeAim=angle;s.lastD=a.aim;
   const goal=Math.PI/2-angle,prev=s.yaw??goal;
   const diff=arc(goal-prev);
   const step=cap(diff*-Math.expm1(-dt*26),-dt*16,dt*16);
   s.yaw=arc(prev+step);
   const spin=step/Math.max(.0001,dt);
   s.turnRate=mix(s.turnRate??0,spin,-Math.expm1(-dt*24));
   s.pivot=cap(((s.pivot??0)-step)*Math.exp(-dt*15),-.38,.38);
   const look=s.yaw+cap(arc(goal-s.yaw)*(.42+.58*s.up),-.32-s.up*3,.32+s.up*3);
   // A small dead band prevents toggling frames on an octant boundary.
   if(s.face==null||Math.abs(arc(look-s.face*rad*.5))>rad*.284)
      s.face=mod(Math.round(look*2/rad),16);
   // A planted step takes a little longer to settle than it takes to start.
   const moving=a.act==='run'||a.act==='dash'||!!a.target;
   const w=s.weight??0;
   s.weight=moving?Math.min(1,w+dt*10.5):Math.max(0,w-dt*6.85);
   s.stop=moving?0:Math.sin(s.weight*Math.PI);
 }
 function tick(a,dt,held=attackHeld()){
   const s=a.guns;
   const k=a.act==='dash'||!s.weight?1:1-Math.exp(-dt*22);
   const x=vx(a.travel),y=vy(a.travel);
   s.mx=mix(s.mx??x,x,k);s.my=mix(s.my??y,y,k);
   for(const q of trails)q.age+=dt;
   trails=trails.filter(q=>q.age<.47);
   s.ages[0]+=dt;s.ages[1]+=dt;s.hit+=dt;s.queue=Math.max(0,s.queue-dt);
   const recent=Math.min(...s.ages);
   s.heat=Math.max(0,s.heat-dt*(recent<.16?.75:3.8));
   const phase=a.riposte?.phase;
   const request=!Duel.ended&&!a.guard?.active&&(phase?phase==='strike':held||s.queue>0);
   // Follow the mouse at rest. Only the trigger raises the pistols.
   // Hold a short sight picture after ignition, then release the elbows.
   const ready=request||phase==='rush'||recent<.28;
   s.up=cap(s.up+dt*(ready?60/9:-60/17));
   if(s.up>1-1e-6)s.up=1;
   if(s.up<1e-6)s.up=0;
   // Only the feet follow with lag. Never filter the target or the bullet.
   const facing=a.d*rad,from=s.stance??facing;
   const turn=Math.atan2(Math.sin(facing-from),Math.cos(facing-from));
   s.stance=from+cap(turn*(1-Math.exp(-dt*22)),-dt*18,dt*18);
   follow(s,a,dt);
   billyTrail(s,a,dt,s.turnRate);
   if(s.cool>0)s.cool-=dt;
   if(request&&!Duel.stunned&&a.act!=='dash'&&s.up===1&&s.cool<=1e-6){
     shoot(a);if(phase==='strike')a.riposte=null
   }
   else s.cool=Math.max(s.cool,0)
 }
 function demo(t,dt){
   if(!showcase)showcase={guns:fresh(),act:'run',sprintBlend:0,run:0,stride:1};
   const a=showcase,b=t*Math.PI/4;
   a.x=foe[0]-Math.cos(b)*244;a.y=foe[1]+Math.sin(b)*175;
   a.target=[foe[0],foe[1]-57];a.d=a.aim=dir(a.target[0]-a.x,a.target[1]-a.y+54);
   a.travel=dir(Math.sin(b),Math.cos(b));a.run=(a.run+dt*Hero.manatoRate(0)*.72)%1;
   if(dt>0)tick(a,dt,t%2>.37&&t%2<1.64);
   return decorate(a,point(a.x,a.y,a.d,'run',a.run,0,{travel:a.travel,stepWeight:1}))
 }
 function preview(d,hand=0){
   clearInputs();cursor=null;paused=auto=false;refreshPose(hero);
   hero.d=hero.aim=hero.bearing=hero.head=d;
   hero.guns.next=hand;shoot(hero);refresh();update(0)
 }
 // World effects use the same pixel size as the character. A flash lives
 // at the muzzle, a separate fan of fragments lives at the impact point.
 function damage(target,t,d){
   // Aggregate consecutive hits on one opponent so an automatic burst
   // doesn't cover both actors with rows of overlapping -1 labels.
   const slot=target.slot,old=numbers.find(q=>q.slot===slot&&t-q.t<.31);
   const item=old||{slot,amt:0};
   const fromAbove=vy(d)>.58;
   Object.assign(item,{t,d,w:1,x:target.x+(fromAbove?(vx(d)>0?60:-60):0),
     y:target.y-(target.lift||0)-(Rival.form==='heavy'?160:122),amt:item.amt+1});
   if(!old)numbers.push(item)
 }
 function draw(behind,p){
   if(!fxOn)return;
   g.save();
   const dot=(x,y,col,alpha=1)=>{
     g.globalAlpha=cap(alpha);g.fillStyle=col;
     g.fillRect(Math.round(x/unit)*unit,Math.round(y/unit)*unit,unit+.18,unit+.18)
   };
   for(const q of trails){
     const {age:t,x,y,gx,gy,ex,ey,ux,uy,span,seed}=q;
     const flash=1-t/.069,alpha=1-t/.095;
     const own=q.behind===behind;
     if(own&&alpha>0){
       const n=Math.min(span,530),head=span*(q.hit?1:.76+.72*t/.095);
       for(let v=0;v<Math.min(n,head);v+=unit*.77){
         const l=head-v;
         dot(x+l*ux,y+l*uy,v<45?'#fffad7':'#ffd272',alpha*(1-v/n*.67)*(q.hit?.94:.69));
       }
     }
     if(flash>0&&p.act==='attack'){
       // The flash belongs to the moving pistol. The tracer and impacts
       // stay on the original ray even during a quick about-face.
       const gun=q.flashPose===p?q.flashGun:Hero.pose({...p,t:clock}).blades[q.hand];
       q.flashPose=p;q.flashGun=gun;
       if(gun.behind===behind){
         const mx=p.x+unit*gun.tip[0],my=p.y+unit*gun.tip[1], [fx,fy]=gun.axis;
         for(let i=0;i<Math.ceil(9*flash);i++){
           const along=i*unit;
           dot(mx+along*fx,my+along*fy,i<4?'#fffdf1':'#ffbc4c',flash*2);
           if(i>0&&i<4)for(const s of [-1,1]){
             const r=(4-i)*unit*flash*s;
             dot(mx+along*fx-fy*r,my+along*fy+fx*r,'#ff9a34',flash)
           }
         }
       }
     }
     if(!own)continue;
     if(q.hit&&t<.14)for(let i=0;i<7;i++){
       const a=q.angle+Math.PI+(i-3)*.51+seed*.47;
       const l=(4+Math.sin(i*21)*2)*(1-(1-t/.14)**3);
       for(let j=0;j<2;j++)dot(ex+Math.cos(a)*(l-j)*unit,ey+Math.sin(a)*(l-j)*unit,
         i%3?'#ffdf83':'#fffce4',1-t/.14)
     }
     const a=cap(t/.36),side=q.hand?-1:1;
     const bx=gx-ux*a*29-uy*side*a*(36+seed*16),by=gy-34*Math.sin(a*Math.PI)+a*42+ux*side*a*9;
     dot(bx,by,'#8b541e',(1-t/.47)*1.8);
     dot(bx+unit*Math.cos(t*41),by+unit*Math.sin(t*41),'#ffdc7e',(1-t/.47)*2)
   }
   g.restore()
 }
 function reticle(){
   const live=!!(isBilly()&&cursor&&!auto&&!paused&&!mode&&!Duel.ended);
   game.classList.toggle('gunner',live);
   if(!live)return;
   const s=hero.guns,[x,y]=cursor;
   const radius=8+Math.min(24,cone(hero)*Math.hypot(x-(hero.x-cam[0])*cam[2],y-(hero.y-54-cam[1])*cam[2])/viewScale)+
     Math.max(0,1-Math.min(...s.ages)/.10)*5;
   g.save();g.translate(Math.round(x),Math.round(y));g.scale(viewScale,viewScale);
   g.beginPath();
   for(let i=0;i<4;i++){
     g.moveTo(0,radius);g.lineTo(0,radius+7);
     g.rotate(Math.PI/2)
   }
   g.lineWidth=5;g.strokeStyle='#191d29b3';g.stroke();
   g.lineWidth=2;g.strokeStyle='#fff';g.stroke();
   g.fillStyle='#22252c';g.fillRect(-2,-2,5,5);g.fillStyle='#fff';g.fillRect(-1,-1,3,3);
   if(s.hit<.128){
     g.beginPath();g.rotate(Math.PI/4);
     for(let i=0;i<4;i++){g.moveTo(0,5);g.lineTo(0,11);g.rotate(Math.PI/2)}
     g.lineWidth=3;g.strokeStyle='#ff552c';g.globalAlpha=cap(2-s.hit*16);g.stroke()
   }
   g.restore()
 }
 return {reset,decorate,tick,press,demo,draw,damage,preview,reticle,get last(){return trails.at(-1)}};
})();
