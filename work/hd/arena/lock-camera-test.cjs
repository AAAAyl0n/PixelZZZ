// BROWSER=webkit node work/hd/arena/lock-camera-test.cjs [file or URL]
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function testPan(){
 await arenaReady;
 cancelAnimationFrame(loopId);
 const check=(ok,message)=>{if(!ok)throw Error(message)};
 // Freeze the opponents and vary the view clock alone. Force the nearest
 // target to be on the opposite side from the default enemy.
 const [a,b]=Duel.targets();
 Object.assign(a,{x:hero.x+205,y:hero.y});
 Object.assign(b,{x:hero.x-135,y:hero.y});
 foe[0]=a.x;foe[1]=a.y;
 function view(){
   const [x,y,z]=fieldView(hero);
   for(const n of [x*z,y*z])check(Math.abs(n-Math.round(n))<1e-6,'camera left pixel grid');
   return x*z
 }
 const base=view();
 function track(){
   const start=clock,trace=[];
   for(let i=0;i<=12;i++){
     clock=start+i*.02;
     const x=view();
     for(let j=0;j<8;j++)check(view()===x,'repeated view query advanced the camera');
     trace.push(x)
   }
   const shift=trace.at(-1)-trace[0],sign=Math.sign(shift);
   check(Math.abs(shift)>40,'missing pan '+trace);
   for(let i=1;i<trace.length;i++){
     const dx=sign*(trace[i]-trace[i-1]);
     check(dx>=0&&dx<Math.abs(shift)*.18,'camera jumped '+trace)
   }
   check(Math.abs((trace[0]+trace.at(-1))/2-trace[6])<3,'wrong midpoint '+trace);
   return trace.at(-1)
 }
 cycleTarget();
 check(lockedEnemy()===b&&pointerFacing(hero)===4,'lock should change aim immediately');
 check(view()===base,'jump on initial lock');
 const locked=track();
 cycleTarget();
 check(lockedEnemy()===a&&pointerFacing(hero)===0,'wrong new aim');
 check(view()===locked&&track()===base,'jump on switching');
 cycleTarget();
 clock+=.09;
 const partial=view();
 check(partial>locked&&partial<base,'missing partial pan');
 toggle();update(.3);toggle();
 check(view()===partial,'pause advanced pan');
 releaseLock();
 check(view()===partial&&track()===base,'jump on release mid-pan');
 cycleTarget();
 check(track()===locked,'relock did not settle');
 b.hp=0;
 check(view()===locked&&!lockedEnemy()&&track()===base,'jump on target death');
 return {base,locked}
}
(async()=>{
 const browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   for(const who of ['silver','billy']){
     const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:3});
     const errors=[];
     p.on('pageerror',e=>errors.push(e.message));
     await p.goto(new URL(process.argv[2]||'dist/index.html',pathToFileURL('./')).href);
     await p.tap('#phoneSound');
     await p.tap('[data-choice="'+who+'"]');
     await p.waitForFunction(()=>game.width===844*devicePixelRatio&&Duel.active());
     console.log(who,await p.evaluate(testPan));
     assert.deepEqual(errors,[]);
     await p.close()
   }
 }finally{await browser.close()}
})();
