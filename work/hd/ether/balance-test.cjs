'use strict';
// node work/hd/ether/balance-test.cjs [dist/index.html] --strategy both --runs 100 --seed 41 --out results.json
// Real simulation B in an isolated browser. A trial ends before its first
// respawn. This is a balance measurement, not a required win-rate assertion.
const {chromium}=require('playwright');
const {parseArgs}=require('node:util');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {writeFileSync}=require('node:fs');
const assert=require('node:assert/strict');

async function trials({strategy,runs,hz,seed,limit}){
 await arenaReady;
 cancelAnimationFrame(loopId);
 Wardrobe.select('manato');
 const dt=1/hz,delay=Math.ceil(.18*hz),rows=[];
 const round=n=>Math.round(n*1000)/1000;
 const key=(code,on)=>{
   if(keys.has(code)!==on)document.body.dispatchEvent(new KeyboardEvent(
     on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
 };
 // Optional per-trial Mulberry32 streams. Different fight lengths do not
 // change the starting stream of the next pair. No change in unseeded runs.
 const original=Math.random;
 function random(x){
   return ()=>{
     let y=x=(x+0x6d2b79f5)>>>0;
     y=Math.imul(y^y>>>15,y|1);
     y^=y+Math.imul(y^y>>>7,y|61);
     return ((y^y>>>14)>>>0)/4294967296
   }
 }
 for(let i=0;i<runs;i++){
   const trialSeed=seed===null?null:(seed+i)>>>0;
   if(trialSeed!==null)Math.random=random(trialSeed);
   restart(false);
   const initial=Duel.result,v=initial.units[0];
   if(!Duel.active()||initial.simulation!=='b'||weapon!==2||v.form!=='heavy'||
     initial.life!==initial.maxLife||v.hp!==v.maxHp)throw Error('Unexpected trial setup');
   const log=[],stats={breaks:0,enemyBlocks:0,received:0,blocks:0,perfect:0,plants:0,shields:0,shoves:0};
   let t=0,hp=initial.life,started=false,bracing=false,shield=false,shove=false;
   let last=null,incoming=null,previous=null,quiet=0;
   const event=(...args)=>log.push([round(t),...args]);
   // Only the delayed, visible cue drives defensive input. No move rolls,
   // pending chains, contact times or damage predictions enter this policy.
   const cues=Array(delay).fill(false);
   for(let frame=0;v.hp&&hp&&frame<limit*hz;frame++){
     // Same approach, aim and first press in both strategies. The hold
     // strategy never releases J, including during hit stop and stagger.
     const dx=v.x-hero.x,dy=(v.y-hero.y)/.78,d=Math.hypot(dx,dy),walk=d>68;
     key('KeyD',walk&&dx>Math.abs(dy)*.417);
     key('KeyA',walk&&-dx>Math.abs(dy)*.417);
     key('KeyS',walk&&dy>Math.abs(dx)*.417);
     key('KeyW',walk&&-dy>Math.abs(dx)*.417);
     const box=game.getBoundingClientRect(),x=(v.x-cam[0])*cam[2],y=(v.y-46-cam[1])*cam[2];
     game.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',
       clientX:box.left+x*box.width/game.width,clientY:box.top+y*box.height/game.height}));
     if(!started&&d<=78){started=true;key('KeyJ',true);event('J',round(d))}
     if(strategy==='guard'&&started){
       const r=v.resolve;
       // Same shoulder lights as Duel.reaction. Keep watching through the
       // raised forearms, windup and any follow-up. Release on recovery.
       const lights=r.relief.cue&&r.stun<=.42&&d<=EtherMoves.profiles.heavy.engage;
       const danger=lights||v.state==='attack'||r.guard>0;
       const slot=frame%delay;
       // Ignore a single neutral frame between the shoulder signal and
       // the windup. Do not tap J and immediately press K on the next tick.
       quiet=cues[slot]?0:quiet+1;
       const defend=cues[slot]||(bracing&&quiet<Math.ceil(.05*hz));
       cues[slot]=danger;
       if(defend!==bracing){
         bracing=defend;
         if(bracing){key('KeyJ',false);key('KeyK',true);event('K')}
         else {key('KeyK',false);key('KeyJ',true);event('J')}
       }
     }
     t+=dt;clock+=dt;stepPlayer(dt);
     const r=v.resolve,life=Duel.result.life;
     if(v.spec&&v.spec!==previous){
       if(v.planted)stats.plants++;
       event('move',v.move,v.purpose)
     }
     previous=v.spec;
     const pushing=!!hero.resolve.push?.shove;
     if(pushing&&!shove){stats.shoves++;event('shove')}
     shove=pushing;
     if(r.relief.shield&&!shield){stats.shields++;event('shield')}
     shield=r.relief.shield;
     if(r.last&&r.last!==last){
       const h=last=r.last;
       if(h.kind==='break')stats.breaks++;
       if(h.kind==='guard')stats.enemyBlocks++;
       event('enemy',h.move,h.kind,h.phase,v.hp,round(r.poise))
     }
     const hit=hero.resolve.last;
     if(hit&&hit!==incoming&&hit.kind==='guard'){
       stats.blocks++;
       if(hit.clash)stats.perfect++;
       event(hit.clash?'perfect':'block',hit.move)
     }
     incoming=hit;
     if(life<hp){stats.received++;event('hurt',hit?.move,hp-life,life);hp=life}
   }
   const outcome=!hp?(!v.hp?'mutual':'loss'):!v.hp?'win':'timeout';
   rows.push({trial:i+1,seed:trialSeed,outcome,time:round(t),hp,enemyHp:v.hp,
     damage:initial.life-hp,...stats,log})
 }
 Math.random=original;
 return rows
}

