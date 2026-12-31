'use strict';
// node work/hd/ether/shoulder-test.cjs [dist/index.html]
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');

async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);Duel.debug.visible=false;
 Wardrobe.select('silver');
 const check=(ok,...info)=>{if(!ok)throw Error(JSON.stringify(info))};
 const step=dt=>{clock+=dt;stepPlayer(dt)};
 const force=Duel.debug.force,grey=0x52525c,orange=0xe85926,blue=0x3285a7;
 // Compare the real actor with a neutral palette in the exact same pose.
 // Suppress terrain light and white hit flash, which are independent passes.
 function shade(v,instant){
   const s=Duel.sprites(hero).find(a=>a.v===v);
   const draw=r=>Rival.raster(...s.pose,0,0,s.variant,s.motion,r);
   const live=draw(s.reaction),ref=draw({...s.reaction,armor:false,plates:{heat:0,guard:0,seam:0}});
   if(instant!==undefined){
     // The forearm sometimes hides every midtone on a normal attacker.
     // Compare the whole frame against its instantaneous armour state.
     const expected=instant?draw({...s.reaction,plates:null,armor:true}):ref;
     check(live.every((n,i)=>n===expected[i]),v.move,v.time,'normal raster')
   }
   const rgb=(p,i)=>p[i]<<16|p[i+1]<<8|p[i+2];
   for(let i=0;i<live.length;i+=4){
     if(rgb(ref,i)===grey&&rgb(live,i)!==grey)return rgb(live,i)
   }
   return grey
 }
 const key=down=>document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
   {code:'KeyJ',bubbles:true,cancelable:true}));
 const report={},random=Math.random;
 for(const hz of [15,30,60,144]){
   const rows=report[hz]={};
   for(const id of [...EtherMoves.profiles.heavy.moves,'guard']){
     const guard=id==='guard',field=guard?'guard':'heat',tint=guard?blue:orange;
     let v;
     if(guard){
       // Force only the spacing and the guard threshold roll. Derive the
       // actual defensive state from repeated frontal sword contacts.
       restart(false);Duel.debug.isolated=true;
       v=Duel.result.units[0];v.x=hero.x+74;v.y=hero.y;v.wait=0;
       Math.random=()=>.45;key(true)
     }else v=force(id,1);
     const r=v.resolve,q=r.relief,up=new Set(),down=new Set();
     let peak=false,done=false,held=guard,last=0;
     check(shade(v)===grey,id,'initial shade');
     for(let frame=0;frame<5*hz;frame++){
       step(1/hz);
       if(held&&r.last?.kind==='guard'){key(false);held=false;Math.random=random}
       const p=r.plates,x=p[field],on=guard?r.guard>0:Duel.resistance(v).armor;
       check(p.at===q.time&&x>=0&&x<=1,hz,id,'clock',p,q.time);
       check(on?x>=last:x<=last,hz,id,'direction',x,last,on);
       if(x===last)continue;
       const color=shade(v);
       if(x===1&&!peak){
         check(color===tint,hz,id,'peak',color.toString(16),v.time);
         peak=true
       }
       if(x>0&&x<1&&color!==grey&&color!==tint)(peak?down:up).add(color);
       if(peak&&!x){
         check(color===grey,hz,id,'lingering colour');done=true;break
       }
       last=x
     }
     check(!held&&peak&&done&&up.size&&down.size,hz,id,'incomplete',held,peak,done,up.size,down.size);
     rows[id]=[up.size,down.size]
   }
 }
 const v=force('hammer',1,75),r=v.resolve;
 step(.61);
 const before=JSON.stringify([r.plates,r.relief.time,v.time,shade(v)]);
 toggle();update(.8);toggle();
 check(JSON.stringify([r.plates,r.relief.time,v.time,shade(v)])===before,'pause');
 step(.15);check(r.plates.heat===1,'resume');
 r.poise=1;Duel.struck(0,false,0,5);
 const t=r.relief.time;
 check(!v.spec&&r.broken&&r.stop,'interrupt');
 step(r.stop);
 check(r.relief.time===t&&r.plates.heat===1,'hit stop');
 step(.035);
 check(r.plates.heat>0&&r.plates.heat<1&&![grey,orange].includes(shade(v)),'interrupted transition');
 step(.045);check(!r.plates.heat&&shade(v)===grey,'interrupted release');
 const old=force('hammer',1);step(.72);restart(false);
 const fresh=Duel.result.units[0];
 check(old!==fresh&&old.resolve.plates.heat===1&&!fresh.resolve.plates?.heat&&shade(fresh)===grey,'reset');
 for(const id of EtherMoves.profiles.normal.moves){
   const foe=force(id,1);
   let lit=false;
   for(let i=0;i<120&&foe.spec;i++){
     step(1/60);
     const active=Duel.resistance(foe).armor;
     const c=shade(foe,active);
     check(!foe.resolve.plates&&(c===grey||active&&c===orange),id,'normal changed',foe.time,active);
     lit||=c===orange
   }
   check(lit===!!EtherMoves.moves[id].armor,id,'normal armor window')
 }
 // Follow the thin warning seam into each counter branch. It should
 // still be fading while the new plate colour starts to rise.
 Wardrobe.select('manato');
 for(const [roll,field] of [[.18,'guard'],[.90,'heat']]){
   Math.random=()=>roll;
   const foe=force('hammer',0,68),r=foe.resolve;
   Duel.struck(2,false,0,4);
   for(let i=0;i<62;i++)step(1/120);
   Duel.struck(2,false,0,4);Duel.debug.isolated=false;
   let rising=false,lit=false,overlap=false;
   for(let i=0;i<95;i++){
     step(1/120);
     const p=r.plates;
     if(r.relief.cue&&p.seam>0&&p.seam<1)rising=true;
     if(p.seam===1)lit=true;
     if(!r.relief.cue&&p.seam>0&&p[field]>0&&p[field]<1)overlap=true
   }
   check(rising&&lit&&overlap&&!r.plates.seam&&r.plates[field]===1,
     'counter',field,rising,lit,overlap,r.plates)
 }
 Math.random=random;
 return {intermediateShades:report,pause:true,interrupt:true,reset:true,normal:true,counters:true}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({offline:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=b&etherDebug=1');
   const report=await p.evaluate(trials);
   assert.deepEqual(errors,[]);console.log(JSON.stringify(report))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
