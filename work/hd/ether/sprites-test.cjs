'use strict';
// BROWSER=webkit node work/hd/ether/sprites-test.cjs [dist/index.html]
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const canvasPixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 const equal=(a,b)=>a.every((v,i)=>v===b[i]);
 // On WebKit, reading either source between draws can mask the bug.
 // First inspect the final output alone, with two distinct motions.
 const canvas=document.createElement('canvas');
 canvas.width=768;canvas.height=384;
 const ctx=canvas.getContext('2d');
 function compare(label,draw){
   let duplicates=0;
   for(let i=0;i<80;i++){
     ctx.clearRect(0,0,768,384);
     for(let j=0;j<2;j++)draw(192+384*j,250,j,i,.05+.14*i/80);
     const a=ctx.getImageData(32,100,320,180).data,b=ctx.getImageData(416,100,320,180).data;
     check(a.some(Boolean)&&b.some(Boolean),'missing '+label);
     if(equal(a,b))duplicates++
   }
   check(!duplicates,label+': identical final pixels on '+duplicates+'/80 frames');
   return duplicates
 }
 const duplicates=compare('fighters',(x,y,j,i)=>{
   if(!j)Rival.draw(ctx,x,y,i%8,'idle',.2,0,0,'plain',null,{species:'gravity'},true,{slot:0,arena:true});
   else Rival.draw(ctx,x,y,i%8,'run',i/80,0,0,'plain',null,{species:'ram'},true,{slot:1,arena:true})
 });
 compare('shards',(x,y,j,i,t)=>HeavyArt.crystal(ctx,{ax:1,ay:0},{x,y,index:j},t,true));
 compare('charge wake',(x,y,j,i,t)=>{
   const spec=EtherMoves.moves.ram;
   EtherFX.draw(ctx,{spec,hp:30,x,y,facing:0,angle:0,time:t+spec.start,travel:80,slot:0},!!j)
 });
 const original=Rival.draw,images=[];
 // Capture the actual drawImage sources at submission, then read them
 // again after depth sorting and compositing both enemies for this frame.
 Rival.draw=(g,...args)=>{
   const draw=g.drawImage;
   g.drawImage=function(tile,...dest){
     images.push({tile,pixels:canvasPixels(tile)});
     return draw.call(this,tile,...dest)
   };
   try{return original(g,...args)}finally{g.drawImage=draw}
 };
 let pairs=0;
 function verify(){
   images.length=0;update(0);
   check(images.length===2,'expected two fighters');
   const [a,b]=images;
   check(!equal(a.pixels,b.pixels),'identical enemy poses');
   check(images.every(({tile,pixels})=>equal(pixels,canvasPixels(tile))),'enemy artwork overwritten before frame end');
   pairs++
 }
 const start=Duel.targets();
 check(start.length===2&&start[1].jade,'expected pulse enemy');
 verify();
 // A change in depth ordering must not couple the two sources.
 for(const [i,v] of start.entries())Object.assign(v,{y:hero.y+(i?-56:56),act:i?'run':'idle',phase:.5});
 verify();
 $('etherealDuelC').click();
 for(const kind of ['duo','heavy']){
   $('quarryPair').value=kind;$('quarryPair').dispatchEvent(new Event('change'));
   Duel.debug.cast(0);
   for(let n=0;n<6;n++){clock+=.1;stepPlayer(.1);verify()}
 }
 Rival.draw=original;
 // Hold pose and lighting constant. A zero-charge variant still needs
 // an identifiable patch of turquoise in back and side views.
 let minimum=Infinity;
 Rival.setForm('normal');
 for(let d=0;d<8;d++)for(const act of ['idle','run','hit']){
   const args=[d,act,.25,.6,0,'plain',null];
   const a=new Uint32Array(Rival.raster(...args,null).buffer);
   const b=new Uint32Array(Rival.raster(...args,{jade:EtherPulse.init()}).buffer);
   let count=0;
   for(let i=0;i<a.length;i++)if(a[i]!==b[i])count++;
   minimum=Math.min(minimum,count)
 }
 check(minimum>=24,'pulse variant hard to identify: '+minimum);
 return {duplicates,pairs,minimum}
}
(async()=>{
 const b=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:3}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?etherDebug=1');
   await p.tap('[data-choice="silver"]');
   console.log(await p.evaluate(trials));assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
