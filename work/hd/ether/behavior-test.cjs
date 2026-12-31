'use strict';
// Additional behavioural probes in live combat, with no forced moves.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);Wardrobe.select('silver');
 const {dist,depth}=EtherMoves,frames=60,trials=32;
 function tick(){clock+=1/frames;stepPlayer(1/frames)}
 function begin(i,...radii){
   let seed=Math.imul(i+1,0x9e3779b1);
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   restart(false);joy=cursor=null;
   const team=Duel.targets();
   // For solo tests remove the partner via the ordinary damage entry point.
   if(radii.length===1&&team.length===2){
     for(let n=0;n<4;n++)Duel.struck(2,true,1);
     if(team[1].hp)throw Error('Could not isolate opponent')
   }
   radii.forEach((r,j)=>{team[j].x=hero.x+r;team[j].y=hero.y});
   return team
 }
 // Swing away from the enemy. The punish signal must follow the actual
 // missed contact and take at least the configured reaction time (±1 tick).
 const [opponent]=begin(17,70),[l,t,k]=fieldView(hero);
 cursor=[(hero.x-l-150)*k,(hero.y-t-46)*k];tryAttack();
 let miss=null,reaction=null;
 for(let f=0;f<frames;f++){
   tick();
   if(hero.act==='attack'&&!hero.mask&&hero.frame>=hero.attack.contacts.at(-1)[0])miss??=f;
   if(opponent.opening>0){reaction=f;break}
 }
 const missLag=miss===null||reaction===null?null:(reaction-miss)/frames;
 const opening={ready:0,watch:0,side:0,differentTimes:0,first:Infinity,last:0};
 const times=new Set(),styles={},follow={hit:0,miss:0,backAfterHit:0,backAfterMiss:0,reengaged:0};
 // Matched starts. For the miss, walk out, then return during recovery.
 for(let i=0;i<trials;i++)for(const evade of [false,true]){
   const [v]=begin(i,70);
   let frame=0,watch=false,side=false;
   while(!v.spec&&frame<180){
     tick();frame++;
     if(!v.spec&&!v.wait){
       watch||=v.state==='observe';
       side||=v.state==='flank'
     }
   }
   if(!v.spec)throw Error('No attack at ideal range '+i);
   if(!evade){
     if(!watch&&!side&&frame<=Math.ceil(EtherMoves.profiles.normal.entry*frames)+1)opening.ready++;
     if(watch)opening.watch++;
     if(side)opening.side++;
     opening.first=Math.min(opening.first,frame);opening.last=Math.max(opening.last,frame);times.add(frame)
   }
   const exit=dir(hero.x-v.x,(hero.y-v.y)/depth);
   for(let n=0;v.spec&&n<180;n++){
     joy=!evade?null:v.state!=='recover'?(n<15?exit:null):
       dist(hero,v)>72?dir(v.x-hero.x,(v.y-hero.y)/depth):null;
     tick()
   }
   joy=null;
   const hit=Duel.result.life<12;follow[hit?'hit':'miss']++;
   let back=false;
   for(let n=0;!v.spec&&n<180;n++){
     tick();back||=v.state==='retreat';
     // Take the bait on foot, stopping in close range.
     joy=back&&dist(hero,v)>65?dir(v.x-hero.x,(v.y-hero.y)/depth):null
   }
   if(back)follow[hit?'backAfterHit':'backAfterMiss']++;
   if(!hit){
     const style=styles[v.style||'regular']??={misses:0,withdrawals:0};
     style.misses++;if(back)style.withdrawals++
   }
   if(v.spec)follow.reengaged++
 }
 opening.differentTimes=times.size;
 // An initially blocked rear opponent must find a lane. Track lateral travel
 // before its first move and rapid direction reversals on a stationary target.
 const pair={bypass:0,bothAttacked:0,overlap:0,repeat:0,handoff:0,flicker:0,simultaneous:0};
 const mobile={repeat:0,handoff:0};
 for(const move of [false,true])for(let i=0;i<trials;i++){
   const team=begin(i,108,205),seen=new Set(),origin=hero.y;
   const prev=team.map(v=>({y:v.y,sign:0,flip:-60}));
   let last=-1,lateral=0;
   for(let f=0;f<480&&!Duel.ended;f++){
     // A moving target should break any apparent strict alternation.
     if(move&&f%18===0)joy=(i+f/18)%8;
     const old=team.map(v=>v.spec);
     tick();
     if(!move&&!seen.has(1))lateral=Math.max(lateral,Math.abs(team[1].y-origin)/depth);
     if(!old.some(Boolean)&&team.every(v=>v.spec))pair.simultaneous++;
     for(const v of team){
       const j=v.slot,p=prev[j],dy=(v.y-p.y)/depth;p.y=v.y;
       if(v.spec){p.sign=0;p.flip=-60}
       else if(!move&&Math.abs(dy)>.3){
         const sign=Math.sign(dy);
         if(p.sign&&p.sign!==sign){if(f-p.flip<=4)pair.flicker++;p.flip=f}
         p.sign=sign
       }
       if(!v.spec||old[j])continue;
       const mate=team[1-j];
       if(!move&&mate.spec&&mate.spec.total-mate.time>=.1)pair.overlap++;
       if(last!==-1)(move?mobile:pair)[last===j?'repeat':'handoff']++;
       seen.add(j);last=j
     }
   }
   if(lateral>55)pair.bypass++;
   if(!move&&seen.size===2)pair.bothAttacked++
 }
 // Isolate footwork while both ranged attacks cool down. Live,
 // unrestricted approaches and actual casts are covered in range-test.
 $('etherealDuelB').click();
 const [heavy]=begin(1,460),speeds=[[],[],[]];
 heavy.cd.leap=EtherMoves.moves.leap.cd;heavy.cd.hammer=EtherMoves.moves.hammer.cd;
 for(let n=0;!heavy.spec&&n<300;n++){
   const r=dist(heavy,hero),old={x:heavy.x,y:heavy.y};tick();
   if(!heavy.spec&&heavy.act==='run')speeds[r>290?0:r>194?1:2].push(dist(old,heavy)*frames)
 }
 const approach=speeds.map(a=>Math.round(a.reduce((s,v)=>s+v,0)/a.length));
 const cruiseSpeeds=new Set(speeds.flat().map(Math.round)).size;
 return {trials,opening,follow,styles,pair,mobile,approach,cruiseSpeeds,missLag,reaction:EtherMoves.profiles.normal.reaction}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const page=await browser.newPage({offline:true}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html')));
   await page.goto(url.href+'?duel=a');
   const data=await page.evaluate(trials),{trials:n,opening:o,follow:f,pair:p,approach:s}=data;
   console.log(data);assert.deepEqual(errors,[]);
   assert(data.missLag!==null&&Math.abs(data.missLag-data.reaction)<=1/60,'whiff reaction');
   assert(o.differentTimes>1&&o.watch>0,'always commits on entering range');
   assert(f.hit&&f.miss&&f.backAfterMiss>0&&f.backAfterHit<f.hit&&f.reengaged===2*n,'withdrawal or re-entry');
   assert(p.bypass&&p.bothAttacked===n&&!p.flicker,'blocked or unstable single-file approach');
   assert(p.overlap&&p.handoff&&!p.simultaneous&&data.mobile.repeat&&data.mobile.handoff,'attack coordination');
   assert(s[0]>s[2]&&s[2]>0&&data.cruiseSpeeds>2,'failed to ease into engagement');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
