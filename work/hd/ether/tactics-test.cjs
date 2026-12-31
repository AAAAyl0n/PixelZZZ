'use strict';
// Run on the built game. No forced attack, player stat changes or AI overrides.
const {chromium}=require('playwright'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');

async function scenarios(){
 await arenaReady;cancelAnimationFrame(loopId);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const range=(a,b=hero)=>Math.hypot(a.x-b.x,(a.y-b.y)/.78);
 const tick=(n=1)=>{for(let i=0;i<n;i++){clock+=1/60;stepPlayer(1/60)}};
 const until=(test,n)=>{for(let i=0;i<n&&!test();i++)tick();return test()};
 const select=id=>$('members').querySelector('[data-hero="'+id+'"]').click();
 const kill=v=>{for(let n=0;v.hp&&n<10;n++)Duel.struck(2,true,v.slot);check(!v.hp,'undefeated target')};
 function start(i,mode='a'){
   let seed=Math.imul(i+1,0x9e3779b1);
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   if(Duel.result.simulation!==mode)$(mode==='a'?'etherealDuel':'etherealDuelB').click();
   else restart(false);
   cursor=joy=null;
   check(Duel.result.life===12&&Duel.targets().length===(mode==='a'?2:1),'bad reset');
   return Duel.targets()
 }
 select('silver');
 // This opening originally led both fighters to use the same slam,
 // despite the second fighter having another legal option. Exercise the
 // same decisions with a phone-sized 50 ms frame and with a 60 Hz clock.
 for(const hz of [20,60])for(const [n,pair] of [['normal','jade'],['gravity','normal'],['ram','normal']].entries()){
   let seed=21920;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   Duel.startChallenge();
   for(let i=0;i<n;i++){Duel.targets().forEach(kill);tick(64)}
   const [a,b]=Duel.targets(),first=[];
   check(a!==b&&a.cd!==b.cd&&a.resolve!==b.resolve,'shared combat state');
   for(let f=0;f<2*hz;f++){
     clock+=1/hz;stepPlayer(1/hz);
     for(const {v,reaction,motion} of Duel.sprites(hero)){
       const type=reaction?.species||(reaction?.jade?'jade':v.form);
       check(type===pair[v.slot],'lost variant '+[hz,n,v.slot,type]);
       if(v.move){
         check(motion.id===v.move&&motion.t===v.time,'wrong motion clock');
         first[v.slot]??=v.move
       }
     }
   }
   if(!n)check(first[0]&&first[1]&&first[0]!==first[1],'repeated opener '+[hz,...first]);
   else check(first[0]===pair[0],'missing signature '+[hz,n,...first])
 }
 // First decisions against a lone opponent. Only initial spacing and the
 // player's joystick/attack change. Count no-attack trials, too.
 const choices={},pursuit={nearest:Infinity,farthest:0,hits:0};
 for(const name of ['still','pressure','back','orbit','heavyStill','heavyOrbit']){
   const big=name.startsWith('heavy'),orbit=name.endsWith('Orbit')||name==='orbit';
   const count=choices[name]=big?{hammer:0,cleave:0,leap:0,none:0}:{slam:0,jab:0,chase:0,sweep:0,none:0};
   for(let i=0;i<48;i++){
     const [v,other]=start(i,big?'b':'a');if(other)kill(other);
     v.x=hero.x+(name==='back'?60:big?96:88);v.y=hero.y;
     if(name==='pressure'){joy=0;tryAttack()}
     for(let f=0;f<180&&v.state!=='attack';f++){
       if(name==='back'&&f>=6)joy=4;
       if(orbit){
         const x=hero.x-v.x,y=(hero.y-v.y)/.78,side=i%2?1:-1;
         const home=((big?81:67)-range(v))/34;
         joy=dir(home*x-side*y,home*y+side*x)
       }
       tick()
     }
     const id=v.state==='attack'?v.move:'none';
     check(Object.hasOwn(count,id),name+' unexpected '+id);count[id]++;
     if(name==='back'&&id==='chase'){
       pursuit.nearest=Math.min(pursuit.nearest,range(v));
       pursuit.farthest=Math.max(pursuit.farthest,range(v));
       tick(49);if(Duel.result.life<12)pursuit.hits++
     }
   }
 }
 // Unmodified two-enemy spawn. A head start takes the player beyond reach;
 // waiting 11 frames allows one pursuer to catch up. Change course only
 // after its direction has locked, keeping the first half identical.
 const distant=start(5);joy=4;
 check(!until(()=>distant.some(v=>v.state==='attack'),90),'attack beyond pursuit range');
 for(const evade of [false,true]){
   const team=start(5);tick(11);joy=4;
   check(until(()=>team.some(v=>v.move==='chase'),30),'no pursuit from live spawn');
   const v=team.find(v=>v.move==='chase');
   pursuit.groupRange=range(v);
   tick(20);check(v.locked,'unlocked pursuit');
   const locked=v.angle;
   if(evade)joy=2;
   for(let f=0;f<29;f++){
     tick();check(v.angle===locked&&team[1-v.slot].move!=='chase','turned or simultaneous chase')
   }
   check(Duel.result.life===(evade?12:10),'group pursuit '+evade)
 }
 // Standing group fights, including temporary wall fixtures. Compare
 // prospective windows, not a generic percentage of animation progress.
 const pair={minRange:Infinity,minWindowGap:Infinity,minHitGap:Infinity,maxWait:0,gap:EtherMoves.gap,
   openFlank:0,swaps:0,first:[0,0],wallAttacks:0,walkExits:8,exitsByMove:{}};
 for(let i=0;i<32;i++){
   const [a,b]=start(i),team=[a,b],wall=i>=24;
   // Swap spawn positions to distinguish a lane preference from a slot ID.
   if(i>=12&&i<24){
     const [x,y]=[a.x,a.y];a.x=b.x;a.y=b.y;b.x=x;b.y=y
   }
   const box={left:hero.x-196,right:hero.x+210,top:hero.y-(i%2?28:150),bottom:hero.y+(i%2?155:56)};
   if(wall)Duel.debug.bounds(box);
   const windows=[];
   let lastLife=12,lastHit=-Infinity,lastAttack=0,lastSlot,spread=0;
   for(let f=1;f<=480&&!Duel.ended;f++){
     const before=team.map(v=>v.state);
     tick();
     const t=f/60,life=Duel.result.life;
     if(life!==lastLife){pair.minHitGap=Math.min(pair.minHitGap,t-lastHit);lastHit=t;lastLife=life}
     const distance=range(a,b);
     pair.minRange=Math.min(pair.minRange,distance);
     if(range(a)<148&&range(b)<148){
       const cosine=((a.x-hero.x)*(b.x-hero.x)+(a.y-hero.y)*(b.y-hero.y)/.78**2)/(range(a)*range(b));
       spread=Math.max(spread,Math.acos(cap(cosine,-1,1)))
     }
     pair.maxWait=Math.max(pair.maxWait,t-lastAttack);
     for(const v of team){
       if(wall)check(v.x>=box.left-.01&&v.x<=box.right+.01&&v.y>=box.top-.01&&v.y<=box.bottom+.01,
         'crossed wall '+JSON.stringify({i,f,x:v.x,y:v.y,box}));
       if(v.state!=='attack'||before[v.slot]==='attack')continue;
       if(wall)pair.wallAttacks++;
       if(!windows.length)pair.first[v.slot]++;
       else if(v.slot!==lastSlot)pair.swaps++;
       lastSlot=v.slot;lastAttack=t;
       const from=t-v.time+v.spec.start,to=t-v.time+v.spec.end;
       for(const w of windows)if(w.slot!==v.slot)
         pair.minWindowGap=Math.min(pair.minWindowGap,Math.max(from-w.to,w.from-to));
       windows.push({slot:v.slot,from,to})
     }
   }
   if(spread>Math.PI/3)pair.openFlank++
 }
 // Wait 200 ms after the tell, then try eight walking exits without dash.
 // Alternate a stationary opening with stepping into the first attacker.
 for(let i=0;i<24;i++){
   let exits=0,move;
   for(let d=0;d<8;d++){
     const team=start(i);
     if(i%2)joy=0;
     check(until(()=>team.some(v=>v.state==='attack'),120),'passive group');
     move=team.find(v=>v.state==='attack').move;
     joy=null;tick(12);joy=d;tick(100);
     if(Duel.result.life===12)exits++
   }
   pair.exitsByMove[move]=Math.min(pair.exitsByMove[move]??8,exits);
   pair.walkExits=Math.min(pair.walkExits,exits)
 }
 // Interrupt during anticipation; kill the former lead in a second run.
 for(const fatal of [false,true]){
   const team=start(5);
   check(until(()=>team.some(v=>v.state==='attack'),120),'no lead');
   const v=team.find(u=>u.state==='attack'),other=team[1-v.slot];
   if(fatal)kill(v);else Duel.struck(0,false,v.slot);
   check(v.state===(fatal?'death':'hit'),'cancel failed');
   check(until(()=>Duel.result.lead===other.slot||other.state==='attack',24),'no handoff '+fatal);
   check(until(()=>other.state==='attack',120),'replacement did not commit '+fatal)
 }
 // Real first player attacks. Use the common damage entry point to finish
 // each health bar deterministically, then let the game's wave clock run.
 const players=[];
 for(const id of ['silver','manato','billy']){
   select(id);check(Parts.front.variant===id,id+' selection');
   for(const mode of ['a','b']){
     const team=start(3,mode),v=team[0];
     v.x=hero.x+72;v.y=hero.y;update(0);tryAttack();
     check(until(()=>v.hp<v.maxHp,65),id+' missed '+mode);
     const damage=v.maxHp-v.hp;
     check(until(()=>team.some(u=>u.state==='attack'),160),id+' enemy inactive');
     const snapshot=()=>JSON.stringify([clock,Duel.result.life,team.map(u=>[u.x,u.y,u.time,u.state])]);
     toggle();const old=snapshot();update(.5);check(old===snapshot(),id+' advanced while paused');toggle();
     if(mode==='a'){
       const roster=['normal,jade','gravity,normal','ram,normal','heavy'];
       check(Duel.result.waveCount===roster.length,'wave count');
       for(const [i,expected] of roster.entries()){
         const current=Duel.targets(),wave=i+1;
         const forms=current.map(u=>u.jade?'jade':u.kind||u.form);
         check(forms.join()===expected&&Duel.result.wave===wave,id+' lineup '+wave+' '+forms);
         check(Duel.pillars.length===(wave>=3?5:0)&&$('quarryLineup').hidden,id+' terrain '+wave);
         if(wave===3)check(Duel.pillars.every(p=>p.hp===6),'damaged pillars on spawn');
         if(wave===4)check(current[0].hp===60,'heavy resources');
         current.forEach(kill);
         if(wave===4){check(Duel.result.end===1,'no victory');break}
         tick(30);
         check(!Duel.ended&&!Duel.targets().length&&Duel.result.wave===wave,id+' early transition '+wave);
         tick(45)
       }
     }else{
       const life=Duel.result.life,resolve=hero.resolve;
       kill(v);tick(75);
       const [next]=Duel.targets();
       check(next?.form==='heavy'&&next.hp===60&&next!==v&&Duel.result.wave===2,id+' heavy respawn');
       check(Duel.result.life===life&&!Duel.ended&&hero.resolve===resolve&&Duel.result.heavyKills===1,'heavy continuity')
     }
     players.push({id,mode,damage})
   }
 }
 $('freePlay').click();tick(80);
 check(!Duel.active()&&!Duel.result.units.length&&!Duel.impacts,'mode leak');
 return {choices,pursuit,pair,players}
}
// A full bout with the debug feature disabled. Drive the player through
// normal movement, aim, trigger and dash. Neither side gets HP overrides.
async function bouts(){
 await arenaReady;cancelAnimationFrame(loopId);
 if(Duel.debug||$('etherLab'))throw Error('debug leak');
 const out=[];
 for(const initial of [4384,1])for(const id of ['silver','manato','billy'])for(const mode of ['a','b']){
   // Set the seed before spawning, including the two fighters' styles.
   let seed=initial;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   Wardrobe.select(id);if(Duel.result.simulation!==mode)$(mode==='b'?'etherealDuelB':'etherealDuel').click();else restart(false);
   const seen=new Set();let n=0;
   for(;n<5400&&!Duel.ended;n++){
     const list=Duel.targets();for(const u of list)seen.add(u);
     if(mode==='b'&&seen.size>=2)break;
     const target=list.sort((a,b)=>EtherMoves.dist(hero,a)-EtherMoves.dist(hero,b))[0];
     hero.held=!!target;joy=null;
     if(target){
       const {x,y}=EtherMoves.delta(hero,target);const d=Math.hypot(x,y);
       // stepPlayer skips rendering. Keep the same camera used by pointerFacing.
       const [l,t,k]=cam=fieldView(hero);
       const gun=id==='billy';
       cursor=gun?[(target.x-l)*k,(target.y-(target.lift||0)-(target.form==='heavy'?65:54)-t)*k]:[(hero.x+x-l)*k,(hero.y+y-46-t)*k];
       if(gun)joy=d<255?dir(-x,-y):null;
       else if(d>75)joy=dir(x,y);
       if(!gun){
         // Start moving earlier with the long greatsword commitment.
         const leadTime=id==='manato'?.70:.34;
         const threat=list.find(a=>a.spec&&a.time<a.spec.end&&a.spec.start-a.time<leadTime&&EtherMoves.dist(hero,a)<165);
         if(threat){
            hero.held=false;
            joy=dir(-y,x);
            if(threat.spec.start-threat.time<.145&&hero.act!=='dash'&&hero.dashCooldown<=0)dash()
         }else if(d>106)hero.held=false;
         if(d<=68&&!threat)joy=dir(-y,x)
       }
     }
     clock+=1/60;stepPlayer(1/60);
   }
   out.push({initial,id,mode,seconds:(n/60).toFixed(1),wave:Duel.result.wave,hp:[...seen].map(v=>v.hp),player:Duel.result.life,end:Duel.result.end})
 }
 return out

}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const page=await browser.newPage({offline:true}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const file=path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html'));
   // The debug flag only supplies an optional test boundary in this test.
   await page.goto(pathToFileURL(file).href+'?etherDebug=1');
   const data=await page.evaluate(scenarios),{choices:c,pair:p,pursuit}=data;
   console.log(JSON.stringify(data,null,2));assert.deepEqual(errors,[]);
   assert(c.still.slam>0&&c.pressure.jab>c.still.jab&&c.back.chase>c.still.chase&&c.orbit.sweep>c.still.sweep,'ordinary move selection');
   assert(pursuit.hits>0,'pursuit cannot catch a walking target');
   assert(c.heavyStill.hammer>0&&c.heavyOrbit.cleave>c.heavyStill.cleave,'heavy move selection');
   assert(Number.isFinite(p.minHitGap)&&p.minWindowGap>=p.gap-1/60&&p.minHitGap>.2&&p.minRange>65&&p.maxWait<3,'group spacing or cadence');
   assert(p.first.every(Boolean)&&p.openFlank>=24&&p.swaps>=24&&p.wallAttacks>=16&&p.walkExits>=1,'group cooperation or escape');
   await page.goto(pathToFileURL(file).href+'?duel=a');
   const runs=await page.evaluate(bouts);
   console.table(runs);assert.deepEqual(errors,[]);
   for(const r of runs){
     assert(r.player>0&&r.wave===(r.mode==='a'?4:2)&&r.end===(r.mode==='a'?1:0),r.id+' failed mode '+r.mode);
     assert.deepEqual(r.hp,r.mode==='a'?[0,0,0,0,0,0,0]:[0,60])
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
