'use strict';
// Fixed enemy moves, real player controls and the published simulation loop.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 const force=Duel.debug.force,hp=()=>Duel.result.life,resolve=()=>Duel.result.playerResolve;
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 const rates=[20,30,60,144],heroes=['silver','manato','billy'];
 const hits={jab:[69,1],chase:[108,2],sweep:[72,2],slam:[78,3],cleave:[92,3],hammer:[90,5]};
 function step(dt){clock+=dt;stepPlayer(dt)}
 const results={};
 let samples=0;
 // A display frame can contain smaller simulation steps after contact.
 // From that point each second of stop must precede each second of stun.
 function reaction(name,hz,s,damage,origin,d){
   const {last,stop,stun}=resolve(),left=stop+stun;
   check(hp()===12-damage&&Duel.stunned,'missing hit or stun '+name);
   check(last.damage===damage&&near(last.stun,s.stun)&&near(last.stop,s.stop)&&last.knock===s.knock,
     'wrong impact profile '+name);
   check(last.kind==='stun'&&last.impact>=last.resist&&last.loss>0&&last.reason&&last.phase&&!last.crit,
     'wrong impact outcome '+name);
   check(left<=s.stop+s.stun+1e-6&&left>s.stop+s.stun-1/hz-1e-6&&near(Duel.stunLeft,stun),
     'missing impact time '+name);
   if(stop>0)check(near(stun,s.stun)&&EtherMoves.dist(origin,hero)<.01,'moved during stop '+name);
   let t=0;
   while(Duel.stunned&&t<1){
     step(1/hz);t+=1/hz;
     const now=resolve(),remaining=Math.max(0,left-t);
     check(near(now.stop,Math.max(0,stop-t))&&near(now.stun,Math.min(stun,remaining))&&
       near(Duel.stunLeft,now.stun),'stop/stun clock '+[name,t,now.stop,now.stun]);
     if(now.stop>1e-6)check(EtherMoves.dist(origin,hero)<.01,'early knockback '+name)
   }
   check(!Duel.stunned&&t>=left-1e-6&&t<=left+1/hz+1e-6,'lock duration '+[name,t,left]);
   step(.16);
   const distance=EtherMoves.dist(origin,hero),{x,y}=EtherMoves.delta(origin,hero);
   check(hp()===12-damage,'duplicate damage '+name);
   check(x*vx(d)+y*vy(d)>0&&Math.abs(distance-s.knock)<.01,'knockback '+name+' '+distance);
   return {distance:+distance.toFixed(2),stun:s.stun,stop:s.stop}
 }
 for(const id of heroes){
   Wardrobe.select(id);
   for(const [move,[r,damage]] of Object.entries(hits))for(const hz of rates){
     const d=rates.indexOf(hz),v=force(move,d,r),s=v.spec;
     const origin={x:hero.x,y:hero.y},name=[id,move,hz].join('/');
     for(let t=0;t<s.end+.07&&hp()===12;t+=1/hz)step(1/hz);
     results[move]=reaction(name,hz,s,damage,origin,d);samples++
   }
   // Test the outer hazards separately from the hammer landing.
   for(const [variant,stun,knock] of [['spike',.18,32],['wave',.22,66]])for(const hz of rates){
     force('hammer',0,184,variant);
     const origin={x:hero.x,y:hero.y},s=EtherImpact.hazards[variant];
     check(near(s.stun,stun)&&s.knock===knock,'hazard tuning '+variant);
     for(let t=0;t<2&&hp()===12;t+=1/hz)step(1/hz);
     results[variant]=reaction([id,variant,hz].join('/'),hz,s,3,origin,0);
     step(.7);check(hp()===9&&!Duel.stunned,'late hazard '+variant);samples++
   }
   // Start a sword strike just before impact. Held fire, movement and a
   // fresh dash press cannot bypass the lock, but the game can be paused.
   const v=force('hammer',0,90),s=v.spec;
   step(s.start-.02);
   if(!isBilly()){tryAttack();check(hero.act==='attack','sword did not start '+id)}
   step(.021);
   check(Duel.stunned&&hero.act!=='attack','strike not interrupted '+id);
   const {x,y}=hero,{stop,stun}=resolve(),time=v.time;
   check(stop>0&&stun>.11,'no hammer stop or stun '+id);
   toggle();update(.5);toggle();
   check(hero.x===x&&hero.y===y&&Duel.stunned&&near(resolve().stop,stop)&&near(Duel.stunLeft,stun),'pause leaked '+id);
   joy=2;hero.held=true;tryAttack();dash();
   step(stop/2);
   check(hero.x===x&&hero.y===y&&near(time,v.time)&&near(resolve().stop,stop/2)&&near(Duel.stunLeft,stun),
     'participants did not freeze together '+id);
   step(stop/2+stun*.8);
   check(Duel.stunned&&hero.act!=='dash'&&hero.act!=='attack'&&hero.dashCooldown===0,'input escaped '+id);
   check(hero.x>x&&Math.abs(hero.y-y)<.01&&v.hp===v.maxHp,'steered or dealt damage '+id);
   if(isBilly())check(!hero.guns.shots,'fired while stunned');
   hero.held=false;step(stun*.2+.06);
   check(!Duel.stunned&&hero.y>y&&hero.act!=='dash'&&!hero.dashCooldown&&v.hp===v.maxHp,'failed to walk after hit '+id);
   dash();check(hero.act==='dash','failed to dodge after hit '+id);
   // Test both sides of the 110 ms input window. Release the direction
   // before recovery, so only the buffered press can start this dodge.
   for(const remaining of [.115,.105]){
     force('hammer',0,90);step(s.start+.001);
     step(resolve().stop+Duel.stunLeft-remaining);
     check(near(Duel.stunLeft,remaining),'wrong buffer probe '+id);
     joy=2;dash();dash();joy=null;
     step(remaining-.001);
     check(Duel.stunned&&hero.act!=='dash'&&!hero.dashCooldown,'early dash '+id);
     step(.011);
     const buffered=remaining<.11;
     check(!Duel.stunned&&(hero.act==='dash')===buffered&&(!buffered||hero.travel===2),
       'dash buffer '+[id,remaining]);
     const cooldown=hero.dashCooldown;step(.4);
     check(hero.act!=='dash'&&near(hero.dashCooldown,buffered?cooldown-.4:0),'extra buffered dodge '+id)
   }
   // Finish a dash into the next hit's reach. Existing cooldown must tick.
   force('hammer',0,264);joy=4;dash();joy=null;step(s.start+.01);
   const left=hero.dashCooldown;step(.06);
   check(Duel.stunned&&left>0&&Math.abs(hero.dashCooldown-left+.06)<1e-5,'cooldown '+id);
   restart(false);check(!Duel.stunned&&!resolve().stop&&!Duel.stunLeft&&hp()===12,'stale stun '+id);
 }
 return {samples,rates,heroes,results}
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
