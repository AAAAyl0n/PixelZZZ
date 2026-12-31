'use strict';
// Run against the built arena. Exercise the SVG actually displayed by the
// game, regardless of the number of separate highlights and outline paths.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');

async function prepare(){
 await arenaReady;cancelAnimationFrame(loopId);
 if(Duel.debug)Duel.debug.visible=false;
 update(0)
}
function trials(){
 const layer=$('enemyRanges'),force=(...args)=>Duel.debug.force(...args);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const rates=[20,30,60,144],{ring}=HammerField;
 function visible(){
   const list=[];
   for(const p of layer.querySelectorAll('path')){
     const s=getComputedStyle(p),tone=p.dataset.tone;
     if(!p.getClientRects().length||s.visibility==='hidden'||s.stroke==='none'||+s.opacity*+s.strokeOpacity===0)continue;
     check(['white','yellow','red'].includes(tone),'unclassified range stroke');
     check(parseFloat(s.strokeWidth)>0&&parseFloat(s.strokeWidth)<=1.5&&s.vectorEffect==='non-scaling-stroke','scaled or thick '+tone);
     check(s.fill==='none'||+s.fillOpacity===0,'filled range');
     const box=p.getBBox();
     check(box.width+box.height>0&&!/NaN|Infinity/.test(p.getAttribute('d')),'invalid guide');
     list.push({tone,dash:s.strokeDasharray,offset:s.strokeDashoffset,alpha:s.strokeOpacity,opacity:s.opacity,
       d:p.getAttribute('d'),x:box.x,right:box.x+box.width,width:box.width,y:box.y,height:box.height})
   }
   return list
 }
 const red=rows=>rows.filter(p=>p.tone==='red');
 const away=()=>{hero.y+=hero.y>300?-185:185};
 const covers=(paths,x)=>paths.some(p=>p.x<=x&&p.right>=x);
 function at(v,t,hz=60){
   // Nearest actual display frame, including the coarse 50 ms step.
   const n=Math.round((t-v.time)*hz);
   for(let i=0;i<n;i++)update(1/hz);
   check(v.spec&&Math.abs(v.time-t)<.51/hz,'unexpected clock at '+[t,hz,v.time]);
   return visible()
 }
 for(const hz of rates){
   const v=force('leap',0,275,'wave'),start=v.spec.start;
   const early=at(v,.30,hz);
   check(early.some(p=>p.dash!=='none')&&early.every(p=>p.tone==='white'),'early leap '+hz);
   if(hz===60){
     toggle();
     const before=JSON.stringify(visible()),time=v.time;
     update(.35);update(.28);
     check(v.time===time&&JSON.stringify(visible())===before,'paused warning moved');
     toggle()
   }
   const near=at(v,.84,hz);
   check(near.some(p=>p.tone==='yellow')&&!red(near).length&&v.locked,'leap lock '+hz);
   // Move only after lock. Avoid both impact and wave so neither is consumed.
   hero.x=v.target.x+(v.target.x>700?-255:255);
   check(!red(at(v,start-1/hz,hz)).length&&!Duel.impacts.length,'red before landing '+hz);
   const flash=red(at(v,start+.05,hz));
   check(flash.some(p=>Math.abs(p.width/2-v.spec.radius)<1)&&flash.every(p=>p.width/2<=v.spec.radius+1),
     'missing landing or premature wave '+hz);
   let radius=0;
   for(const age of [.20,.42]){
     const front=red(at(v,start+age,hz)),s=Duel.impacts[0];
     const width=Math.max(...front.map(p=>p.width));
     const reach=HammerField.radius(s.age);
     check(width>2*radius&&Math.abs(width/2-reach-ring.width)<1,'wave edge mismatch '+[hz,s.age,width,reach]);
     radius=width/2
   }
   check(!red(at(v,start+ring.delay+ring.duration+.14,hz)).length&&Duel.result.life===Duel.result.maxLife,'spent wave '+hz)
 }
 // Inspect actual SVG arc radii, not the bounding box of a partial arc.
 const wave=force('hammer',1,235,'wave');
 const preview=at(wave,.8),radii=rows=>rows.flatMap(p=>
   Array.from(p.d.matchAll(/ A ([\d.]+) ([\d.]+)/g),m=>[+m[1],+m[2]]));
 function projection(rows,expected){
   const arcs=radii(rows);
   for(const r of expected)check(arcs.some(([x])=>Math.abs(x-r)<.01),'missing arc '+r);
   check(arcs.every(([x,y])=>Math.abs(y-x*EtherMoves.depth)<.001),'wave depth')
 }
 projection(preview,[HammerField.radiusOf(true),ring.end+ring.width]);
 const rim=red(at(wave,wave.spec.start+.27)),r=HammerField.radius(Duel.impacts[0].age);
 projection(rim,[r-ring.width,r+ring.width]);
 for(const id of ['jab','chase','sweep','cleave']){
   const v=force(id,0),s=v.spec;
   if(id==='jab'||id==='sweep'){
     const early=at(v,id==='jab'?.10:.16);
     check(early.length&&early.every(p=>p.tone==='white'),'early '+id)
   }
   const windup=at(v,s.start-(id==='sweep'?.09:.065));
   check(windup.some(p=>p.tone==='yellow')&&!red(windup).length,'windup colour '+id);
   away();
   check(!red(at(v,s.start-1/60)).length,'red a frame too early '+id);
   check(red(at(v,s.start+1/60)).length,'no red on contact '+id);
   // Only the current fist may turn red. Compare its projected capsule
   // against the same endpoints used by the live collision solver.
   const fist=red(at(v,(s.start+s.end)/2)),h=EtherMoves.shape(v,v.time);
   const a=EtherMoves.point(v,h.a,h.inner),b=EtherMoves.point(v,h.a,h.outer);
   const w=Math.abs(b.x-a.x)+2*h.radius,d=Math.abs(b.y-a.y)+2*h.radius*EtherMoves.depth;
   check(fist.some(p=>Math.abs(p.width-w)<1&&Math.abs(p.height-d)<1&&
     Math.abs(2*p.x+p.width-a.x-b.x)<1&&Math.abs(2*p.y+p.height-a.y-b.y)<1),'fist geometry '+id);
   check(red(at(v,s.end-1/60)).length,'red ended early '+id);
   check(!red(at(v,s.end+1/60)).length,'red in recovery '+id)
 }
 const hammer=force('hammer',0,184,'spike');
 away();
 for(const spike of HammerField.spikes){
   // Midway through this spike, the previous one has stopped and the next
   // is still in the ground. Only the current disc may be marked red.
   const active=red(at(hammer,hammer.spec.start+spike.start+.06));
   const p=Duel.impacts[0].line[spike.index];
   check(covers(active,p.x)&&active.every(q=>q.x>=p.x-p.radius-1&&q.right<=p.x+p.radius+1),
     'spike out of sequence '+spike.index)
 }
 const last=HammerField.spikes.at(-1);
 check(!red(at(hammer,hammer.spec.start+last.start+last.active+.04)).length,'spent spikes');
 // Overlap two real timelines without relying on the AI choosing to
 // attack in unison. Interrupt just one and check the other stays visible.
 const left=force('slam',0,185),right=force('slam',4,185);
 left.slot=1;Duel.result.units.push(left);
 const both=at(right,.53),x1=Duel.forecast(left).x,x2=Duel.forecast(right).x;
 check(x1<x2&&covers(both,x1)&&covers(both,x2),'missing simultaneous warning');
 Duel.struck(2,false,1);update(0);
 const single=visible();
 check(!left.spec&&!covers(single,x1)&&covers(single,x2),'interruption removed wrong guide');
 Duel.struck(2,false,0);update(0);
 check(!visible().length&&!Duel.impacts.length,'stale interrupted guide');
 const final=force('leap',0,275,'wave');
 check(at(final,.3).length,'missing toggle fixture');
 // The actual sprite pixels must sit above the guides. Sample native
 // canvas alpha, without approximating bodies by heads or bounding boxes.
 const meadow=$('rangeMeadow'),z=el=>Number(getComputedStyle(el).zIndex);
 check(z(meadow)<z(layer)&&z(layer)<0&&game.parentElement===layer.parentElement,'wrong floor order');
 check(meadow.width===game.width&&meadow.height===game.height,'misaligned terrain');
 const [l,top,k]=cam;
 function coverage(p,dx,dy,width,height){
   const bytes=g.getImageData((p.x+dx-l)*k,(p.y+dy-top)*k,width*k,height*k).data;
   let clear=0,opaque=0,partial=0;
   for(let i=3;i<bytes.length;i+=4){
     if(bytes[i]===255)opaque++;else if(!bytes[i])clear++;else partial++
   }
   return {clear,opaque,partial}
 }
 const body=coverage(hero,-12,-79,24,33);
 check(body.opaque>450,'hero fails to cover the guides');
 const field=coverage(hero,-210,30,420,130);
 check(field.clear>field.opaque&&field.opaque>0&&field.partial>0,'missing grass coverage');
 return {rates,paired:true,paused:true,body,field}
}
(async()=>{
 const file=path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html'));
 const url=pathToFileURL(file).href+'?duel=a';
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const page=await browser.newPage({offline:true}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const setting=()=>page.evaluate(()=>[$('showRanges').checked,localStorage.getItem('pixelz.arena.rangeHints')]);
   await page.goto(url);await page.evaluate(prepare);
   assert.deepEqual(await setting(),[false,null]);
   await page.keyboard.press('t');assert.deepEqual(await setting(),[true,'1']);
   await page.goto(url+'&etherDebug=1');await page.evaluate(prepare);
   assert.deepEqual(await setting(),[true,'1']);
   const result=await page.evaluate(trials);
   await page.keyboard.press('t');assert.deepEqual(await setting(),[false,'0']);
   assert(await page.evaluate(()=>{
     const empty=()=>!$('enemyRanges').querySelector('path');
     const cleared=empty();update(.05);return cleared&&empty()
   }),'toggle left guides on screen');
   await page.reload();await page.evaluate(prepare);assert.deepEqual(await setting(),[false,'0']);
   await page.goto(url+'&ranges=1');await page.evaluate(prepare);
   assert.deepEqual(await setting(),[true,'0']);
   await page.keyboard.press('h');
   assert(await page.locator('#rangeLegend').isVisible(),'missing guide legend');
   await page.keyboard.press('h');
   assert.deepEqual(errors,[]);console.log('Range guides OK',result)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
