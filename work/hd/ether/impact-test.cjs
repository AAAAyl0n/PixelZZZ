'use strict';
// Published client, no mocked collision or damage functions. Isolate a
// chosen animation, then use real input or one contact at the specified time.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const close=(a,b)=>Math.abs(a-b)<1e-5,force=Duel.debug.force,life=()=>Duel.result.life;
 const step=dt=>{clock+=dt;stepPlayer(dt)};
 function run(t,hz=60){while(t>1e-8){const dt=Math.min(t,1/hz);step(dt);t-=dt}}
 function finite(){
   for(const s of Duel.sprites(hero))check([s.x,s.y,s.lift,s.air,s.alpha,...s.pose.filter(x=>typeof x==='number')].every(Number.isFinite),'invalid sprite coordinates')
 }
 Wardrobe.select('silver');
 const compare=[];
 for(const [w,t,kind] of [[1,.12,'local'],[0,.12,'stun'],[0,.48,'local'],[2,.48,'stun'],[1,.48,'break']]){
   const v=force('slam',0,80),r=v.resolve;
   run(t);finite();
   if(kind==='break')for(let j=0;j<15;j++)Duel.struck(1,false,0,4);
   const before=v.hp;
   Duel.struck(w,false,0,4);
   const hit=r.last;
   check(hit.kind===kind&&v.hp===before-hit.damage&&!!r.reaction,'result '+JSON.stringify(hit));
   check(!!v.spec===(kind==='local')&&(!v.spec?Duel.result.lead===-1&&!v.target:true),'cancel/lead '+kind);
   check(close(hero.resolve.stop,r.stop),'unequal stop');
   compare.push([hit.move,t,hit.phase,hit.impact,hit.resist,hit.reason,hit.damage,r.poise,hit.stop,hit.stun]);
   if(kind==='break'){
     check(!hit.crit&&r.poise===0&&r.broken===1.02&&r.stop===.115,'break priority');
     run(.115);const hp=v.hp;
     for(let i=0;i<3;i++){
       run(.15);Duel.struck(1,false,0,4);
       check(r.last.crit&&r.last.damage===2&&v.hp===hp-(i+1)*2&&!r.stop&&close(r.broken,1.02-.15*(i+1)),'refresh on critical')
     }
     run(.57);check(!r.broken&&!r.stun&&r.poise===r.max&&!Duel.impacts.length,'refill')
   }else{
     run(.72-t);
     check(life()===(kind==='local'?9:12)&&Duel.impacts.length===+(kind==='local'),'late phantom slam '+kind)
   }
   finite()
 }
 // Real delayed attack versus a faster enemy. The late original sword
 // contact must never fire, even if the player released during hit-stop.
 let v=force('jab',0,69);step(.12);tryAttack();hero.queue=true;run(.19);
 check(Duel.stunned&&!hero.attack&&!hero.queue&&!hero.mask,'player cancel');
 run(.7);check(life()===11&&v.hp===30&&hero.act==='idle','cancelled slash escaped');
 // Conversely, the first heavy plant should absorb a jab.
 Wardrobe.select('manato');v=force('jab',0,69);tryAttack();run(.31);
 check(life()===11&&hero.resolve.last.kind==='local'&&Duel.resistance(hero).armor&&hero.act==='attack','player armor');
 run(.35);check(v.hp===26&&hero.mask===1,'armored swing did not land');
 v=force('jab',0,69);hero.resolve.poise=10;hero.resolve.delay=2;tryAttack();run(.31);
 check(hero.resolve.last.kind==='break'&&hero.resolve.broken===.84&&!hero.attack,'player poise overrides armor');
 run(1.05);check(hero.resolve.poise===78&&!Duel.stunned&&v.hp===30,'player break release');
 Wardrobe.select('silver');
 const first=Hero.stages[weapon][0].contacts[0][0]/60;
 const rates=[15,20,30,60,144];
 for(const hz of rates){
   // Either side of the resistance change on the player's actual
   // contact frame. This also catches reading the previous pose.
   for(const when of [.369,.371]){
     v=force('slam',0,80);run(when-first,hz);tryAttack();run(first,hz);
     check(v.hp===28&&!!v.spec===(when>.37),'armor edge '+[hz,when,v.time,v.hp])
   }
   v=force('jab',0,69);step(.30-first);tryAttack();run(first+.01,hz);
   check(v.hp===28&&life()===11&&Duel.stunned&&!v.spec&&close(hero.resolve.stop,.030),'trade '+[hz,v.hp,life(),hero.resolve.stop]);
   run(.6,hz);check(v.hp===28&&life()===11,'double trade '+hz);
   restart(false);Duel.debug.isolated=true;
   const pair=Duel.targets();
   hero.d=4;refreshPose(hero);cursor=null;
   pair.forEach((q,i)=>{q.x=hero.x-80;q.y=hero.y+(2*i-1)*41*.78});
   tryAttack();run(first,hz);
   check(pair.every(q=>q.hp===28&&q.resolve.stop===.04)&&hero.resolve.stop===.04&&hero.frame===Math.round(first*60),'multi '+hz+' '+pair.map(q=>q.hp));
   tryAttack();step(.02);check(hero.frame===Math.round(first*60)&&hero.resolve.buffer,'press in stop '+hz);
   step(.03);check(hero.queue&&!hero.resolve.buffer,'resumed queue '+hz);
   run(.18,hz);check(pair.every(q=>q.hp===28),'duplicate cleave '+hz);
   v=force('slam',0,260);tryAttack();run(.32,hz);
   check(!hero.resolve.stop&&!hero.mask&&v.hp===30,'whiff bonus '+hz)
 }
 // Identical cohorts of authored contacts at different frame rates.
 const combos=[];
 for(const id of ['silver','manato']){
   Wardrobe.select(id);
   for(const hz of rates){
     const v=force('hammer',0,81),seen=[];
     v.resolve.stop=5;hero.held=true;
     const expected=EtherImpact.cuts[weapon].flat();
     let last=null;
     for(let i=0;i<4*hz&&seen.length<expected.length;i++){
       step(1/hz);const h=v.resolve.last;
       if(h&&h!==last){seen.push(h.move);last=h}
     }
     hero.held=false;
     check(seen.join()===expected.map(p=>p.name).join()&&v.hp===60-expected.reduce((a,p)=>a+p.damage,0),'combo '+[id,hz,seen,v.hp]);
     if(hz===60)combos.push(seen)
   }
 }
 Wardrobe.select('silver');
 // Preserve the missed slam's remaining recovery AND normal ready time.
 v=force('slam',0,225);run(.74);
 const remaining=v.spec.total-v.time+EtherMoves.profiles.normal.interval;
 Duel.struck(0,false,0,4);
 check(v.resolve.last.phase==='收招'&&close(v.wait,remaining),'recovery shortened');
 Duel.debug.isolated=false;
 for(let i=0;i<Math.floor((remaining+.04-1e-7)*60);i++){
   step(1/60);check(!v.spec,'early counterattack '+i)
 }
 // Pin the guard threshold for the fixed two-contact fixtures below.
 const policy={...EtherImpact.guard};
 Object.assign(EtherImpact.guard,{early:0,late:0});
 // Stop and regen use separate clocks. A second hit resets only the delay.
 v=force('slam',0,75);Duel.struck(0,false,0,4);run(.8);Duel.struck(1,false,0,4);
 run(1.65);check(close(v.resolve.poise,57),'delay');
 run(.5);check(close(v.resolve.poise,65.5),'regen');run(2);
 check(v.resolve.poise===76,'regen limit');
 // Shoulder check, side, rear and knees, with a world-space .78 projection.
 const directions=[];
 for(const d of [0,2,4,6]){
   v=force('slam',0,95);const {x,y}=v;
   Duel.struck(0,false,0,d);run(.17);
   const q=EtherImpact.pose(v),dx=v.x-x,dy=(v.y-y)/.78;
   check(close(q.x,vx(d))&&close(q.y,vy(d))&&close(dx,6*vx(d))&&close(dy,6*vy(d)),'direction '+[d,dx,dy]);
   directions.push([Math.round(dx),Math.round(dy)])
 }
 v=force('slam',0,95);Duel.debug.bounds({left:v.x-3,right:v.x+35,top:v.y-30,bottom:v.y+30});
 const wall=v.x-3;Duel.struck(2,false,0,4);run(.4);
 check(close(v.x,wall)&&!v.resolve.push&&v.resolve.reaction.down,'wall or down');
 // Fix the threshold at two close contacts to isolate guard resolution. The
 // same guard is vulnerable from behind and still yields to poise damage.
 for(const [d,w,poise,kind] of [[4,0,48,'guard'],[0,0,48,'stun'],[4,2,48,'stun'],[4,0,6,'break']]){
   v=force('jab',0,72);
   for(let i=0;i<2;i++){Duel.struck(0,false,0,4);step(.30)}
   check(v.resolve.guard&&v.state==='guard'&&v.hp===26&&v.resolve.poise===48,'auto guard');
   v.resolve.poise=poise;Duel.struck(w,false,0,d);
   check(v.resolve.last.kind===kind,'guard outcome '+[kind,v.resolve.last.kind]);
   if(kind==='guard')check(v.hp===26&&v.resolve.poise===41,'guard cost');
   if(kind==='break')check(v.resolve.broken&&!v.resolve.guard,'guard break');
   step(1.4);check(!!v.resolve.guard===(kind==='guard'),'guard sustained only on block');
   step(1);check(!v.resolve.guard&&!v.resolve.stun,'guard cycle')
 }
 Object.assign(EtherImpact.guard,policy);
 // Let the normal decision loop resume. A continuous held light
 // combo must leave the opponent time to defend and begin a new move.
 let guards=0,replies=0;
 const random=Math.random;
 for(let i=0;i<24;i++){
   let seed=i+1;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   v=force('slam',0,80);Duel.debug.isolated=false;hero.held=true;
   let guard=false,replied=false;
   for(let n=0;n<360&&v.hp&&life();n++){
     step(1/60);
     if(v.resolve.guard)guard=true;
     if(v.spec&&v.spec.id!=='slam')replied=true
   }
   guards+=+guard;replies+=+replied;hero.held=false
 }
 Math.random=random;
 check(guards===24&&replies>0,'held combo prevented replies');
 // No per-bullet freeze or stun. Let the actual burst meet a free guard.
 Wardrobe.select('billy');v=force('jab',0,82);step(.05);Duel.struck(0,false,0,4);step(.9);
 hero.held=true;
 let blocked=0,bullets=0,breaks=0,old=v.resolve.last;
 for(let i=0;i<230;i++){
   step(1/60);const h=v.resolve.last;if(!h||h===old)continue;
   old=h;bullets++;
   if(h.kind==='break')breaks++;
   else check(!h.stun&&!h.stop,'bullet freeze');
   if(h.kind==='guard')blocked++
 }
 hero.held=false;
 check(blocked>0&&breaks===1&&bullets>=18,'burst '+[blocked,breaks,bullets]);
 // Two independent jab timelines. The follow-up can hit and move the
 // player, but it has reduced stun and leaves a buffered dash exit.
 Wardrobe.select('silver');
 const rear=force('jab',4,69);v=force('jab',0,69);
 rear.slot=1;rear.x+=12;rear.time=-.24;Duel.result.units.push(rear);
 run(.55);check(life()===10&&close(hero.resolve.last.stun,.18*.55),'two-sided pressure '+[life(),hero.resolve.last.stun]);
 run(hero.resolve.stop+.002);dash();step(.11);
 check(hero.act==='dash'&&hero.dashCooldown>1.5&&!hero.resolve.buffer,'escape after consecutive hits');
 // Death beats a simultaneous break. Do not cancel an already erupting
 // independent ground hazard when the caster is interrupted in recovery.
 v=force('hammer',0,184,'wave');run(1.4);
 check(Duel.impacts.length===1&&life()===12,'missing ground');
 Duel.struck(0,false,0,4);run(.7);check(!v.spec&&life()===9,'independent wave');
 v=force('hammer',0,90,'spike');step(.76);Duel.struck(2,false,0,4);
 check(v.resolve.last.kind==='local'&&v.spec&&v.resolve.poise===114,'heavy armor');
 v.resolve.poise=5;Duel.struck(1,false,0,4);
 check(!v.spec&&v.resolve.broken===1.16,'heavy break');
 step(1.4);check(v.resolve.poise===146&&!Duel.impacts.length&&life()===12,'canceled spike');
 v=force('leap',0,275,'wave');step(.42);v.resolve.poise=2;
 Duel.struck(1,false,0,4);check(!v.spec&&!v.lift&&v.resolve.broken,'air break');run(1);
 check(life()===12&&!Duel.impacts.length&&Duel.result.lead===-1,'leaked leap');
 v=force('hammer',0,95,'spike');v.hp=v.resolve.poise=2;Duel.struck(0,false,0,4);
 check(v.resolve.last.kind==='death'&&!v.resolve.broken&&!v.spec&&!v.resolve.stun,'death priority');
 run(1.1);check(!Duel.impacts.length&&Duel.targets()[0].resolve.poise===146&&!hero.resolve.stop,'heavy respawn');
 v=force('slam',0,76);restart(false);
 for(let wave=2;wave<=4;wave++){
   for(const q of Duel.targets())for(let i=0;i<4;i++)Duel.struck(2,true,q.slot,4);
   step(1.1);
   const targets=Duel.targets();
   check(Duel.result.wave===wave&&life()===12&&!hero.resolve.last,'player recovery on wave '+wave);
   check(targets.length===(wave===4?1:2)&&targets.every(u=>u.resolve.poise===(wave===4?146:76)),'enemy poise on wave '+wave)
 }
 return {compare,combos,rates,directions,blocked,breaks,bullets,guards,replies}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=a&etherDebug=1');
   const result=await p.evaluate(trials);
   assert.deepEqual(errors,[]);console.log(result)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
