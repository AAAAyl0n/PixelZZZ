'use strict';
// node work/hd/ether/silver-guard-test.cjs [dist/index.html]
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function verify(character){
 await arenaReady;cancelAnimationFrame(loopId);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const rates=[15,30,60,144],force=Duel.debug.force;
 const report={rates,open:0,buffered:0,parries:0,interrupts:0,returns:0,practice:0,
   transitions:0,maxWristJump:0,maxTipJump:0};
 const key=(code,on)=>document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',
   {code,bubbles:true,cancelable:true}));
 const press=()=>key('KeyK',true),release=()=>key('KeyK',false);
 const tap=()=>{press();release()};
 const rig=()=>Hero.pose({...playerPose(hero),t:clock});
 Wardrobe.select(character);
 const great=character==='manato';
 // Compute the elapsed time to every actual contact, including previous
 // freezes on a hit. A missed attack must never need a hit mask to exit.
 const contacts=Hero.stages[weapon].flatMap((seq,stage)=>seq.contacts.map(([f],i)=>{
   const cuts=EtherImpact.cuts[weapon][stage];
   return {stage,f,prior:cuts.slice(0,i).reduce((n,h)=>n+h.stop,0),stop:cuts[i].stop,damage:cuts.slice(0,i+1).reduce((n,h)=>n+h.damage,0)}
 }));
 for(const hz of rates){
   function run(t){
     for(;t>1e-8;t-=1/hz){
       const dt=Math.min(1/hz,t);clock+=dt;stepPlayer(dt)
     }
   }
   for(const {stage,f,prior,stop,damage} of contacts){
     const contact=f/60+prior;
     for(const held of [true,false])for(const distance of [78,300]){
       const v=force('hammer',0,distance),label=[hz,stage,f,held,distance];
       launch(hero.d,stage);
       run((f+2)/60+(distance===78?prior+stop:0));
       check(Math.abs(hero.frame-f-2)<1e-5&&v.hp===v.maxHp-(distance===78?damage:0),'setup '+[label,hero.frame,v.hp]);
       const hp=v.hp,audio=[];logSfx=n=>audio.push(n);
       hero.queue=true;press();if(!held)release();
       const q=hero.guard;
       // Both the drawable pose and defense are available to the very
       // next collision check, without another animation tick.
       check(q.active&&q.window>0&&playerPose(hero).guard&&!hero.attack&&!hero.queue&&!hero.mask&&!hero.contactsDone,
         'delayed fresh guard '+label);
       run(great?.112:.051);check(q.weight===1,'slow wrist '+label);
       run(.65);
       check(v.hp===hp&&!audio.includes('steel')&&!audio.includes('quick')&&!audio.includes('slash')&&hero.act!=='attack',
         'ghost contact '+[label,v.hp,hp,audio]);
       if(held)release();
       logSfx=null;report.open++
     }
     // Advance the hammer so it lands 4 ms after this contact (30 ms
     // for a fresh press). No injected hit or guard outcomes.
     for(const timing of ['early','freeze','fresh','rearm']){
       const v=force('hammer',0,78),late=timing==='fresh'||timing==='rearm';
       run(v.spec.start-f/60-(late?.03:.004));launch(hero.d,stage);
       run(contact-(timing==='early'?.04:0));
       if(timing==='early'){
         tap();check(!hero.guard.active,'guard before the cut');
         run(.04)
       }else{
         if(timing==='freeze')check(Duel.stopped,'missing hit stop');
         if(late)run(stop+.015);
         if(timing==='rearm')hero.guard.cd=.19;
         tap()
       }
       check(hero.guard.active&&!hero.attack,'delayed buffered guard '+[hz,stage,f,timing]);
       run(.18);
       const h=hero.resolve.last;
       check(h?.kind==='guard'&&!!h.clash===(timing==='fresh')&&Duel.result.life===12&&
         v.hp===v.maxHp-damage,'parry timing '+[hz,stage,f,timing,h?.kind,h?.clash,v.hp,hero.frame]);
       if(h.clash)report.parries++;
       else report.buffered++
     }
   }
   if(great){
     // A held attack must yield to guard even in the aerial double cut.
     // No hidden second strike, queued opener or buffered parry.
     for(const {stage,f} of contacts){
       force('hammer',0,300);
       key('KeyJ',true);
       for(let t=0;t<3&&!(hero.move===stage&&hero.frame>=f);t+=1/hz)run(1/hz);
       check(hero.move===stage&&hero.frame>=f&&hero.frame<f+5,'combo setup '+[hz,stage,f,hero.move,hero.frame]);
       press();run(.5);
       check(hero.guard.active&&!hero.attack&&!hero.queue&&hero.act!=='attack','held J resumed '+[hz,stage,f]);
       key('KeyJ',false);release()
     }
   }else{
     // A full held combo reaches Thunder Slash by ordinary keyboard play.
     const v=force('hammer',0,78);
     key('KeyJ',true);
     for(let t=0;t<1.4&&!(hero.move===2&&hero.frame>=14);t+=1/hz)run(1/hz);
     check(hero.move===2&&hero.frame>=14&&hero.frame<22,'combo setup '+[hz,hero.move,hero.frame]);
     press();run(.25);key('KeyJ',false);run(.26);
     check(hero.guard.active&&!hero.attack&&v.hp===v.maxHp-6&&hero.resolve.last?.kind==='guard',
       'held J continued '+[hz,v.hp,hero.act,hero.resolve.last?.kind]);
     release()
   }
   // Real perfect guard, rush and boosted first strike. An input during
   // either the approach or the blade swing keeps the earned critical.
   for(const phase of ['rush','strike']){
     const target=force('jab',0,68);run(.22);tap();run(.09);
     key('KeyJ',true);key('KeyJ',false);
     for(let n=0;n<hz&&hero.riposte?.phase!==phase;n++)run(1/hz);
     check(hero.riposte?.phase===phase,'return setup '+[phase,hz]);
     tap();
     for(let n=0;n<hz&&target.hp===target.maxHp;n++)run(1/hz);
     check(target.hp===target.maxHp-2*contacts[0].damage&&target.resolve.last.crit&&hero.guard.active&&
       !hero.guard.window&&!hero.riposte&&!hero.attack,'lost return '+[phase,hz,target.hp,hero.act]);
     report.returns++
   }
   // A same-slice trade resolves before the requested block. Death,
   // interruption, a queued dodge or a restart must clear the order.
   for(const fatal of [true,false]){
     const jab=force('jab',0,68);
     if(fatal)jab.spec={...jab.spec,damage:12};
     run(.10);launch(hero.d,great?0:2);run(.10);tap();run(.12);
     check(!hero.guard.active&&!hero.guard.cut&&!hero.guard.ready&&Duel.result.life===(fatal?0:11),
       'trade intercepted '+[hz,fatal,Duel.result.life]);
     run(.35);check(!hero.guard.active,'stale guard');report.interrupts++
   }
   force('hammer',0,78);launch(hero.d,2);run(.11);tap();restart(false);run(.2);
   check(!hero.guard.active&&!hero.guard.cut&&hero.act!=='attack','restart leaked');
   force('hammer',0,78);launch(hero.d,2);run(.11);tap();dash();run(great?.26:.18);
   check(hero.act==='dash'&&!hero.guard.cut,'dodge suppressed');
   Duel.off();
   for(const {stage,f} of contacts)for(const d of [0,4]){
     restart(false);launch(d,stage);run((f+hero.plant)/60-.035);tap();run(.035);
     check(!Duel.active()&&hero.guard.active&&!hero.attack&&!hero.guard.window&&
       !!hits===(d===0),'practice '+[hz,d,stage,f,hero.frame,hits]);
     report.practice++
   }
 }
 // Sample every direction from actual attack wrists. A drawn blade
 // cannot pass through the scabbard between attack and raised guard.
 for(const {stage,f} of contacts)for(let d=0;d<8;d++){
   force('hammer',d,300);launch(hero.d,stage);
   clock+=f/60;stepPlayer(f/60);
   const before=rig();
   press();
   const after=rig(),delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
   report.maxWristJump=Math.max(report.maxWristJump,delta(before.pair[0],after.pair[0]));
   report.maxTipJump=Math.max(report.maxTipJump,delta(before.blades[0].tip,after.blades[0].tip));
   for(let frame=0;frame<(great?17:10);frame++){
     clock+=1/144;stepPlayer(1/144);
     const view=rig();
     check(view.drawn&&view.blades.length&&view.blades.every(b=>[...b.tip,...b.root].every(Number.isFinite)),
       'guard wrist '+[stage,f,d,frame])
   }
   release();report.transitions++
 }
 check(report.maxWristJump<.5&&report.maxTipJump<.5,
   'blade discontinuity '+[report.maxWristJump,report.maxTipJump]);
 return report
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const p=await browser.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=a&etherDebug=1&hero=silver');
   for(const character of ['silver','manato'])console.log(character+' guard',await p.evaluate(verify,character));
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
