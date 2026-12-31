// Guard time is measured on simulation slices, never DOM timestamps.
// The key, right mouse and touch pad share a single raise and rearm clock.
const PlayerGuard=(()=>{
 const tune={window:.14,rearm:.48,cone:72,raise:.09,fromBlade:.05,lower:.13,
   parryStop:.091,loss:28,stun:.70,heavyStun:.56};
 const sources=new Set();
 const held=()=>sources.size>0;
 const blade=()=>isSilverHero()||isManato();
 // Both swords commit through contact. The four native frames before
 // the next blow in a flurry or vault are already part of that swing.
 function cutGap(a){
   if(a.act!=='attack'||!blade()||a.evade!==null||a.resolve?.buffer?.evade)return null;
   const cuts=a.attack.contacts;
   if(a.frame<cuts[0][0])return 'pending';
   for(const [frame] of cuts)if(a.frame<frame&&a.frame>=frame-4)return 'pending';
   return 'open'
 }
 function press(source){
   if(mode||paused||auto||Duel.ended||window.pixelPainting||document.querySelector('main').dataset.studio)return;
   if(!held()){
     const a=hero,gap=cutGap(a);
     // A held or buffered order can raise a normal block. A parry needs
     // a new press in the gap, after any hit stop, with rearm complete.
     if(blade()&&a.riposte&&(a.riposte.phase==='rush'||a.riposte.queued))a.riposte.cover=true;
     a.guard.cut=!!gap;
     a.guard.ready=!a.guard.cd&&!Duel.stunned&&!Duel.stopped&&a.act!=='dash'&&
       (a.act!=='attack'||gap==='open');
     a.queue=false;
     if(a.guns)a.guns.queue=0;
     if(a.resolve&&!a.resolve.buffer?.evade)a.resolve.buffer=null;
     if(gap==='open')raiseBlade(a)
   }
   sources.add(source)
 }
 function release(source){
   sources.delete(source);
   // A tap shorter than a display frame still gets its one opening.
   // Attack and dodge may cancel the pose after release.
 }
 function initial(){
   return {active:false,ready:false,cd:0,window:0,weight:0,pulse:0,brace:0,perfect:false,
     cut:false,cutPose:null,tap:0}
 }
 function clear(){
   sources.clear();
   hero.guard=initial();hero.riposte=null
 }
 function drop(a){
   const q=a.guard;
   q.active=q.ready=q.cut=false;q.cutPose=null;q.tap=q.brace=q.pulse=q.window=q.weight=0
 }
 function launch(a){
   drop(a);
   // The return dash launches a new attack, which would normally clear
   // the source tap. A guard pressed during the rush waits for its hit.
   if(a.riposte?.phase==='rush'&&blade())a.guard.cut=!!a.riposte.cover||held()
 }
 function raise(a){
   const q=a.guard;
   q.active=true;
   q.window=q.ready?tune.window:0;
   if(q.ready){q.cd=tune.rearm;sound('raise',a.x,[1,1.16,.78][weapon])}
   q.ready=false;
   a.burstClip=null;a.settle=-1;a.queue=false;
   stopSprint(a,true)
 }
 function raiseBlade(a){
   const q=a.guard;
   const stroke=playerPose(a);
   q.cutPose=Hero.snap({...stroke,t:clock});q.cut=false;
   q.cutPose.guardFlex=q.cutPose.bladeFlex;
   if(q.cutPose.landing){
     const f=stroke.poseF??stroke.frame;
     q.cutPose.loft=ease((f-10)/10)*ease((37-f)/12)
   }
   // The pose carries over, but none of the strike's movement, queued
   // chain, unplayed contacts or effects can continue. The short wrist
   // transition is visual only. Guard is effective immediately.
   q.weight=.02;
   if(!q.ready)q.tap=tune.window;
   Object.assign(a,{act:'idle',time:0,attack:null,frame:0,editFrame:0,move:0,mask:0,
     contactsDone:null,entry:null,carry:null,queue:false,evade:null,plant:0});
   raise(a)
 }
 function afterContact(a){
   // Resolve trades, interruption and death first. This also handles
   // misses, which never set mask, and the accelerated return strike.
   if(a.guard.cut&&cutGap(a)==='open')raiseBlade(a)
 }
 function step(a,dt,md){
   const q=a.guard;
   q.cd=Math.max(0,q.cd-dt);
   q.pulse=Math.max(0,q.pulse-dt/.16);
   q.brace=Math.max(0,q.brace-dt);
   if(q.cut&&cutGap(a)==='pending')return false;
   if(a.act==='dash'||a.act==='attack'){drop(a);return false}
   if(!held()&&!q.tap&&!q.brace&&!q.ready&&q.window<=1e-8){
     q.active=false;q.window=0;
     q.weight=Math.max(0,q.weight-dt/tune.lower);
     return false
   }
   if(!q.active)raise(a);
   q.tap=Math.max(0,q.tap-dt);
   // The sword can already block while the airborne pose settles.
   const span=!q.cutPose?tune.raise:isManato()?.075+.035*(q.cutPose.loft||0):tune.fromBlade;
   q.weight=cap(q.weight+dt/span);
   if(q.weight>=1)q.cutPose=null;
   q.window=Math.max(0,q.window-dt);
   // With a mouse, strafe without losing aim. Keyboard and touch face
   // the last movement direction while braced.
   if(!cursor&&!lockedEnemy()&&md!==null)a.aim=md;
   faceStep(a,dt);
   footwork(a,q.brace?null:md,dt,.32);
   bound(a);a.act=md===null||q.brace?'idle':'run';
   return true
 }
 function pose(a){
   const p=freePose(a),q=a.guard;
   if(q.weight>0&&a.act!=='dash'){
     const start=q.cutPose;
     if(start){
       p.entry=start;p.previous=start.pair;p.carryMix=q.weight;
       p.bearing=mod(start.bearing+turnBy(start.bearing,a.bearing)*ease(q.weight),8);
       if(q.weight<.5)p.head=start.head
     }
     p.guard={loft:(start?.loft||0)*(1-ease(q.weight)),weight:ease(q.weight),pulse:ease(q.pulse),perfect:q.perfect,
       cutHands:start?.drawn?start.pair.map(hand=>hand.slice()):null};
     p.phase=q.perfect&&q.pulse?'完美格挡':'格挡'
   }
   return p
 }
 function faces(e){
   const a=e.attacker;
   // A sweeping attack's knockback vector is skewed. Test the source
   // position, or the travelling wave direction for detached effects.
   const angle=a?Math.atan2((a.y-hero.y)/.78,a.x-hero.x):e.angle+Math.PI;
   return Math.cos(angle-hero.d*Math.PI/4)>=Math.cos(tune.cone*Math.PI/180)
 }
 function defend(e){
   const q=hero.guard;
   if(!q.active||!faces(e)||e.flanked)return null;
   const p=e.profile,clash=q.window>1e-8;
   const cost=clash?0:p.impact>=65?48:p.impact>=45?36:p.impact>=30?26:18;
   if(hero.stamina+1e-7<cost)return {failed:true};
   return {kind:'guard',damage:0,loss:0,crit:false,clash,cost,
     reason:clash?'完美格挡':'正面格挡',phase:'架防',impact:p.impact,resist:p.impact,
     move:p.name,angle:clash&&e.attacker?Math.atan2((hero.y-e.attacker.y)/.78,hero.x-e.attacker.x):e.angle,down:false,at:e.at,stun:0,
     stop:clash?tune.parryStop:Math.min(.063,p.stop*.83),knock:clash?(e.source?.form==='heavy'?22:18):Math.min(20,4+p.knock*.29)}
 }
 function absorb(r,h){
   const q=hero.guard;
   q.ready=false;q.window=0;q.weight=q.pulse=1;q.perfect=h.clash;
   q.brace=h.clash?.10:.085;
   if(h.cost)spendStamina(hero,h.cost);
   r.stop=Math.max(r.stop,h.stop);r.reaction=null;
   r.push=h.knock?{x:Math.cos(h.angle),y:Math.sin(h.angle),travel:h.knock,time:0,brace:h.clash,duration:h.clash?q.brace:.104}:null
 }
 function stagger(v,h){
   const resist=EtherImpact.resistance(v);
   const big=v.form==='heavy',loss=Math.min(v.resolve.poise,tune.loss);
   const broken=loss>=v.resolve.poise;
   return {kind:broken?'break':'stun',reversal:true,reason:broken?'格反破韧':'被完美格挡',damage:0,crit:false,
     impact:h.impact,phase:resist.phase,resist:resist.value,
     move:h.move,angle:h.angle+Math.PI,at:h.at,loss,down:false,stop:h.stop,
     stun:broken?EtherImpact.bodies[v.form].breakTime:big?tune.heavyStun:tune.stun,knock:big?6:12}
 }
 // Place the spark on the projected blade rather than the enemy's centre.
 function touch(at){
   const b=Hero.pose({...playerPose(hero),t:clock}).blades[0];
   if(!b)return at;
   const x=hero.x+3.4*b.root[0],y=hero.y+3.4*b.root[1];
   const dx=3.4*(b.tip[0]-b.root[0]),dy=3.4*(b.tip[1]-b.root[1]);
   const u=cap(((at.x-x)*dx+(at.y-y)*dy)/(dx*dx+dy*dy||1),.34,1);
   return {x:x+dx*u,y:y+dy*u}
 }
 function sparks(g,f,t){
   const u=t/.16,front=1-(1-u)**3;
   g.save();g.translate(Math.round(f.at.x),Math.round(f.at.y));
   g.globalAlpha=1-ease((u-.32)/.68);
   const dot=(x,y,w,c)=>{g.fillStyle=c;g.fillRect(2*Math.round(x/2)-w/2,2*Math.round(y/2)-w/2,w,w)};
   if(!f.clash){
     // A short crescent closing against the braced arm. Only a perfect
     // block throws the long, hot spray and the white star.
     const size=(f.impact<10?.53:1)*(1+front*.8);
     g.rotate(f.angle);g.scale(size,size);
     for(let j=-7;j<=7;j++){
       const x=4-j*j*.12,y=j*1.8;
       dot(x+1,y,4,'#2e6fb6');dot(x-1,y,4,'#82e1ff');
       if(Math.abs(j)<5)dot(x-3,y,2,'#f1ffff')
     }
     for(let j of [-1,1])dot(-front*12,j*front*11,3,'#bdffff');
     g.restore();return
   }
   for(const [a,len] of [[.36,19],[1.18,29],[2.56,21],[3.65,30],[4.45,37],[5.6,24]]){
     const angle=a+f.angle*.71,dx=Math.cos(angle),dy=Math.sin(angle);
     for(let j=0;j<4;j++){
       const d=front*len+3*j+3;
       dot(dx*d,dy*d+13*u*u,j===3?4:3,j===3?'#fff8da':'#ffa931')
     }
   }
   if(u<.59){
     const w=1-ease((u-.12)/.47);
     for(let i=-8;i<=8;i++){
       dot(i*3*w,-i*1.5*w,6,'#ff8224');dot(i*1.5*w,i*3*w,6,'#ffb92b')
     }
     for(let i=-5;i<=5;i++){
       dot(i*3*w,-i*1.5*w,4,'#fff0ac');dot(i*1.5*w,i*3*w,4,'#fff0ac')
     }
     dot(0,0,10,'#ffffff')
   }
   g.restore()
 }
 function releaseAll(){
   sources.clear();
   if(hero.riposte)hero.riposte.cover=false;
   if(hero.guard.cut)drop(hero)
 }
 return {tune,held,press,release,releaseAll,initial,clear,drop,launch,afterContact,step,pose,faces,defend,absorb,stagger,touch,sparks}
})();