function summarize(rows){
 const count=outcome=>rows.filter(r=>r.outcome===outcome).length;
 const average=(field,data=rows)=>data.length?+(data.reduce((n,r)=>n+r[field],0)/data.length).toFixed(3):null;
 return {wins:count('win'),losses:count('loss'),mutual:count('mutual'),timeouts:count('timeout'),
   winPct:+(100*count('win')/rows.length).toFixed(2),
   unhurtWins:rows.filter(r=>r.outcome==='win'&&!r.damage).length,
   avgHp:average('hp'),avgEnemyHp:average('enemyHp'),avgDamage:average('damage'),avgHitsTaken:average('received'),
   avgBreaks:average('breaks'),avgBlocks:average('blocks'),avgPerfect:average('perfect'),
   avgSeconds:average('time'),avgWinSeconds:average('time',rows.filter(r=>r.outcome==='win')),
   avgPlants:average('plants'),avgShields:average('shields'),avgShoves:average('shoves')}
}
(async()=>{
 const {values:v,positionals}=parseArgs({allowPositionals:true,options:{
   runs:{type:'string',default:'100'},hz:{type:'string',default:'60'},seed:{type:'string'},
   limit:{type:'string',default:'45'},out:{type:'string'},strategy:{type:'string',default:'hold'}}});
 const runs=+v.runs,hz=+v.hz,limit=+v.limit,seed=v.seed===undefined?null:+v.seed;
 assert(positionals.length<=1&&['hold','guard','both'].includes(v.strategy),'Expected one HTML path and hold, guard or both');
 assert(Number.isSafeInteger(runs)&&runs>0&&Number.isInteger(hz)&&hz>=10&&hz<=360,'Invalid runs or Hz');
 assert(Number.isSafeInteger(limit)&&limit>0,'Expected positive timeout in seconds');
 assert(seed===null||(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff),'Expected uint32 seed');
 const path=resolve(positionals[0]||'dist/index.html');
 const report={runs,hz,seed,limit,results:{}};
 const browser=await chromium.launch({channel:'chrome'});
 try{
   for(const strategy of v.strategy==='both'?['hold','guard']:[v.strategy]){
     const page=await browser.newPage({offline:true}),errors=[];
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto(pathToFileURL(path).href+'?duel=b&hero=manato');
     const rows=await page.evaluate(trials,{strategy,runs,hz,seed,limit});
     await page.close();
     assert.deepEqual(errors,[]);
     assert.equal(rows.length,runs);
     assert(rows.every(r=>r.log.some(e=>e[1]==='J')),'Missing attack input');
     const summary=summarize(rows);
     console.log(strategy,summary);
     report.results[strategy]={summary,rows}
   }
 }finally{await browser.close()}
 if(v.out){
   assert(resolve(v.out)!==path&&/\.json$/i.test(v.out),'Expected JSON output path');
   writeFileSync(v.out,JSON.stringify(report)+'\n')
 }
})().catch(e=>{console.error(e);process.exitCode=1})
