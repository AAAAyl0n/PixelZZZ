'use strict';
// node work/hd/ether/deflect-test.cjs [dist/index.html]
// Exercise actual contact frames. Enemy pressure distributions are
// tested with the unmodified AI separately in response-test.cjs.
const {chromium}=require('playwright');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function trials(){
 const check=(ok,msg)=>{if(!ok)throw Error(msg)},near=(a,b)=>Math.abs(a-b)<1e-6;
 const force=Duel.debug.force,life=()=>Duel.result.life;
 function step(dt){clock+=dt;stepPlayer(dt)}
 function run(t,hz){for(;t>1e-8;t-=1/hz)step(Math.min(t,1/hz))}
 const down=()=>PlayerGuard.press('KeyK'),up=()=>PlayerGuard.release('KeyK');
 const audio=[],report={rates:[15,30,60,144],blocks:0,parries:0,escapes:0,turns:0,other:[]};
 logSfx=name=>{if(['guard','parry','block'].includes(name))audio.push(name)};
 const moves={jab:[.30,66,18],slam:[.64,76,36],chase:[.61,125,26],sweep:[.58,72,26],
   hammer:[1.38,90,48],cleave:[.895,92,36],leap:[1.08,275,48]};
 for(const id of ['silver','manato','billy']){
   Wardrobe.select(id);
   for(const hz of report.rates)for(const [name,[hit,range,cost]] of Object.entries(moves)){
     for(const late of [false,true])for(let d=0;d<(hz===60?8:1);d++){
       const v=force(name,d,range),label=[id,name,d,hz,late].join('/');
       const r=v.resolve,poise=r.poise;
       audio.length=0;
       run(hit-(late?.078:.24),hz);down();
       run(late?.071:.22,hz);
       const p=playerPose(hero),rig=Hero.pose({...p,t:clock});
       check(p.guard?.weight>0&&rig.blades.length>0&&rig.blades.every(b=>[...b.tip,...b.root].every(Number.isFinite)),label+' missing weapon');
       for(let i=0;i<18&&!hero.resolve.last;i++)step(1/hz);
       const h=hero.resolve.last;
       check(h?.kind==='guard'&&life()===12&&!Duel.stunned,label+' took damage '+JSON.stringify(h));
       check(h.clash===late,label+' incorrect timing '+h.reason);
       check(h.cost===(late?0:cost),label+' guard cost '+h.cost);
       check(audio.filter(n=>n===(late?'parry':'guard')).length===1,label+' incorrect audio '+audio);
       if(late){
         check(!v.spec&&v.state==='hit'&&r.stun>0&&near(r.poise,poise-28)&&v.hp===v.maxHp,label+' no reversal');
         check(hero.stamina===100&&h.knock===(v.form==='heavy'?22:18),label+' charged for parry');
         report.parries++
       }else{
         check(!r.stun&&v.spec&&r.poise===poise&&hero.stamina===100-h.cost&&h.knock>0,label+' ordinary altered enemy');
         report.blocks++
       }
       run(.23,hz);
       check(hero.resolve.last===h&&life()===12&&hero.stamina===100-h.cost,label+' duplicate guard');
       up()
     }
   }
   // Boundary test. The active interval ends at 140 ms, even on a
   // low-rate display. The hero cannot attack through a held guard.
   for(const hz of report.rates)for(const t of [.139,.14,.141]){
     force('jab',0,65);run(.3-t,hz);down();hero.held=true;tryAttack();
     run(t+.02,hz);
     const h=hero.resolve.last;
     check(h?.kind==='guard'&&h.clash===(t<.14)&&hero.act!=='attack'&&!hero.guns.shots,'boundary '+[hz,t,id,h?.reason]);
     hero.held=false;up()
   }
   const v=force('slam',0,76);
   step(.56);down();step(.09);
   const stop=hero.resolve.stop,stun=v.resolve.stun;
   toggle();update(.4);toggle();
   check(near(stop,hero.resolve.stop)&&near(stun,v.resolve.stun)&&stop>0,'parry pause');
   up();tryAttack();
   for(let i=0;i<47&&v.hp===v.maxHp&&v.resolve.stun;i++)step(1/60);
   check(v.hp<v.maxHp&&life()===12,id+' cannot punish after parry '+[v.hp,hero.act,hero.frame,hero.attack?.contacts,hero.resolve.stop,v.resolve.stun,hero.x,v.x]);
   report.turns++;
   force('jab',0,62);down();step(.11);dash();step(.19);
   check(life()===12&&!hero.guard.active&&hero.dashCooldown>0,'dodge locked');
   report.escapes++;
   force('jab',0,62);hero.d=hero.aim=hero.head=hero.bearing=0;step(.22);down();step(.10);
   check(life()===11&&Duel.stunned&&!hero.guard.active,'back protected');
   force('jab',0,62);hero.stamina=0;hero.cooldown=2;step(.22);down();step(.10);
   check(life()===12&&hero.resolve.last?.clash&&hero.stamina===0,'empty stamina parry');
   force('jab',0,62);hero.stamina=18;hero.cooldown=2;down();step(.32);
   check(life()===12&&hero.resolve.last?.kind==='guard'&&!hero.resolve.last.clash&&hero.stamina===0,'exact guard budget');
   force('jab',0,62);hero.stamina=17;hero.cooldown=2;down();step(.32);
   check(life()===11&&hero.resolve.last.failed&&hero.stamina===0,'infinite guard');
   force('jab',0,62);down();step(.07);up();step(.16);down();step(.08);
   check(hero.resolve.last?.kind==='guard'&&!hero.resolve.last.clash,'mashing refreshed perfect guard');
   restart(false);
   check(!PlayerGuard.held()&&!hero.guard.weight&&!hero.guard.active&&!hero.guard.cd,'reset leaked')
 }
 Wardrobe.select('silver');
 const weak=force('jab',0,64);
 weak.resolve.poise=17;weak.resolve.delay=2;step(.21);down();step(.11);
 check(weak.resolve.broken>0&&!weak.spec&&weak.hp===weak.maxHp,'parry did not break poise');
 for(const kind of ['wave','spike']){
   const v=force('hammer',0,210,kind);
   step(1.38);down();step(.85);
   check(life()===12&&hero.resolve.last?.kind==='guard'&&!v.resolve.stun&&v.resolve.poise===v.resolve.max,'remote '+kind);
   report.other.push([kind,hero.resolve.last.reason])
 }
 function idleGuard(big=false){
   const v=force(big?'hammer':'slam',0,80);
   v.spec=null;v.state='observe';v.act='idle';v.wait=0;
   return v
 }
 function arm(v){
   v.resolve.chain=1;v.resolve.pressure=.7;
   step(.001);
   check(near(v.resolve.guard,2.2)&&!v.resolve.guardHit,'guard did not start cleanly')
 }
 const first=Hero.stages[0][0].contacts[0][0]/60;
 const isDeflected=()=>hero.resolve.reaction?.kind==='deflect';
 // A raised guard lasts 2.2 seconds. Strike it after the initial window
 // on both enemy builds. The next swing must stay live.
 const guardedPixels=v=>Rival.raster(0,'idle',0,0,0,'plain',null,EtherImpact.pose(v)).slice();
 report.ordinary=[];
 for(const big of [false,true]){
   const control=idleGuard(big);
   arm(control);step(.35+first+.045);
   const still=guardedPixels(control);
   const v=idleGuard(big),r=v.resolve,start=v.x;
   arm(v);step(.35);audio.length=0;
   hero.held=true;tryAttack();step(first);
   const h=r.last;
   check(h?.kind==='guard'&&!h.clash&&!h.damage&&r.guardHit&&!Duel.stunned&&hero.act==='attack'&&!r.stun&&audio.join()==='guard','late guard deflected blade');
   step(r.stop+.045);
   const braced=guardedPixels(v);
   let changed=0;
   for(let i=3;i<still.length;i+=4)if(!!still[i]!==!!braced[i])changed++;
   check(changed>0&&h.knock>0&&v.x<start&&near(v.y,hero.y)&&v.state==='guard','guard did not absorb hit '+[big,changed,start-v.x]);
   const events=[h];
   for(let j=0;j<37;j++){
     step(1/60);check(!Duel.stunned&&!isDeflected(),'standard guard cut combo');
     if(r.last!==events.at(-1))events.push(r.last)
   }
   hero.held=false;
   check(events.length>=2&&events[1].move==='正手突刺'&&events.every(e=>e.kind==='guard'&&!e.clash&&!e.damage)&&
     v.hp===v.maxHp&&r.guard>0&&r.poise<r.max&&audio.length===events.length&&audio.every(e=>e==='guard'),
     'missing consecutive ordinary guards '+[big,events.map(h=>h.move),audio]);
   report.ordinary.push({big,changed,push:start-v.x,hits:events.length})
 }
 {
   const v=idleGuard(),r=v.resolve;
   arm(v);step(2.199);
   check(near(r.guard,.001)&&v.state==='guard','guard expired early');
   step(.002);
   check(!r.guard&&v.state!=='guard','guard did not expire');
   tryAttack();step(first);
   check(r.last?.kind==='stun'&&v.hp===v.maxHp-2,'lingering guard');
   step(Math.max(r.guardCD,r.stun)+r.stop+.02);
   arm(v)
 }
 Wardrobe.select('billy');
 const v=force('jab',0,82);step(.05);Duel.struck(0,false,0,4);step(.9);
 audio.length=0;hero.held=true;let old=v.resolve.last,shots=0,blocked=0;
 for(let j=0;j<115;j++){
   step(1/60);const h=v.resolve.last;
   check(!Duel.stunned&&!isDeflected(),'gunner deflected');
   if(!h||h===old)continue;
   old=h;shots++;
   if(h.kind==='guard'){
     check(!h.clash&&v.resolve.guardHit&&!h.damage&&!hero.resolve.stop&&audio.at(-1)==='block','bad blocked bullet');blocked++
   }
 }
 hero.held=false;logSfx=null;check(blocked>=2&&shots>=12&&shots>blocked,'no gun followthrough');
 report.gun={shots,blocked};return report
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=a&etherDebug=1');
   await p.evaluate(async()=>{await arenaReady;cancelAnimationFrame(loopId);Duel.debug.visible=false;$('etherLab').hidden=true});
   const result=await p.evaluate(trials);
   const prepare=()=>p.evaluate(()=>{Wardrobe.select('silver');Duel.debug.force('jab',0,70);update(.22)});
   await prepare();
   await p.keyboard.down('k');
   assert.ok(await p.evaluate(()=>{update(.10);return hero.resolve.last?.clash}));
   await p.keyboard.up('k');
   await prepare();
   await p.keyboard.press('k');
   assert.ok(await p.evaluate(()=>{update(.10);return hero.resolve.last?.clash}));
   await prepare();
   const {x,y}=await p.locator('#game').boundingBox();
   await p.mouse.move(x+8,y+100);
   await p.mouse.down({button:'right'});
   assert.ok(await p.evaluate(()=>{update(.10);return hero.resolve.last?.clash}));
   await p.mouse.up({button:'right'});
   assert.ok(await p.evaluate(()=>{update(.42);return !hero.guard.active&&!hero.guard.weight}));
   assert.deepEqual(errors,[]);console.log(result)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
