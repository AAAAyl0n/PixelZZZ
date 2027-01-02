// Silver grass. Each stand has its own spread and prevailing lean. The
// same stems, blades and seed heads are reused across all five sun levels.
const StreamReeds=(()=>{
 const S=StreamArt.step,{sin,round,floor,min,max,abs}=Math;
 const sheets=[];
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
 function build(seed,light){
   let state=37619+seed*957;
   const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
   const rnd=n=>floor(random()*n);
   const count=4+seed%3,spread=8+rnd(2),lean=seed%2?-1:1;
   const h=heights[seed],half=spread+14,w=2*half;
   const canvas=document.createElement('canvas');
   canvas.width=w*5;canvas.height=h;
   const ctx=canvas.getContext('2d');
   const [root,tip,silk]=shades[light>>1].map((c,i)=>light%2?mix(c,shades[1+(light>>1)][i],.5):c);
   const straw=mix(tip,silk,.4);
   const glint=mix(silk,[255,249,205],.06);
   const ramp=end=>Array.from({length:4},(_,i)=>rgba(mix(root,end,i/3),0));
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
     const color=[rgba(straw),rgba(mix(tip,silk,exposed?.55:.25),239),
       rgba(exposed?silk:mix(tip,silk,.58),exposed?255:213),rgba(exposed?glint:silk)];
     stems.push({x,y,length,dx,d,rows,tone,color})
   }
   const image=ctx.createImageData(w,h),bits=new Uint32Array(image.data.buffer);
   // Bend at the base. The short blades travel less than the tallest ears.
   function stem({x,y,length,bend,tone},reach){
     const blade=bend!==undefined;
     const n=max(length,2*abs(reach));
     for(let j=0;j<=n;j++){
       const u=j/n;
       const px=half+x+round(reach*u*u);
       const py=y-round(length*u-(blade?bend*u*u*u:0));
       const t=min(1,u*tone+.07);
       const a=blade?round(80+u*97):round(150+u*105);
       const c=(blade?leafColor:stemColor)[round(t*3)]|(a<<24);
       const k=py*w+px;
       if(!bits[k]||!blade||(bits[k]>>>24)<a)bits[k]=c;
       if(blade&&u>.1&&u<.65&&!bits[k+1])bits[k+1]=leafColor[round(t*2)]|(88<<24)
     }
   }
   for(let pose=0;pose<5;pose++){
     bits.fill(0);
     const wind=pose-2;
     for(const b of blades)stem(b,b.dx+wind*.5);
     for(const s of stems){
       s.reach=s.dx+round(wind*min(1,s.length/18));
       stem(s,s.reach)
     }
     for(const {x,y,reach,d,length,rows,color} of stems){
       const u=half+x+reach,v=y-length-rows.length+1;
       for(let j=0;j<rows.length;j++){
         const row=rows[j];
         for(let i=0;i<row.length;i++){
           if(row[i]!=='.')bits[(v+j)*w+u+i*d]=color[row[i]]
         }
       }
     }
     ctx.putImageData(image,w*pose,0)
   }
   function draw(g,x,y,t=0){
     const phase=x*.008-y*.013;
     const pose=2+round(1.4*sin(1.75*t-phase)+.55*sin(3.1*t-phase+seed*2));
     g.drawImage(canvas,w*pose,0,w,h,x-half*S,y-h*S,w*S,h*S)
   }
   return {width:w*S,height:h*S,draw}
 }
 function make(seed,light){
   return sheets[seed*5+light]??=build(seed,light)
 }
 return {make}
})();
