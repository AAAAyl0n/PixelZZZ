// Silver grass. Each stand has its own spread and prevailing lean. The
// same stems, blades and seed heads are reused across all five sun levels.
const StreamReeds=(()=>{
 const S=StreamArt.step,{sin,round,floor,min,max,abs}=Math;
 const sheets=[],edits=[];
 const mix=(a,b,f)=>a.map((v,i)=>round(v*(1-f)+b[i]*f));
 const rgba=([r,g,b],alpha=255)=>r|(g<<8)|(b<<16)|(alpha<<24);
 const shades=[
   [[32,52,52],[88,105,92],[107,122,103]],
   [[74,81,57],[141,150,104],[176,174,126]],
   [[106,116,72],[185,186,123],[234,223,158]]
 ];
 // Open sprays, heavy nodding tips and young upright heads. Each sprays
 // outward from the bottom-left cell, mirrored on left-facing stems.
 const sprays=[
   ['....33','...2222','..22','..2','.22.22','.11222','.21','11.22','.12','0'],
   ['.....332','...33...2','..2..32','.2..2..2','.112','121..332','11.22...1','02','0'],
   ['...3','..2..3','..3.2','.22.3','.1.2..2','.122.2','122.2','11.2','012','0'],
   ['......33','....32..22','...3..3..2','..2..2.22','.22.2....1','.12.32','1122..2','02'],
   ['....3','...3.2','..2...3','..2.22','.122...2','.22..32','11222','01','0'],
   ['....332','...2...2','..3..33.1','.22.2..2','.122','112.32','01.2..2','02']
 ];
 const heights=[36,29,25,38,31,35,26,40,32,28,39,33];
 // The central five frames retain the wind cycle. A force pointing
 // into the screen needs more foreshortening and fewer lateral poses.
 const radius=[6,4,3,2],centers=[];
 let frames=0;
 for(const n of radius){centers.push(frames+n);frames+=2*n+1}
 function build(seed,light,single=false){
   let state=37619+seed*957;
   const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
   const rnd=n=>floor(random()*n);
   const count=4+seed%3,spread=8+rnd(2),lean=seed%2?-1:1;
   const edit=!single&&edits[seed];
   const h=heights[seed],rest=spread+14,cols=2*rest;
   // New pixels can extend to either edge of the editor's frame. Only
   // allocate their full sweep when a player actually adds to the outline.
   const half=single?rest:rest+3+(edit?.extra.length?Math.ceil(.26*h):0),w=2*half;
   const anchors=new Uint8Array(frames);
   const canvas=document.createElement('canvas');
   canvas.width=single?w:w*frames;canvas.height=h;
   const ctx=canvas.getContext('2d');
   const [root,tip,silk]=shades[light>>1].map((c,i)=>light%2?mix(c,shades[1+(light>>1)][i],.5):c);
   const straw=mix(tip,silk,.4);
   const glint=mix(silk,[255,249,205],.06);
   const ramp=end=>Array.from({length:17},(_,i)=>rgba(mix(root,end,i/16),0));
   const leafColor=ramp(tip),stemColor=ramp(straw);
   const blades=[],stems=[];
   for(let i=0;i<14;i++){
     const x=rnd(2*spread)-spread,dx=(x<0?-1:1)*(2+rnd(8));
     const length=round(h*(.18+random()*.47));
     blades.push({x,y:h-1-rnd(4),dx,length,bend:rnd(5),tone:.37+random()*.6})
   }
   for(let i=0;i<count;i++){
     const f=i/(count-1)*2-1;
     const d=abs(f)>.7?Math.sign(f):rnd(4)?lean:-lean;
     const rows=sprays[rnd(sprays.length)];
     const x=round(f*spread),dx=d*(1+rnd(2));
     const top=1+round(h*(abs(f)*.12+random()*.22));
     const y=h-1-rnd(3),length=y-top-rows.length+1;
     const tone=.65+random()*.35;
     const exposed=i%3!==1;
     // Shade along the arch of the ear. The underside next to the stalk
     // stays near its colour, the sunlit crest keeps the pale silk.
     const neck=mix(root,straw,tone);
     const crest=exposed?glint:mix(tip,silk,.74);
     const colors=rows.map((row,j)=>{
       const high=1-j/(rows.length-1);
       return Array.from(row,ch=>{
         if(ch==='.')return 0;
         const u=min(1,high*.72+Number(ch)*.105);
         const alpha=round((exposed?212:184)+u*31);
         return rgba(mix(neck,crest,u),alpha)
       })
     });
     stems.push({x,y,length,dx,d,tone,colors})
   }
   const image=ctx.createImageData(w,h),bits=new Uint32Array(image.data.buffer);
   // Keep the resting pixel behind each visible sample until the pose
   // has been composited. Erasing a stem then clears its covered blades
   // as well, and a new colour never changes the original depth order.
   const uv=edit?new Uint16Array(w*h):null;
   // Bend at the base. The short blades travel less than the tallest ears.
   function stem({x,y,length,bend,tone,dx},reach,drop,origin){
     const blade=bend!==undefined;
     const n=max(length,Math.ceil(2*abs(reach)));
     const n0=max(length,2*abs(dx));
     for(let j=0;j<=n;j++){
       const u=j/n;
       const px=origin+x+round(reach*u*u);
       const py=y-round(length*u-drop*u*u-(blade?bend*u*u*u:0));
       const t=(u*u*(3-2*u)*.94+.06)*tone;
       const a=blade?round(80+u*97):round(150+u*105);
       const c=(blade?leafColor:stemColor)[round(t*16)]|(a<<24);
       const k=py*w+px;
       const top=!bits[k]||!blade||(bits[k]>>>24)<a,side=blade&&u>.1&&u<.65&&!bits[k+1];
       if(top)bits[k]=c;
       if(side)bits[k+1]=leafColor[round(t*10)]|(88<<24);
       if(uv){
         const q=round(u*n0)/n0;
         const row=y-round(length*q-(blade?bend*q*q*q:0));
         const index=row*cols+rest+x+round(dx*q*q);
         if(top)uv[k]=index;
         if(side)uv[k+1]=q>.1&&q<.65?index+1:index
       }
     }
   }
   for(let p=0;p<radius.length;p++)for(let side=-radius[p];side<=radius[p];side++){
     if(single&&(p||side))continue;
     bits.fill(0);
     const pose=centers[p]+side,wind=p?0:min(2,max(-2,side));
     const f=(side-wind)/4,press=p/3,sink=.22*f*f+.4*press;
     // Offset the tile instead of reserving blank space for both
     // directions. The same ground pixel remains the anchor in every pose.
     const origin=anchors[pose]=half-round(f*h*.24);
     for(const b of blades){
       const reach=b.dx+wind*.5+f*b.length*.39;
       stem(b,reach,sink*(b.length-b.bend),origin)
     }
     for(const s of stems){
       s.reach=s.dx+round(wind*min(1,s.length/18))+round(f*s.length*.47);
       s.drop=round(s.length*sink);
       stem(s,s.reach,s.drop,origin)
     }
     // Three integer shears pivot the seed head about its neck without
     // filtering the pixel art or punching gaps in the arch.
     for(const {x,y,reach,d,length,drop,colors,dx} of stems){
       const u=origin+x+reach,v=y-length+drop;
       for(let j=0;j<colors.length;j++){
         const row=colors[j],dy=colors.length-1-j;
         for(let i=0;i<row.length;i++)if(row[i]){
           const a=i*d+round(.33*f*dy),b=dy-round(.6*f*a);
           const px=u+a+round(.33*f*b),py=v-round(b*(1-.3*press));
           bits[py*w+px]=row[i];
           if(uv)uv[py*w+px]=(y-length-dy)*cols+rest+x+dx+i*d
         }
       }
     }
     if(edit){
       for(let k=0;k<bits.length;k++)if(bits[k])bits[k]=edit.paint.get(uv[k])??bits[k];
       // Paint beyond the original silhouette follows a shared bend
       // along its height. The root row stays planted in all 34 poses.
       for(const [index,c] of edit.extra){
         const y=floor(index/cols),z=h-1-y,q=z/(h-1);
         const px=origin+index%cols-rest+round(wind*q+f*z*.47);
         bits[(y+round(z*sink))*w+px]=c
       }
     }
     ctx.putImageData(image,single?0:w*pose,0)
   }
   return single?{canvas,bits}:{canvas,anchors,w,h,rest}
 }
 function frame(seed,light=2){
   return build(seed,light,true).canvas
 }
 function apply(seed,pixels){
   if(!pixels.size&&!edits[seed])return;
   if(pixels.size){
     const {bits}=build(seed,2,true),paint=new Map(),extra=[];
     for(const [index,argb] of pixels){
       const c=(argb&0xff00ff00)|((argb&255)<<16)|((argb>>>16)&255);
       if(bits[index])paint.set(index,c);
       else if(c)extra.push([index,c])
     }
     edits[seed]={paint,extra}
   }else edits[seed]=null;
   for(let light=0;light<5;light++){
     const sheet=sheets[seed*5+light];
     if(sheet)Object.assign(sheet,build(seed,light))
   }
 }
 function make(seed,light){
   const key=seed*5+light;
   if(sheets[key])return sheets[key].sprite;
   // Placed clumps keep their draw closure across edits and restores.
   const sheet=sheets[key]=build(seed,light);
   function draw(g,x,y,t=0,bend=0,press=0){
     const {canvas,w,h,anchors}=sheet;
     const phase=x*.008-y*.013;
     const wind=1.4*sin(1.75*t-phase)+.55*sin(3.1*t-phase+seed*2);
     let pose=centers[0]+round(wind);
     if(bend||press){
       const p=min(3,max(0,round(press*3))),r=radius[p];
       // Ease through the wind poses before the larger sideways bend.
       const drift=p?wind*.18:wind*max(0,1-5*abs(bend))+min(2,max(-2,bend*10));
       pose=centers[p]+min(r,max(-r,round(4*bend+drift)))
     }
     g.drawImage(canvas,w*pose,0,w,h,x-anchors[pose]*S,y-h*S,w*S,h*S)
   }
   return sheet.sprite={width:2*sheet.rest*S,height:sheet.h*S,draw}
 }
 return {make,frame,apply}
})();
