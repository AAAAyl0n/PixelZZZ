// BROWSER=webkit node work/hd/arena/attack-stick-test.cjs [url]
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const safari=process.env.BROWSER==='webkit';
 const b=safari?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(7000);
   await p.goto(process.argv[2]||pathToFileURL('dist/index.html').href);
   await p.tap('#phoneSound');await p.tap('[data-choice=silver]');
   await p.waitForFunction(()=>game.width===844*devicePixelRatio&&Duel.active());
   await p.evaluate(()=>{cancelAnimationFrame(loopId);restart(false);cycleTarget();update(0)});
   const point=async(id,i)=>{
     const {x,y,width,height}=await p.locator('#'+id).boundingBox();
     return {x:x+width/2,y:y+height/2,id:i}
   };
   const left=await point('stick',1),right=await point('pad',2);
   const session=safari?null:await p.context().newCDPSession(p);
   const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
   const start=async()=>{
     if(session){
       const run={...left,x:left.x+34};
       await touch('touchStart',run,right)
     }else{
       await p.mouse.move(right.x,right.y);await p.mouse.down()
     }
   };
   const move=async(dx,dy)=>{
     const x=right.x+dx,y=right.y+dy;
     if(session)await touch('touchMove',{...left,x:left.x+34},{x,y,id:2});
     else await p.mouse.move(x,y)
   };
   const end=()=>session?touch('touchEnd'):p.mouse.up();
   const step=n=>p.evaluate(n=>{for(let i=0;i<n;i++)update(1/60)},n);
   const state=()=>p.evaluate(()=>[hero.strike,hero.aim,joy,hero.held,!!lockedEnemy(),AttackStick.aim?.d??null,$('attackBearing').hidden]);
   for(const id of ['silver','manato']){
     await p.evaluate(id=>{Wardrobe.select(id);restart(false);cycleTarget();update(0)},id);
     await start();await move(-54,0);await step(3);
     assert.deepEqual(await state(),[4,4,safari?null:0,true,true,4,false]);
     await move(0,-66);await step(1);
     assert.deepEqual(await state(),[4,6,safari?null:0,true,true,6,false]);
     await p.evaluate(()=>{
       // Keep a moving target from interrupting the combo probe.
       for(const v of Duel.targets())v.wait=5;
       for(let i=0;i<120&&hero.move===0;i++)update(1/60)
     });
     assert.equal((await state())[0],6);
     await move(0,0);await step(1);
     assert(await p.evaluate(()=>{
       const v=lockedEnemy();
       return !AttackStick.aim&&hero.held&&$('attackBearing').hidden&&hero.aim===dir(v.x-hero.x,(v.y-hero.y)/EtherMoves.depth)
     }));
     await end();await step(1);
     assert.deepEqual((await state()).slice(2),[null,false,true,null,true])
   }
   await p.evaluate(()=>{Wardrobe.select('billy');restart(false);cycleTarget();update(0)});
   await start();await move(-48,-15);await step(1);
   const angle=await p.evaluate(()=>mainFrame.fire.angle);
   assert(Math.abs(angle-Math.atan2(-15,-48))<.015);
   await end();await step(10);
   assert.equal(await p.evaluate(()=>hero.guns.shots),1);
   assert(await p.evaluate(()=>!!lockedEnemy()&&!AttackStick.aim&&!hero.held));
   await p.evaluate(()=>{restart(false);cycleTarget();update(0)});
   await start();await move(-48,-15);await end();
   assert(await p.evaluate(()=>hero.guns.queue>0&&AttackStick.aim?.x<0));
   await step(10);
   assert(await p.evaluate(()=>hero.guns.shots===1&&!AttackStick.aim));
   await p.evaluate(()=>{restart(false);cycleTarget();update(0)});
   await start();await move(-48,-15);
   if(session)await touch('touchCancel');
   else{await p.evaluate(()=>AttackStick.reset());await end()}
   await step(10);
   assert(await p.evaluate(()=>hero.guns.shots===0&&!hero.held&&!AttackStick.aim));
   await p.evaluate(()=>{Wardrobe.select('silver');restart(false);update(0)});
   await p.tap('#pad');
   assert.equal(await p.evaluate(()=>hero.act),'attack');
   await p.evaluate(()=>restart(false));
   await start();await move(-50,0);
   if(session)await touch('touchCancel');
   else await p.evaluate(()=>clearInputs());
   await step(1);
   assert.deepEqual((await state()).slice(2),[null,false,false,null,true]);
   assert.deepEqual(errors,[]);
   console.log('Attack stick passed',safari?'WebKit':'Chrome multi-touch')
 }finally{await b.close()}
})();
