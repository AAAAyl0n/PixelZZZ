'use strict';
// Check the sounds and HUD of the offline client, including the actual
// decoded cues. The event logger alone can't catch missing audio data.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function verify(){
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const sheet=foley.getChannelData(0),hz=foley.sampleRate;
 for(const [name,[at,span]] of Object.entries(clips)){
   const data=sheet.subarray(Math.round(hz*at),Math.round(hz*(at+span)));
   const peak=data.reduce((a,b)=>Math.max(a,Math.abs(b)),0);
   check(peak>.08&&peak<1&&data.length>=span*hz-1,'invalid '+name)
 }
 const loops=fieldBus;
 startField();check(loops&&loops===fieldBus&&loops.context===ac,'field duplicated');
 for(const [name,[at,span]] of Object.entries(fieldClips)){
   const data=bank.getChannelData(0).subarray(Math.round(hz*at),Math.round(hz*(at+span)));
   const peak=data.reduce((a,b)=>Math.max(a,Math.abs(b)),0);
   check(peak>.03&&peak<1&&data.length>=span*hz-1,'invalid environment '+name)
 }
 const variation={};
 logSfx=(name,at,span,rate,volume)=>{
   check([at,span,rate,volume].every(Number.isFinite),'invalid playback '+name);
   (variation[name]??=new Set()).add(at)
 };
 for(const name of ['hit','step','pistol','guard','swing','dash','pierce','steel','quick','crush','punch','flick']){
   for(let i=0;i<28;i++)sound(name);
   check(variation[name].size>=2,'missing alternate '+name)
 }
 const force=Duel.debug.force,events=[];
 logSfx=n=>events.push(n);
 function run(t,rate=60){
   for(;t>1e-8;t-=1/rate){
     const dt=Math.min(t,1/rate);clock+=dt;stepPlayer(dt)
   }
 }
 for(const name of ['silver','manato','billy']){
   Wardrobe.select(name);
   const v=force('hammer',0,175);
   const meter=$('statusStrip').querySelector('canvas'),enemy=$('foeStatus');
   update(0);
   const full=meter.toDataURL(),foeFull=enemy.toDataURL();
   hero.resolve.poise=v.resolve.poise=1;
   update(0);
   check(full===meter.toDataURL()&&!meter.getAttribute('aria-label').includes('韧性'),'player HUD '+name);
   check(foeFull!==enemy.toDataURL()&&enemy.getAttribute('aria-label').includes('失衡值'),'monster HUD '+name)
 }
 Wardrobe.select('silver');
 for(const rate of [15,60,144]){
   const hazard=(id,type)=>{events.length=0;force(id,0,222,type);run(2.2,rate)};
   hazard('hammer','spike');
   check(events.filter(n=>n==='spike').length===4&&events.filter(n=>n==='landing').length===1,'spike timing');
   hazard('leap','wave');
   check(events.filter(n=>n==='wave').length===1&&events.filter(n=>n==='landing').length===1,'wave timing');
   force('hammer',0,75,'wave');events.length=0;Duel.struck(2,false,0,4);run(2.2,rate);
   check(!events.some(n=>['landing','wave','spike'].includes(n)),'phantom landing');
   force('slam',0,280);events.length=0;tryAttack();run(.4,rate);
   check(events.join()==='steel','miss played a hit');
   // Jab air and sword air survive a miss. The contact cue must not.
   for(const [dist,list] of [[68,'flick,punch'],[165,'flick']]){
     force('jab',0,dist);events.length=0;run(.42,rate);
     check(events.join()===list,'jab '+[rate,dist,events])
   }
   for(const [id,stage,air,contact,lead] of [
     ['silver',0,'steel','hit',6],['silver',1,'quick','pierce',4.5],['manato',0,'swing','crush',9]
   ]){
     Wardrobe.select(id);
     for(const dist of [70,280]){
       const v=force('slam',0,dist);
       launch(hero.d,stage);events.length=0;
       const frames=hero.attack.contacts[0][0],onset=(frames-lead)/60;
       run(onset-.001,rate);
       check(!events.length,'early air '+[id,stage,events]);
       run(.002,rate);
       check(events.join()===air,'air '+[id,stage,rate,events]);
       run(lead/60-.002,rate);
       check(events.join()===air&&v.hp===v.maxHp,'phantom contact '+[id,stage,rate,events]);
       run(.002,rate);
       check(events.join()===(dist===70?[air,contact].join():air),'contact '+[id,stage,rate,dist,events])
     }
   }
   Wardrobe.select('silver')
 }
 // Compare material, imminent fracture, break and death at one contact.
 const probe=(t,poise,hp)=>{
   const v=force('slam',0,75);
   run(t);v.resolve.poise=poise;v.hp=hp;events.length=0;
   Duel.struck(0,false,0,4);return events.join()
 };
 check(probe(.1,76,30)==='hit'&&probe(.45,76,30)==='armor','armor feedback');
 check(probe(.45,28,30)==='armor,split','poise warning');
 check(probe(.45,7,30)==='hit,shatter','poise break feedback');
 check(probe(.45,7,1)==='hit,vanish','death priority');
 const shot=[];
 logSfx=(name,at,span,rate,volume,delay,pan)=>shot.push({name,delay,pan});
 Wardrobe.select('billy');
 const target=force('hammer',0,78);
 tryAttack();run(.24);
 const trigger=shot.find(s=>s.name==='pistol'),confirm=shot.find(s=>s.name==='bullet');
 check(target.hp===target.maxHp-1&&trigger&&confirm&&Math.abs(trigger.pan)===.14&&
   confirm.delay-trigger.delay===.023,'pistol / confirmation separation');
 logSfx=null;
 return {sampleRate:hz,clips:Object.keys(clips).length,loops:Object.keys(fieldClips).length}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=a&etherDebug=1');
   await p.evaluate(async()=>{await arenaReady;cancelAnimationFrame(loopId)});
   await p.keyboard.press('m');
   await p.waitForFunction(()=>soundOn&&ac.state==='running'&&bank&&foley);
   await p.keyboard.press('p');await p.waitForFunction(()=>paused&&ac.state==='suspended');
   await p.keyboard.press('p');await p.waitForFunction(()=>!paused&&ac.state==='running');
   await p.keyboard.press('m');await p.waitForFunction(()=>!soundOn&&ac.state==='suspended');
   console.log('Feedback OK',await p.evaluate(verify));assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
