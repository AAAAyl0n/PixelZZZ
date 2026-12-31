'use strict';
// Fixed timelines in the published game. Tactics are tested separately.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);Wardrobe.select('silver');update(0);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const hp=()=>Duel.result.life,force=(...args)=>Duel.debug.force(...args);
 function step(dt){clock+=dt;stepPlayer(dt)}
 const timings={jab:[.30,.38,69],chase:[.60,.70,108],sweep:[.48,.70,72],
                slam:[.64,.64,78],cleave:[.78,1.02,92],hammer:[1.38,1.38,90]};
 const rates=[20,30,60,144],damage={},contact={},sweeps={},hazards={};
 let poses=0;
 // Sample rendered keyframes, including the profile and mirrored diagonals.
 function pose(v){
   const {W,H}=Rival,s=Duel.sprites(hero).find(s=>s.v===v);
   const [d,act,u]=s.pose;
   const draw=i=>new Uint32Array(Rival.raster(i,act,u,0,0,s.variant,s.motion).buffer);
   const a=draw(d),b=d===2||d===6?null:draw((12-d)%8);
   if(!['slam','hammer'].includes(v.move))check(s.motion?.id===v.move,'missing move '+v.move);
   check(a.some(Boolean),'empty sprite');
   for(let i=0;i<a.length;i++){
     const x=i%W;
     if(a[i])check(x>0&&x<W-1&&i>=W&&i<W*(H-1),'sprite clipped '+[v.move,d,u]);
     if(b)check(a[i]===b[i+W-1-2*x],'asymmetric sprite '+[v.move,d,u]);
   }
   poses++;
 }
 for(const [id,[start,end,r]] of Object.entries(timings)){
   for(const hz of rates)for(let d=0;d<(hz===60?8:1);d++){
     const v=force(id,d,r),life=hp(),label=[id,hz,d].join('/');
     const ground=id==='slam'||id==='hammer';
     if(id==='chase')for(const k of ['D','DS','S','AS','A','AW','W','DW'][d])keys.add('Key'+k);
     let n=0,first,frames=0;
     for(let t=0;t<end+.18+v.spec.stop;t+=1/hz){
       const last=hp();step(1/hz);
       if(hp()<last){first??=t+1/hz;n++}
       // Contact can pause the attacker's clock. Sample the actual pose
       // at each animation timestamp without shifting first-hit times.
       if(hz===60&&v.time>=[start*.70,(start+end)/2,end+.14][frames]){pose(v);frames++}
     }
     if(hz===60)check(frames===3,'missing pose '+label);
     check(n===1&&first>=start-1e-6&&first<=end+1/hz+1e-6,'contact '+[label,n,first]);
     check(v.state==='recover'&&Duel.impacts.length===+ground,'recovery/impact '+label);
     check((damage[id]??=life-hp())===life-hp(),'damage varied '+label);
     if(hz===60&&!d)contact[id]=+first.toFixed(3);
   }
 }
 check(damage.slam===3&&damage.hammer===5&&damage.cleave<5&&
       ['jab','chase','sweep'].every(k=>damage[k]<3),'damage caps');
 // Same approach and speed until after lock. Only the lateral exit should miss.
 for(const side of [false,true]){
   const v=force('chase',0,108),y=v.y,x=v.x,life=hp();
   keys.add('KeyD');step(.32);const angle=v.angle;
   if(side){keys.delete('KeyD');keys.add('KeyS')}
   for(let i=1;i<=45;i++){
     const before=v.x;step(.01);
     check(v.angle===angle&&v.facing===0&&v.y===y&&v.x>=before&&v.x-before<15,'pursuit bent or jumped');
     if(i<=10)check(Math.abs(v.x-x)<1e-5,'early launch');
     if(i<28||side)check(hp()===life,'body hit or lateral catch');
   }
   if(!side)step(v.spec.stop);
   check(v.state==='recover'&&life-hp()===(side?0:damage.chase),'pursuit outcome');
   if(side){
     // Turn back on foot, then let Anby's normal strike reach its contact.
     keys.clear();cursor=null;joy=6;step(.16);tryAttack();step(.25);joy=null;
     check(v.hp===28&&v.state==='hit'&&hp()===life,'no punish in chase recovery');
   }
 }
 const stopped=force('chase',0,108);step(.59);
 check(hp()===12&&Math.abs(hero.x-stopped.x-55)<.01,'body damage or push through');
 step(.13);check(hp()===12-damage.chase,'missing extended punch');
 // Place probes after lock, before the active window. An arm that already passed
 // the near side must not hit a late entrant there, even while the far side is live.
 for(const id of ['sweep','cleave']){
   const [a,b,r]=timings[id],edge=id==='sweep'?73:80;
   for(let d=0;d<8;d++){
     const probe=(deg,range=r,late=false)=>{
       const v=force(id,d,r),life=hp();
       const theta=d*Math.PI/4+(d>=3&&d<=5?-1:1)*deg*Math.PI/180;
       // The heavy finishes one step in front of its starting foot.
       const root=id==='cleave'&&deg===-edge?14:0;
       const place=R=>{
         hero.x=v.x+vx(d)*root+R*Math.cos(theta);
         hero.y=v.y+.78*(vy(d)*root+R*Math.sin(theta));
       };
       step(a-.06);place(range);
       let first;
       for(let i=1;i<=(b-a+.12)*120;i++){
         const t=a-.06+i/120;
         if(late&&t>(a+b)/2)place(r);
         step(1/120);
         if(hp()<life)first??=+t.toFixed(3);
       }
       check(v.facing===d,'sweep tracked '+[id,d]);
       return first;
     };
     const times=[probe(edge),probe(0),probe(-edge)];
     check(times[0]<times[1]&&times[1]<times[2]&&times[2]-times[0]>.65*(b-a),'sweep order '+[id,d,...times]);
     check(!probe(180)&&!probe(0,170)&&!probe(edge,170,true),'unsafe exit '+[id,d]);
     if(!d)sweeps[id]=times;
   }
 }
 // Cross the entire short window in one combat tick without the normal substeps.
 let v=force('jab',0,69);step(.26);Duel.tick(.16);
 check(hp()===12-damage.jab,'skipped jab');
 for(const key of ['KeyD','KeyS']){
   force('jab',0,69);keys.add(key);step(.43);check(hp()===12,'jab exit '+key);
 }
 force('jab',0,64);step(.298);beginDash(0);step(.005);
 check(hero.act==='dash'&&hp()===12&&!Duel.stunned,'dash at contact');step(.12);
 check(hp()===12&&!Duel.result.playerResolve.stop,'dash follow-through');
 // Early light hits interrupt all four attacks. Only the jab remains
 // vulnerable to a light hit in the committed part of the swing.
 for(const id of ['jab','sweep','chase','slam']){
   const [start,end,r]=timings[id];
   for(const [at,w,interrupt] of [[.06,0,true],[start-.04,0,id==='jab'],[start-.04,2,true]]){
     const label=[id,at,w].join('/');
     v=force(id,0,r);step(at);Duel.struck(w,false,v.slot);
     check(v.hp===v.maxHp-(w===2?4:2),'wrong damage '+label);
     check(v.resolve.last.kind===(interrupt?'stun':'local'),'wrong reaction '+label);
     if(interrupt){
       check(v.state==='hit'&&!v.spec,'interrupt '+label);
       step(end-at+.15);
       check(hp()===12&&!Duel.impacts.length&&!Duel.stunned,'orphaned strike '+label)
     }else{
       check(v.state==='attack'&&v.move===id,'commitment '+label);
       step(end-at+.15);check(hp()===12-damage[id],'lost committed attack '+label)
     }
   }
 }
 for(const id of ['cleave','hammer']){
   const [start,end,r]=timings[id];
   v=force(id,0,r);step(start-.05);Duel.struck(0,false,v.slot);
   check(v.hp===58&&v.move===id&&v.state==='attack','armor '+id);
   check(v.resolve.last.kind==='local'&&v.resolve.last.stop===.04,'armor reaction '+id);
   const at=v.time;
   step(.039);check(v.time===at&&hp()===12,'armor did not pause '+id);
   step(.006);check(Math.abs(v.time-at-.005)<1e-6,'armor stop duration '+id);
   step(end-start+.095);
   check(hp()===12-damage[id],'armor lost hit '+id);
 }
 for(const variant of ['spike','wave'])for(const hz of rates){
   force('hammer',0,184,variant);
   let first;
   for(let f=1;f<=2.12*hz;f++){
     step(1/hz);
     if(hp()<12)first??=f/hz;
   }
   check(Duel.impacts[0]?.variant===variant&&hp()===9&&first>1.49,'secondary '+[variant,hz,first,hp()]);
   if(hz===60)hazards[variant]=+first.toFixed(3);
   force('hammer',0,88,variant);step(2.1);check(hp()===7,'double impact '+variant);
 }
 for(const kill of [true,false]){
   v=force('hammer',0,88,'spike');step(1.34);
   if(kill){v.hp=1;Duel.struck(0,false,v.slot);check(v.state==='death','death')}
   else Duel.reset();
   step(.34);check(hp()===12&&!Duel.impacts.length,'strike survived death/reset');
 }
 // Sample both the body and the clipped foreground pass. A receding
 // fist must never put its wake over the actor's back. On other views
 // there must be visible highlights and a real shoulder/arm occlusion.
 const layers={frames:0,covered:0,visible:0},surface={};
 const fx=document.createElement('canvas').getContext('2d');
 const {W,H,O,B}=Rival;
 fx.canvas.width=fx.canvas.height=384;
 for(const s of Object.values(EtherMoves.moves)){
   const big=EtherMoves.profiles.heavy.moves.includes(s.id);
   Rival.setForm(big?'heavy':'normal');
   for(let d=0;d<8;d++)for(let frame=0;frame<=20;frame++){
     const t=frame<=6?s.start*frame/6:frame<=14?s.start+(s.end-s.start)*(frame-6)/8:
       s.end+s.recovery*(frame-14)/6;
     const form=Rival.form,phase=EtherMoves.phase(s,t);
     const v={form,facing:d,x:192,y:235,hp:30,time:t,spec:s,angle:d*Math.PI/4,
       travel:EtherMoves.drive(s,t),resolve:EtherImpact.init(form)};
     const motion=EtherMoves.motion(v),label=[s.id,d,frame];
     const pixels=Rival.raster(d,'attack',phase,0,0,'plain',motion,EtherImpact.pose(v),surface);
     let area=0;
     for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
       const x=(i>>2)%W,y=Math.floor((i>>2)/W);
       if(!x||x===W-1||!y||y===H-1)throw Error('cropped '+label);
       if(surface.visible(x-O,y-B,-400)||!surface.visible(x-O,y-B,400))throw Error('depth '+label);
       area++
     }
     check(area>180,'empty '+label);layers.frames++;
     if(!s.ground)EtherFX.draw(fx,v,true,(x,y,z)=>{
       if(d===6)throw Error('wake over back '+label);
       const pass=surface.visible(x,y,z);
       if(pass)layers.visible++;else layers.covered++;
       return pass
     })
   }
 }
 check(layers.visible&&layers.covered,'missing depth test');
 return {rates,poses,damage,contact,sweeps,hazards,layers};
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const page=await browser.newPage({offline:true}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html')));
   url.searchParams.set('etherDebug','1');await page.goto(url.href);
   console.log(await page.evaluate(trials));assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
