// Pan the camera over a frozen scene. A shifted pillar and the grass below
// it must retain their texels, including at fractional world-to-device zoom.
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function compare(){
 cancelAnimationFrame(loopId);
 // Read only after both patches are submitted. Reading the source between
 // calls would flush WebKit's pending draw and mask a shared-buffer bug.
 const canvas=document.createElement('canvas');
 canvas.width=768;canvas.height=384;
 const ctx=canvas.getContext('2d');
 let copies=0;
 for(let frame=0;frame<30;frame++){
   update(0);
   ctx.clearRect(0,0,768,384);
   for(let i=0;i<2;i++){
     const x=hero.x+(i?150:-150)+frame*2,y=hero.y+frame;
     ctx.setTransform(2,0,0,2,192+i*384-2*x,192-2*y);
     Turf.foreground(ctx,x,y);
   }
   ctx.resetTransform();
   const a=ctx.getImageData(112,136,160,100).data,b=ctx.getImageData(496,136,160,100).data;
   if(!a.some(Boolean)||!b.some(Boolean))throw Error('missing grass');
   if(a.every((v,i)=>v===b[i]))copies++
 }
 const move=Duel.camera;
 let dx=0,dy=0;
 Duel.camera=(...args)=>{
   const [x,y]=move(...args);
   return [x+dx,y+dy]
 };
 const rock=Duel.pillars[3];
 const frame=()=>{
   update(0);
   const [l,t,k]=cam;
   const x=Math.round((rock.x-l)*k),y=Math.round((rock.y-t)*k);
   const w=Math.round(200*k),h=Math.round(160*k);
   const image=g.getImageData(x-Math.round(115*k),y-Math.round(130*k),w,h);
   return {data:image.data,w,h,k}
 };
 const first=frame();
 const errors=[];
 for(const d of [[1,0],[0,1],[3,5],[-4,-9],[0,0]]){
   [dx,dy]=d;
   const {data,w,h,k}=frame();
   let grass=0,stone=0,ng=0,ns=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=4*(y*w+x);
     const error=Math.abs(data[i+1]-first.data[i+1]);
     if(x/k<65){grass+=error;ng++}
     if(x/k>90&&x/k<140&&y/k>35&&y/k<120){stone+=error;ns++}
   }
   errors.push([grass/ng,stone/ns])
 }
 return {copies,k:first.k,errors}
}
(async()=>{
 const browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   for(const deviceScaleFactor of [2,3]){
     const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor});
     await page.goto(pathToFileURL(process.argv[2]||'dist/index.html').href+'?duel=c');
     await page.evaluate(()=>arenaReady);
     await page.tap('#skipArena');
     await page.tap('#full');
     await page.waitForFunction(()=>game.width===844*devicePixelRatio);
     const r=await page.evaluate(compare);
     console.log(deviceScaleFactor,JSON.stringify(r));
     assert.equal(r.copies,0,'foreground turf reused across objects');
     for(const [grass,stone] of r.errors){
       assert(grass<.1, "grass shifted during pan: "+grass);
       assert(stone<.1, "pillar shifted during pan: "+stone)
     }
     await page.close();
   }
 }finally{await browser.close()}
})();
