'use strict';
// Compare against an unobstructed dash at every sampled frame, including
// the final substep where the player transitions back to a normal pose.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);fxOn=false;
 function step(t){clock+=t;stepPlayer(t)}
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 const rates=[20,30,60,144],burst=13/60;
 let traces=0,blocked=0,first;
 function run(d,hz,held){
   const x=hero.x,y=hero.y,out=[];
   cursor=null;hero.aim=d;joy=held?d:null;dash();joy=null;
   for(let t=0;t<burst-1e-8;t+=1/hz){
     step(Math.min(1/hz,burst-t));out.push(hero.x-x,hero.y-y)
   }
   check(hero.act!=='dash'&&near(hero.dashCooldown,1.6-burst),'dash timing');
   dash();check(hero.act!=='dash','dash cooldown bypass');
   return out
 }
 function compare(a,b,label){
   traces++;
   if(a.some((x,i)=>!near(x,b[i]))){blocked++;first??=label}
 }
 for(const id of ['silver','manato','billy']){
   Wardrobe.select(id);
   for(const form of ['normal','heavy'])for(const hz of rates)for(let d=0;d<8;d++){
     const trial=distance=>{
       restart(false);Rival.setForm(form);
       foe[0]=hero.x+vx(d)*distance;foe[1]=hero.y+.78*vy(d)*distance;
       return run(d,hz,hz===30||hz===60)
     };
     const open=trial(450);
     check(near(open.at(-2),168*vx(d))&&near(open.at(-1),130.2*vy(d)),'unobstructed distance');
     compare(trial(84),open,[id,form,hz,d])
   }
 }
 check(!blocked,'dash deviated in '+blocked+'/'+traces+' paths, first '+first);
 // Stop inside a body, walk clear and try walking back into it. Overlap
 // handling must not leak to subsequent walking or impose a snap-back.
 for(const form of ['normal','heavy'])for(const r of [156,168,178]){
   restart(false);Rival.setForm(form);
   const x=hero.x;
   foe[0]=x+r;foe[1]=hero.y;
   run(0,60,true);check(near(hero.x,x+168),'overlap changed dash distance '+[r,hero.x-x]);
   step(1/60);check(near(hero.x,x+168),'snap-back '+r);
   if(r===168){
     for(let i=0;i<30;i++){
       const prev=hero.x;step(1/60);
       check(hero.x>=prev&&hero.x-prev<=5,'idle landing snapped '+form)
     }
   }else{joy=0;step(.36)}
   check(hero.x-foe[0]>=(form==='heavy'?66:55),'could not exit '+r);
   joy=4;step(.6);joy=null;
   check(near(hero.x-foe[0],form==='heavy'?66:55),'collision did not resume '+form)
 }
 // In both simulations the AI runs during the dash. The pair sits on
 // opposite sides of a gap narrower than the player's walking clearance.
 let seed=978;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(const mode of ['etherealDuel','etherealDuelB']){
   $(mode).click();const units=Duel.targets(),x=hero.x,y=hero.y;
   for(const v of units){v.x=x+181;v.y=y+(units.length===2?(v.slot?34:-34):0)}
   const ready=()=>units.every(v=>v.act==='run'&&v.x-x<143&&v.x-x>80);
   for(let f=0;f<42&&!ready();f++)step(1/60);
   check(ready(),'approach '+mode+' '+units.map(v=>[v.x-x,v.y-y,v.act]));
   const before=units.map(v=>v.x);
   run(0,60,true);
   check(near(hero.x,x+168)&&near(hero.y,y)&&units.every(v=>hero.x>v.x),'blocked in '+mode);
   check(units.some((v,i)=>!near(v.x,before[i])),'no moving opponent in '+mode)
 }
 const v=Duel.debug.force('jab',0,69);step(.298);run(4,144,true);
 check(Duel.result.life===12&&hero.x<v.x,'damage or body blocked dodge');
 return {rates,traces,blocked,overlaps:6,liveModes:2}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const page=await browser.newPage({offline:true}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html')));
   url.searchParams.set('etherDebug','1');await page.goto(url.href);
   console.log(await page.evaluate(trials));assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
