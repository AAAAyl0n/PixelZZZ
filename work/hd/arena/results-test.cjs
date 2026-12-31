// Exercise actual damage resolution and wave transitions, without waiting
// for a full playthrough. In the loss case the hero simply stands still.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
function finishRun(win){
 for(let i=0;i<60*100&&!Duel.ended;i++){
   if(win)for(const v of Duel.targets())Duel.struck(2,true,v.slot);
   clock+=1/60;stepPlayer(1/60)
 }
 if(!Duel.ended)throw Error('challenge did not end');
 update(.75);
 return [Duel.result.end,Duel.result.wave,Parts.front.variant]
}
(async()=>{
 const safari=process.env.BROWSER==='webkit';
 const browser=safari?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
   page.setDefaultTimeout(10000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.argv[2]||pathToFileURL('dist/index.html').href);
   await page.tap('#phoneSound');
   await page.tap('[data-choice=manato]');
   await page.waitForFunction(()=>Duel.active()&&game.width===844);
   const read=()=>page.evaluate(()=>[Duel.result.end,Duel.result.wave,Parts.front.variant]);
   for(const win of [true,false]){
     const result=await page.evaluate(finishRun,win);
     await page.waitForSelector('#phoneResult[open]');
     assert.deepEqual(result,[win?1:-1,win?4:1,'manato']);
     assert.equal(await page.innerText('#resultTitle'),win?'挑战胜利':'挑战失败');
     assert.equal(await page.innerText('#resultKills'),win?'7':'0');
     assert.equal(await page.innerText('#resultWave'),(win?4:1)+' / 4');
     const before=await page.evaluate(()=>clock);
     await page.waitForTimeout(1750);
     assert.equal(await page.evaluate(()=>clock),before);
     assert.deepEqual(await read(),result);
     if(win)await page.tap('#retryChallenge');
     else{
       await page.setViewportSize({width:390,height:844});
       await page.tap('#chooseAgain');
       await page.setViewportSize({width:844,height:390});
       await page.tap('[data-choice=billy]')
     }
     assert.deepEqual(await read(),[0,1,win?'manato':'billy']);
     assert.deepEqual(await page.evaluate(()=>[Duel.result.life,hero.stamina,!!hero.held,Duel.pillars.length,soundOn]),[12,100,false,0,false])
   }
   assert.deepEqual(errors,[]);
   console.log('Mobile win, retry, loss, rotation and hero selection passed')
 }finally{await browser.close()}
})();
