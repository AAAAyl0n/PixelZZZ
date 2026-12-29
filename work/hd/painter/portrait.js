// Use the same framing for the hero switcher in both views. Fit the
// visible pixels, even when a custom head has extra canvas around it.
function drawHeadIcon(canvas,{w,h,v},pixels=v){
 let x0=w,y0=h,x1=-1,y1=-1;
 pixels.forEach((c,i)=>{
   if(!c)return;
   const x=i%w,y=Math.floor(i/w);
   x0=Math.min(x0,x);x1=Math.max(x1,x);
   y0=Math.min(y0,y);y1=Math.max(y1,y);
 });
 const width=x1-x0+1,height=y1-y0+1;
 // Leave space for the taller ears without reducing all cells to 1x
 // whenever a head grows beyond 16 rows. CSS fixes the display size.
 // A 26px-wide slot has room for 30px of height. Give the ears that
 // space before scaling down an exceptionally tall custom sprite.
 canvas.width=Math.max(2,Math.round(width*32/15),2*Math.ceil(height*26/30));
 canvas.height=Math.max(canvas.width,height*2);
 if(x1<0)return;
 const g=canvas.getContext('2d'),ox=Math.floor(canvas.width/2)-width,oy=Math.floor(canvas.height/2)-height;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const c=pixels[y*w+x];if(!c)continue;
   g.fillStyle='#'+(c&0xffffff).toString(16).padStart(6,'0');
   g.fillRect(ox+(x-x0)*2,oy+(y-y0)*2,2,2);
 }
}
