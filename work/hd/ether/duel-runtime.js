// All simulations share the same combat loop. Members share art, but
// each one owns its attack, stagger, health, motion and death timelines.
const Duel=(()=>{
 const home=foe.slice(),max=12;
 const heavy=()=>Rival.form==='heavy';
 let simulation=null,training='normal',life=max,units=[],slams=[],pulses=[],wave=0;
 let evadeMark=null,team,prior=null,lab=null;
 const {depth,point,dist,wrap}=EtherMoves;
 const overlap=new Set();
 let settleDelay=0;
 let startedAt=0,summary=null,heavyKills=0,pickedUp=0,heal=null;
 const burgers=[];
 let end=0,elapsed=0,hurt=-1,hurtDir=0,framing=0,nextWave=-1;
 const active=()=>!!simulation&&!mode&&!auto;
 const repeatHeavy=()=>simulation==='b';
 const yard=()=>simulation==='c';
 const waves=[
   {members:['normal','jade']},
   {members:['gravity','normal'],title:'引力型 + 普通'},
   {members:['ram','normal'],title:'冲刺型 + 普通',pillars:true},
   {members:['heavy'],title:'重型以骸'}
 ];
 const pairs={
   duo:['ram','gravity','冲撞 + 引力'],ram:['ram','jade','冲撞 + 蓄能'],
   gravity:['gravity','jade','引力 + 蓄能'],heavy:['ram','heavy','冲撞 + 重型']
 };
 const choice=new URLSearchParams(location.search).get('pair');
 let pair=Object.hasOwn(pairs,choice)?choice:'duo';
 const formName=()=>heavy()?'重型以骸':'普通以骸';
 function make(slot,x,y,wait,form=Rival.form){
   const maxHp=EtherMoves.profiles[form].hp;
   const v={slot,x,y,wait,hp:maxHp,maxHp,
     jade:null,
     resolve:EtherImpact.init(form),form,act:'idle',variant:'plain',phase:0,facing:4,angle:0,deadTime:0,fall:0,fallTime:0,
     lastHit:-12,dir:0,weapon:0,cold:false}
   Quarry.constrain(v);
   return v
 }
 const primary=()=>units.find(v=>v.hp>0)||units.at(-1);
 function sync(){
   const first=primary();
   const anchor=first&&!first.hp?hero:first;
   foe[0]=anchor?.x??home[0];foe[1]=anchor?.y??home[1]
 }
 function fitRoof(){
   RoofPath.reset();
   // The meadow and stream extend indefinitely. Bring a distant party
   // back together without restarting the encounter or healing anyone.
   if(!RoofPath.inside(hero,Quarry.bodyRadius(hero)))Object.assign(hero,{x:605,y:341});
   Quarry.fitRoof(hero);Quarry.constrain(hero);
   if(team)team.prev={x:hero.x,y:hero.y};
   for(const b of burgers)RoofPath.constrain(b,19);
   const party=[];
   for(const v of units)if(v.hp){
     if(!RoofPath.inside(v,Quarry.bodyRadius(v))||dist(v,hero)<55)
       RoofPath.place(v,hero,party);
     Quarry.constrain(v);party.push(v)
   }
   sync()
 }
 // A replacement only owns its squad. Keep the hero, pending contacts,
 // loose grass, shock waves and damaged scenery on their original clocks.
 function spawn(n,arriving=false){
   wave=n;nextWave=-1;overlap.clear();team=EtherTactics.group(hero);
   const round=simulation==='a'?waves[n-1]:null;
   const members=round?.members??(yard()?pairs[pair].slice(0,2):['heavy']);
   if(yard()){
     Object.assign(hero,{x:535,y:341,d:0,head:0,bearing:0,aim:0});
     team.prev={x:hero.x,y:hero.y}
   }
   const side=vx(hero.d)<-.1?-1:1;
   if(!arriving||round?.pillars)Quarry.reset(yard()||!!round?.pillars,hero,side,arriving);
   if(arriving)lockPan.reframe(.48);
   Rival.setForm(members[0]==='heavy'?'heavy':'normal');
   const delay=EtherMoves.profiles[Rival.form].entry;
   if(Quarry.active&&members.length===2){
     units=members.map((kind,i)=>make(i,hero.x+side*(i?-150:274),hero.y+(i?121:0),
       i?.75:.32,kind==='heavy'?'heavy':'normal'))
   }else if(members.length===2){
     units=[make(0,hero.x+108*side,hero.y-26,delay),make(1,hero.x+205*side,hero.y+54,delay)]
   }else if(arriving){
     // Prefer an open lane in front, even if the player stands with
     // their back to one of the remaining pillars from wave three.
     const base=side<0?Math.PI:0;
     let spot;
     const turns=repeatHeavy()?(heavyKills%2?[.8,-.65,1.4,3,4]:[-.65,.8,-1.3,-3,4]):[0,1,-1,2,-2,3,-3,4];
     for(const turn of turns){
       spot=point(hero,base+turn*Math.PI/4,224);
       if(burgers.some(b=>dist(spot,b)<100||Math.abs(spot.x-b.x)<90&&spot.y>b.y&&spot.y-b.y<170))continue;
       if(!Quarry.obstructed(hero,spot,Quarry.solids,35))break
     }
     units=[make(0,spot.x,spot.y,delay)]
   }else{
     units=[make(0,hero.x+188*side,hero.y-6,delay)]
   }
   for(const v of units){
     if(Rooftop.enabled)RoofPath.place(v,hero,units.slice(0,v.slot));
     const kind=members[v.slot];
     if(kind==='jade')v.jade=EtherPulse.init();
     else if(kind==='gravity'||kind==='ram')v.kind=kind;
     if(repeatHeavy())v.heavyKills=heavyKills;
     v.facing=dir(hero.x-v.x,(hero.y-v.y)/depth);EtherTactics.init(v,team);
     if(arriving){
       v.entryTime=-(v.form==='heavy'?.52:.4+.14*v.slot);
       v.lift=v.form==='heavy'?170:130
     }
   }
   sync()
 }
 function reset(){
   overlap.clear();EtherRanges.clear();
   if(lab)lab.isolated=false;
   startedAt=clock;summary=heal=null;heavyKills=pickedUp=0;burgers.length=0;
   if($('phoneResult').open)$('phoneResult').close();
   life=max;wave=0;units=[];slams=[];pulses=[];framing=elapsed=end=0;hurt=-1;nextWave=-1;
   pending=[];collecting=false;shake=evadeMark=prior=team=null;hero.resolve=null;
   if(active()){
     hero.resolve=EtherImpact.init('player');PlayerGuard.clear();
     spawn(repeatHeavy()?2:1)
   }
   else{Quarry.reset(false);sync()}
 }
 function off(){
   if(simulation)Rival.setForm(training);
   simulation=null;reset()
 }
 function selectSimulation(id){
   if(!id)off();
   else{
     if(!simulation)training=Rival.form;
     simulation=id
   }
   if(mode)setMode(0);
   else restart(false);
   game.focus({preventScroll:true})
 }
 function startChallenge(id='a'){selectSimulation(id)}
 function control(){
   const choose=$('etherealForm');
   function syncForm(){
     choose.hidden=active()||auto||!!mode;
     choose.dataset.form=Rival.form;
     choose.querySelector('span').textContent=formName();
     choose.title=heavy()?'切换为普通以骸':'切换为重型以骸';
     choose.setAttribute('aria-label',formName()+'，'+choose.title)
   }
   syncForm();
   choose.onclick=()=>{
     Rival.setForm(heavy()?'normal':'heavy');
     syncForm();game.focus({preventScroll:true})
   };
   const lineup=$('quarryLineup');
   if(lineup)lineup.hidden=!yard()||!active();
   for(const [id,button] of [[null,$('freePlay')],['a',$('etherealDuel')],['b',$('etherealDuelB')],['c',$('etherealDuelC')]]){
     const selected=!auto&&simulation===id;
     button.setAttribute('aria-pressed',String(selected));
     button.onclick=()=>selectSimulation(selected?null:id)
   }
 }
 function finish(result){
   end=result;elapsed=0;pulses=[];EtherRanges.clear();clearInputs();
   if(!yard()&&Duel.onChallengeEnd){
     const kills=repeatHeavy()?heavyKills:waves.slice(0,wave-1).reduce((n,w)=>n+w.members.length,0)+units.filter(v=>!v.hp).length;
     summary={simulation,won:result>0,wave,total:waves.length,seconds:Math.floor(clock-startedAt),kills,pickedUp}
   }
   hero.resolve.buffer=null;
   for(const v of units)if(v.hp){
     clearMove(v);EtherTactics.release(v,team);
     if(v.jade)v.jade=EtherPulse.init();
     v.state='observe';v.resolve=EtherImpact.init(v.form)
   }
 }
 function targets(){
   if(!active())return [{slot:-1,x:foe[0],y:foe[1]}];
   return units.filter(v=>v.hp>0)
 }
 // Only a simulation slice collects contacts. Direct hits from an external
 // caller outside simulation (e.g. a fixed test probe) resolve immediately.
 let collecting=false,pending=[],shake=null;
 const resistance=EtherImpact.resistance;
 function collect(target,attacker,profile,angle,at,weap,cold=false,source=attacker,record=null,heading=angle){
   pending.push({target,attacker,source,record,profile,angle,at,weap,cold,heading});
   if(!collecting)flush()
 }
 function struck(w,double,index=0,d=0,cold=false,segment=0,at=null){
   const v=units[index];
   if(!active()||end||!v?.hp)return;
   const p=EtherImpact.attack(w,hero.act==='attack'&&weapon===w?hero.move:0,segment,double);
   const ray=d*Math.PI/4;
   const a=w===1?Math.atan2((v.y-hero.y)/depth,v.x-hero.x):ray;
   // Keep the blade's aim separate from recoil skew. Billy's incoming
   // ray is screen-space; unproject it once for the ground-plane fan.
   const heading=w===1&&at?Math.atan2(Math.sin(ray)/depth,Math.cos(ray)):a;
   const big=v.form==='heavy';
   at??={x:v.x-Math.cos(a)*(big?31:23),y:v.y-(v.lift||0)-(big?80:62)-Math.sin(a)*12};
   const counter=hero.riposte?.phase==='strike'&&hero.riposte.target===v&&segment===0;
   collect(v,hero,counter?{...p,riposte:true,stop:Math.max(.065,p.stop)}:p,a+p.skew*(Math.cos(a)<0?-1:1),at,w,cold,hero,null,heading)
 }
 function cancel(v){
   if(v===hero){
     stopSprint(hero,true);PlayerGuard.drop(hero);hero.riposte=null;
     Object.assign(hero,{act:'idle',time:0,stride:0,attack:null,frame:0,move:0,
       mask:0,entry:null,carry:null,evade:null,queue:false,burstClip:null,settle:-1,contactsDone:null});
     if(hero.guns)hero.guns.queue=0;
     return
   }
   if(v.move==='gravity'&&v.time>=v.spec.pullStart&&v.time<v.spec.start)Quarry.collapse(v);
   if(v.jade&&!v.hp)v.jade=EtherPulse.init();
   if(v.spec&&v.time<v.spec.start)EnemyRecords.count(v.record,'cut');
   if(v.spec&&v.time>=v.spec.start&&v.time<v.spec.end)team.quiet=Math.max(team.quiet,EtherMoves.gap);
   // A punish never shortens the remaining recovery plus the ready interval.
   const recovery=v.state==='recover'&&v.spec?v.spec.total-v.time+interval(v):0;
   v.wait=Math.max(v.wait,recovery);
   v.fall=v.lift||0;v.fallTime=0;v.entryTime=null;
   clearMove(v);v.plan=0;v.act=v.hp?'idle':'death';v.state=v.hp?'hit':'death';
   EtherTactics.release(v,team);
   if(!v.hp){
     if(hero.riposte?.target===v)hero.riposte=null;
     overlap.delete(v.slot);
     for(const ally of units)if(ally.hp&&!ally.spec){ally.plan=0;ally.side=0;ally.target=null}
     lockPan.reframe(.34);sync()
   }
 }
 function register(e,h){
   const v=e.target,dead=h.kind==='death',player=v===hero;
   if(player){
     EnemyRecords.count(e.record,h.clash?'perfect':h.kind==='guard'?'block':'hit');
     if(e.attacker?.move==='cleave')e.attacker.sweepResult=h.kind;
     if(h.clash)hero.riposte=e.source?.hp?{target:e.source,phase:'ready',queued:false}:null;
     if(h.damage){hero.riposte=null;life=Math.max(0,life-h.damage);hurt=clock;hurtDir=dir(Math.cos(h.angle),Math.sin(h.angle))}
   }
   else{
     v.hp=Math.max(0,v.hp-h.damage);v.dir=h.angle*4/Math.PI;v.weapon=e.weap;v.cold=e.cold;v.lastHit=clock;
     if(dead&&repeatHeavy()){
       heavyKills++;
       const b={x:v.x,y:v.y+9,age:0,amount:4+Math.floor(Math.random()*7)};
       if(Rooftop.enabled)RoofPath.constrain(b,19);
       burgers.push(b)
     }
     hitAt=clock;hitDir=v.dir;lastWeapon=e.weap;lastColdHit=e.cold;
     if(h.damage){
       hits++;streak=clock+1;
       if(e.weap===1&&!h.crit)BillyFire.damage(v,clock,v.dir);
       else numbers.push({t:clock,d:v.dir,w:e.weap,x:v.x+(hits%3-1)*19,
         y:v.y-(v.lift||0)-(v.form==='heavy'?158:124),amt:h.damage,crit:h.crit})
     }
   }
   EtherImpact.apply(v,h);
   if(dead||h.stun)cancel(v);
   else if(v.jade&&h.kind==='guard')EtherPulse.absorb(v);
   else if(!player&&v.resolve.relief?.shield&&h.kind==='guard'&&e.weap!==1)shove(v);
   if(h.jadeBreak)pulses.push(EtherPulse.release(v,e.heading,lab?.isolated?null:'jadeBurst/plain'));
   if(!player&&e.record&&h.damage)EnemyRecords.count(e.record,'hit');
   const weight=h.kind==='break'?4.3:h.clash||h.riposte?2.7:
     h.impact>=55&&h.kind!=='local'&&h.kind!=='guard'?1.85:0;
   if(weight&&(!shake||clock-shake.at>.10||weight>shake.weight))
     shake={at:clock,weight,x:Math.cos(h.angle),y:Math.sin(h.angle)};
   v.resolve.feedback={...h,time:clock,cold:e.cold}
 }
 function flush(){
   collecting=false;
   // Guard suspends the normal AI turn. Face the player's final position
   // after movement and pushes, before testing any hits in this slice.
   if(!end)for(const v of units)if(v.hp&&v.jade&&v.resolve.guard){
     const {x,y}=EtherMoves.delta(v,hero);
     if(x*x+y*y<1e-8)continue; // Keep the last bearing during exact dash overlap.
     v.aim=v.toward=Math.atan2(y,x);
     v.facing=dir(x,y);v.offset=0
   }
   if(!pending.length)return;
   const batch=pending;pending=[];
   // Resolve outgoing and incoming attacks from the same snapshot. Multiple
   // simultaneous contacts on one victim share one reaction and one stop.
   const groups=new Map();
   for(const e of batch){
     const old=groups.get(e.target);
     if(!old){groups.set(e.target,e);continue}
     const a=old.profile,b=e.profile,base=b.impact>a.impact?e:old;
     const flanked=e.target===hero&&(old.flanked||!PlayerGuard.faces(old)||!PlayerGuard.faces(e));
     groups.set(e.target,{...base,flanked,profile:{...base.profile,damage:a.damage+b.damage,loss:a.loss+b.loss,stop:Math.max(a.stop,b.stop)}})
   }
   // Read armor after both pose clocks advance to this contact, before
   // register() can invalidate either participant's attack.
   const outcomes=Array.from(groups.values(),e=>[e,EtherImpact.decide(e,e.target===hero?life:e.target.hp)]);
   for(const [e,h] of outcomes){
     if(h.kind==='guard'&&hero.act==='attack')h.at=PlayerGuard.touch(h.at);
     register(e,h);
     // Only a physical strike transmits the reversal. A detached
     // travelling wave cannot stagger a distant or dead caster.
     if(h.clash&&e.attacker?.hp){
       const v=e.attacker;
       if(v.move==='ram'&&v.hp&&!v.resolve.stun){
         // The same rush travels along the defender's facing. It cannot
         // steer toward a target or make a second hit on the defender.
         v.reflected=true;v.facing=hero.d;v.angle=v.facing*Math.PI/4;v.aim=v.angle;
         v.time=v.spec.start;v.travel=0;v.stopped=false;v.hit=false;
         v.locked=true;v.state=v.act='attack';v.target=null;
         v.resolve.stop=Math.max(v.resolve.stop,h.stop);
         continue
       }
       const reply=PlayerGuard.stagger(v,h);
       EtherImpact.apply(v,reply);cancel(v);
       if(reply.kind==='break')sound('shatter',v.x,1,.63)
     }
   }
   for(const e of batch)if(e.attacker?.resolve){
     const h=e.target.resolve.last;
     if(e.attacker===hero?life:e.attacker.hp)e.attacker.resolve.stop=Math.max(e.attacker.resolve.stop,h.stop)
   }
   const best=outcomes.reduce((a,b)=>a[1].stop>=b[1].stop?a:b);
   const [e,h]=best;
   if(!h.jadeBreak)contactSound(e,h);
   if(!life){finish(-1);return}
   if(!units.some(v=>v.hp)&&nextWave<0){
     if(yard())finish(1);
     else if(repeatHeavy())nextWave=1;
     else if(wave<waves.length)nextWave=1.05;
     else finish(1)
   }
 }
 function travel(v,x,y){
   v.x+=x;v.y+=depth*y
 }
 function separate(){
   if(units.length!==2||!units[0].hp||!units[1].hp)return;
   const [a,b]=units,x=b.x-a.x,y=(b.y-a.y)/.78,r=Math.hypot(x,y);
   if(r>=81)return;
   if(a.spec&&b.spec)return;
   let k=a.spec?0:b.spec?1:.5;
   const dx=(81-r)*(r?x/r:0),dy=(81-r)*(r?y/r:1);
   const canA=EtherTactics.inside({x:a.x-dx,y:a.y-depth*dy},team.bounds);
   const canB=EtherTactics.inside({x:b.x+dx,y:b.y+depth*dy},team.bounds);
   if(!canA)k=0;
   if(!canB)k=1;
   if(canA&&!a.spec)travel(a,-dx*k,-dy*k);
   if(canB&&!b.spec)travel(b,dx*(1-k),dy*(1-k))
 }
 function shove(v){
   const r=v.resolve,q=r.relief,t=EtherImpact.relief;
   if(hero.act==='dash'||hero.resolve.stun||hero.resolve.push)return;
   const d=dist(v,hero);
   if(!d||d>126)return;
   q.shield=false;q.follow=t.follow;
   r.guard=t.release;
   const {x,y}=EtherMoves.delta(v,hero);
   const push=(x,y,travel)=>({x,y,travel,brace:true,shove:true,time:0,duration:t.release});
   // Contact only moves the two roots. No damage, stun or attack cancel.
   hero.resolve.push=push(x/d,y/d,t.push);
   r.push=push(-x/d,-y/d,t.step);
   sound('pushHeavy',v.x)
 }
 // Swept movement against every solid circle, not just correction after
 // penetration. Truncate a blocked push instead of carrying it forward.
 function displace(v,dt){
   const r=v.resolve,p=r.push;if(!p)return;
   if(p.shove&&v.act==='dash'){r.push=null;return}
   const old=p.time/p.duration;
   p.time=Math.min(p.time+dt,p.duration);
   // A parried weapon moves before the planted body. Accelerate for
   // one beat then catch the slide, with the same sweep at every FPS.
   const u=p.time/p.duration;
   const want=p.travel*(p.brace?ease(u)-ease(old):(1-old)**3-(1-u)**3);
   const player=v===hero,stride=allowed(v,p,want);
   const dx=stride*p.x,dy=stride*p.y*depth;
   v.x+=dx;v.y+=dy;
   if(player){team.prev.x+=dx;team.prev.y+=dy}
   if(stride<want||p.time>=p.duration-1e-8)r.push=null
 }
 function allowed(v,p,want){
   let stride=want;
   function limit(q,radius){
     const b=EtherMoves.delta(v,q),along=b.x*p.x+b.y*p.y,side=b.y*p.x-b.x*p.y;
     if(along>0&&Math.abs(side)<radius)
       stride=Math.min(stride,Math.max(0,along-Math.sqrt(radius*radius-side*side)))
   }
   const player=v===hero;
   for(const u of units)if(u!==v&&u.hp&&!u.lift&&!overlap.has(u.slot))
     limit(u,player?(u.form==='heavy'?66:55):81);
   if(!player&&hero.act!=='dash'&&!overlap.has(v.slot))limit(hero,v.form==='heavy'?66:55);
   if((Rooftop.enabled||Quarry.solids.length)&&want>0)stride=Quarry.trace(v,Math.atan2(p.y,p.x),stride,player?19:v.form==='heavy'?35:26).length;
   return Math.min(stride,EtherTactics.edge(v,p.x,p.y,team.bounds))
 }
 function clocks(v,dt){
   const r=v.resolve,player=v===hero;
   const frozen=!!r.stop;
   v.blockFrame=frozen||!!r.stun||!!r.guard;
   if(!frozen){
     if(v.fall)v.fallTime+=dt;
     displace(v,dt);
     if(!player&&v.blockFrame){
       v.wait=Math.max(0,v.wait-dt);
       for(const id in v.cd)v.cd[id]=Math.max(0,v.cd[id]-dt);
       v.since+=dt
     }
   }
   EtherImpact.tick(r,dt);
   if(player)return;
   if(v.jade&&!frozen)EtherPulse.tick(v,dt);
   if(!r.guard&&!r.stun&&(v.state==='guard'||v.state==='hit')){
     v.state='observe';v.ready=false;v.think=v.plan=0
   }
   if(!frozen&&EtherImpact.defend(v)){
     EtherTactics.release(v,team);v.state='guard';v.act='idle';v.blockFrame=true
   }
 }
 function slice(){
   if(!active()||end)return Infinity;
   let step=Infinity;
   // Stop at the edited sword contact so a slow display frame never
   // advances the weapon beyond the point where the impact freezes it.
   if(hero.act==='attack'&&hero.attack&&!hero.resolve.stop){
     const next=hero.attack.contacts.find(([t])=>t>hero.frame);
     if(next){
       const config=StudioMotion.strikeConfig(hero.attack,hero);
       const frame=hero.editFrame??StudioMotion.project(config,hero.frame);
       const dt=(StudioMotion.project(config,next[0])-frame)/(60*(hero.riposte?.rate||1));
       if(dt>1e-8)step=Math.min(step,dt)
     }
   }
   function clip(r){step=Math.min(step,r.stop||r.stun||r.guard||Infinity)}
   clip(hero.resolve);
   for(const v of units)if(v.hp){
     clip(v.resolve);
     if(v.move==='gravity'||v.move==='ram'){
       for(const key of [v.spec.lock,v.spec.start,v.spec.end])if(key-v.time>1e-8)step=Math.min(step,key-v.time)
     }
     if(v.move==='cleave'&&v.spec.end-v.time>1e-8)step=Math.min(step,v.spec.end-v.time);
     // Split at contact and at the parry boundary. A slow frame that
     // crosses both must not turn a well timed input into a late block.
     if(v.spec&&PlayerGuard.held()&&v.spec.start-v.time>1e-8)
       step=Math.min(step,v.spec.start-v.time)
   }
   const rush=hero.riposte;
   if(rush?.phase==='rush')step=Math.min(step,rush.duration-rush.time);
   if(hero.guard.brace>1e-8)step=Math.min(step,hero.guard.brace);
   const remaining=hero.guard.window;
   if(remaining>1e-8)step=Math.min(step,remaining);
   return step
 }
 function buffer(evade){
   if(!active()||mode||paused||end)return false;
   const r=hero.resolve;
   if(!r.stop&&!r.stun)return false;
   if(evade){
     if(!r.stop||!r.stun){
       if(r.stun<=EtherImpact.buffer+1e-8&&!r.buffer?.evade&&hero.dashCooldown<=r.stop+r.stun+1e-8)
         r.buffer={evade:true,d:directionPad()??pointerFacing(hero)}
     }
   }else if(!r.stun&&!r.buffer)r.buffer={evade:false};
   return true
 }
 function resume(){
   const r=hero.resolve;
   if(!r.buffer||r.stop||r.stun||end)return;
   const cmd=r.buffer;r.buffer=null;
   if(cmd.evade){
     if(hero.dashCooldown>0||hero.act==='dash')return;
     if(hero.act==='attack'){hero.evade=cmd.d;hero.queue=false}
     else beginDash(cmd.d)
   }else tryAttack()
 }
 function hurtPlayer(s,angle,p,attacker){
   if(s.hit||end)return;
   if(hero.act==='dash'||prior?.dash){
     if(!s.evaded&&(!evadeMark||clock-evadeMark.at>.20)){
       evadeMark={at:clock,x:hero.x,y:hero.y-58};
       sound('glint')
     }
     s.evaded=true;return
   }
   s.hit=true;
   const at={x:hero.x-18*Math.cos(angle),y:hero.y-(p.down?91:57)-Math.sin(angle)*10};
   collect(hero,attacker,p,angle,at,-1,false,attacker||units[s.owner],s.record)
 }
 function tickPulses(dt){
   for(const s of pulses){
     const prev=s.age;s.age+=dt;
     if(prev>=EtherPulse.duration)continue;
     for(const v of units){
       if(!EtherPulse.touch(s,prev,v))continue;
       s.hits.add(v.slot);
       const at={x:v.x-18*Math.cos(s.angle),y:v.y-59-10*Math.sin(s.angle)};
       // Detached blast: credit the hit without freezing the player or
       // the source a second time, even when the source is already dead.
       collect(v,null,EtherPulse.spec,s.angle,at,0,false,units[s.owner],s.record)
     }
   }
   if(pulses.length&&pulses[0].age>=EtherPulse.life)pulses=pulses.filter(s=>s.age<EtherPulse.life)
 }
 function tickGround(dt){
   for(const s of slams){
     const prev=s.age;s.age+=dt;
     if(!end){
       // Secondary sounds originate on the travelling front, even on
       // a miss. They share the visual start times and pause with it.
       if(s.variant==='wave'&&prev<HammerField.ring.delay&&s.age>=HammerField.ring.delay)
         sound('wave',s.x,s.radial?.9:1);
       for(const p of s.line)if(prev<p.start&&s.age>=p.start)
         sound('spike',p.x,.9+.085*p.index,p.index?.67:1);
       const hit=HammerField.secondary(s,hero,prev,prior||hero);
       if(hit){
         // A dash through a travelling front clears it for this player.
         hurtPlayer(s,hit.angle,EtherImpact.hazards[s.variant],null);
         if(s.evaded)s.hit=true
       }
     }
   }
   if(slams.some(s=>s.age>=s.life))slams=slams.filter(s=>s.age<s.life)
 }
 function clearMove(v){
   v.reflected=false;v.stones=null;
   v.planted=false;v.prevAim=v.prevTravel=null;v.last=v.move||v.last;
   v.spec=v.move=v.target=null;v.locked=false;v.time=v.phase=v.travel=0;
   v.variant='plain';v.act='idle';v.lift=0;v.origin=null
 }
 const interval=v=>EtherMoves.profiles[v.form].interval*(1-.6*v.ferocity);
 function start(v,s,variant){
   v.reflected=false;v.stones=Quarry.active?new Set():null;
   v.linkChecked=false;v.sweepResult=null;v.spec=s;v.move=s.id;v.act=v.state='attack';v.phase=v.time=v.travel=0;
   v.hit=v.evaded=v.missed=v.stopped=false;v.locked=s.lock===0;v.plan=v.patience=v.since=0;
   v.cd[s.id]=s.cd*(1-.3*v.ferocity);
   // Aim only inside the existing facing cone. A circling player can get
   // behind the sweep during its wind-up. Never flip the strike hand.
   v.angle=s.arc?v.aim:v.toward;
   v.facing=dir(Math.cos(v.angle),Math.sin(v.angle));
   if(s.ground)v.angle=v.facing*Math.PI/4;
   v.aim=v.angle;v.target={x:hero.x,y:hero.y};
   // Choose once at commitment. Fixed playback supplies an explicit variant.
   v.variant=s.jump?(variant??(Math.random()<s.waveChance?'wave':'plain')):
     s.id==='hammer'?(variant||HammerField.roll()):'plain';
   if(s.id==='ram')sound('roar',v.x,1.15,.74);
   if(s.id==='gravity')sound('wave',v.x,1.18,.54);
   v.record=lab?.isolated?null:s.id+'/'+v.variant;
   EnemyRecords.count(v.record,'start');
   if(s.id==='hammer')v.lastVariant=v.variant;
   if(s.jump)v.origin={x:v.x,y:v.y};
   v.regroup=v.bait=0;team.review=0
 }
 // Predict the same stopping point for floor warnings and for the
 // actual step. If an obstacle moves away the preview moves with it.
 function freeStep(v,want){
   const s=v.spec;
   const c=Math.cos(v.angle),b=Math.sin(v.angle);
   let step=want;
   function stopAt(other,radius){
     const {x,y}=EtherMoves.delta(v,other),along=x*c+y*b,across=x*b-y*c;
     if(along>0&&Math.abs(across)<radius)
       step=Math.min(step,Math.max(0,along-Math.sqrt(radius*radius-across*across)))
   }
   if(!prior?.dash&&hero.act!=='dash')stopAt(hero,s.ground?Rival.hammer.reach(v.form==='heavy'):v.form==='heavy'?66:55);
   if(Rooftop.enabled||Quarry.solids.length)step=Quarry.trace(v,v.angle,step,v.form==='heavy'?35:26).length;
   for(const mate of units)if(mate!==v&&mate.hp)stopAt(mate,81);
   return Math.min(step,EtherTactics.edge(v,c,b,team.bounds))
 }
 // Project the remaining movement using the same collision stops as stepRoot.
 // Re-evaluate if a body moves out of a locked lane before contact.
 function projectedStep(v,t){
   if(v.stopped||!v.spec.drive)return 0;
   return freeStep(v,Math.max(0,EtherMoves.drive(v.spec,t)-v.travel))
 }
 function forecast(v){
   const p=EtherMoves.landing(v),s=v.spec;
   if(v.stopped||s.jump||v.time>=s.start)return p;
   return point(p,v.angle,projectedStep(v,s.end))
 }
 function stepRoot(v,prev){
   const s=v.spec;
   if(v.stopped||!s.drive)return;
   const want=EtherMoves.drive(s,v.time)-EtherMoves.drive(s,prev);
   if(want<=0)return;
   // Stop on collision. Never carry the player, follow an evasion or
   // catch up on rejected displacement after an obstruction disappears.
   const c=Math.cos(v.angle),b=Math.sin(v.angle);
   const step=freeStep(v,want);
   if(step<want)v.stopped=true;
   travel(v,c*step,b*step);v.travel+=step
 }
 // Resolve crashes through the same hit queue as swords and fists.
 // The wall cannot damage the player or activate a stored parry.
 function crash(v,other,wall){
   const hurt=(target,angle,damage,loss,stun,knock)=>{
     const profile={name:wall?'撞击障碍':'以骸碰撞',crash:true,damage,loss,stun,knock,impact:87,stop:.09,cue:'crush'};
     collect(target,null,profile,angle,{x:target.x,y:target.y-61},0,false,v)
   };
   if(other){
     const big=other.form==='heavy';
     hurt(other,v.angle,v.reflected?10:7,big?88:76,.62,big?14:42)
   }
   hurt(v,v.angle+Math.PI,wall?3:4,wall?36:76,wall?1.2:.68,22);
   sound('landing',v.x,1.23,.58)
 }
 function charge(v,prev,dt,oldPlayer){
   const s=v.spec;
   if(v.time<s.start||prev>=s.end||v.stopped)return;
   const want=EtherMoves.drive(s,v.time)-v.travel;
   const a=v.angle,c=Math.cos(a),b=Math.sin(a);
   const path=Quarry.trace(v,a,want);
   let hit=path.blocked?(path.stone?'wall':'edge'):null,step=path.length;
   for(const mate of units)if(mate!==v&&mate.hp&&!mate.lift){
     const len=Quarry.entry(v,mate,c,b,81);
     if(len<=step){hit=mate;step=len}
   }
   // Test relative motion on this slice. A dodge that crossed the path
   // can safely finish inside it. A reflected rush never hits its owner.
   if(!v.reflected&&!v.evaded){
     const u=cap((s.start-prev)/dt),start={x:mix(oldPlayer.x,hero.x,u),y:mix(oldPlayer.y,hero.y,u)};
     const m=EtherMoves.delta(start,hero),dx=want*c-m.x,dy=want*b-m.y;
     const length=Math.hypot(dx,dy);
     const arrival=dist(v,start)<=s.radius?0:length?Quarry.entry(v,start,dx/length,dy/length,s.radius)/length:Infinity;
     if(arrival<=1&&arrival*want<=step){
       if(hero.act==='dash'||oldPlayer.dash){
         hurtPlayer(v,a,s,v);overlap.add(v.slot);settleDelay=.08
       }else{hit=hero;step=arrival*want}
     }
   }
   travel(v,c*step,b*step);v.travel+=step;
   if(!hit)return;
   v.stopped=true;v.time=s.end;
   if(hit==='edge')return;
   if(hit===hero)hurtPlayer(v,a,s,v);
   else{
     if(path.stone&&hit==='wall')Quarry.damage(path.stone,6,a);
     crash(v,hit==='wall'?null:hit,hit==='wall')
   }
 }
 function attract(center,radius,travel,burst){
   if(travel<=0||end)return;
   for(const q of burst?units:[hero,...units]){
     const player=q===hero;
     if(q===center||(!player&&(!q.hp||q.lift||q.slot===center.owner))||
        (player&&(q.act==='dash'||prior?.dash))||q.resolve.stop&&!burst)continue;
     const d=dist(q,center);
     if(d>radius||d<1||Rooftop.enabled&&RoofPath.blocked(q,center))continue;
     const delta=EtherMoves.delta(q,center),dir={x:delta.x/d,y:delta.y/d};
     const mass=player?(q.guard.active?.46:.78):q.form==='heavy'?.60:1;
     const step=allowed(q,dir,Math.min(Math.max(0,d-(player?55:81)),travel*mass));
     q.x+=dir.x*step;q.y+=depth*dir.y*step
   }
 }
 function vortex(v,prev){
   const s=v.spec,t=v.time;
   if(prev<s.pullStart&&t>=s.pullStart)sound('surge',v.x,.73,.58);
   const span=s.pullEnd-s.pullStart;
   // Integrate the force envelope so a large display frame cannot
   // apply a full extra tick of suction after the shoulders release.
   const pull=x=>{const u=cap((x-s.pullStart)/span);return 194*span*(.5*u+.5*u*u)};
   attract(v,s.pull,pull(t)-pull(prev),false);
   if(prev<s.start&&t>=s.start){
     const slam=HammerField.make(v.x,v.y,v.facing,false,'plain');
     slam.owner=v.slot;slam.record=v.record;slam.radius=s.radius;
     slams.push(slam);sound('landing',v.x,.88);
     Quarry.smash(v,s.radius,6);
     if(dist(hero,v)<=s.radius&&(!Rooftop.enabled||!RoofPath.blocked(hero,v))){
       const d=EtherMoves.delta(v,hero);
       hurtPlayer(v,Math.atan2(d.y,d.x),s,v)
     }
   }
 }
 function advance(v,dt,oldPlayer){
   const s=v.spec,prev=v.time,oldRoot={x:v.x,y:v.y};
   v.time=Math.min(s.total,prev+dt);
   if(s.jump)EtherLeap.step(v,prev,hero,oldPlayer,team.bounds);
   else if(!v.locked){
     const allowed=Math.max(0,Math.min(s.lock,v.time)-prev);
     if(!s.ground){
       const budget=(s.arc?.42:.72)*allowed;
       const aim=Math.atan2((hero.y-v.y)/depth,hero.x-v.x);
       const angle=v.angle+cap(wrap(aim-v.angle),-budget,budget);
       if(EtherTactics.clearLane(v,s,angle,units[1-v.slot],team.bounds))v.angle=angle;
       v.aim=v.angle
     }
     v.locked=v.time>=s.lock-1e-9
   }
   if(v.form==='heavy'&&!s.followOnly&&prev<s.launch&&v.time>=s.launch)sound('roar',v.x,s.jump?1.11:.88,s.arc?.85:1);
   if(prev<s.cue&&v.time>=s.cue)sound(s.sfx,v.x,s.id==='chase'?1.13:s.id==='hammer'?.8:1);
   const special=s.id==='ram'||s.id==='gravity';
   if(!special)stepRoot(v,prev);
   if(s.id==='ram')charge(v,prev,dt,oldPlayer);
   else if(s.id==='gravity')vortex(v,prev);
   else if(s.ground&&prev<s.start&&v.time>=s.start){
     const {x,y}=EtherMoves.landing(v),big=v.form==='heavy';
     const slam=HammerField.make(x,y,v.facing,big,v.variant,!!s.jump&&v.variant==='wave');
     Quarry.smash(slam,slam.radius,big?6:4);
     slam.damage=s.damage;if(s.jump)slam.radius=s.radius;
     slam.owner=v.slot;slam.record=v.record;slams.push(slam);sound('landing',x,big?1:1.29,big?1:.8);
     const f=cap((s.start-prev)/dt);
     const p={x:mix(oldPlayer.x,hero.x,f),y:mix(oldPlayer.y,hero.y,f)};
     const front=(p.x-v.x)*vx(v.facing)+(p.y-v.y)/depth*vy(v.facing);
     if(front>0&&dist(p,slam)<slam.radius&&!Quarry.obstructed(v,p)){
       const away=s.jump&&dist(p,slam)>12?Math.atan2((p.y-slam.y)/depth,p.x-slam.x):v.angle;
       hurtPlayer(slam,away,s,v)
     }
     v.hit=slam.hit
   }else if(!s.ground&&!Quarry.obstructed(v,hero)&&EtherMoves.contact(v,prev,dt,oldRoot,hero,oldPlayer)){
     const outward=Math.atan2((hero.y-v.y)/depth,hero.x-v.x);
     const angle=s.arc?outward+(v.facing>=3&&v.facing<=5?s.skew:-s.skew):v.angle;
     hurtPlayer(v,angle,s,v)
   }
   v.phase=EtherMoves.phase(s,v.time);
   if(Quarry.active&&!s.ground&&!special)Quarry.iron(v,prev,dt,oldRoot);
   if(prev<s.end&&v.time>=s.end){
     v.state='recover';team.quiet=Math.max(team.quiet,EtherMoves.gap-(v.time-s.end))
   }
   if(v.time>=s.total-1e-9){
     v.regroup=.46;v.missed=!v.hit;v.wait=interval(v);
     clearMove(v);v.state='observe';v.think=v.plan=0
   }
 }
 // A dash has no solid body. Keep only bodies still intersecting the
 // landing point exempt until the player walks clear. An idle landing
 // separates over several ticks rather than snapping to one side.
 function passBody(a,v,r,limit){
   if(r>=limit)overlap.delete(v.slot);
   if(a.act==='dash'||v.lift>0){
     if(r<limit){overlap.add(v.slot);settleDelay=.08}
     return true
   }
   return overlap.has(v.slot)
 }
 function settle(dt){
   if(!overlap.size||hero.act==='dash'||end)return;
   const all=targets(),limit=heavy()?66:55;
   for(const slot of overlap){
     const v=all.find(u=>u.slot===slot);
     if(v?.lift>0)return;
     if(!v||dist(v,hero)>=limit)overlap.delete(slot)
   }
   if(!overlap.size||hero.resolve?.push||hero.act!=='idle')return;
   if(settleDelay>0){settleDelay-=dt;return}
   // Pick a short free exit, favouring the dash heading on a tie. Never
   // take control while the player is already walking out or attacking.
   let best=Infinity,direction=0,room=0;
   for(let i=0;i<8;i++){
     const d=hero.travel+i,c=vx(d),b=vy(d);
     let exit=0;
     for(const v of all){
       const {x,y}=EtherMoves.delta(hero,v),side=x*b-y*c;
       if(Math.abs(side)>=limit)continue;
       const far=x*c+y*b+Math.sqrt(limit*limit-side*side);
       if(overlap.has(v.slot))exit=Math.max(exit,far);
       else if(far>0&&x*c+y*b-Math.sqrt(limit*limit-side*side)<dt*225)exit=Infinity
     }
     if((Rooftop.enabled||Quarry.solids.length)&&Quarry.trace(hero,d*Math.PI/4,exit).blocked)continue;
     const cost=exit+12*(1-vx(i));
     if(cost<best){best=cost;direction=d;room=exit}
   }
   if(!Number.isFinite(best))return;
   const shift=Math.min(dt*225,room+1e-6);
   hero.x+=vx(direction)*shift;hero.y+=vy(direction)*shift*depth;
 }
 function beforeStep(){
   if(active()){
     collecting=true;resume();prior={x:hero.x,y:hero.y,dash:hero.act==='dash'}
   }
 }
 // Resolve the last sweep sample, trades, guard and break first. Roll
 // exactly once at the transition. No timers survive cancellation.
 function linkSweep(v){
   if(v.move!=='cleave'||v.state!=='recover'||v.linkChecked)return;
   v.linkChecked=true;
   const s=EtherMoves.moves.backhand,t=EtherImpact.relief;
   const outcome=v.sweepResult;
   if(outcome==='break'||v.evaded||v.resolve.stun||!life||!v.hp)return;
   // At the hip turn only, allow one adjacent octant to account for
   // sweep knockback. Once raised, the return cannot chase a sidestep.
   const d=EtherMoves.delta(v,hero),bearing=v.facing*Math.PI/4;
   const side=wrap(Math.atan2(d.y,d.x)-bearing);
   const angle=bearing+(Math.abs(side)>.58?Math.sign(side)*Math.PI/4:0);
   if(Math.abs(side)>s.cone||dist(v,hero)>s.max||
     !EtherTactics.clearLane(v,s,angle,null,team.bounds))return;
   const chance=!outcome?t.chainMiss:outcome==='guard'?t.chainGuard:
     t.chainHit+t.chainBonus*v.resolve.relief.heat;
   if(Math.random()>=chance)return;
   v.prevTravel=v.travel;v.prevAim=EtherMoves.motion(v).aimOffset;
   v.planted=false;v.last=v.move;v.purpose='chain';v.toward=angle;
   start(v,s,'plain')
 }
 function supplies(dt){
   if(heal&&(heal.age+=dt)>=.85)heal=null;
   for(let i=burgers.length-1;i>=0;i--){
     const b=burgers[i];b.age+=dt;
     if(b.age<.36||life===max||dist(hero,b)>43)continue;
     const amount=Math.min(max-life,b.amount);
     life+=amount;pickedUp++;burgers.splice(i,1);
     heal={age:0,amount:amount+(heal?.age<.12?heal.amount:0)};
     sound('glint',b.x,1.24,.55)
   }
 }
 // An arrival has no damage or attack clock. Its height is shared with
 // collision, targeting and shadows, like a jump. Stagger can interrupt it.
 function arrive(v,dt){
   const before=v.entryTime;
   v.entryTime+=dt;
   if(before<.12)v.blockFrame=true;
   if(before<0){
     const big=v.form==='heavy',t=cap(1+v.entryTime/(big?.52:.4));
     v.lift=(big?170:130)*(1-t*t);
     if(v.entryTime>=0)sound('step',v.x,big?.6:.86,big?1:.72)
   }
   if(v.entryTime>.38)v.entryTime=null
 }
 function tick(dt){
   collecting=true;
   try{simulate(dt)}finally{flush()}
   if(!end&&(heavy()||yard()))for(const v of units)if(v.form==='heavy'){
     if(!lab?.isolated)linkSweep(v);
     EtherImpact.trackPlates(v)
   }
 }
 function simulate(dt){
   if(dt<=0)return;
   settle(dt);
   if(Quarry.active||Quarry.bursts.length)Quarry.tick(dt,attract);
   if(!active())return;
   const oldPlayer=prior||{x:hero.x,y:hero.y};
   const winding=units.some(v=>v.spec?.ground&&v.time<v.spec.end+(v.form==='heavy'?.38:.08))
     ||slams.some(s=>s.variant!=='plain'&&s.age<.69);
   framing=cap(framing+dt*(winding?2.58:-2.6));
   clocks(hero,dt);
   // Advance existing fronts before this slice can emit another one.
   tickPulses(dt);
   for(const v of units)if(v.hp){
     clocks(v,dt);
     if(!end&&v.entryTime!=null)arrive(v,dt)
   }
   tickGround(dt);
   for(const v of units){
     if(!v.hp){v.deadTime+=dt;v.phase=cap(v.deadTime/.68)}
   }
   if(end){
     const previous=elapsed;elapsed+=dt;
     // Let the last hit and death pose finish before handing control to the player.
     if(summary){
       if(previous<.68&&elapsed>=.68)Duel.onChallengeEnd(summary)
     }else if(yard()&&elapsed>=1.55)restart(false);
     return
   }
   if(repeatHeavy())supplies(dt);
   if(nextWave>=0){
     nextWave-=dt;
     if(nextWave<=1e-8)spawn(repeatHeavy()?2:wave+1,true);
     else sync();
     return
   }
   if(!lab?.isolated)EtherTactics.update(team,units,hero,dt,start);
   for(const v of units)if(v.hp&&v.spec&&!v.blockFrame&&!end)advance(v,dt,oldPlayer);
   // Do not mistake a forced knockback for the start of a retreat.
   team.prev={x:hero.x,y:hero.y};
   separate();
   Quarry.constrain(hero);
   for(const v of units)if(v.hp){
     Quarry.constrain(v)
   }
   sync()
 }
 function sprites(p){
   const list=active()?units:[{x:foe[0],y:foe[1],lastHit:hitAt,dir:hitDir,weapon:lastWeapon,cold:lastColdHit,act:'idle',deadTime:0}];
   return list.filter(v=>v.deadTime<.68).map(v=>{
     const age=clock-v.lastHit,w=v.weapon;
     const strength=[13,8,21][w],delay=[.061,.042,.074][w];
     const off=strength*(1-Math.pow(1-cap(age/delay),3))*(1-ease((age-delay)/.24));
     const kick=Math.round((1-cap(age/.103))*Math.cos(age*123)*strength*.17);
     const braced=!!v.spec||!!v.resolve;
     const x=braced?v.x:v.x+(off+kick)*vx(v.dir);
     const y=braced?v.y:v.y+(off+kick)*vy(v.dir)*.78-Math.sin(cap(age/.19)*Math.PI)*(w===2?4:2);
     const pose=v.act!=='idle'?[v.facing,v.act,v.phase]:
       [v.facing??dir(p.x-x,(p.y-y)/depth),age<.32?'hit':'idle',age<.32?Math.pow(age/.32,.78):mod(clock*.55+(v.slot||0)*.37,1)];
     const lift=(v.lift||0)+(v.fall?v.fall*(1-ease((v.hp?v.fallTime:v.deadTime)/.26)):0);
     const reaction=EtherImpact.pose(v);
     // Keep the warning on the moving shoulder plates. Use the actual
     // stagger clock so a hit stop or pause cannot advance the cue.
     const r=v.resolve;
     if(reaction&&r?.relief?.cue&&r.stun>0&&r.stun<=.42&&dist(v,hero)<=EtherMoves.profiles.heavy.engage){
       const span=Math.min(.42,reaction.duration||.42);
       reaction.gather=ease((1-r.stun/span)/.56)
     }
     if(v.hp&&v.resolve?.stun){pose[1]='hit';pose[2]=reaction?.u||0}
     else if(v.resolve&&pose[1]==='hit'){pose[1]='idle';pose[2]=mod(clock*.55,1)}
     const alpha=v.entryTime<0?ease((v.entryTime+(v.form==='heavy'?.52:.4))/.16):1-ease((v.deadTime-.45)/.23);
     return {x,y,v,lift,reaction,air:cap(lift/EtherMoves.moves.leap.height),pose,variant:v.variant,motion:EtherMoves.motion(v),age,alpha,flash:cap(1-age/.068)*(v.resolve?.last?.kind==='break'?.89:v.resolve?.last?.kind==='guard'?.15:v.resolve?.last?.kind==='local'?.23:w===1?.36:.61)}
   })
 }
 function hud(){
   if(!active())return;
   g.save();g.textBaseline='middle';
   const box=(x,y,w,h,r,c)=>{
     if(w<=0)return;
     g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(r,w/2));g.fill()
   };
   CombatHUD.foeMeter(Duel.result);
   if(!summary&&(end||nextWave>0&&!repeatHeavy())){
     // Leave room for the fixed wave counter on short landscape screens.
     const mobile=document.documentElement.classList.contains('playingWide');
     const scale=mobile?game.width/meterWidth*.94:viewScale*(meterWidth<580?1.68:meterWidth<790?1.26:1);
     g.translate(game.width*.5,mobile?Math.max(66*scale,game.height*.21):82*scale);g.scale(scale,scale);
     const message=end>0?'战斗胜利':end<0?'重新迎战':'下一波 · '+waves[wave].title;
     if(!end)g.globalAlpha*=ease((1.05-nextWave)/.18)*ease(nextWave/.2);
     box(-90,-17,180,34,12,'#101017ef');g.fillStyle='#fff';g.textAlign='center';g.font='600 14px Microsoft YaHei, sans-serif';
     g.fillText(message,0,0)
   }
   g.restore()
 }
 // Ease the camera out for a raised arm and damp the impact vertically.
 // HUD and input tracking stay in screen space.
 function framingBox(){
   // Frame the attacker's reach, not a point above the player's head.
   // An upward dash must still leave room for the descending fist.
   let top=hero.y-126,bottom=hero.y+36;
   // As the fists descend, move framing from the raised hands to the
   // hazard footprint. Keep the same envelope if recovery is interrupted.
   const special=slams.find(s=>s.variant!=='plain');
   const follow=special?ease(special.age/.27)*(1-ease((special.age-.7)/.26)):0;
   for(const v of units){
     if(!v.hp)continue;
     const reach=Math.max(0,vy(v.facing))*.78*Rival.hammer.reach(v.form==='heavy');
     top=Math.min(top,v.y-(v.lift||0)-(v.form==='heavy'?244-83*follow:199));
     bottom=Math.max(bottom,v.y+reach+36)
   }
   if(follow){
     const s=special,wave=s.variant==='wave';
     const extent=HammerField.ring.end*special.waveDepth+26;
     const high=wave?s.y-extent:Math.min(s.y,s.line.at(-1).y)-119;
     const low=wave?s.y+extent:Math.max(s.y,s.line.at(-1).y)+36;
     top=mix(top,Math.min(top,high),follow);
     bottom=mix(bottom,Math.max(bottom,low),follow)
   }
   return {top,bottom}
 }
 function zoom(base){
   // A sprite cell occupies 3.4 world units for both fighters. Quantize
   // the entire camera so weapons, feet and attack guides stay together.
   // At the widest setting keep the roof exits in frame. The two
   // inspection zooms retain their native combat scale.
   const cell=3.4,pitch=Rooftop.enabled&&base===1?2.53:cell;
   const normal=Math.max(1,Math.round(base*viewScale*pitch));
   if(!active()||!framing)return normal/cell;
   const box=framingBox(),fit=Math.max(1,Math.floor(game.height*cell/(box.bottom-box.top)));
   return Math.round(mix(normal,Math.min(normal,fit),ease(framing)))/cell
 }
 function camera(l,top,w,h,p,k){
   if(!active())return [l,top];
   // Shake is specified in reference screen pixels.
   k/=viewScale;
   if(yard()&&!Rooftop.enabled){
     l=w>=1030?605-w/2:cap(l,75,1135-w);
     top=h>=665?285-h/2:cap(top,-50,628-h)
   }
   const box=framingBox();
   const aim=Math.max(box.bottom-h,Math.min(top,box.top));
   top=mix(top,Math.min(aim,p.y-112),ease(framing));
   for(const slam of slams){
     const age=slam.age;
     if(fxOn&&age>=0&&age<.225){
       const force=(slam.big?12:8)*Math.pow(1-age/.225,2)/k;
       top+=Math.cos(age*96)*force;l+=Math.sin(age*119)*force*.42
     }
   }
   if(fxOn&&shake&&clock-shake.at<.105){
     const u=(clock-shake.at)/.105;
     const n=shake.weight*Math.cos(11*u)*(1-u)**2/k;
     l+=n*shake.x;top+=n*shake.y
   }
   l=Math.round(l);top=Math.round(top);
   return [l,top]
 }
 function ground(front){
   if(!active())return;
   if(!front)Quarry.ground(g);
   if(!front&&!end){
     EtherRanges.draw(units,slams,pulses);
     if(fxOn)for(const v of units){
       if(v.entryTime!=null)landing(v);
       if(v.spec?.jump)EtherLeap.takeoff(g,v);
       if(v.state==='attack'&&v.variant==='wave')HeavyArt.gather(g,v)
     }
   }
   if(!front)for(const s of slams){
     if(fxOn)GroundSlam.draw(g,s.x,s.y,s.age,s.big,false,Turf.light(s.x,s.y));
     HeavyArt.floor(g,s,fxOn)
   }
   if(front&&!end){
     for(const s of pulses)EtherPulse.wave(g,s,s.age,fxOn);
     if(heal)BurgerArt.heal(g,hero.x,hero.y,heal.age,heal.amount)
   }
 }
 // Small flecks lift from the grass on arrival. A dashed footprint
 // distinguishes the landing from a damaging slam's expanding wave.
 function landing(v){
   const t=v.entryTime,big=v.form==='heavy',r=big?56:39;
   g.save();g.translate(v.x,v.y);
   if(t<0){
     const u=ease((t+(big?.52:.4))/.18);
     g.globalAlpha=.84*u;g.strokeStyle='#fffbc5';g.lineWidth=2.5;
     g.beginPath();
     for(let i=0;i<8;i++){
       const a=i*Math.PI/4+t;
       g.moveTo(r*Math.cos(a),r*.48*Math.sin(a));
       g.ellipse(0,0,r,r*.48,0,a,a+.47)
     }
     g.stroke()
   }else{
     const u=t/.38;
     g.globalAlpha=1-u*u;
     for(let i=0;i<(big?22:14);i++){
       const a=i*2.4,d=r*(.4+u*(1+i%4*.22)),h=(13+i%6*5)*4*u*(1-u);
       g.fillStyle=i%2?'#fffba0':'#a2d236';
       g.fillRect(Math.round(d*Math.cos(a)),Math.round(d*.48*Math.sin(a)-h),3,5)
     }
   }
   g.restore()
 }
 function hazards(actors){
   if(!active())return;
   const [l,t,k]=cam;
   for(const b of burgers){
     if(b.x<l-45||b.x>l+game.width/k+45||b.y<t||b.y>t+game.height/k+130)continue;
     actors.push({y:b.y,draw:()=>BurgerArt.draw(g,b.x,b.y,b.age)})
   }
   if(Quarry.active)Quarry.actors(actors,units);
   // Dirt in front of the crater is still behind a nearer fighter.
   if(fxOn)for(const s of slams)if(s.age<.82)actors.push({x:s.x,y:s.y+2,
     draw:()=>GroundSlam.draw(g,s.x,s.y,s.age,s.big,true,Turf.light(s.x,s.y))});
   for(const s of slams)for(const p of s.line){
     const t=s.age-p.start;
     if(t>=0&&t<.41)actors.push({x:p.x,y:p.y-1,draw:()=>{
       const overlap=cap(1-Math.abs(hero.x-p.x)/52)*cap(1-Math.abs(hero.y-p.y)/93);
       HeavyArt.crystal(g,s,p,t,fxOn,1-.45*overlap)
     }})
   }
 }
 // Prevent the foreground fringe from covering erupting crystals.
 function turfMask(x,y){
   if(!active())return null;
   for(const s of slams){
     if(!s.big)continue;
     for(const p of s.line){
       const t=s.age-p.start;
       if(t>=-.04&&t<.42&&Math.abs(x-p.x)<54&&Math.abs(y-p.y)<30)
         return {x:p.x,y:p.y,w:56,h:27,f:cap((.42-t)/.16)}
     }
   }
   return null
 }
 function reaction(){
   EtherLeap.evade(g,evadeMark);
   if(!active())return;
   for(const a of [hero,...units]){
     const f=a.resolve?.feedback;if(!f)continue;
     const age=clock-f.time;
     if(age<0||age>.16)continue;
     if(f.kind==='guard'){PlayerGuard.sparks(g,f,age);continue}
     const blue=f.cold||f.kind==='break';
     const scale=f.kind==='break'?4.3:f.impact<10?1.6:f.impact>50?3.65:2.9;
     Hero.voltHit(g,f.at.x,f.at.y+11.5*scale,f.angle*4/Math.PI,age,blue,scale)
   }
 }
 function boot(){
   const params=new URLSearchParams(location.search);
   if(params.get('etherDebug')==='1')lab=EtherDebug.install({
     force(id,d=0,distance,variant='plain'){
       const jade=id==='jade',s=EtherMoves.moves[jade?'jab':id];
       if(!s)throw Error('Unknown attack '+id);
       const big=EtherMoves.profiles.heavy.moves.includes(id);
       if(simulation===null)training=Rival.form;
       simulation=big?'b':'a';restart(false);
       lab.isolated=true;hero.d=mod(d+4,8);refreshPose(hero);cursor=null;
       const p=point(hero,d*Math.PI/4,-(distance??(s.jump?275:id==='chase'?196:id==='ram'?255:id==='gravity'?155:big?95:72)));
       const v=make(0,p.x,p.y,0);units=[v];v.facing=d;EtherTactics.init(v,team);
       if(id==='ram'||id==='gravity')v.kind=id;
       v.toward=v.aim;
       if(jade){
         v.jade=EtherPulse.init();v.state='guard';
         const rear=point(v,d*Math.PI/4,-135);
         const mate=make(1,rear.x,rear.y,0);
         mate.facing=d;EtherTactics.init(mate,team);units.push(mate);
         v.resolve.guard=EtherPulse.guard.hold;v.resolve.guardCD=v.resolve.guard+EtherPulse.guard.cool
       }else{team.lead=0;start(v,s,variant)}
       sync();
       return v
     },
     // Keep both sparring partners and the terrain for collision drills.
     cast(slot){
       const v=units[slot],s=EtherMoves.moves[v?.kind];
       if(!yard()||!s||!v.hp||v.spec||v.resolve.stun)return;
       lab.isolated=true;team.lead=slot;
       v.toward=Math.atan2((hero.y-v.y)/depth,hero.x-v.x);
       start(v,s,'plain');
       return v
     },
     bounds(box){team.bounds=box}
   });
   const label=document.createElement('label'),select=document.createElement('select');
   label.id='quarryLineup';label.hidden=true;label.textContent='对手';
   select.id='quarryPair';select.setAttribute('aria-label','石柱试炼对手');
   for(const [key,entry] of Object.entries(pairs))select.add(new Option(entry[2],key));
   select.value=pair;
   select.onchange=()=>{pair=select.value;restart(false);game.focus({preventScroll:true})};
   label.append(select);$('etherealTools').after(label);
   const match=params.get('duel');
   if(match==='a'||match==='b'||match==='c')$(match==='a'?'etherealDuel':match==='b'?'etherealDuelB':'etherealDuelC').click()
 }
 return {active,control,startChallenge,onChallengeEnd:null,off,reset,struck,tick,targets,sprites,hud,reaction,camera,zoom,ground,hazards,turfMask,
   boot,beforeStep,passBody,forecast,projectedStep,get debug(){return lab},
   resistance,buffer,slice,allowed,fitRoof,
   get stunned(){return active()&&hero.resolve.stun>0&&!end},
   get stopped(){return active()&&hero.resolve.stop>0&&!end},
   get stunLeft(){return active()?hero.resolve.stun:0},
   get recoil(){return active()?EtherImpact.recoil(hero.resolve):null},
   get impacts(){return active()?slams:null},
   get pulses(){return pulses},
   get pillars(){return Quarry.pillars},
   get burgers(){return burgers},
   get ended(){return active()&&!!end},
   get playerFade(){return active()&&end===-1?1-ease((elapsed-.09)/.33):1},
   get result(){
     const v=primary();
     return {enabled:!!simulation,simulation,life,heavyKills,pickedUp,playerResolve:hero.resolve,hp:v?.hp??(heavy()?60:30),maxLife:max,maxHp:v?.maxHp??(heavy()?60:30),
       hurtAge:clock-hurt,act:v?.act||'idle',phase:v?.phase||0,end,wave,waveCount:simulation==='a'?waves.length:null,units,lead:team?.lead??-1}
   }
 }
})();
