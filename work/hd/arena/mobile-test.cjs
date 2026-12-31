const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
   page.setDefaultTimeout(8000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=process.argv[2]||pathToFileURL('dist/index.html').href;
   await page.goto(url+'?duel=c');
   await page.evaluate(()=>arenaReady);
   assert(await page.isVisible('#phoneStart'));
   await page.setViewportSize({width:844,height:390});
   await page.tap('#enterArena');
   await page.waitForFunction(()=>game.width===844&&game.height===390);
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
   const c=await page.context().newCDPSession(page),b=boxes[4];
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
   await page.waitForTimeout(600);
   await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.equal(await page.evaluate(()=>lockedEnemy()),null);
   await page.tap('#leaveArena');
   assert.deepEqual(errors,[]);
   console.log('Mobile viewport, controls, lock, cycle and release passed')
 }finally{await browser.close()}
})()
