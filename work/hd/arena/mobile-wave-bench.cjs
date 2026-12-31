// Measure CPU time inside update(), including the first burst. Host timings
// are diagnostic, not device FPS. No readbacks or screenshots in the loop.
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function benchmark([move,trials,frames]){
 cancelAnimationFrame(loopId);
 let seed=8743;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const times=[],grass=[],draw=Turf.draw;
 Turf.draw=function(...args){
   const start=performance.now();
   draw.apply(this,args);
   grass.push(performance.now()-start)
 };
 zoom=1;
 for(let i=0;i<12;i++)update(1/60);
 grass.length=0;
 const step=dt=>{clock+=dt;stepPlayer(dt)};
 for(let trial=0;trial<trials;trial++){
   if(move==='jade'){
     Duel.debug.force('jade',4,70);
     for(let i=0;i<4;i++){Duel.struck(0,false,0,0);if(i<3)step(.09)}
     if(!Duel.pulses.length)throw Error('Missing directed pulse')
   }else{
     const enemy=Duel.debug.force(move,0,move==='leap'?275:230,'wave');
     step(enemy.spec.start+.005);
     if(Duel.impacts[0]?.variant!=='wave')throw Error('Missing hammer wave')
   }
   for(let i=0;i<frames;i++){
     await new Promise(requestAnimationFrame);
     const start=performance.now();
     update(1/60);
     times.push(performance.now()-start)
   }
 }
 const p95=a=>a.sort((x,y)=>x-y)[Math.floor(a.length*.95)];
 return {move,frames:times.length,grassP95:p95(grass),updateP95:p95(times),updateMax:Math.max(...times)}
}
(async()=>{
 const safari=process.env.BROWSER==='webkit';
 const b=safari?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const url=new URL(process.argv[2]||'dist/index.html',pathToFileURL('./'));
   url.searchParams.set('etherDebug','1');
   const rows=[];
   for(const trial of [['jade',6,24],['leap',4,66],['hammer',3,66]]){
     const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:3,reducedMotion:'no-preference'});
     const errors=[];
     p.on('pageerror',e=>errors.push(e.message));
     await p.goto(url.href);
     await p.tap('#phoneSound');await p.tap('[data-choice=silver]');
     await p.waitForFunction(()=>game.width===2532&&game.height===1170&&Duel.active());
     rows.push(await p.evaluate(benchmark,trial));
     assert.deepEqual(errors,[]);
     await p.close()
   }
   console.table(rows)
 }finally{await b.close()}
})();
