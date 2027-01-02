// Near-bank trees are painted directly at the stream's native resolution.
// No contour pass: an irregular, cool silhouette frames the lit stream.
const StreamTrees=(()=>{
 const S=StreamArt.step;
 const {min,max,sin,round:R,abs}=Math;
 // Retain the original colour anchors. Intermediate values follow the
 // same hue shifts as the faces turn away from the sun.
 function palette(values){
   const steps=3,last=(values.length-1)*steps;
   const ramp=Uint32Array.from({length:last+1},(_,i)=>{
     const j=min(values.length-2,Math.floor(i/steps)),a=values[j],b=values[j+1],f=i/steps-j;
     const channel=shift=>R((a>>shift&255)*(1-f)+(b>>shift&255)*f);
     return 0xff000000|channel(16)|(channel(8)<<8)|(channel(0)<<16)
   });
   return value=>ramp[min(last,max(0,R(value*steps)))]
 }
 // Three depths of the same cool fir. The lighter family belongs to the
 // trees behind the bank, where the lower branches pick up blue mist.
 const needles=[
   [0x081419,0x0b1b20,0x11242c,0x172f39,0x203b46,0x2b4853,0x395662],
   [0x081516,0x0c1e1e,0x122825,0x19342e,0x23423c,0x2f5048,0x416258],
   [0x15292b,0x1b3434,0x233d3b,0x2e4946,0x395753,0x44635d,0x58746a]
 ].map(palette);
 const bark=palette([0x09171b,0x0d1b1e,0x112122,0x192728,0x22302d]);
 const cache=[];
 function make(seed=1){
   if(cache[seed])return cache[seed];
   const spruce=seed<=8;
   const [w,h,depth]=[
     [102,174,0],[116,190,1],[76,139,2],[82,146,0],
     [108,182,0],[120,197,1],[82,135,1],[94,160,2],
     [128,120],[128,120]
   ][seed-1];
   const ox=w/2,oy=h-(spruce?6:9);
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const ctx=c.getContext('2d'),image=ctx.createImageData(w,h);
   const pixels=new Uint32Array(image.data.buffer);
   const leaf=needles[depth];
   let state=seed*13607;
   function rand(){
     state=Math.imul(state,1664525)+1013904223|0;
     return (state>>>0)/4294967296
   }
   const jitter=a=>(rand()*2-1)*a;
   function dot(x,y,p){
     x=R(x)+ox;y=R(y);
     if(x>0&&x<w-1&&y>0&&y<h-1)pixels[y*w+x]=p<0?bark(-p-1):leaf(p-1)
   }
   // Draw the swept ends and forked undersides of each bough directly
   // on the pixel grid. A lifted tip breaks the descending silhouette.
   function conifer(){
     const loose=seed===4||seed===7||seed===8;
     const center=y=>R(sin(y*.059+seed)*.62+(1-y/oy)*(seed%3-1)*2);
     function plane(color,x,y,width,height,points){
       const xs=[],p=[];
       let top=h,bottom=0;
       for(let i=0;i<points.length;i+=2){
         const a=R(x+width*points[i]/32),b=R(y+height*points[i+1]/20);
         p.push(a,b);top=min(top,b);bottom=max(bottom,b)
       }
       // Let the dark socket at the trunk give way to a lit upper plane,
       // then reflected sky on the hanging tips. Use the same falloff
       // across overlapping facets, including the small forward sprays.
       const climb=y/oy;
       const sky=(depth===2?.64:.25)*climb-.57*max(0,1-climb/.32);
       const slope=1/max(1,bottom-top);
       for(let v=top;v<=bottom;v++){
         xs.length=0;
         for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
           const a=p[i+1],b=p[j+1];
           if((a>v)!==(b>v))xs.push(R(p[i]+(p[j]-p[i])*(v-a)/(b-a)))
         }
         xs.sort((a,b)=>a-b);
         const light=color*.84+.22+sky+(.5-(v-top)*slope)*.82;
         for(let j=1;j<xs.length;j+=2)for(let u=xs[j-1];u<=xs[j];u++){
           const outward=min(1,abs(u-x)/max(4,abs(width)));
           dot(u,v,1+max(0,light+outward*.59))
         }
       }
     }
     // Contours of three different sweeping side branches. Nested polygons
     // carry the shadow, broad upper face and the much smaller rim.
     const sprays=[
       [0,0,6,0,13,4,12,2,17,6,22,7,25,6,24,8,29,9,32,8,31,11,28,13,30,13,25,16,20,15,20,17,16,16,12,14,9,16,5,12,0,10],
       [0,0,6,0,10,3,13,3,17,7,24,9,27,8,26,10,32,12,29,15,24,16,23,19,18,17,20,20,14,18,12,15,10,17,6,13,2,13,0,9],
       [0,1,4,0,12,6,14,4,16,7,22,9,27,10,32,9,31,13,28,16,26,15,27,18,22,17,20,19,14,17,12,13,11,16,7,14,0,10]
     ];
     function side(x,y,w,b,i){
       const sun=w<0?0:1;
       const lean=jitter(.26)+.10;
       const leaf=(k,p)=>plane(k,x,y,w,b,p.map((v,j)=>j%2?v+p[j-1]*lean*.54:v));
       leaf(0,sprays[i]);
       leaf(1,[0,2,8,3,15,7,22,9,30,11,27,14,21,13,23,15,17,14,13,11,12,14,8,12,5,10,1,9]);
       leaf(2+sun,[1,2,6,1,15,6,23,9,26,9,24,11,21,11,23,13,16,11,12,9,13,11,8,9,5,6,1,5]);
       leaf(2,[6,5,14,10,15,14,13,12,9,12,6,9]);
       leaf(3+sun,[7,3,13,5,18,8,21,8,21,10,14,9,12,7,9,6]);
       if(i!==1)leaf(3,[22,8,27,9,31,9,27,11,24,10]);
       // Forked secondary tips interrupt the lower contour. They sit
       // under the next bough, never as loose single-pixel highlights.
       if(abs(w)>14){
         if(i!==1){
           leaf(1,[14,9,20,12,26,14,25,18,23,17,22,20,19,19,16,15]);
           leaf(2,[15,9,22,13,23,16,20,15,20,17,17,14]);
           leaf(2+sun,[17,11,20,12,21,14,19,14])
         }else{
           leaf(1,[18,11,24,12,31,15,29,16,30,18,25,17,25,19,22,18]);
           leaf(2,[20,11,25,12,28,16,24,15,21,14])
         }
         leaf(1,[10,12,15,14,16,18,13,17,12,20,10,17]);
         if(i===2)leaf(2,[18,8,21,5,21,7,24,6,22,10])
       }
     }
     function cascade(x,y,dx,dy,r,tone){
       // A forward-facing spray hangs across the gap between side limbs.
       const ray=(k,p)=>{
         const q=[];
         for(let i=0;i<p.length;i+=2){
           const f=p[i+1]/20;
           q.push(dx*f+p[i]*r/8+(dx<0?-1:1)*sin(f*3.14)*r*.14,p[i+1])
         }
         plane(k,x,y,32,dy,q)
       };
       ray(0,[0,0,4,4,3,6,7,11,6,12,8,17,3,15,4,19,0,17,-1,20,-5,16,-5,13,-8,15,-6,9,-3,5,-3,3]);
       ray(tone,[0,0,4,5,3,6,6,11,4,11,5,15,1,13,0,17,-2,15,-3,11,-6,13,-4,7,-2,5]);
       ray(tone+1,[0,1,2,4,1,5,3,9,2,12,0,10,-1,14,-2,11,-1,7,-2,7]);
       ray(tone+2,[0,3,1,6,1,10,-1,8])
     }
     for(let y=2;y<=oy+2;y++){
       const x=center(y),r=y<oy*.62?1:y<oy-4?1.5:2.5;
       for(let j=-R(r);j<=R(r);j++)dot(x+j,y,-1-(j<0?.25:j===1?2.45:1.3))
     }
     const tiers=loose?
       [[8,5,6,6],[18,11,10,11],[30,16,18,14],[44,23,21,16],[61,27,30,18],[80,33,37,19],[103,40,39,22]]:
       [[7,5,5,6],[14,9,8,11],[24,12,16,14],[36,20,18,17],[50,26,28,19],[66,33,29,21],[83,36,40,22],[101,43,39,25],[121,44,46,24]];
     const sy=oy/155,sx=(w*.5-4)/47;
     for(let i=tiers.length-1;i>=0;i--){
       const [offset,left,right,drop]=tiers[i],y=R(sy*offset+jitter(1.4)),x=center(y);
       const dy=sy*drop,tilt=jitter(.22),d=seed%2?-1:1;
       const reach=(left+right)*.5*sx,r=1.05+reach*.17;
       if(!loose){
         cascade(x,y+1,-reach*.19,dy*1.36,r*1.15,1);
         cascade(x,y,reach*.37,dy*1.22,r*1.14,1)
       }
       side(x,y-1,-left*sx*(1+jitter(.06)),dy*(1+tilt),(i+seed)%3);
       side(x,y+1,right*sx*(1+jitter(.06)),dy*(1-tilt),(i*2+seed+1)%3);
       const bend=sin(i*2.3+seed)*.22;
       if(i>1&&i<tiers.length-1&&((i+seed)%3===0||!loose)){
         const dir=(i+seed)%2?1:-1;
         cascade(x,y,reach*dir*.78,dy*.85,r*.71,1)
       }
       cascade(x,y,reach*(-.58+bend),dy*(1.09+tilt),r,2);
       cascade(x,y,reach*(.55+bend),dy*(1.04-tilt),r*.97,3);
       if(!loose||i%2) cascade(x,y-1,reach*(bend+d*.14),dy*1.12,r*.78,2)
     }
     const x=center(3);
     cascade(x,4,seed%2?1:-1,10,2,1);
     side(x,10,-5,7,0);side(x,9,4,8,1);
     for(let i=2;i<13;i++){
       const a=R((i-2)*.22);
       for(let j=-a;j<=a;j++)dot(x+j,i,j>0?2.9:2.2)
     }
   }
   if(spruce)conifer();
   else StreamMaples.paint(pixels,w,ox,seed===10);
   ctx.putImageData(image,0,0);
   function draw(g,x,y,t){
     g.save();g.imageSmoothingEnabled=false;
     g.drawImage(c,x-ox*S,y-oy*S,w*S,h*S);
     g.restore()
   }
   return cache[seed]={width:w*S,height:h*S,draw,frame:c}
 }
 return {make}
})();
