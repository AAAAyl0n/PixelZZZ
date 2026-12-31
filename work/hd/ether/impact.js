// Per-contact tuning. Time is in simulation seconds, except sword clips
// which use the same native frame numbers as the motion editor.
const EtherImpact=(()=>{
 const bodies={
   normal:{max:76,delay:1.65,regen:17,breakTime:1.02,base:14},
   heavy:{max:146,delay:2.3,regen:19,breakTime:1.16,base:55},
   player:{max:78,delay:2,regen:16,breakTime:.84,base:12}
 };
 const breakStop=.115,critical=2,buffer=.11;
 function contact(name,damage,impact,loss,stop,stun,knock,down=false,skew=0){
   return {name,damage,impact,loss,stop,stun,knock,down,skew}
 }
 // Indexed by weapon, clip and contact in Hero.stages. Every contact
 // keeps its own impulse, even when the health damage is identical.
 const cuts=[
   [[contact('反手横斩',2,26,14,.040,.235,6)],
    [contact('正手突刺',2,29,13,.035,.205,8)],
    [contact('落雷斩一段',2,22,10,.032,.18,4),contact('落雷斩二段',2,25,11,.034,.19,5),
     contact('落雷斩终段',2,44,23,.065,.33,25)]],
   [[contact('双枪连射',1,6,5,0,0,0)]],
   [[contact('沉身劈',4,71,32,.084,.41,17,true)],
    [contact('踏步上撩',4,63,27,.075,.36,13)],
    [contact('拧身横斩',4,55,22,.065,.29,7,false,.14)],
    [contact('腾身回斩一段',4,48,18,.05,.21,5),
     contact('腾身回斩终段',4,86,34,.094,.49,42,true)]]
 ];
 cuts[0][1][0].cue='pierce';
 const hazards={
   spike:contact('地刺',3,45,23,.065,.18,32),
   wave:contact('冲击波',3,52,25,.075,.22,66)
 };
 // [armour starts, armour ends, resistance]. Begin and end refer to
 // distinct visible plants, not a shared fraction of an animation.
 const steel=[[[16,34,51]],[[8,17,47]],[[9,18,45]],[[11,18,46],[21,31,54]]];
 // Once per new pressure string. Only the player can perfect guard.
 const guard={melee:2,bullet:5,span:.78,hold:2.2,cool:4.5,resist:58,
   early:.28,late:.28,brace:66};
 // Only heavies can brace under sustained pressure. This clock excludes
 // hit stop and records actual disabled time, not attempted stun duration.
 const relief={span:1.6,stun:.55,coolMin:2.6,coolMax:3.2,offer:.85,armor:90,
   frontalLoss:.6,shieldChance:.55,hold:.82,release:.14,push:62,step:12,follow:.7,
   chainHit:.70,chainBonus:.08,chainGuard:.32,chainMiss:.10,waveChance:.70,rest:1.2,
   earlyGuard:.10,fadeAfter:.82,fadeTime:1.15};
 function freshPressure(){
   return {time:0,heat:0,lastContact:-Infinity,stuns:[],interrupted:-Infinity,parried:false,cool:0,offer:0,
     pressed:false,cue:false,shield:false,follow:0}
 }
 function disabledTime(q,t){
   return q.stuns.reduce((n,s)=>n+Math.max(0,s.end-Math.max(t-relief.span,s.start)),0)
 }
 function pressureTick(r,dt){
   const q=r.relief,t=q.time+=dt,from=t-relief.span;
   if(t-q.lastContact>relief.fadeAfter)q.heat=dec(q.heat,dt/relief.fadeTime);
   q.cool=dec(q.cool,dt);q.offer=dec(q.offer,dt);q.follow=dec(q.follow,dt);
   if(q.shield&&r.guard<=dt+1e-8)q.shield=false;
   if(r.stun<=dt+1e-8)q.cue=false;
   if(q.parried)return;
   if(r.broken){
     // Only a follow-up on the defenseless target counts as pressure.
     if(!q.cool&&q.pressed&&r.broken<=dt+1e-8)q.offer=relief.offer;
     return
   }
   if(!r.stun)return;
   while(q.stuns[0]?.end<=from)q.stuns.shift();
   const last=q.stuns.at(-1),end=t-dt+Math.min(dt,r.stun);
   if(last&&last.end>=t-dt-1e-8)last.end=end;
   else q.stuns.push({start:t-dt,end});
   if(!q.cool&&disabledTime(q,t)>=relief.stun)q.offer=relief.offer
 }
 function pressureHit(v,h){
   const q=v.resolve.relief;
   if(!q)return;
   // Only visible contacts build pressure. A lapse in contact cools it
   // without changing a committed attack or cancelling a punish window.
   if(!h.reversal){
     q.lastContact=q.time;
     q.heat=cap(q.heat+Math.min(.4,h.impact/180))
   }
   if(v.resolve.broken&&h.damage){
     q.pressed=true;
     q.cue=!q.parried&&q.cool<v.resolve.broken
   }
   if(!h.stun)return;
   q.shield=false;q.follow=0;
   q.parried=!!h.reversal;
   if(q.parried||h.kind==='break'){
     q.stuns=[];q.interrupted=-Infinity;q.offer=0;q.pressed=q.cue=false;
     return
   }
   if(v.spec&&v.time<v.spec.start){
     if(!q.cool&&q.time-q.interrupted<=relief.span)q.offer=relief.offer;
     q.interrupted=q.time
   }
   // Telegraph a likely answer before the next combo link. Only actual
   // elapsed stun time above grants the opportunity, never a projected hit.
   const duration=Math.max(h.stun,v.resolve.stun);
   q.cue=q.cool<duration&&(!!q.offer||disabledTime(q,q.time+duration)+duration>=relief.stun)
 }
 const dec=(x,dt)=>x<=dt+1e-8?0:x-dt;
 function init(type){
   const b=bodies[type];
   return {type,relief:type==='heavy'?freshPressure():null,max:b.max,poise:b.max,delay:0,stop:0,stun:0,broken:0,guard:0,guardCD:0,guardHit:false,
     guardAt:1,braced:false,chain:0,pressure:0,protection:0,last:null,reaction:null,push:null,buffer:null}
 }
 function resistance(v){
   const r=v.resolve,player=v===hero;
   const state=(value,phase,armor=false)=>({value,phase,armor});
   if(!r)return state(0,'自由试招');
   if(player&&v.act==='dash')return state(Infinity,'闪步无敌');
   if(!player&&!v.hp)return state(0,'死亡');
   if(r.broken)return state(0,'失衡');
   if(r.guard&&v.jade)return state(EtherPulse.guard.resist,EtherPulse.ready(v)?'蓄能临界':'蓄能格挡');
   if(r.guard&&r.relief?.shield)return state(relief.armor,'架臂格挡');
   if(r.guard)return state(r.braced&&!r.guardHit?guard.brace:guard.resist,'格挡');
   if(r.stun)return state(0,v.jade?.recover?'护甲击破':'受击');
   if(player&&v.guard.active)return state(12,v.guard.window?'完美格挡':'格挡');
   if(player&&v.act==='attack'&&v.attack){
     const window=weapon===2&&steel[v.move]?.find(([a,b])=>v.frame>=a&&v.frame<b);
     if(window)return state(window[2],'大剑发力',true);
     return state(12,v.frame>=v.attack.contacts.at(-1)[0]?'收招':'起手')
   }
   if(!player&&v.spec){
     const s=v.spec;
     if(v.state==='recover'||v.time>s.end)return state(12,'收招');
     if(s.armor&&v.time+1e-8>=s.armor[0]&&v.time<=s.armor[1])
       return state(s.armor[2],v.lift?'腾空':v.time>=s.start?'出手':'发力',true);
     if(v.planted&&s.armor&&v.time<s.armor[0])return state(relief.armor,'稳身',true);
     return state(r.type==='heavy'?55:14,v.time>=s.start?'出手':'起手')
   }
   return state(bodies[r.type].base,v.act==='run'?'移动':'待机')
 }
 function attack(w,index,segment,double){
   const list=cuts[w][index]||cuts[w][0],p=list[segment]||list[0];
   return double?{...p,damage:p.damage*2}:p
 }
 function tick(r,dt){
   if(r.stop){r.stop=dec(r.stop,dt);return}
   const b=bodies[r.type];
   if(r.relief)pressureTick(r,dt);
   r.stun=dec(r.stun,dt);r.guard=dec(r.guard,dt);r.guardCD=dec(r.guardCD,dt);
   r.protection=dec(r.protection,dt);r.pressure=dec(r.pressure,dt);
   if(!r.pressure)r.chain=0;
   if(!r.guard){
     r.guardHit=r.braced=false;
     if(r.reaction?.kind==='guard')r.reaction=null
   }
   if(r.reaction){
     r.reaction.u=cap(r.reaction.u+dt/r.reaction.duration);
     if(r.reaction.u>=1-1e-8)r.reaction=null
   }
   if(r.broken){
     r.broken=dec(r.broken,dt);
     if(!r.broken){r.poise=r.max;r.delay=0;r.chain=0}
   }else{
     const active=Math.max(0,dt-r.delay);
     r.delay=dec(r.delay,dt);r.poise=Math.min(r.max,r.poise+b.regen*active)
   }
 }
 // Guard is a defensive recovery, never a free cancel out of an attack.
 function defend(v){
   const r=v.resolve;
   if(r.relief?.offer||r.relief?.follow||v.spec||v.wait>0||r.guardCD||r.broken||r.stun||r.stop||!r.pressure||r.chain+1e-8<r.guardAt)return false;
   // Bracing immediately after a heavy opening can catch the rising
   // return cut. The overhead and finishing blow still pierce it.
   r.braced=r.last?.impact>=guard.resist;
   const plates=v.jade&&EtherPulse.guard;
   r.guard=plates?plates.hold:guard.hold;r.guardHit=false;
   r.guardCD=plates?plates.hold+plates.cool:guard.cool;r.chain=0;
   return true
 }
 // Read only the pre-contact state. All results of the same simulation
 // slice are decided before either side is allowed to cancel a move.
 function decide(e,hp){
   const {target:v,profile:p}=e,r=v.resolve,player=v===hero,resist=resistance(v);
   const guardResult=player&&PlayerGuard.defend(e);
   if(guardResult&&!guardResult.failed)return guardResult;
   const frontal=!player&&Math.cos(e.angle-v.facing*Math.PI/4)<-.32;
   const block=!p.crash&&r.guard&&frontal&&p.impact<resist.value;
   // A final block absorbs the weapon but breaks the guard immediately.
   // If poise also reaches zero, keep the longer true break reaction.
   const jadeBreak=!!(block&&EtherPulse.ready(v));
   const crit=!player&&!block&&(!!r.broken||!!p.riposte);
   const damage=block?0:p.damage*(crit?critical:1);
   // A planted shoulder only protects the frontal plates through contact.
   // A flank, a parry and a hit during recovery still take full poise.
   const braced=frontal&&v.planted&&v.spec&&v.time<=v.spec.end+1e-8;
   const loss=r.broken?0:Math.min(r.poise,block?Math.ceil(p.loss*(v.jade?EtherPulse.guard.loss:.5)):
     braced?Math.round(p.loss*relief.frontalLoss):p.loss);
   const threshold=r.guard&&!frontal?bodies[r.type].base:resist.value;
   const kind=hp<=damage?'death':r.broken?'local':loss>=r.poise?'break':jadeBreak?'stun':block?'guard':
      p.impact>=threshold&&p.stun?'stun':'local';
   const melee=kind==='guard'&&(e.weap===0||e.weap===2);
   const reason=kind==='death'?'致命':kind==='break'?'韧性耗尽':jadeBreak?'蓄满击破':guardResult?.failed?'体力不足，破防':crit?(p.riposte?'格挡反击':'失衡暴击'):
     r.broken?'失衡中':kind==='guard'?'正面格挡':kind==='stun'?(r.guard?'突破格挡':'冲击达标'):
     braced?'稳身正面减免':resist.armor?'霸体承受':'冲击不足';
   const scale=player&&r.protection ? .55 : 1;
   const stop=kind==='break'?breakStop:jadeBreak?(e.weap===1?.04:.078):kind==='guard'?(melee?Math.min(.041,p.stop*.75):0):
     kind==='local'&&r.broken?0:p.stop;
   const stun=kind==='break'?Math.max(bodies[r.type].breakTime,p.crash?p.stun:0):jadeBreak?EtherPulse.spec.recovery:kind==='stun'?p.stun*scale:0;
   const knock=jadeBreak?8:melee?(r.type==='heavy'?3:6)*(e.weap===2?1.4:1):kind==='break'?Math.min(19,p.knock||5):kind==='stun'?p.knock*scale:0;
   return {kind,damage,crit,jadeBreak,riposte:crit&&!!p.riposte,failed:!!guardResult?.failed,reason,loss,impact:p.impact,resist:threshold,phase:resist.phase,
     move:p.name,stun,knock,stop,angle:e.angle,down:!!p.down,at:e.at}
 }
 function apply(v,result){
   const r=v.resolve,player=v===hero;
   const {kind,loss,stun,stop,knock,angle,down,impact}=result;
   r.last=result;
   if(player&&kind==='guard')return PlayerGuard.absorb(r,result);
   if(player&&result.failed)spendStamina(hero,hero.stamina);
   if(kind==='death'){
     Object.assign(r,init(r.type),{poise:r.poise,last:result});
     return
   }
   pressureHit(v,result);
   r.poise=Math.max(0,r.poise-loss);r.delay=bodies[r.type].delay;
   if(r.broken)return; // Damage only. No new freeze, push or extension.
   r.stop=Math.max(r.stop,stop);
   const x=Math.cos(angle),y=Math.sin(angle),broke=kind==='break';
   if(kind==='guard'){
     r.guardHit=true;
     r.push=knock?{x,y,travel:knock,time:0,duration:.095}:null
   }
   if(broke||stun){
     r.stun=Math.max(r.stun,stun);r.guard=0;r.guardHit=false;
     if(broke){r.broken=stun;r.chain=0}
     if(player)r.protection=1.3;
     if(!player||!r.buffer?.evade)r.buffer=null;
     r.push=knock?{x,y,travel:knock,time:0,duration:Math.min(stun,.11+knock*.0025)}:null
   }
   if(!player&&!result.reversal&&!broke&&!r.guardCD&&Math.cos(angle-v.facing*Math.PI/4)<-.32){
     if(!r.chain){
       // Keep the ranged pressure gate independent of sword cadence.
       // Starting a 2.2 s hold on shot three can eat two entire bursts.
       // Jade braces on the first frontal cut or the third bullet.
       r.guardAt=v.jade?.5:1;
       if(!v.jade&&impact>=10){
         const roll=Math.random();
         // Withstand a forceful opening before choosing a proper response.
         // A premature ordinary guard commits both arms for 2.2 seconds.
         const early=r.relief&&impact>=guard.resist?relief.earlyGuard:guard.early;
         if(roll<early)r.guardAt=.5;
         else if(roll>=1-guard.late)r.guardAt=1.5
       }
     }
     r.chain+=1/(impact<10?guard.bullet:guard.melee);
     r.pressure=guard.span
   }
   if(r.stun&&!stun)return;
   r.reaction={kind,x,y,down,jadeBreak:result.jadeBreak,u:0,duration:stun||.14,
     weight:broke?1.55:cap((.5+impact/76)*(kind==='local'?.5:1),.52,1.55)}
 }
 // A visual envelope only. The pressure clock belongs to this body and
 // stops during hit stop. Neither drawing nor seeking advances it.
 const plateTime={ignite:.115,block:.095,cool:.145,cut:.075,seam:.19};
 function trackPlates(v){
   const r=v.resolve,q=r?.relief;
   if(!q||!v.hp)return;
   const p=r.plates??={at:0,heat:0,guard:0,seam:0};
   const dt=q.time-p.at;
   if(dt<=0)return;
   p.at=q.time;
   const fade=r.stun?plateTime.cut:plateTime.cool;
   const approach=(value,on,rise,fall)=>cap(value+(on?dt/rise:-dt/fall));
   p.heat=approach(p.heat,resistance(v).armor,plateTime.ignite,fade);
   p.guard=approach(p.guard,r.guard>0,plateTime.block,fade);
   const warn=q.cue&&r.stun>0&&r.stun<=.42&&EtherMoves.dist(v,hero)<=EtherMoves.profiles.heavy.engage;
   p.seam=approach(p.seam,warn,plateTime.seam,.105)
 }
 function plateSample(v){
   const p=v.resolve.plates;
   if(p)return p;
   // The field guide reconstructs a pose from an arbitrary playhead.
   // Use the move's actual resistance window, including its release.
   const a=v.spec?.armor,t=v.time;
   if(!a)return null;
   const on=v.planted?0:a[0];
   return {heat:cap((t-on)/plateTime.ignite)*cap(1-(t-a[1])/plateTime.cool),guard:0,seam:0}
 }
 function pose(v){
   const body=stance(v);
   if(v.resolve?.type==='heavy'&&v.hp){
     const plates=plateSample(v);
     if(plates&&(plates.heat||plates.guard||plates.seam||body?.armor||body?.kind==='guard'))
       return {...body,plates};
   }
   if(v.kind)return {...body,species:v.kind};
   if(!v.jade)return body;
   return {...body,jade:v.jade}
 }
 function stance(v){
   const r=v.resolve;
   if(!r)return null;
   const armor=resistance(v).armor;
   if(r.guard){
     const q=r.reaction;
     const pulse=q?.kind==='guard'?(1-ease(q.u))*q.weight:0;
     const hold=v.jade?EtherPulse.guard.hold:r.relief?.shield?relief.hold:guard.hold;
     return {kind:'guard',x:q?.x||0,y:q?.y||0,weight:pulse,u:1-r.guard/hold,
       brace:r.guardHit?1:.33+.67*ease((hold-r.guard)/.085),armor:false}
   }
   if(r.reaction)return {...r.reaction,armor};
   // Dip into a planted stance at the beginning of this specific windup.
   // The orange plates remain lit into the move's usual armored section.
   if(v.planted&&v.time<.17)
     return {kind:'plant',x:0,y:0,u:v.time/.17,weight:0,armor};
   return armor?{kind:null,armor,u:0,weight:0,x:0,y:0}:null
 }
 function recoil(r){
   const q=r?.reaction;if(!q)return null;
   const {x,y,u,weight,down,kind}=q;
   const stagger=kind==='break',local=kind==='local';
   const force=weight*(.5+.5*ease(u/.14))*(1-ease((u-(stagger?.70:.28))/(stagger?.30:.70)));
   const drop=stagger?force*2.3:down?force*1.65:force*(-.8+1.6*ease((u-.3)/.28));
   return {x,y,weight:force,drop,local,down,stagger}
 }
 return {init,resistance,decide,apply,tick,defend,attack,recoil,pose,trackPlates,hazards,bodies,buffer,steel,cuts,guard,relief}
})();
