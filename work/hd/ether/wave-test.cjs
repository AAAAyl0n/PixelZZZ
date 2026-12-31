'use strict';
// Exercise live hit resolution. Only move the player to a probe after the
// landing position has locked. The B-mode roll test runs without debug hooks.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function fixed(){
 await arenaReady;cancelAnimationFrame(loopId);Wardrobe.select('silver');
 const {ring,arrival}=HammerField,stop=ring.delay+ring.duration;
 const hp=()=>Duel.result.life,check=(ok,why)=>{if(!ok)throw Error(why)};
 function step(dt){clock+=dt;stepPlayer(dt)}
 function place(p,d,r){hero.x=p.x+vx(d)*r;hero.y=p.y+.78*vy(d)*r}
 function land(facing,d,r,variant='wave'){
   const v=Duel.debug.force('leap',facing,275,variant);
   step(v.spec.start-.005);
   const target={...v.target};
   place(target,d,r);step(.01);
   const [s]=Duel.impacts;
   check(s?.variant===variant&&EtherMoves.dist(s,target)<.01,'incorrect leap impact');
   if(variant==='wave')check(s.radial,'missing radial flag');
   check(hp()===(r?12:8),'unexpected landing damage '+[facing,d,r,hp()]);
   return s
 }
 // The rear sample must be beyond both the caster's feet and its collision
 // radius. At r=162 there are 83 units between it and the heavy (limit 66).
 const r=162,expected=arrival(r-ring.width),rates=[20,30,60,144],contact={};
 let samples=0;
 for(const hz of rates){
   const frames=[];
   for(let facing=0;facing<8;facing++)for(let d=0;d<8;d++){
     // All probe angles from facing 0. Check the blind side again under
     // each other rotation to catch a hidden facing-dependent mask.
     if(facing&&d!==(facing+4)%8)continue;
     const label=[hz,facing,d].join('/'),s=land(facing,d,r);
     check(Math.abs(EtherMoves.dist(s,hero)-r)<.01,'probe displaced '+label);
     let first,released,remaining;
     for(let f=1;f/hz<=stop+.38;f++){
       step(1/hz);
       if(!first&&hp()<12){
         first=f;
         const hit=Duel.result.playerResolve,spec=EtherImpact.hazards.wave;
         remaining=hit.stop+hit.stun;
         check(Duel.stunned&&hit.last.damage===3&&hit.last.stop===spec.stop&&
           hit.last.stun===.22&&hit.last.knock===66,'radial hit profile '+label);
         check(remaining<=spec.stop+.22+1e-6&&remaining>spec.stop+.22-1/hz-1e-6,'radial stop '+label)
       }
       if(first&&!Duel.stunned)released??=f
     }
     check(hp()===9&&first/hz>=expected-1e-6&&first/hz<=expected+1/hz+1e-6,
       'radial contact '+[label,first,hp()]);
     const lock=(released-first)/hz;
     check(lock>=remaining-1e-6&&lock<=remaining+1/hz+1e-6,'radial recovery '+label);
     const delta=EtherMoves.delta(s,hero);
     check(Math.abs(delta.x*vx(d)+delta.y*vy(d)-r-66)<.01&&Math.abs(delta.x*vy(d)-delta.y*vx(d))<.01,
       'non-radial impulse '+label);
     frames.push(first);samples++
   }
   check(new Set(frames).size===1,'unequal travel times at '+hz);
   contact[hz]=+(frames[0]/hz).toFixed(4)
 }
 // No second hit when the landing launches the player through the wave.
 land(0,0,0);step(stop+.2);check(hp()===8,'double damage on direct hit');
 land(0,0,r,'plain');step(stop+.2);check(hp()===12,'wave on ordinary leap');
 for(const d of [0,2,5]){
   land(0,d,ring.end+ring.width+2);
   step(stop+.08);check(hp()===12,'outside wave '+d);
   // Move to spent ground while the front is still travelling.
   const active=land(0,d,r);
   step(arrival(90));place(active,0,35);step(stop);
   check(hp()===12,'spent inner circle '+d)
 }
 // A dash into the front must actually cross it, giving one evade cue.
 const wave=land(0,0,r);step(expected-.045);
 let glints=0;logSfx=n=>{if(n==='glint')glints++};
 joy=4;dash();joy=null;step(.12);
 check(hero.act==='dash'&&hp()===12&&EtherMoves.dist(wave,hero)<HammerField.radius(wave.age)-ring.width,
   'failed to dash through wave');
 step(.45);logSfx=null;
 check(hp()===12&&!Duel.stunned&&!Duel.result.playerResolve.stop&&glints===1,'evade or late damage');
 // The ordinary wave and landing share the same projected circle.
 // Front and side probes at equal ground distances meet the rim on
 // the same frame. The opening behind the caster stays safe.
 let hammerSamples=0;
 for(let facing=0;facing<8;facing++)for(let d=0;d<8;d++){
   const v=Duel.debug.force('hammer',facing,254,'wave');step(v.spec.start+.02);
   const [s]=Duel.impacts;check(!s.radial&&s.variant==='wave','hammer became radial');
   const label=[facing,d],open=Math.cos((d-facing)*Math.PI/4)>=-1e-8;
   check(s.waveDepth===EtherMoves.depth,'wrong projection '+label);
   place(s,d,r);
   check(HammerField.options(s,facing,hero).wave===open,'range decision '+label);
   step(expected-s.age-.002);
   check(hp()===12,'arrived early '+label);
   step(.004);
   check(hp()===(open?9:12),'hammer arrival '+label);
   step(.2);
   check(hp()===(open?9:12),'hammer repeat or rear hit '+label);
   hammerSamples++
 }
 const hammer=HammerField.make(0,0,1,true,'wave');
 hammer.age=stop;
 for(const side of [-1,1])for(const offset of [-.001,.001]){
   const angle=Math.PI/4+side*(HammerField.openAngle+offset);
   const p=EtherMoves.point(hammer,angle,r);
   check(!!HammerField.secondary(hammer,p,0)===(offset<0),'hammer arc endpoint');
   check(HammerField.options(hammer,1,p).wave===(offset<0),'hammer arc option')
 }
 return {samples,hammerSamples,contact}
}
async function rolls(){
 await arenaReady;cancelAnimationFrame(loopId);Wardrobe.select('silver');
 if(Duel.debug||Duel.result.simulation!=='b')throw Error('expected live duel B');
 const variants={plain:0,wave:0};
 function tick(){clock+=1/60;stepPlayer(1/60)}
 for(let i=0;i<64;i++){
   let seed=Math.imul(i+1,0x9e3779b1);
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   restart(false);joy=cursor=null;
   const [v]=Duel.targets(),angle=i%2?.29:-.29;
   v.x=hero.x+420*Math.cos(angle);v.y=hero.y+.78*420*Math.sin(angle);
   for(let f=0;!v.spec&&f<360;f++)tick();
   if(!v.spec)throw Error('no opening move '+i);
   if(v.move!=='leap')continue;
   const variant=v.variant;
   for(let f=0;!Duel.impacts.length&&f<120;f++)tick();
   const [s]=Duel.impacts;
   if(!(variant in variants)||s?.variant!==variant||variant==='wave'&&!s.radial)
     throw Error('inconsistent leap variant '+[i,variant,s?.variant]);
   variants[variant]++
 }
 return variants
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const page=await browser.newPage({offline:true}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html')));
   await page.goto(url.href+'?etherDebug=1');console.log(await page.evaluate(fixed));
   await page.goto(url.href+'?duel=b');const variants=await page.evaluate(rolls);
   console.log({variants});assert(variants.plain&&variants.wave,'expected both leap outcomes');
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
