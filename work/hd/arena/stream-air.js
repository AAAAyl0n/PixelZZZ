// Thin cool mist in the shadows and a broad warm shaft above the reed bed.
const StreamAir=(()=>{
 const {step:S,snap,local}=StreamArt;
 const {floor,sin,cos}=Math;
 const dust=Array.from({length:88},(_,i)=>({x:(i*433)%2048,y:(i*727)%2048,phase:i*2.415}));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 // Integrate a few shafts projected along the terrain light vector into
 // a single translucent sheet. Only the drift and intensity change live.
 let mask,shafts;
 function skylight(){
   const c=document.createElement('canvas');c.width=354;c.height=335;
   const ctx=c.getContext('2d'),data=ctx.createImageData(c.width,c.height);
   const beams=[[-230,54,.079],[-119,14,.063],[-62,26,.102],[0,78,.137],[107,12,.06],[166,44,.10],[300,60,.04]];
   for(let j=0,k=0;j<c.height;j++)for(let i=0;i<c.width;i++,k+=4){
     const x=i*S-680,y=j*S-568,ray=x+y*.46;
     const depth=Math.max(0,1-(y/566)**2);
     let amt=0;
     for(const [offset,width,power] of beams){
       const u=(ray-offset)/(width*(1+y*.0007));
       amt+=power*Math.max(0,1-u*u)**2
     }
     amt*=depth*depth*Math.min(1,i/20,(c.width-i)/20);
     data.data[k]=255;data.data[k+1]=241;data.data[k+2]=185;data.data[k+3]=Math.round(amt*255)
   }
   ctx.putImageData(data,0,0);
   return c
 }
 function draw(g,l,top,w,h,clock){
   const t=reduced.matches?0:clock;
   g.save();
   const cx=l+w/2,cy=top+h/2;
   shafts??=skylight();
   const period=StreamArt.period,origin=191+sin(t*.26)*33;
   g.globalAlpha=.86+.13*sin(t*.77);g.imageSmoothingEnabled=true;
   for(let x=origin+period*Math.ceil((l-origin-shafts.width*S)/period);x<l+w;x+=period){
     for(let y=-426+period*Math.ceil((top+426-shafts.height*S)/period);y<top+h;y+=period)
       g.drawImage(shafts,x,y,shafts.width*S,shafts.height*S)
   }
   for(const m of dust){
     const a=m.phase+t*.81,x=snap(cx+local(m.x+51*sin(a*.3)-cx)),y=snap(cy+local(m.y+29*cos(a*.45)-cy));
     if(x<l||x>l+w||y<top||y>top+h)continue;
     const sun=Stream.floor.light[StreamFloor.index(floor(x/2),floor(y/2))]/255;
     g.fillStyle='#f2e3ad';g.globalAlpha=(.31+.27*sin(a*1.6))*(.26+.74*sun);
     g.fillRect(x,y,S,S)
   }
   if(!mask){
     mask=document.createElement('canvas');mask.width=mask.height=384;
     const c=mask.getContext('2d'),gradient=c.createRadialGradient(190,182,60,192,192,264);
     gradient.addColorStop(0,'#030d1900');gradient.addColorStop(.48,'#05101c1a');
     gradient.addColorStop(.84,'#02091854');gradient.addColorStop(1,'#000916ac');
     c.fillStyle=gradient;c.fillRect(0,0,384,384)
   }
   g.globalAlpha=1;g.imageSmoothingEnabled=true;
   g.drawImage(mask,l,top,w,h);
   g.restore()
 }
 return {draw}
})();
