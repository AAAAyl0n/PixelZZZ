'use strict';
// Run the isolated leap and live B-mode decisions on separate page loads.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function fixed(){
 await arenaReady;cancelAnimationFrame(loopId);
 const hp=()=>Duel.result.life,force=d=>Duel.debug.force('leap',d,275);
 const {dist,depth}=EtherMoves,check=(ok,msg)=>{if(!ok)throw Error(msg)};
 function step(dt){clock+=dt;stepPlayer(dt)}
 const rates=[20,30,60,144],heroes=['silver','manato','billy'];
 let samples=0,tracked=0,escaped=0;
 for(const id of heroes){
   Wardrobe.select(id);
   for(const hz of rates)for(let d=0;d<8;d++){
     const v=force(d),s=v.spec,name=[id,hz,d].join('/'),origin={x:hero.x,y:hero.y};
     let first,count=0,apex=0,lockedAt,released,remaining;
     for(let f=1;f/hz<=s.start+s.stop+s.stun+.13;f++){
       const last=hp();step(1/hz);
       if(first&&!Duel.stunned)released??=f/hz;
       if(v.locked)lockedAt??=f/hz;
       apex=Math.max(apex,v.lift||0);
       if(f/hz<s.launch)check(!v.lift&&dist(v,v.origin)<.01,'moved before takeoff '+name);
       if(hp()===last)continue;
       first??=f/hz;count++;
       check(Duel.stunned&&v.state==='recover','landing did not stun '+name)
       const hit=Duel.result.playerResolve;
       remaining=hit.stop+hit.stun;
       check(hit.last.damage===4&&hit.last.stop===s.stop&&hit.last.stun===s.stun&&hit.last.knock===s.knock,
         'landing impact profile '+name);
       check(remaining>s.stop+s.stun-1/hz-1e-6&&remaining<=s.stop+s.stun+1e-6,'landing clock '+name)
     }
     check(count===1&&hp()===8&&first>=s.start-1e-6&&first<=s.start+1/hz+1e-6,
       'leap contact '+[name,count,first,hp()]);
     check(apex>s.height*.9&&!v.lift&&lockedAt>=s.lock-1e-6&&lockedAt<=s.lock+1/hz+1e-6,
       'airborne or lock timing '+[name,apex,lockedAt]);
     check(apex>s.height*.98&&v.lift===0&&dist(EtherMoves.landing(v),origin)<.001,'flight '+name);
     check(released-first>=remaining-1e-6&&released-first<=remaining+1/hz+1e-6,'landing recovery '+name);
     check(!Duel.stunned&&Math.abs(dist(origin,hero)-s.knock)<.01,'leap knockback '+[name,dist(origin,hero)]);
     samples++
   }
   // Same walk up to lock. Stop on the tracked spot, or run clear of it.
   for(const keepMoving of [false,true]){
     const v=force(0),s=v.spec;
     step(s.lock-.19);
     const before={...v.target};
     joy=6;step(.17);
     check(!v.locked&&v.target.y<before.y-5,'no tracking before lock '+id);
     step(.021);
     const spot={...v.target};
     check(v.locked&&dist(spot,hero)<s.radius,'invalid lock '+id);
     if(!keepMoving)joy=null;
     step(s.start-v.time-.01);
     check(dist(spot,v.target)<.001&&hp()===12,'retarget or early damage '+id);
     check((dist(spot,hero)>s.radius)===keepMoving,'invalid walking exit '+id);
     step(.04);joy=null;
     check(hp()===(keepMoving?12:8),'tracked landing '+[id,keepMoving]);
     if(keepMoving)escaped++;else tracked++
   }
   let glints=0;logSfx=n=>{if(n==='glint')glints++};
   const v=force(0);step(v.spec.start-.005);joy=2;dash();joy=null;step(.01);
   check(hero.act==='dash'&&hp()===12&&!Duel.stunned&&dist(hero,v.target)<v.spec.radius,'dash at impact '+id);
   step(.28);check(hp()===12&&glints===1&&!Duel.result.playerResolve.stop&&!Duel.stunLeft,'evade feedback '+id);
   force(0);joy=2;dash();joy=null;step(.28);logSfx=null;
   check(glints===1,'false evade feedback '+id)
 }
 // Aim at the grass below the airborne body, then at its actual chest.
 for(const high of [false,true]){
   const a=force(0);step(.54);
   const [l,t,k]=cam=fieldView(hero);
   cursor=[(a.x-l)*k,(a.y-65-(high?a.lift:0)-t)*k];
   tryAttack();step(.155);check(a.lift>110&&a.hp===(high?59:60),'airborne gun aim '+high)
 }
 // Check the moving front against an incoming player, its safe inner
 // area, and the blind sector behind the impact.
 const wave=HammerField.make(0,0,0,true,'wave');
 wave.age=.48;
 check(HammerField.secondary(wave,{x:52,y:0},.2,{x:168,y:0}),'missed crossing');
 check(!HammerField.secondary(wave,{x:24,y:0},.42),'spent front');
 check(!HammerField.secondary(wave,{x:-109,y:0},.25),'wave blind sector');
 const spike=HammerField.make(0,0,0,true,'spike');spike.age=.20;
 check(HammerField.secondary(spike,{x:38,y:50},.12,{x:38,y:-50}),'missed spike crossing');
 // Probe the projected radius on both axes after tracking has stopped.
 for(const d of [0,2,6])for(const offset of [-1,1]){
   const v=force(0),s=v.spec;step(s.start-.01);
   hero.x=v.target.x+vx(d)*(s.radius+offset);
   hero.y=v.target.y+vy(d)*depth*(s.radius+offset);
   step(.03);check(hp()===(offset<0?8:12),'radius '+[d,offset,hp()])
 }
 for(const event of ['pause','reset','kill']){
   const v=force(0);step(v.spec.start-.07);
   if(event==='pause'){
     const t=v.time;toggle();update(.5);toggle();
     check(t===v.time&&hp()===12&&!Duel.impacts.length,'pause leaked');
     step(.12);check(hp()===8,'lost landing after resume')
   }else{
     if(event==='reset')restart(false);
     else{v.hp=1;Duel.struck(0,false,v.slot);check(!v.hp&&v.state==='death','failed kill')}
     step(.36);check(hp()===12&&!Duel.impacts.length&&!Duel.stunned,'orphaned leap '+event)
   }
 }
 return {samples,rates,heroes,tracked,escaped}
}
async function decisions(){
 await arenaReady;cancelAnimationFrame(loopId);Wardrobe.select('silver');
 const {dist,depth}=EtherMoves,ranges=[185,240,300,360,420],seeds=24;
 const counts={},attacks={},misses=[];
 function tick(){clock+=1/60;stepPlayer(1/60)}
 for(const r of ranges){
   const tally=counts[r]={};
   for(const angle of [0,-.29,.29])for(let i=0;i<seeds;i++){
     let seed=Math.imul(i+1,0x9e3779b1);
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
     restart(false);joy=cursor=null;
     if(Duel.result.simulation!=='b'||Duel.debug)throw Error('expected live duel B');
     const [v]=Duel.targets();
     v.x=hero.x+r*Math.cos(angle);v.y=hero.y+r*Math.sin(angle)*depth;
     // Only the starting positions and seed change. Do not change entry
     // timers, facing, cooldowns, or the roll chosen by the real AI.
     for(let f=0;!v.spec&&f<360;f++)tick();
     if(!v.spec)throw Error('idle against stationary player '+[r,angle,i]);
     const name=v.move==='hammer'?'hammer.'+v.variant:v.move;
     const range=dist(v,hero);
     if(range<=123){tally.close=(tally.close||0)+1;continue}
     tally[name]=(tally[name]||0)+1;
     const a=attacks[name]??={total:0,hits:0,secondary:0,min:Infinity,max:0};
     a.total++;a.min=Math.min(a.min,+range.toFixed(1));a.max=Math.max(a.max,+range.toFixed(1));
     for(let f=0;v.spec&&Duel.result.life===12&&f<180;f++)tick();
     if(Duel.result.life<12){
       a.hits++;
       // A five-point hammer impact is not a hit by the travelling front.
       if(name.startsWith('hammer.')&&Duel.result.life===9)a.secondary++
     }else misses.push({r,angle,i,name,range})
   }
 }
 return {counts,attacks,misses}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const page=await browser.newPage({offline:true}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html')));
   await page.goto(url.href+'?duel=b');
   const {counts,attacks,misses}=await page.evaluate(decisions);
   console.log({counts,attacks,misses:misses.length,firstMiss:misses[0]});
   await page.goto(url.href+'?etherDebug=1');
   console.log(await page.evaluate(fixed));assert.deepEqual(errors,[]);
   for(const name of ['leap','hammer.spike','hammer.wave'])assert(attacks[name]?.total,'no ranged '+name);
   for(const name of ['hammer.spike','hammer.wave'])assert(attacks[name].secondary,'no secondary '+name);
   assert(!misses.length,'ranged attacks missed stationary targets')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
