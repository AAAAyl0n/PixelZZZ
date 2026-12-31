// A parry grants one return, tied to the original attacker. The dash
// has its own clock and solid body. Only Shift grants dodge invulnerability.
const Riposte=(()=>{
 const range=350;
 function request(a){
   const q=a.riposte;
   if(!q||q.phase==='strike')return false;
   if(!paused&&q.phase==='ready')q.queued=true;
   return true
 }
 function begin(a,q){
   const v=q.target,len=EtherMoves.dist(a,v);
   if(!v.hp||len>range){
     a.riposte=null;
     if(q.queued)tryAttack();
     return false
   }
   const gap=EtherMoves.delta(a,v),d=dir(gap.x,gap.y);
   const travel=Math.max(0,len-(v.form==='heavy'?67:56));
   Object.assign(q,{phase:'rush',time:0,travel,x:gap.x/(len||1),y:gap.y/(len||1),
     duration:.09+Math.min(.126,travel/1500)});
   stopSprint(a,true);PlayerGuard.drop(a);
   Object.assign(a,{act:'run',time:0,travel:d,d,aim:d,bearing:d,head:d,stride:1,
     queue:false,exchange:-1,settle:-1,burstClip:null,exitArms:null});
   if(a.guns)a.guns.queue=0;
   DashEcho.clear();DashEcho.sample(a);sound('surge',a.x,isBilly()?1.16:isManato()?.8:1);
   return true
 }
 function step(a,dt){
   const q=a.riposte;
   if(!q)return false;
   if(q.phase==='ready'){
     if((!q.queued&&!attackHeld())||a.guard.brace>1e-8)return false;
     if(!begin(a,q))return true
   }
   a.guard.cd=Math.max(0,a.guard.cd-dt);
   if(q.phase==='strike'){
     a.aim=a.d;
     if(!isBilly()){
       // Respect the edited contact frame. Only accelerate the entry,
       // never the second hit, remaining recovery or the combo clock.
       advanceStrike(a,null,dt*q.rate);
       if(a.frame>=a.attack.contacts[0][0]-1e-7)a.riposte=null
     }
     return true
   }
   a.aim=a.d;
   const prev=q.time;
   q.time=a.time=Math.min(q.duration,q.time+dt);
   const want=q.travel*(ease(q.time/q.duration)-ease(prev/q.duration));
   const stride=Duel.allowed(a,q,want);
   a.x+=stride*q.x;a.y+=stride*q.y*EtherMoves.depth;
   DashEcho.sample(a);
   if(q.time<q.duration-1e-8&&stride>=want-1e-8)return true;
   if(!isBilly()){
     launch(a.d);
     const contact=StudioMotion.project(StudioMotion.strikeConfig(a.attack,a),a.attack.contacts[0][0]);
     q.rate=Math.max(1,(contact+a.plant)/(60*(isManato()?.245:.16)))
   }else{
     a.act='idle';a.stride=0;a.time=0
   }
   q.phase='strike';
   return true
 }
 return {request,step,range}
})();
