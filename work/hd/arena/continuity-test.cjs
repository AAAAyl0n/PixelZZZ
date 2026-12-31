// Check a continuous run with actual hit resolution. Only the attack used
// for the first injury and the endpoints of the drop roll are forced.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
function survival(){
 cancelAnimationFrame(loopId);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const step=n=>{for(let i=0;i<n;i++){clock+=1/60;stepPlayer(1/60)}};
 const kill=(v,roll)=>{
   const random=Math.random;
   try{
     Math.random=()=>roll;
     for(let i=0;i<15&&v.hp;i++)Duel.struck(2,true,v.slot);
     check(!v.hp,'enemy still alive')
   }finally{Math.random=random}
 };
 const life=()=>Duel.result.life;
 const [first]=Duel.targets();
 kill(first,0);step(40);
 const pack=Duel.burgers[0];
 check(pack.amount===4&&life()===12,'minimum roll');
 hero.x=pack.x;hero.y=pack.y;
 step(25);
 check(Duel.burgers[0]===pack&&Duel.result.pickedUp===0,'full health consumed a drop');
 // Restart the exercise, take a hammer blow, and leave the drop behind.
 const v=Duel.debug.force('hammer',0,95);
 step(90);
 const hp=life(),state=hero.resolve;
 check(hp>0&&hp<12,'missing injury');
 kill(v,.99999);
 check(Duel.burgers.length===1&&Duel.burgers[0].amount===10,'maximum roll');
 const b=Duel.burgers[0];
 step(50);
 hero.stamina=27;hero.cooldown=1.2;
 PlayerGuard.press('KeyK');
 const guard=hero.guard;
 step(9);
 const from=fieldView(hero);
 step(1);
 const to=fieldView(hero);
 check(Math.abs(from[0]-to[0])<2&&Math.abs(from[1]-to[1])<2,'camera snapped on arrival');
 step(9);
 const [next]=Duel.targets();
 check(next&&next.lift>0&&!next.spec&&next.ferocity>0,'missing entrance');
 check(hero.resolve===state&&hero.guard===guard&&PlayerGuard.held()&&hero.stamina<50,'player reset on replacement');
 PlayerGuard.release('KeyK');
 check(life()===hp&&Duel.result.heavyKills===1&&Duel.burgers[0]===b,'automatic healing or lost drop');
 update(0);
 const y=next.lift;
 toggle();update(1);toggle();
 check(next.lift===y,'landing advanced during pause');
 // Moving into the pickup consumes it exactly once, capped at max HP.
 hero.x=b.x;hero.y=b.y;step(1);update(0);
 check(life()===12&&Duel.result.pickedUp===1&&!Duel.burgers.length,'pickup failed');
 step(35);
 check(!next.lift&&Duel.result.pickedUp===1,'incomplete landing or repeated pickup');
 Duel.debug.isolated=false;
 for(let i=0;i<7200&&!Duel.ended;i++)step(1);
 check(Duel.ended&&life()===0,'survived unattended');
 update(.8);
 step(180);
 check(Duel.ended&&life()===0&&Duel.result.heavyKills===1,'automatic restart')
}
function waves(){
 Duel.startChallenge();
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const frame=()=>{clock+=1/60;stepPlayer(1/60);return fieldView(hero)};
 const state=hero.resolve;
 zoom=2;
 let pillars;
 for(let n=1;n<=3;n++){
   if(n===3){
     pillars=Duel.pillars;
     check(pillars.length===5&&pillars.every(p=>p.height&&!p.rise),'unfinished pillars');
     Quarry.damage(pillars[0],6,0);Quarry.damage(pillars[1],2,0)
   }
   const party=Duel.targets();
   for(const v of party)for(let i=0;i<12&&v.hp;i++)Duel.struck(2,true,v.slot);
   check(!Duel.targets().length&&!Duel.burgers.length,'challenge drop or surviving enemy');
   for(let i=0;i<62;i++)frame();
   const [x,y]=fieldView(hero),[l,t]=frame();
   check(Math.abs(l-x)<2&&Math.abs(t-y)<2,'camera jumped into wave '+(n+1));
   check(Duel.result.wave===n+1&&hero.resolve===state,'unexpected reset');
   if(n===2)check(Duel.pillars.every(p=>!p.height),'instant cover');
   for(let i=0;i<42;i++)frame();
   update(0)
 }
 check(pillars===Duel.pillars&&pillars[0].hp===0&&pillars[1].hp===4,'lost pillar damage');
 check(!Duel.targets()[0].ferocity,'heavy difficulty leaked into challenge')
}
(async()=>{
 const safari=process.env.BROWSER==='webkit';
 const browser=safari?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const url=new URL(process.argv[2]||'dist/index.html',pathToFileURL('./'));
   url.searchParams.set('etherDebug','1');
   for(const mobile of [true,false]){
     const page=await browser.newPage(mobile?{isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:3}:{});
     const errors=[];page.on('pageerror',e=>errors.push(e.message));
     page.setDefaultTimeout(12000);
     await page.goto(url.href);
     await page.evaluate(()=>arenaReady);
     if(mobile){
       await page.tap('#phoneSound');await page.tap('[data-challenge=b]');await page.tap('[data-choice=silver]');
     }else await page.click('#etherealDuelB');
     await page.waitForFunction(()=>Duel.result.simulation==='b'&&Duel.active());
     await page.evaluate(survival);
     await page.waitForSelector('#phoneResult[open]');
     assert.equal(await page.innerText('#resultTitle'),'重型循环结束');
     assert.equal(await page.innerText('#resultKills'),'1');
     assert.equal(await page.innerText('#resultWave'),'1');
     await page.click('#retryChallenge');
     assert.deepEqual(await page.evaluate(()=>[Duel.result.simulation,Duel.result.life,Duel.result.heavyKills,Duel.result.pickedUp,Duel.burgers.length,Duel.targets()[0].ferocity]),['b',12,0,0,0,0]);
     await page.evaluate(waves);
     assert.deepEqual(errors,[]);
     console.log(mobile?'mobile':'desktop','continuous waves, supplies, single life and retry passed');
     await page.close()
   }
 }finally{await browser.close()}
})();
