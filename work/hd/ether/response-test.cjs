'use strict';
// node work/hd/ether/response-test.cjs [dist/index.html]
const {chromium}=require('playwright');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);
 const hz=60,dt=1/hz,rounds=100,report=[];
 function step(){clock+=dt;stepPlayer(dt)}
 function check(ok,label){if(!ok)throw Error(label)}
 // Count the first guard once per fight but inspect every follow-up
 // contact. A later block must never turn the player's blade either.
 function fight(row,seed){
   const label=[row.id,row.opener,seed].join('/');
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const v=Duel.debug.force(row.opener,0,80);
   Duel.debug.isolated=false;
   hero.held=true;
   let last=null,hit=0,injury=null,first=0;
   function checkResponse(){
     const r=hero.resolve;
     check(!v.counter,label+' enemy launched a parry counter');
     check(!v.resolve.last?.clash,label+' enemy perfect guard');
     check(r.reaction?.kind!=='deflect'&&r.last?.kind!=='deflect',label+' player blade recoiled')
   }
   for(let frame=1;frame<=4*hz&&v.hp&&!Duel.ended;frame++){
     step();checkResponse();
     const r=hero.resolve,h=v.resolve.last;
     if(r.last!==injury){
       injury=r.last;
       if(injury?.damage&&injury.stun)hit=0
     }
     if(!h||h===last)continue;
     last=h;hit++;
     if(h.kind!=='guard')continue;
     check(!h.damage&&hero.act==='attack'&&!Duel.stunned,label+' guard damaged or interrupted player');
     row.guardedContacts++;
     if(!first)first=hit
   }
   hero.held=false;
   // Cover a delayed response to a guard at the end of the sample.
   for(let i=0;i<hz/2&&v.hp&&!Duel.ended;i++){step();checkResponse()}
   if(!first){row.none++;return}
   row.ordinary++;
   row.firstByHit[first]=(row.firstByHit[first]||0)+1
 }
 for(const id of ['silver','manato']){
   Wardrobe.select(id);
   for(const opener of ['slam','hammer']){
     const row={id,opener,rounds,none:0,ordinary:0,firstByHit:{},guardedContacts:0};
     report.push(row);
     for(let i=1;i<=rounds;i++)fight(row,Math.imul(i,0x9e3779b1)>>>0)
   }
 }
 return {hz,report}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=a&etherDebug=1');
   const result=await p.evaluate(trials);
   console.log(JSON.stringify(result,null,2));assert.deepEqual(errors,[]);
   for(const row of result.report){
     assert.equal(row.ordinary+row.none,row.rounds);
     assert.ok(row.ordinary>0,row.id+'/'+row.opener+' no enemy guards observed')
   }
   const light=result.report.find(row=>row.opener==='slam'&&row.id==='silver');
   assert.ok(Object.keys(light.firstByHit).length>=2,'fixed guard timing against a light combo');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
