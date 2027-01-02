// One short-lived destination per fighter. Timers use simulation time, so
// stopping a replay freezes the observations and the claim on a lane too.
const EtherTactics=(()=>{
 const {profiles,moves,gap,depth,delta,point,dist,wrap}=EtherMoves;
 const oct=Math.PI/4;
 function group(a){
   return {lead:-1,lease:0,review:0,quiet:0,bounds:null,prev:{x:a.x,y:a.y},
     speed:0,vx:0,vy:0,patient:Math.random()<.5?0:1}
 }
 function init(v,g){
   v.aim=v.facing*oct;
   // Only the endless heavy encounter supplies a kill count. Every
   // defeat raises the next fighter's initiative, with diminishing gains.
   const kills=v.form==='heavy'?v.heavyKills||0:0;
   v.ferocity=kills/(kills+5);
   Object.assign(v,{state:'approach',target:null,plan:0,think:0,patience:0,side:0,
     last:null,since:10,cd:{},move:null,spec:null,time:0,locked:false,travel:0,
     radial:0,cross:0,circle:0,offset:0,missed:false,hit:false,
     style:v.form==='heavy'?'anchor':v.slot===g.patient?'bait':'press',
     purpose:'approach',zone:'far',regroup:0,bait:0,pressure:0,opening:0,alarm:0,
     sideHold:0,blocked:0,ready:false,velocity:0})
 }
 function release(v,g){
   if(g.lead===v.slot)g.lead=-1;
   g.review=0;
   v.target=null;v.plan=v.think=v.bait=v.regroup=v.velocity=0;
   v.ready=false
 }
 function pick(list){
   if(list.length<=1)return list[0];
   let n=Math.random()*list.reduce((sum,b)=>sum+b.w,0);
   return list.find(b=>(n-=b.w)<0)||list.at(-1)
 }
 // Directions have unit length on the ground. Position y includes depth.
 function inside(p,b){
   if(Rooftop.enabled&&!RoofPath.inside(p,0))return false;
   return !b||p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom
 }
 function edge(v,x,y,b){
   if(!b)return Infinity;
   const tx=Math.abs(x)<1e-9?Infinity:((x>0?b.right:b.left)-v.x)/x;
   const ty=Math.abs(y)<1e-9?Infinity:((y>0?b.bottom:b.top)-v.y)/(y*depth);
   return Math.max(0,Math.min(tx,ty))
 }
 function corridor(v,p,other,width){
   if(!other)return true;
   const a=delta(v,p),b=delta(v,other);
   const f=cap((a.x*b.x+a.y*b.y)/(a.x*a.x+a.y*a.y||1));
   return Math.hypot(b.x-a.x*f,b.y-a.y*f)>=width-1e-6
 }
 function clearLane(v,s,angle,mate,bounds){
   const destination=point(v,angle,s.drive);
   return inside(destination,bounds)&&corridor(v,destination,mate?.hp?mate:null,s.id==='chase'?81:65)
 }
 // Visibly committed strikes and completed contacts are the only signals.
 // A queued attack, aim cursor or pending evade never enters this function.
 function readPlayer(v,a,dt,p){
   const swing=a.act==='attack'&&a.frame>=0&&a.attack;
   const recovery=swing&&a.frame>=swing.contacts.at(-1)[0];
   const directed=swing&&!recovery&&v.range<p.engage&&Math.cos(v.toward+Math.PI-a.strike*oct)>.52;
   const signal=recovery?(a.mask?'recover':'miss'):directed?'threat':null;
   if(signal!==v.signal){v.signal=signal;v.alarm=signal?p.reaction:0}
   if(v.alarm>0){
     v.alarm-=dt;
     if(v.alarm<=0){
       if(signal==='threat')v.pressure=.42;
       else v.opening=signal==='miss'?.36:.23;
       if(v.state!=='retreat')v.plan=0
     }
   }
   // A recent impact is visible even if the hit did not stagger this foe.
   const age=clock-v.lastHit;
   if(age>=p.reaction&&age<.37)v.pressure=.30
 }
 function observe(v,a,vel,dt){
   const p=profiles[v.form],r=delta(v,a),d=Math.hypot(r.x,r.y)||.001;
   v.range=d;v.toward=Math.atan2(r.y,r.x);
   const q=v.resolve?.relief;
   if(q&&!q.follow&&d>p.engage+p.buffer){
     // Disengaging clears the opportunity, never its cooldown.
     q.stuns.length=q.offer=q.heat=0;q.interrupted=-Infinity;q.cue=q.pressed=false
   }
   const k=1-Math.exp(-dt/.105);
   v.radial=mix(v.radial,(vel.x*r.x+vel.y*r.y)/d,k);
   v.cross=mix(v.cross,(vel.y*r.x-vel.x*r.y)/d,k);
   const side=Math.abs(v.cross)>68||Math.abs(wrap(v.toward-v.aim))>.53&&d<132;
   v.circle=cap(v.circle+(side?dt:-dt*.64),0,1.2);
   v.wait=Math.max(0,v.wait-dt);v.since+=dt;
   for(const id in v.cd)v.cd[id]=Math.max(0,v.cd[id]-dt);
   v.think-=dt;v.plan-=dt;v.blocked-=dt;v.sideHold-=dt;
   v.bait-=dt;v.regroup-=dt;v.pressure-=dt;v.opening-=dt;
   if(!v.spec)v.patience+=dt;
   const old=v.zone;
   v.zone=d>p.engage+(old==='far'?0:p.buffer)?'far':
     d<p.close+(old==='tight'?p.buffer:0)?'tight':
     d>p.ideal+(old==='outside'?p.buffer*.5:p.buffer*1.5)?'outside':'ideal';
   if(old!==v.zone&&(old==='far'||v.zone==='far'||v.zone==='tight'))v.plan=0;
   // The heavy can commit to a long telegraph on the approach. It still
   // has to read the player first. Never waive a stagger or recovery timer.
   if(p.rangedEntry&&v.range>p.engage&&v.range<=moves.leap.max&&v.patience>=p.rangedEntry&&
     v.wait>0&&!v.spec&&!v.last&&v.lastHit<0)v.wait=0;
   readPlayer(v,a,dt,p)
 }
 function turn(v,dt){
   const rate=profiles[v.form].turn*dt;
   v.aim+=cap(wrap(v.toward-v.aim),-rate,rate);
   v.offset=wrap(v.toward-v.aim);
   if(Math.abs(wrap(v.aim-v.facing*oct))>oct*.57)v.facing=dir(Math.cos(v.aim),Math.sin(v.aim))
 }
 // The slot is permission to initiate, not a queue. An attack in progress
 // reserves its own damage interval separately. Recovery frees the lane.
 function score(v,mate){
   if(!v.hp||v.blockFrame||v.spec||v.state==='guard'||v.state==='hit'||v.state==='retreat'&&v.plan>0&&!(v.bait>0&&v.radial< -45))return -Infinity;
   const p=profiles[v.form],line=point(v,v.toward,Math.max(0,v.range-p.ideal));
   const blocked=v.blocked>0||!corridor(v,line,mate,74);
   const counter=v.pressure>0&&v.range<94&&!v.wait;
   const special=moves[v.kind];
   const engage=special&&!v.wait&&!v.cd[v.kind]&&Math.abs(v.offset)<=special.cone&&
     v.range>=special.min&&v.range<=special.max;
   // The rush needs a longer approach lane than a stationary pull.
   return (engage?(v.kind==='ram'?280:180):0)+Math.min(v.patience,2)*33-Math.abs(v.range-p.ideal)*.95-Math.abs(v.offset)*46
     -v.wait*95-(blocked?108:0)-(v.since<1.65?30:0)+(counter?40:0)+(v.style==='press'?12:0)
 }
 function coordinate(g,living,units,other){
   const prev=units[g.lead];
   if(prev&&g.review>0&&prev.hp&&!prev.blockFrame&&!prev.spec&&prev.state!=='hit'&&prev.state!=='retreat')return;
   let top=-Infinity,slot=-1;
   for(const v of living){
     const value=score(v,other(v))+(v===prev&&g.lease>0?36:0);
     if(value>top){top=value;slot=v.slot}
   }
   if(slot!==g.lead){
     g.lead=slot;g.lease=.46;
     // An already committed sidestep can finish. Wake a waiting replacement
     // promptly, without resetting the other fighter's footwork.
     const next=units[slot];
     if(next)next.plan=Math.min(next.plan,next.state==='flank'?.13:0)
   }
   g.review=.14
 }
 function attacks(v,mate,group,defend,a){
   const p=profiles[v.form],r=v.range,angle=Math.abs(v.offset);
   const big=v.form==='heavy',still=Math.abs(v.cross)<44&&Math.abs(v.radial)<49;
   const closing=v.radial< -45,away=v.radial>57,close=r<p.ideal-5;
   // A brief slide along the body during a frontal strike is a jab
   // opportunity. Sustained tangential movement still calls for a sweep.
   const frontal=close&&angle<.30&&v.circle<.17&&(v.pressure>0||v.opening>0);
   const side=!frontal&&(Math.abs(v.cross)>57||angle>.36||v.circle>.18);
   const options=[];
   if(v.kind&&!defend&&!v.cd[v.kind]){
     const s=moves[v.kind];
     if(r>=s.min&&r<=s.max&&angle<=s.cone&&s.start>=group.quiet&&
       (!mate?.spec||mate.time+s.start>=mate.spec.end+gap+mate.resolve.stop)){
       options.push({s,w:s.weight*(v.last===v.kind?.56:1)})
     }
   }
   for(const id of p.moves){
     const s=moves[id];
     if(s.followOnly||v.cd[id]>0||r<s.min||angle>s.cone||r>s.max&&id!=='hammer')continue;
     if(defend&&id!=='jab'&&id!=='sweep')continue;
     // Reserve [start,end], including recovery of the last reservation.
     // Never insert a jab in front of an ally's descending hammer.
     if(s.start<group.quiet)continue;
     if(mate?.spec&&(mate.time+s.start<mate.spec.end+gap+(mate.resolve?.stop||0)||
        id==='chase'&&mate.move==='chase'))continue;
     const line=s.ground?Math.round(v.toward/oct)*oct:s.arc?v.aim:v.toward;
     if(!clearLane(v,s,line,mate,group.bounds))continue;
     let w=s.weight;
     if(id==='hammer'&&r>s.max){
       const p=point(v,line,Rival.hammer.reach(true)+s.drive);
       const can=HammerField.options(p,line/oct,a);
       // A short step can put the fists themselves in reach.
       if(dist(p,a)<HammerField.radiusOf(true))options.push({s,w,variant:'plain'});
       for(const variant of ['spike','wave']){
         if(!can[variant])continue;
         const fit=variant==='spike'?(side?.48:1.2):(side?1.42:1);
         options.push({s,variant,w:w*fit*(v.lastVariant===variant?.46:1)})
       }
       continue
     }
     if(s.jump){
       const foot=point(a,line,-Rival.hammer.reach(true));
       if(!inside(foot,group.bounds)||!inside(a,group.bounds))continue;
       w*=away?3.2:closing?.28:side?1.65:1
     }else if(id==='chase'){
       // At 266 units/s the player travels 186 units by the brake. The
       // step and extended fist reach 311, leaving ~125 to close.
       const speed=away?Math.max(v.radial,Math.min(walkSpeed[0],group.speed)):0;
       if(r+speed*s.end>s.drive+s.reach+s.radius-2||closing||side||(!away&&r<111))continue;
       w*=away?19:.37
     }else{
       if(id==='jab'){
         w*=(close||closing||v.opening>0?5.5:1)*(side?.13:1);
         if(v.bait>0&&closing)w*=2;
         if(frontal)w*=2
       }
       if(id==='sweep')w*=side?12:close?.48:.81;
       if(id==='slam'||id==='hammer')w*=(still?2.1:side?.23:1)*(close&&!big?.51:1);
       if(id==='cleave'){
         if(!side&&!close&&!v.resolve?.relief?.offer&&!v.resolve?.relief?.follow)continue;
         w*=v.circle>.29?32:side?5:.37
       }
       if(away&&r+v.radial*s.start>(s.reach||85)+(s.radius||28)+s.drive)w*=.08
     }
     if(v.last===id)w*=.32;
     options.push({s,w})
   }
   return options
 }
 // Reserve walking destinations as well as physical space. An attack
 // target is a snapshot of the player, not a destination for the feet.
 function route(v,q,a,mate,g){
   if(Rooftop.enabled&&RoofPath.blocked(v,q,Quarry.bodyRadius(v)))return false;
   if(!inside(q,g.bounds)||dist(q,v)<6||!corridor(v,q,mate,80))return false;
   if(mate?.target&&!mate.spec&&mate.plan>0&&dist(mate.target,q)<81)return false;
   const clearance=v.form==='heavy'?66:55;
   return corridor(v,q,a,Math.min(v.range,clearance))
 }
 function sideRoute(v,a,mate,g,goal,wide){
   let best=-Infinity,result;
   for(const side of [1,-1]){
     // A direct chord can run into the fighter in front. The last two
     // candidates step out of that lane first, even from single file.
     const arc=wide?.85:.49;
     const points=[point(a,v.toward+Math.PI+side*arc,goal),
       point(a,v.toward+Math.PI+side*arc*.64,goal+8),
       point(v,v.toward-side*1.17,73),point(v,v.toward-side*1.55,51)];
     for(const q of points){
       if(!route(v,q,a,mate,g))continue;
       const space=mate?Math.min(171,dist(q,mate)):0;
       const score=space*.55-Math.abs(dist(q,a)-goal)-dist(v,q)*.08+
         (v.side===side?v.sideHold>0?80:16:0)-side*v.cross*.08;
       if(score>best){best=score;result={q,side}}
     }
   }
   return result
 }
 function plan(v,state,q,duration,purpose=state){
   v.state=state;v.purpose=purpose;v.target=q;v.plan=duration;
   v.think=profiles[v.form].reaction
 }
 // The shove separates bodies without counting as a retreat. g.vx/vy
 // exclude forced displacement, so walking back in and backing away
 // produce different answers. Never steer a committed strike.
 function afterShove(v,a,mate,g,start){
   const q=v.resolve.relief,tune=EtherImpact.relief;
   const reach=v.range,aim=v.toward,da=Math.abs(v.offset);
   const radial=g.vx*Math.cos(aim)+g.vy*Math.sin(aim);
   const side=Math.abs(g.vy*Math.cos(aim)-g.vx*Math.sin(aim));
   q.follow=0;
   if(da>moves.stride.cone||side>105&&side>Math.abs(radial)){
     plan(v,'observe',null,profiles.heavy.reaction,'turn');
     v.act='idle';return true
   }
   const toward=Math.round(aim/oct)*oct;
   let s;
   const foot=point(a,toward,-Rival.hammer.reach(true));
   if((radial>48||reach>moves.stride.max)&&reach>=125&&reach<=moves.leap.max&&
      !v.cd.leap&&inside(a,g.bounds)&&inside(foot,g.bounds)){
     s=moves.leap
   }else if((reach<=110||radial< -24&&reach<=148)&&!v.cd.cleave){
     s=moves.cleave
   }else if(reach<=moves.stride.max)s=moves.stride;
   if(!s||!clearLane(v,s,s.arc?v.aim:toward,mate,g.bounds))return false;
   v.purpose='reenter';v.velocity=0;
   // A shield follow-up still exposes its startup. Only the planted
   // branch gets protection before normal armour takes over.
   if(s.jump)s={...s,recovery:tune.rest,total:s.end+tune.rest,waveChance:tune.waveChance};
   start(v,s);
   return true
 }
 // Pick once, at a legal opening. Shoulder checks require room for
 // both bodies and a frontal opponent; a corner leaves the plant available.
 function answerPressure(v,a,mate,g,start){
   const r=v.resolve,q=r?.relief;
   if(!q||(!q.offer&&!q.follow)||v.wait)return false;
   const tune=EtherImpact.relief;
   if(q.follow)return afterShove(v,a,mate,g,start);
   if(v.range>profiles.heavy.engage||Math.abs(v.offset)>moves.hammer.cone){
     q.offer=0;return false
   }
   const options=attacks(v,mate,g,false,a).filter(o=>!o.s.jump&&v.range<=o.s.max);
   if(!options.length)return false;
   const room=!r.guardCD&&a.act!=='dash'&&v.range<108&&
     inside(point(a,v.toward,tune.push),g.bounds)&&inside(point(v,v.toward,-tune.step),g.bounds);
   q.offer=0;q.stuns=[];q.interrupted=-Infinity;
   q.cool=mix(tune.coolMax,tune.coolMin,q.heat);
   if(room&&Math.random()<tune.shieldChance){
     q.shield=true;r.guard=tune.hold;r.guardHit=false;r.guardCD=EtherImpact.guard.cool;r.chain=0;
     release(v,g);v.purpose='shield';v.state='guard';v.act='idle';v.blockFrame=true;
     return true
   }
   const option=pick(options);
   v.purpose='plant';v.velocity=0;v.planted=true;
   start(v,option.s,option.variant);
   sound('plantHeavy',v.x);
   return true
 }
 function decide(v,a,mate,g,main,start){
   const p=profiles[v.form],r=v.range,wing=!!mate&&!main;
   const tight=v.zone==='tight',far=v.zone==='far',outside=v.zone==='outside';
   const wary=v.style==='bait',under=v.pressure>0,opening=v.opening>0;
   const backing=v.radial>57,following=v.bait>0&&v.radial< -45;
   const defend=wing&&r<=91&&(under||tight||following);
   const options=(main||defend)&&!v.wait?attacks(v,mate,g,defend,a):[];
   const signature=v.kind&&options.some(o=>o.s.id===v.kind);
   const pursue=backing&&options.some(o=>o.s.id==='chase');
   const impatient=v.patience>p.decideBy*(1-.5*v.ferocity);
   const urgent=impatient||opening||following||pursue;
   const choices=[];
   function add(state,w,q=null,side=0){
     if(w>0)choices.push({state,w:state===v.state&&state!=='approach'?w*.42:w,q,side})
   }
   if(options.length){
     let aggression=p.initiative*(wary?.77:1.16)*(1+2*v.ferocity);
     if(v.form==='normal'&&(far||r>110))aggression*=.20;
     if(v.form==='heavy'&&far)aggression*=backing?3:1.35;
     if(tight||under||v.circle>.15)aggression*=2;
     if(urgent)aggression*=6;
     add('attack',aggression)
   }
   const commit=options.length&&(signature||pursue||following||impatient);
   if(!commit){
     const goal=p.ideal+(wing?(wary?47:32):0);
     // Lead a running target by a fraction of a stride. Never aim a
     // destination at the player's root or use their future dash endpoint.
     const ahead=cap((r-p.ideal)/600,0,.22);
     const next={x:a.x+g.vx*ahead,y:a.y+g.vy*depth*ahead};
     const q=point(next,v.toward+Math.PI,goal);
     const advance=r>goal+p.buffer&&dist(q,a)>=p.ideal-p.buffer&&route(v,q,a,mate,g);
     if(advance)add(far?'approach':'enter',far?6:wing?1.1:2.4,q);
     const blocked=r>goal+p.buffer&&!advance;
     const split=mate&&Math.abs(wrap(mate.toward-v.toward))<1.24;
     const regroup=v.regroup>0;
     if(blocked||!v.cd.flank&&(!far||wing&&r<p.pursue||split)){
       const path=sideRoute(v,a,mate,g,goal,wing||blocked);
       if(path){
         const intent=blocked?7:wing?(split?8:2.1):under?1.6:regroup||!options.length?1.1:.58;
         add('flank',blocked?intent:p.flank*intent,path.q,path.side)
       }
     }
     if(!far&&!v.cd.retreat&&(tight||under||regroup||wing&&r<goal-18)){
       const back=point(v,v.toward+Math.PI,p.step+(wary?7:0));
       if(route(v,back,a,mate,g)){
         const need=tight||regroup&&v.missed||under?2.4:wing?1.5:.68;
         add('retreat',p.retreat*need*(wary?2.65:.55),back)
       }
     }
     if(!far&&(!outside||r<=goal+22)&&!blocked)
       add('observe',opening?.09:wing?.64:wary?1.39:.76)
   }
   const action=pick(choices);
   if(!action){plan(v,'observe',null,p.reaction,'watch');return}
   const {state,q,side}=action;
   if(state==='attack'){
     v.purpose=defend?'defend':following?'counter':opening?'punish':'attack';
     // After the team has chosen who attacks and when, distinguish the
     // ordinary fighter from its variant without changing legal windows.
     if(options.length>1&&mate&&v.form==='normal'&&mate.form==='normal'&&
        Boolean(v.kind||v.jade)!==Boolean(mate.kind||mate.jade)){
       for(const o of options){
         if(o.s.id===mate.move)o.w=0;
         else if(o.s.id===mate.last&&mate.since<1.8)o.w*=.2;
         if(o.s.id===v.kind&&v.cd[v.kind]===undefined)o.w*=2
       }
     }
     const choice=pick(options);
     v.velocity=0;start(v,choice.s,choice.variant);return
   }
   if(state==='observe'){
     const wait=mix(...p.hold,Math.random())*(1-.45*v.ferocity);
     plan(v,state,null,wait,wing?'cover':'watch')
   }else if(state==='retreat'){
     const bait=wary&&!wing;
     v.cd.retreat=p.retreatCD;v.bait=bait?.78:0;
     plan(v,state,q,.39,bait?'bait':wing?'yield':'regroup');
     if(main){g.lead=-1;g.review=0}
   }else if(state==='flank'){
     v.side=side;v.sideHold=.85;v.cd.flank=p.flankCD;
     plan(v,state,q,wing?.51:.36,wing?'flank':under?'avoid':'angle')
   }else plan(v,state,q,state==='approach'?.29:.23);
   v.regroup=0
 }
 function walk(v,dt,g,mate,a){
   const p=profiles[v.form],q=v.target&&Quarry.steer(v,v.target);
   // Two consecutive gates can meet at a right angle. Finish that last
   // fraction of a step before turning around the end of the railing.
   if(q&&dist(v,q)>(v.purpose==='stairs'?1e-7:1)){
     const r=delta(v,q),d=Math.hypot(r.x,r.y);
     const run=mix(119,149,ease((v.range-p.engage)/(p.pursue-p.engage)));
     const speed=run*(v.state==='flank'&&v.range<p.engage?.82:v.state==='retreat'?.92:1);
     const brake=v.state==='enter'?.48+.52*ease(d/36):1;
     v.velocity=mix(v.velocity||speed,speed*brake,1-Math.exp(-dt*19));
     const stride=Math.min(d,dt*v.velocity);
     const next={x:v.x+r.x*stride/d,y:v.y+depth*r.y*stride/d};
     if(Rooftop.enabled&&mate&&dist(next,mate)<81&&dist(next,mate)<dist(v,mate)){
       // One fighter can already see the player while the other is
       // still headed for the ramp. Let either slide past the other.
       const m=delta(mate,v),len=Math.hypot(m.x,m.y)||1;
       const along=(m.x*r.y-m.y*r.x)/(len*d);
       if(Math.abs(along)>.1){
         next.x=v.x-stride*m.y*along/len;
         next.y=v.y+stride*depth*m.x*along/len
       }
     }
     if(inside(next,g.bounds)&&(!mate||dist(next,mate)>=81||dist(next,mate)>dist(v,mate)||Rooftop.enabled&&RoofPath.blocked(next,mate))&&
        (a.act==='dash'||dist(a,next)>=Math.min(v.range,v.form==='heavy'?66:55)-1e-6||Rooftop.enabled&&RoofPath.blocked(next,a))){
       v.x=next.x;v.y=next.y;
       const beat=(v.stepBeat||0)+stride/(v.form==='heavy'?55:43);
       if(beat>=1)sound('step',v.x,v.form==='heavy'?.61:.83,v.form==='heavy'?.94:.54);
       v.stepBeat=beat%1;
       v.phase=mod((v.act==='run'?v.phase:0)+stride/61,1);v.act='run';return
     }
     v.blocked=.32;g.review=0;plan(v,'observe',null,p.reaction,'watch')
   }
   v.velocity=0;v.act='idle';v.phase=0
 }
 function update(g,units,a,dt,start){
   const living=units.filter(v=>v.hp);
   const vel=delta(g.prev,a);vel.x/=dt;vel.y/=dt;
   g.speed=Math.hypot(vel.x,vel.y);
   const blend=1-Math.exp(-dt/.13);
   g.vx=mix(g.vx,cap(vel.x,-266,266),blend);g.vy=mix(g.vy,cap(vel.y,-266,266),blend);
   g.quiet=Math.max(0,g.quiet-dt);g.lease-=dt;g.review-=dt;
   const other=v=>living.length===2?units[1-v.slot]:null;
   for(const v of living){
     if(v.blockFrame)continue;
     observe(v,a,vel,dt);
     if(!v.spec&&v.state!=='hit')turn(v,dt)
   }
   coordinate(g,living,units,other);
   for(const v of living){
     if(v.blockFrame||v.spec||v.state==='hit'||v.state==='guard')continue;
     const mate=other(v),main=v.slot===g.lead;
     if(Rooftop.enabled){
       const gate=RoofPath.waypoint(v,a);
       if(gate){
         plan(v,'approach',gate,0,'stairs');
         walk(v,dt,g,mate,a);
         continue
       }
       if(v.purpose==='stairs')v.think=0
     }
     if(main&&answerPressure(v,a,mate,g,start))continue;
     const ready=!v.wait,justReady=ready&&!v.ready;
     v.ready=ready;
     const running=v.radial>57&&(v.form==='normal'?v.range<=moves.chase.max&&!v.cd.chase:
       v.range>=moves.leap.min&&v.range<=moves.leap.max&&(!v.cd.leap||!v.cd.hammer));
     const chased=v.bait>0&&v.radial< -45&&v.range<90;
     const atGoal=v.target&&dist(v,v.target)<2;
     if(justReady&&v.state!=='retreat'||v.think<=0&&(v.plan<=0||atGoal||chased||running&&!v.running))
       decide(v,a,mate,g,main,start);
     v.running=running;
     if(!v.spec)walk(v,dt,g,mate,a)
   }
 }
 return {init,group,release,update,inside,edge,clearLane}
})();
