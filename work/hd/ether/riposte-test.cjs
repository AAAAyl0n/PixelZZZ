'use strict';
// node work/hd/ether/riposte-test.cjs [dist/index.html]
// Force only the opening enemy attack. Use regular input, movement,
// collision, weapon contacts and HP for the recoil and follow-through.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');

async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);
 Duel.debug.visible=false;
 const check=(test,label)=>{if(!test)throw Error(label)};
 const near=(a,b)=>Math.abs(a-b)<1e-5;
 function step(dt){clock+=dt;stepPlayer(dt)}
 function run(s,hz=60){while(s>1e-8){const dt=Math.min(s,1/hz);step(dt);s-=dt}}
 function key(code,held){
   document.body.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
 }
 function tap(){key('KeyJ',true);key('KeyJ',false)}
 const {dist,depth}=EtherMoves,force=Duel.debug.force;
 const report={rates:[15,60,144],close:0,far:0,controls:0,breaks:0,example:[]};
 const damage={silver:4,manato:8,billy:2};
 const pos=()=>({x:hero.x,y:hero.y});
 function setup(big=false,d=0,hz=60,perfect=true,weak=false){
   const v=force(big?'hammer':'jab',d,big?87:60);
   const lead=perfect?.072:.235;
   run(v.spec.start-lead,hz);
   if(weak){v.resolve.poise=8;v.resolve.delay=2}
   key('KeyK',true);run(lead+.004,hz);key('KeyK',false);
   const h=hero.resolve.last;
   check(h?.kind==='guard'&&h.clash===perfect&&Duel.stopped,'wrong contact '+[big,d,hz,h?.reason]);
   check(v.hp===v.maxHp&&Duel.result.life===12,'block dealt HP damage');
   return v
 }
 function attack(v,id,hz,d,buffered){
   const label=[id,v.form,hz,d,buffered?'buffered':'far'].join('/');
   const origin=pos(),start=dist(hero,v),hp=v.hp;
   let away=0,frames=0,previous=pos(),advancing=0,hit=null;
   // A tap during the shared stop must survive until the recoil completes.
   tap();
   for(;frames<hz*1.5;){
     step(1/hz);frames++;
     const x=hero.x-origin.x,y=(hero.y-origin.y)/depth;
     away=Math.max(away,x*vx(d)+y*vy(d));
     if((previous.x-hero.x)*vx(d)+(previous.y-hero.y)/depth*vy(d)>.05)advancing++;
     previous=pos();
     check(!hero.dashCooldown&&hero.stamina===100,label+' charged dodge or stamina');
     check(dist(hero,v)>=(v.form==='heavy'?66:55)-.05,label+' body overlap');
     if(v.hp<hp){hit=v.resolve.last;break}
   }
   const gap=dist(hero,v);
   check(hit?.crit&&hit.damage===damage[id]&&hp-v.hp===damage[id],
     label+' damage '+[hp-v.hp,hit?.move,hit?.reason,hero.act,hero.frame,hero.guns.shots,gap]);
   check(gap<100&&gap<start+away-3,label+' no approach '+[start,away,gap]);
   if(buffered)check(away>4&&away<42,label+' recoil '+away);
   if(!buffered)check(start>147&&start-gap>60,label+' missed long approach '+[start,gap]);
   if(hz===144)check(advancing>=2,label+' teleported');
   if(hz===60&&!d)report.example.push({id,form:v.form,buffered,start,away,gap,frames,damage:hit.damage});
   run(.35,hz);check(v.hp===hp-damage[id],label+' repeated damage on one tap');
   if(id==='billy')check(hero.guns.shots===1,label+' unexpected burst');
   if(buffered)report.close++;else report.far++
 }
 function pull(){
   run(.28);key('KeyD',true);run(.38);key('KeyD',false)
 }
 for(const id of Object.keys(damage)){
   Wardrobe.select(id);
   for(const hz of report.rates)for(const big of [false,true]){
     for(let d=0;d<8;d++)attack(setup(big,d,hz),id,hz,d,true);
     const v=setup(big,0,hz);pull();
     check(v.hp===v.maxHp&&!hero.guns.shots,'automatic pursuit '+id);
     attack(v,id,hz,0,false)
   }
   const weak=setup(false,0,60,true,true);
   check(weak.resolve.broken>0,'break fixture');
   attack(weak,id,60,0,true);report.breaks++;
   // A passive parry must separate both fighters without an attack.
   const v=setup(),x=hero.x,pre=v.x;
   run(.34);
   check(hero.x>x+6&&v.x<pre&&v.hp===v.maxHp&&hero.act!=='attack'&&!hero.guns.shots,id+' passive');
   const rest=pos();run(.15);
   check(dist(hero,rest)<.01,id+' glide');
   // Ordinary guard followed by a normal weapon attack.
   const normal=setup(false,0,60,false);
   run(.31);tap();run(.82);
   check(normal.maxHp-normal.hp===damage[id]/2&&!normal.resolve.last?.crit,id+' ordinary bonus');
   report.controls++
 }
 // The very next bullet must be normal again, even on a held trigger.
 Wardrobe.select('billy');
 const heavy=setup(true);key('KeyJ',true);
 const shots=[];
 for(let i=0;i<150&&shots.length<2;i++){
   const before=heavy.hp;step(1/120);
   if(heavy.hp!==before)shots.push([before-heavy.hp,heavy.resolve.last.crit])
 }
 key('KeyJ',false);
 check(shots.length===2&&shots[0][0]===2&&shots[0][1]&&shots[1][0]===1&&!shots[1][1],'burst '+JSON.stringify(shots));
 report.burst=shots;
 Wardrobe.select('silver');
 const pausedTarget=setup(),before=pos(),stop=hero.resolve.stop;
 tap();toggle();update(1.8);
 check(near(hero.resolve.stop,stop)&&dist(hero,before)<.001,'pause consumed recoil');
 toggle();run(.91);
 check(pausedTarget.hp===pausedTarget.maxHp-4,'lost queued J across pause');
 setup();tap();restart(false);Duel.debug.isolated=true;
 const pair=Duel.targets(),home=pos();
 run(.95);
 check(pair.every(v=>v.hp===v.maxHp)&&dist(hero,home)<.01&&hero.act==='idle','restart leaked buffered rush');
 // No dash towards a distant foe without a fresh parry.
 for(const ordinary of [true,false]){
   const target=setup(false,0,60,!ordinary);pull();
   if(!ordinary){run(1.5);target.x=hero.x-Riposte.range-5}
   const start=pos();tap();run(.83);
   check(dist(hero,start)<70&&target.hp===target.maxHp,ordinary?'ordinary guard rushed':'out of range rush')
 }
 const wallTarget=setup(),wall=hero.x+5;
 Duel.debug.bounds({left:wallTarget.x-100,right:wall,top:hero.y-150,bottom:hero.y+150});
 run(.32);
 check(hero.x<=wall+1e-5&&hero.x>wall-5,'wall recoil');
 Duel.debug.bounds(null);
 const mate=force('jab',0,68),target=setup();pull();
 mate.slot=1;mate.spec=null;mate.act='idle';mate.state='observe';
 mate.x=hero.x-82;mate.y=hero.y;
 check(dist(mate,target)>81,'blocked lane fixture');
 Duel.result.units.push(mate);tap();
 for(let i=0;i<120;i++){
   step(1/120);
   check(dist(mate,hero)>=54.95&&hero.x>mate.x,'crossed blocking body '+i)
 }
 check(target.hp===target.maxHp,'hit through ally');
 return report
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=a&etherDebug=1');
   const result=await p.evaluate(trials);
   assert.deepEqual(errors,[]);console.log(JSON.stringify(result,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
