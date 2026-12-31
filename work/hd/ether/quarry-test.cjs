'use strict';
// node work/hd/ether/quarry-test.cjs [dist/index.html]
// Probe the five silhouettes, then exercise actual inputs, swept contacts,
// pose clocks and combat outcomes in the standalone build.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);Duel.debug.visible=false;
 const check=(ok,label,...info)=>{if(!ok)throw Error(label+' '+JSON.stringify(info))};
 const key=(code,on)=>document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{bubbles:true,cancelable:true,code}));
 function run(time,hz=60){
   while(time>1e-8){const dt=Math.min(time,1/hz);clock+=dt;stepPlayer(dt);time-=dt}
   for(const a of [hero,...Duel.result.units])check([a.x,a.y,a.resolve.stop,a.resolve.stun].every(Number.isFinite),'invalid physics',a.move)
 }
 const {force,cast}=Duel.debug,{dist}=EtherMoves;
 const rates=[15,60,144],report={rates,parries:0,dodges:0,stones:{},lineups:{}};
 function pair(name='duo',isolated=true){
   if(Duel.result.simulation!=='c')$('etherealDuelC').click();
   $('quarryPair').value=name;$('quarryPair').dispatchEvent(new Event('change'));
   cursor=null;Duel.debug.isolated=isolated;
   check(Duel.pillars.length===5&&Duel.pillars.every(p=>p.hp===6&&p.maxHp===6),'reset');
   return Duel.result.units
 }
 const at=(obj,x,y=341)=>Object.assign(obj,{x,y});
 pair();
 report.dimensions=Duel.pillars.map(p=>[p.radius,p.height]);
 check(new Set(Duel.pillars.map(p=>p.radius)).size>1&&new Set(Duel.pillars.map(p=>p.height)).size>1,'uniform pillars');
 for(const p of Duel.pillars){
   const {radius,height}=PillarArt.dimensions(p.id);
   check(p.radius===radius&&p.height===height&&radius>0&&height>0,'mismatched art',p.id);
   const left=d=>({x:p.x-d,y:p.y}),edge=radius+26;
   const trace=Quarry.trace(left(100),0,100);
   check(trace.stone===p&&Math.abs(trace.length-(100-edge))<1e-6,'charge clearance',p.id,trace.length);
   const leap={...left(edge-1),lift:height};
   Quarry.constrain(leap);check(Math.abs(dist(leap,p)-(edge-1))<1e-6,'over cap',p.id);
   leap.lift--;Quarry.constrain(leap);check(Math.abs(dist(leap,p)-edge)<1e-6,'below cap',p.id);
   const crosses=r=>{
     const y=p.y+r*EtherMoves.depth;
     return Quarry.obstructed({x:p.x-60,y},{x:p.x+60,y})
   };
   check(crosses(radius-.1)&&!crosses(radius+.1),'cover width',p.id);
   // A sword, a slam and the fully extended jab graze the same near edge.
   const s=EtherMoves.moves.jab;
   for(const miss of [1,-1]){
     const d=radius+miss;
     Quarry.slash(left(50+d),0,50,1,0,{radius:50,half:Math.PI/4});
     Quarry.smash(left(40+d),40,1);
     const v={...left(s.reach+s.radius+d),spec:s,angle:0,facing:0,stones:new Set()};
     for(let n=0;n<2;n++)Quarry.iron(v,s.end-.01,.01,v);
     check(p.hp===(miss>0?6:1),'edge damage',p.id,miss,p.hp)
   }
   Quarry.damage(p,1,0);
   check(!Quarry.trace(left(100),0,150).blocked&&!crosses(0),'solid rubble',p.id);
   const probe=left(1);Quarry.constrain(probe);check(probe.x===p.x-1,'rubble push',p.id)
 }
 for(const id of ['silver','manato','billy']){
   Wardrobe.select(id);
   for(const hz of rates){
     const v=force('ram',4,250);
     run(.89,hz);key('KeyK',true);run(.18,hz);key('KeyK',false);
     check(v.reflected&&hero.resolve.last?.clash&&Duel.result.life===12,'parry',id,hz,v.time,hero.resolve.last);
     const x=v.x;run(.6,hz);
     check(v.x>x+285&&Duel.result.life===12,'counter path',id,hz,v.x-x);report.parries++;
     const w=force('ram',4,250);
     run(.86,hz);key('ShiftLeft',true);key('ShiftLeft',false);run(.69,hz);
     check(Duel.result.life===12&&w.x<hero.x,'dodge',id,hz,w.x,hero.x);report.dodges++;
   }
   const [a,b]=pair(),p=at(Duel.pillars[3],610);at(a,670);at(b,275,370);
   const history=[];key('KeyJ',true);
   for(let i=0;i<600&&p.hp;i++){
     const old=p.hp;run(1/120,120);
     if(p.hp!==old)history.push(p.hp);
     check(a.hp===30,'hit through pillar',id,a.hp,p.hp)
   }
   key('KeyJ',false);
   check(history.join()==={silver:'4,2,0',manato:'3,0',billy:'5,4,3,2,1,0'}[id],'stone damage',id,history);
   report.stones[id]=history
 }
 // Use the actual first shot as a reference, including muzzle parallax.
 for(let id=0;id<report.dimensions.length;id++){
   const [target,other]=pair(),p=Duel.pillars[id];
   at(target,400,570);at(other,420,105);
   // The reference shot must not consume a hit on the eastern pier.
   for(const stone of Duel.pillars)at(stone,stone.x,680);
   const shoot=()=>{BillyFire.preview(0,0);return BillyFire.last};
   const ray=shoot(),atRay=x=>ray.y+ray.uy*(x-ray.x)/ray.ux;
   const x=hero.x+180,y=atRay(x);
   at(p,x,y+p.height+5);shoot();check(p.hp===6,'shot above cap',id);
   at(p,x,y+p.height-6);shoot();check(p.hp===5,'shot through cap',id);
   at(p,x,y+p.height/2);
   const hit=shoot();
   check(p.hp===4&&Math.abs(hit.ex-(p.x-p.radius))<.1,'shot at shaft',id,hit.ex,p.x-p.radius);
   Quarry.damage(p,p.hp,0);
   at(target,x+120,atRay(x+120)+56);shoot();
   check(target.hp===29,'shot blocked by rubble',id,target.hp)
 }
 Wardrobe.select('silver');
 for(const hz of rates){
   const v=force('ram',4,250);run(1.7,hz);
   check(v.hit&&Duel.result.life===9,'rush hit',hz,Duel.result.life);
   const g=force('gravity',4,155);run(1.40,hz);
   check(dist(hero,g)<80&&Duel.result.life===12,'pull',hz,dist(hero,g));
   run(.45,hz);check(Duel.result.life===9,'gravity hit',hz,Duel.result.life);
   const early=force('ram',4,250);run(.48,hz);key('KeyK',true);run(.83,hz);key('KeyK',false);
   check(!early.reflected&&hero.resolve.last?.kind==='guard','early',hz,hero.resolve.last);
   const [r,m]=pair();
   at(r,765,345);at(hero,1030,345);at(m,400,470);
   cast(0);run(.94,hz);
   check(!Duel.pillars[4].hp&&r.resolve.stun>1&&r.hp===27&&Duel.result.life===12,'stone crash',hz,r.hp,r.resolve.last,Duel.pillars[4].hp);
   const age=Duel.pillars[4].age;toggle();update(.7);check(Duel.pillars[4].age===age,'paused rubble');toggle();
   run(1.62,hz);check(!r.resolve.stun&&r.hp===27,'stuck on stone');
   const [w,f]=pair();
   at(w,930,264);at(hero,1380,264);at(f,450,465);cast(0);run(1.32,hz);
   check(w.hp===30&&!w.resolve.stun&&Math.abs(w.x-930-EtherMoves.moves.ram.drive)<.01&&Duel.result.life===12,
     'rush blocked by former right wall',hz,w.x,hero.x,w.resolve.last);
   for(const [x,y,code,axis,edge,sign] of [[150,340,'KeyA','x',133,-1],[1060,280,'KeyD','x',1077,1],
     [530,145,'KeyW','y',126,-1],[460,535,'KeyS','y',556,1]]){
     at(hero,x,y);key(code,true);run(.35,hz);key(code,false);
     check((hero[axis]-edge)*sign>30,'player blocked by former wall',code,hz,hero[axis])
   }
   for(const name of ['duo','heavy']){
     const [a,b]=pair(name);
     at(a,430,274);at(b,686,274);at(hero,870,274);cast(0);run(1.10,hz);
     check(a.hp===26&&b.hp===b.maxHp-7&&a.resolve.broken&&
       (name==='heavy'?b.resolve.poise===58:b.resolve.broken)&&Duel.result.life===12,'ally collision',hz,name,a.hp,b.hp,b.resolve.last)
   }
   const [attacker,other]=pair();
   at(attacker,765);at(other,890);at(hero,535);cast(0);
   run(.84,hz);key('KeyK',true);run(.2,hz);key('KeyK',false);run(.41,hz);
   check(other.hp===20&&attacker.hp===26&&Duel.result.life===12,'redirect into ally',hz,other.hp,attacker.hp,hero.resolve.last);
   for(const lethal of [false,true]){
     const [mate,source]=pair('gravity');at(mate,600,296);at(source,810,296);at(hero,526,296);
     // Start before the armour window. Anby can interrupt with an ordinary J.
     if(lethal)mate.hp=1;
     cast(0);run(.14,hz);key('KeyJ',true);key('KeyJ',false);run(.29,hz);
     check(!mate.spec&&Quarry.bursts.length===1,'interrupt',hz,lethal,mate.time,mate.hp,hero.frame,mate.resolve.last);
     run(.55,hz);check(dist(mate,source)<110&&!Quarry.bursts.length,'early pull',hz,dist(mate,source));
     run(.8,hz);check(!Duel.impacts.length&&Duel.result.life===12,'ghost slam')
   }
   const [light,jade]=pair('ram');jade.hp=1;Duel.struck(0,false,1,0);run(.1,hz);
   check(!jade.hp&&!Duel.pulses.length&&light.hp===30,'death burst');
   pair();key('KeyA',true);run(.85,hz);key('KeyA',false);
   const post=Duel.pillars[3];
   check(Math.abs(hero.x-post.x-post.radius-19)<.01,'pillar blocked walk',hz,hero.x,post.radius)
 }
 // Exercise the same attack decisions across test runs, including those
 // where the heavy fighter yields its lane to the charging partner.
 let seed=4384;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(const name of ['duo','gravity','ram','heavy']){
   const moves=new Set();
   for(let i=0;i<6;i++){
     const units=pair(name,false);
     for(let j=0;j<210;j++){
       run(1/60);
       for(const v of units){
         if(v.move)moves.add(v.move);
         for(const p of Duel.pillars)if(p.hp&&v.hp&&(v.lift||0)<p.height){
           check(dist(v,p)>=p.radius+(v.form==='heavy'?35:26)-.01,'stuck in pillar',name,p.id,v.x,v.y)
         }
       }
     }
   }
   check(moves.has(name==='gravity'?'gravity':'ram')&&(name!=='duo'||moves.has('gravity')),'natural moves',name,[...moves]);
   report.lineups[name]=[...moves]
 }
 for(const button of ['etherealDuel','etherealDuelB']){
   $(button).click();run(.1);
   check(!Duel.pillars.length&&!Quarry.bursts.length&&!Quarry.active,'terrain leaked')
 }
 // The selected trial pair must not override challenge spawns.
 pair('heavy');
 $('etherealDuel').click();
 for(const exit of ['restart','trial']){
   for(let wave=1;wave<3;wave++){
     check(Duel.result.wave===wave&&!Quarry.active,'unexpected terrain',wave);
     for(const u of Duel.targets())for(let n=0;u.hp&&n<10;n++)Duel.struck(2,true,u.slot);
     run(1.1)
   }
   check(Duel.result.wave===3&&Duel.targets()[0].kind==='ram'&&Duel.targets()[1].form==='normal','wrong challenge pair');
   check(Quarry.active&&Duel.pillars.length===5&&Duel.pillars.every(p=>p.hp===6),'challenge pillars');
   Quarry.damage(Duel.pillars[0],6,0);
   if(exit==='restart'){
     restart(false);
     check(Duel.result.wave===1&&!Quarry.active&&!Duel.pillars.length,'challenge reset')
   }else{
     $('etherealDuelC').click();
     check(Duel.targets()[1].form==='heavy'&&!$('quarryLineup').hidden&&Duel.pillars[0].hp===6,'trial recovery')
   }
 }
 return report
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=c&etherDebug=1');
   const result=await p.evaluate(trials);
   assert.deepEqual(errors,[]);console.log(JSON.stringify(result,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
