const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const safari=process.env.BROWSER==='webkit';
 const browser=safari?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
   page.setDefaultTimeout(10000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=process.argv[2]||pathToFileURL('dist/index.html').href;
   await page.goto(url);
   await page.evaluate(()=>arenaReady);
   assert(await page.isVisible('#phoneStart'));
   assert.equal(await page.innerText('#phoneTitle'),'横屏开始游戏');
   assert(!await page.isVisible('#phoneRoster'));
   await page.setViewportSize({width:844,height:390});
   await page.waitForSelector('#phoneRoster button');
   assert.equal(await page.locator('#phoneRoster button').count(),3);
   assert.equal(await page.getAttribute('#phoneSound','aria-pressed'),'true');
   await page.tap('[data-choice="silver"]');
   await page.waitForFunction(()=>game.width===844&&game.height===390);
   await page.waitForFunction(()=>soundOn&&ac?.state==='running'&&bank&&foley);
   assert.deepEqual(await page.evaluate(()=>[Parts.front.variant,Duel.result.simulation,Duel.result.wave,Duel.result.waveCount]),['silver','a',1,4]);
   assert.equal(await page.innerText('#mobileWave'),'第 1 / 4 波');
   const boxes=await Promise.all(['stick','brace','pad','rush','targetLock'].map(id=>page.locator('#'+id).boundingBox()));
   for(const [i,b] of boxes.entries()){
     assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=844&&b.y+b.height<=390);
     for(const a of boxes.slice(0,i))assert(Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)>(a.width+b.width)/2)
   }
   assert.equal(await page.evaluate(()=>Duel.targets().length),2);
   await page.tap('#targetLock');
   await page.waitForSelector('#targetMark');
   const first=await page.evaluate(()=>lockedEnemy().slot);
   await page.tap('#targetLock');
   assert.notEqual(await page.evaluate(()=>lockedEnemy().slot),first);
   if(!safari){
     const c=await page.context().newCDPSession(page),b=boxes[4];
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
     await page.waitForTimeout(600);
     await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     assert.equal(await page.evaluate(()=>lockedEnemy()),null)
   }
   assert(await page.evaluate(()=>!game.dispatchEvent(new Event('gesturestart',{bubbles:true,cancelable:true}))));
   for(let i=0;i<5;i++)await page.tap('#pad');
   assert.equal(await page.evaluate(()=>visualViewport.scale),1);
   await page.setViewportSize({width:390,height:844});
   await page.waitForSelector('#phoneStart');
   const frozen=await page.evaluate(()=>clock);
   await page.waitForTimeout(200);
   assert.equal(await page.evaluate(()=>clock),frozen);
   await page.setViewportSize({width:844,height:390});
   await page.waitForSelector('#phoneStart',{state:'hidden'});
   await page.tap('#leaveArena');
   assert(!await page.evaluate(()=>document.documentElement.classList.contains('playingWide')));
   for(const id of ['manato','billy']){
     await page.goto(url+'?duel='+(id==='manato'?'a':'c'));
     await page.waitForSelector('#phoneRoster button');
     await page.tap('#phoneSound');
     await page.tap('[data-choice="'+id+'"]');
     await page.waitForFunction(()=>game.width===844&&Duel.active());
     assert.deepEqual(await page.evaluate(()=>[Parts.front.variant,soundOn,Duel.result.simulation,Duel.result.wave]),[id,false,'a',1])
   }
   assert.deepEqual(errors,[]);
   console.log('Mobile startup, audio, all three heroes, challenge, controls, lock, zoom and rotation passed')
 }finally{await browser.close()}
})()
