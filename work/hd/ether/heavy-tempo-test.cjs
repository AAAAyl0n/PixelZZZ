// Hold spacing and facing fixed so the same legal options compete at each
// level. The second probe runs a complete attack through the real combat loop.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);
 const original=Math.random,rows=[];
 const step=()=>{clock+=1/60;stepPlayer(1/60)};
 try{
   // Check that real replacements inherit the streak before probing levels
   // that would require thousands of fights to reach in a single run.
   for(let kills=1;kills<=3;kills++){
     const [old]=Duel.targets();
     for(let j=0;j<12&&old.hp;j++)Duel.struck(2,true,old.slot);
     if(old.hp)throw Error('Heavy survived the finishing hits');
     for(let j=0;j<240&&(!Duel.targets().length||Duel.targets()[0].entryTime<0);j++)step();
     const [next]=Duel.targets();
     if(next?.heavyKills!==kills||next.ferocity<=old.ferocity)throw Error('Missing escalation after kill '+kills)
   }
   for(const kills of [0,1,2,5,10,50,10000]){
     restart(false);
     const [v]=Duel.targets();
     const reset=group=>{
       Object.assign(v,{heavyKills:kills,x:hero.x+87,y:hero.y,facing:4,wait:0});
       EtherTactics.init(v,group)
     };
     let attacks=0;
     // Sample the entire decision distribution, free from random variation.
     for(let i=0;i<512;i++){
       Math.random=()=>(i+.5)/512;
       const group=EtherTactics.group(hero);
       reset(group);
       EtherTactics.update(group,[v],hero,1/60,()=>attacks++)
     }
     Math.random=()=>0;
     reset(EtherTactics.group(hero));
     step();
     if(v.move!=='hammer'||v.spec!==EtherMoves.moves.hammer)throw Error('Changed attack timing or choice');
     const cooldown=v.cd.hammer;
     for(let i=0;i<180&&v.spec;i++)step();
     if(v.spec||v.last!=='hammer')throw Error('Attack did not finish');
     rows.push({kills,attacks,cooldown,interval:v.wait})
   }
 }finally{Math.random=original}
 restart(false);
 if(Duel.targets()[0].ferocity!==0)throw Error('Difficulty leaked to a fresh run');
 return rows
}
(async()=>{
 const b=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage();
   await p.goto(pathToFileURL(process.argv[2]||'dist/index.html').href+'?duel=b');
   const rows=await p.evaluate(trials);
   console.table(rows);
   assert.equal(rows[0].interval,.24);
   for(const [i,r] of rows.entries()){
     assert(r.interval>=.096&&r.cooldown>=2.1);
     if(i){
       const prev=rows[i-1];
       assert(r.attacks>prev.attacks&&r.cooldown<prev.cooldown&&r.interval<prev.interval)
     }
   }
 }finally{await b.close()}
})();
