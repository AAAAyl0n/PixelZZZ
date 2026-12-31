'use strict';
// node work/hd/ether/pulse-test.cjs [dist/index.html]
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function fixed(){
 await arenaReady;cancelAnimationFrame(loopId);
 const rates=[15,30,60,144],report={rates,strings:0,directions:0,guardTurns:0,passThrough:0};
 const key=(code,on)=>document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const hp=()=>Duel.result.life;
 for(const hz of rates){
   const check=(ok,msg)=>{if(!ok)throw Error(hz+' Hz: '+msg)};
   function run(t){
     for(;t>1e-8;t-=1/hz){const dt=Math.min(t,1/hz);clock+=dt;stepPlayer(dt)}
   }
   function setup(d=0){
     const v=Duel.debug.force('jade',(d+4)%8,70);
     const other=Duel.targets()[1];
     check(v.jade&&!other.jade,'one variant, one ordinary enemy');
     Object.assign(v,{x:590,y:338});
     Object.assign(hero,EtherMoves.point(v,d*Math.PI/4,-70));
     Object.assign(other,EtherMoves.point(v,d*Math.PI/4,135));
     return [v,other]
   }
   function hud(n,limit,title){
     Duel.hud();
     const text=$('foeStatus').getAttribute('aria-label');
     check(text.includes('普通以骸变体-1')&&text.includes('充能 '+n+' / '+limit)&&text.includes(title),'HUD '+text)
   }
   // Real attacks: only the actors' initial positions and guard are fixed.
   for(const [id,limit] of [['billy',5],['manato',3],['silver',4]]){
     Wardrobe.select(id);
     const [v,other]=setup();let n=0,last,bursts=0;
     // Both sword users must be able to catch a distant flanker who was
     // outside the old 224-unit, 72-degree fan. Keep Billy's centre case.
     if(id!=='billy')Object.assign(other,EtherMoves.point(v,-Math.PI/3,264));
     logSfx=name=>{if(name==='jadeBreak')bursts++};
     hud(0,limit,'格挡');key('KeyJ',true);
     for(let i=0;i<4*hz&&n<limit;i++){
       run(1/hz);
       if(!v.resolve.last||v.resolve.last===last)continue;
       last=v.resolve.last;n++;
       check(v.hp===v.maxHp,'guard leaked damage');
       if(n<limit){
         check(last.kind==='guard'&&v.jade.charge===n&&!Duel.pulses.length,'early release '+id);
         hud(n,limit,n===limit-1?'临界':'格挡')
       }
     }
     key('KeyJ',false);
     check(n===limit&&last.jadeBreak&&last.kind==='stun'&&!v.resolve.guard&&
       v.resolve.stun>.5&&!v.jade.charge&&Duel.pulses.length===1,'break timing '+id);
     hud(0,limit,'击破');
     run(.8);
     check(other.hp===20&&other.resolve.last?.move==='定向爆破'&&hp()===12,'collateral '+[id,other.hp,hp()]);
     check(!Duel.pulses.length&&bursts===1,'repeat '+id);
     logSfx=null;report.strings++
   }
   const hit=(d=0)=>Duel.struck(0,false,0,d);
   // Keep the attack direction test below independent of this one: here
   // we move the player around a single guard, including a real dash.
   {
     const [guard,plain]=setup();
     Object.assign(plain,{x:1040,y:338,state:'guard',facing:0});
     plain.resolve.guard=3.2;
     for(let i=0;i<8;i++){
       const d=(i+5)%8;
       Object.assign(hero,EtherMoves.point(guard,d*Math.PI/4,85));
       run(1/hz);
       const sprite=Duel.sprites(hero).find(s=>s.v===guard);
       check(guard.facing===d&&sprite.pose[0]===d&&sprite.reaction.kind==='guard','guard pose '+d);
       check(Math.abs(EtherMoves.wrap(guard.aim-d*Math.PI/4))<1e-6&&guard.offset===0,'stale aim '+d);
       check(plain.facing===0,'ordinary guard tracked');
       report.guardTurns++
     }
     Object.assign(hero,{x:guard.x-70,y:guard.y});
     joy=0;dash();joy=null;
     run(.23);
     check(hero.x>guard.x&&guard.facing===0,'guard failed to follow dash');
     hit(4);
     check(guard.resolve.last.kind==='guard'&&guard.jade.charge===1&&guard.hp===guard.maxHp,'cross-up missed guard');
     run(3.5);
     const last=guard.facing;
     Object.assign(hero,{x:guard.x-75,y:guard.y});run(1/hz);
     check(!guard.resolve.guard&&guard.facing===last,'tracking outlived guard');
     report.passThrough++
   }
   function full(d=0){
     const [v,o]=setup(d);
     for(let i=0;i<4;i++){hit(d);if(i<3)run(.09)}
     check(Duel.pulses.length===1&&Duel.pulses[0].age===0,'delayed release');
     return [v,o,Duel.pulses[0]]
   }
   for(let d=0;d<8;d++){
     const [v]=setup();hit(d);
     check(v.jade.charge===Number(d===7||d<2),'guard angle '+d);
     for(const [r,angle,damage] of [
       [135,0,10],[135,52,10],[270,-75,10],[300,0,10],[300,90,10],[300,-90,10],
       [301,0,0],[135,91,0],[135,-91,0],[115,180,0]
     ]){
       const [caster,target,s]=full(d);
       const a=d*Math.PI/4;
       Object.assign(target,EtherMoves.point(s,a+angle*Math.PI/180,r));
       const initial={x:target.x,y:target.y};
       hero.d=(d+2)%8;caster.facing=hero.d;
       run(.05);check(target.hp===30,'early damage');
       run(.54);
       check(hp()===12&&target.hp===30-damage&&caster.hp===30,'angle '+[d,r,angle,target.hp]);
       if(damage)check(Math.abs(EtherMoves.dist(initial,target)-54)<.01,'knockback');
       report.directions++
     }
   }
   const [v,o]=setup();hit();run(.12);hit();run(.12);hit();run(5.6);
   check(!v.resolve.guard&&v.jade.charge===3,'charge expired');
   hit();check(v.hp===28&&v.jade.charge===3,'unguarded contact charged');
   run(.33);v.resolve.poise=1;hit();
   check(v.resolve.broken===1.02&&Duel.pulses.length===1&&v.resolve.last.jadeBreak,'coincident poise break');
   run(.53);check(o.hp===20&&v.resolve.broken>0,'true break shortened');
   full();restart(false);Duel.debug.isolated=true;run(.4);
   check(!Duel.pulses.length&&Duel.targets().every(u=>u.hp===30&&!u.jade?.charge),'restart leaked a burst');
   const [caster,rear]=full();caster.hp=1;rear.hp=10;hit();
   run(.54);check(!caster.hp&&!rear.hp&&hp()===12,'detached blast or death');
   run(.8);check(Duel.result.wave===2&&!Duel.pulses.length&&!Duel.targets()[0].jade,'wave change')
 }
 return report
}
function refraction(){
 const canvas=document.createElement('canvas');
 canvas.width=980;canvas.height=650;
 const c=canvas.getContext('2d'),proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
 const reads=[],bands=new Set(),x=490,y=325,depth=EtherMoves.depth;
 proto.drawImage=function(src,...args){
   if(src===canvas)reads.push(args);
   if(this===c)bands.add(src);
   return draw.call(this,src,...args)
 };
 try{
   for(let i=0;i<8;i++){
     const angle=i*Math.PI/4;
     reads.length=0;bands.clear();
     c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);
     // A dark dot underneath each crest must move, even after rotating
     // and reusing the three scratch surfaces from the preceding frame.
     const dots=[-1,0,1].map(side=>{
       const a=angle+side*EtherPulse.spec.arc*2/3,r=EtherPulse.spec.max*.91;
       return [Math.round(x+r*Math.cos(a)),Math.round(y+depth*r*Math.sin(a))]
     });
     c.fillStyle='#000';
     for(const [u,v] of dots)c.fillRect(u,v,1,1);
     EtherPulse.wave(c,{x,y:y+57,facing:i,angle},EtherPulse.duration);
     if(reads.length!==1||reads[0].length!==8||reads[0][2]*reads[0][3]>=canvas.width*canvas.height)
       throw Error('Expected one cropped snapshot at direction '+i);
     if(bands.size!==3||dots.some(([u,v])=>c.getImageData(u,v,1,1).data[0]<50))
       throw Error('Missing or shared refraction patch at direction '+i)
   }
   reads.length=0;
   EtherPulse.wave(c,{x:-900,y,facing:0,angle:0},EtherPulse.duration);
   EtherPulse.wave(c,{x,y,facing:0,angle:0},EtherPulse.duration,false);
   if(reads.length)throw Error('Offscreen or disabled pulse sampled the scene')
 }finally{proto.drawImage=draw}
}
(async()=>{
 const safari=process.env.BROWSER==='webkit';
 const browser=safari?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const p=await browser.newPage({offline:!safari,reducedMotion:'no-preference'}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=a&etherDebug=1');
   console.log('Jade pulse',await p.evaluate(fixed));
   await p.evaluate(refraction);assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
