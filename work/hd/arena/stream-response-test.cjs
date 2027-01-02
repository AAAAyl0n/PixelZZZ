// node work/hd/arena/stream-response-test.cjs [dist/index.html | https://…/]
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

function response(){
 cancelAnimationFrame(loopId);
 if(!Stream.enabled||!Duel.active())throw Error('expected live stream battle');
 // Face the two shallow-water reeds on the south bank. Keep wind, fish
 // and glints at the same time while advancing only the impact clock.
 const x=1040,y=Math.round(StreamFloor.bank(922,1)-47),l=x-210,top=y-160;
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
 c.width=300;c.height=200;g.translate(-l,-top);
 const sample=(...rect)=>new Uint32Array(g.getImageData(...rect).data.buffer);
 function frame(){
   g.clearRect(l,top,c.width,c.height);
   Stream.ground(g,l,top,c.width,c.height,2,hero);
   // Open water above the roots excludes the swaying reflections.
   const water=sample(35,25,130,100);
   g.clearRect(l,top,c.width,c.height);
   const actors=[];
   Stream.actors(actors,g,hero,[],2);
   for(const actor of actors)actor.draw();
   return [water,sample(40,22,130,135)]
 }
 const base=frame();
 function changes(list,effect,age){
   effect.age=age;
   list.push(effect);
   const current=frame();
   list.pop();
   return current.map((pixels,i)=>pixels.reduce((n,c,k)=>n+(c!==base[i][k]),0))
 }
 const slam=HammerField.make(x,y,4,true,'wave',true);
 const pulseAge=EtherPulse.duration*160/EtherPulse.spec.max;
 return {
   early:changes(Duel.impacts,slam,.02),
   landing:changes(Duel.impacts,slam,HammerField.arrival(118)+.042),
   settled:changes(Duel.impacts,slam,slam.life),
   forward:changes(Duel.pulses,{x,y,angle:Math.PI},pulseAge),
   behind:changes(Duel.pulses,{x,y,angle:0},pulseAge)
 }
}

// Compare identical water and ring phases with different foot histories.
// Each combatant should have its own wake, even when drawn at the same spot.
function footsteps(){
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
 c.width=c.height=160;
 g.translate(80-605,80-341);
 function ink(actor,x,t){
   g.clearRect(525,261,160,160);
   Stream.wake(g,x,341,t,false,actor);
   const pixels=g.getImageData(0,0,160,160).data;
   let total=0;
   for(let i=3;i<pixels.length;i+=4)total+=pixels[i];
   return total
 }
 const runner={},standing={};
 ink(runner,599,1.98);
 const moving=ink(runner,605,2),idle=ink(standing,605,2);
 for(let i=1;i<30;i++)ink(runner,605,2+i/60);
 return {idle,moving,stopped:ink(runner,605,2.5),still:ink(standing,605,2.5)}
}

(async()=>{
 const url=new URL(process.argv[2]||'dist/index.html',pathToFileURL('./'));
 url.searchParams.set('scene','stream');url.searchParams.set('duel','b');
 const b=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({reducedMotion:'no-preference'}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url.href);
   await p.evaluate(()=>arenaReady);
   const result=await p.evaluate(response);
   const wake=await p.evaluate(footsteps);
   assert.deepEqual(errors,[]);
   console.log('changed pixels [water, reeds]',result);
   for(const name of ['landing','forward']){
     assert(result[name][0]>0,name+' did not disturb water');
     assert(result[name][1]>0,name+' did not bend reeds')
   }
   assert.deepEqual(result.early,[0,0],'pressure reached a distant patch too soon');
   assert.deepEqual(result.settled,[0,0],'pressure persisted after recovery');
   assert.deepEqual(result.behind,[0,0],'directed pulse bent scenery behind it');
   console.log('wake opacity',wake);
   assert(wake.idle>0&&wake.idle<wake.moving*.4,'idle wake should be faint');
   assert(wake.stopped<=1.2*wake.still,'wake did not settle after stopping')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
