'use strict';
// node work/hd/ether/pressure-test.cjs [dist/index.html]
// Isolate the opening contacts, then give control back to the live AI.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const hit=(d=4)=>Duel.struck(2,false,0,d);
 const rates=[15,30,60,144],random=Math.random;
 Wardrobe.select('manato');
 for(const hz of rates){
   function run(t){
     for(;t>1e-8;t-=1/hz){
       const dt=Math.min(t,1/hz);
       clock+=dt;stepPlayer(dt)
     }
   }
   function press(roll,wall=false){
     Math.random=()=>roll;
     const v=Duel.debug.force('hammer',0,68),r=v.resolve;
     if(wall)Duel.debug.bounds({left:hero.x-350,right:hero.x+15,top:hero.y-200,bottom:hero.y+200});
     hit();run(.52);
     check(!v.spec&&!r.guard&&!r.relief.offer&&r.last.kind==='stun','lost first interrupt');
     hit();check(r.relief.cue&&!r.relief.offer&&r.stun>0,'missing warning or early activation');
     Duel.debug.isolated=false;run(.59);
     return v
   }
   let v=press(.90),r=v.resolve;
   check(v.planted&&v.move==='cleave'&&r.relief.cool>2.4&&r.relief.cool<=3.2,'plant '+[v.move,v.state,v.range,v.wait,v.time,r.relief.offer,hz]);
   const hp=v.hp,p=r.poise;
   hit();
   check(r.last.kind==='local'&&v.hp===hp-4&&r.poise===p-19&&v.spec,'armor prevented loss');
   r.poise=10;hit();
   check(!v.spec&&!v.planted&&r.broken===1.16,'plant prevented break');
   run(1.25);
   check(r.broken>0&&!r.relief.offer&&Duel.result.life===12,'short break or ghost hit');
   run(.18);
   check(!r.broken&&!r.relief.offer&&!v.planted,'retriggered during cooldown');
   v=press(.90);hero.x=v.x+77;
   run(.82-v.time);PlayerGuard.press('KeyK');run(.17);PlayerGuard.release('KeyK');
   check(hero.resolve.last?.clash&&v.resolve.last?.reversal&&!v.spec&&!v.planted&&Duel.result.life===12,'plant bypassed parry '+hz);
   v=press(.35);r=v.resolve;
   check(r.relief.shield&&r.guard>0,'shield '+[hz,v.range,r.guard,r.relief.offer,v.move]);
   const x=hero.x,base=v.x;hit();
   check(r.last.kind==='guard'&&!r.last.damage&&!hero.resolve.stun&&hero.resolve.push?.shove,'missing shove');
   run(.20);
   check(Math.abs(hero.x-x-62)<.01&&Math.abs(v.x-base+12)<.01&&Duel.result.life===12,'travel '+[hz,hero.x-x,base-v.x]);
   hero.x=v.x+90;run(.10);
   check(v.spec&&!v.planted&&!r.relief.follow,'no re-entry');
   v=press(.35);hit();run(.05);dash();run(.02);
   check(!hero.resolve.push&&hero.act==='dash','shove locked dodge');
   v=press(.35);v.resolve.poise=5;hit();
   check(v.resolve.broken&&!v.resolve.relief.shield&&!hero.resolve.push,'shield bypassed break');
   v=press(.35);hit(0);
   check(v.resolve.stun&&!v.resolve.relief.shield&&!hero.resolve.push,'guarded back');
   v=press(.35,true);check(v.planted&&!v.resolve.relief.shield,'corner shove');
   v=press(.35);run(.92);
   check(!v.resolve.relief.shield&&!hero.resolve.push,'whiff shove');
   // The finisher still interrupts through normal armour, but one full
   // uncontested five-contact string must no longer empty a fresh heavy.
   const chain=EtherImpact.cuts[2].flat();
   const full=chain.reduce((sum,p)=>sum+p.loss,0);
   check(EtherImpact.bodies.heavy.max-full===13&&chain[4].impact===86&&chain[4].damage===4,'poise budget');
   v=press(.9);const rest=v.resolve.poise;hit(0);
   check(v.spec&&v.resolve.poise===rest-32,'plant protected its back');
   // Start a real planted sweep, then exercise both outcomes of the link
   // choice. No forced hit, facing change or automatic player defence.
   function sweep(){
     const foe=press(.9);hero.x=foe.x+77;
     Math.random=()=>0;
     run(1.18-foe.time);
     check(foe.move==='backhand'&&foe.locked&&Duel.result.life===9,'return '+[hz,foe.move,foe.time]);
     return foe
   }
   v=sweep();run(.81-v.time);
   check(Duel.result.life===4&&v.state==='recover'&&v.spec.recovery===1.2,'return damage '+hz);
   run(.35);check(Duel.result.life===4&&v.state==='recover','double damage');
   v=sweep();PlayerGuard.press('KeyK');run(.82-v.time);PlayerGuard.release('KeyK');
   check(Duel.result.life===9&&hero.resolve.last.kind==='guard','no defence between hits');
   v=sweep();run(.42-v.time);dash();run(.40);
   check(Duel.result.life===9,'failed to dash through return');
   v=sweep();run(.4-v.time);v.resolve.poise=4;hit();run(1);
   check(Duel.result.life===9&&!Duel.impacts.length&&v.resolve.broken,'phantom return');
   v=press(.9);hero.x=v.x+77;Math.random=()=>.99;run(1.3-v.time);
   check(v.move==='cleave'&&v.state==='recover','rerolled a declined follow-up');
   // The controller subtracts the push from measured velocity.
   v=press(.35);hit();run(.30);
   check(v.move==='stride'&&v.locked,'stationary target '+[hz,v.move,v.range]);
   run(1.22-v.time);check(Duel.result.life===7&&v.state==='recover','stride contact');
   v=press(.35);hit();keys.add('KeyD');run(.28);keys.delete('KeyD');
   check(v.move==='leap'&&v.variant==='wave'&&v.spec.recovery===1.2,'receding target '+[hz,v.move,v.range]);
   v=press(.35);hit();keys.add('KeyA');run(.28);keys.delete('KeyA');
   check(v.move==='cleave'&&v.purpose==='reenter','advancing target '+[hz,v.move,v.range]);
   v=Duel.debug.force('hammer',0,68);hit();run(2.25);hit();run(.56);
   check(!v.resolve.relief.offer,'old stun counted');
   check(!Duel.debug.force('jab',0,66).resolve.relief&&!hero.resolve.relief,'leaked to normal or player')
 }
 Math.random=random;
 return {rates,plant:true,shove:true,returnSmash:true,spacing:true,parry:true,break:true,escape:true,wall:true}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=b&etherDebug=1');
   console.log(await p.evaluate(trials));assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
