// Drag follows travel, including backpedalling. The knot follows the coat.
function billyDrag(tx,ty,w,fast,dash){
 const speed=w*(.17+.25*fast);
 const pull=speed+(.69-speed)*dash;
 return [-tx*pull,-ty*pull];
}
function billyKnot(dx,dy){
 const back=-Math.max(-1,Math.min(1,dx*1.36));
 return [back*(4.3+1.85*Math.max(dy,0))-(dy<-.95?1:0),back];
}
// The four hinges, depth, collar offset and drape are integrated only in
// physics ticks. Poses, muzzle queries and afterimages read a snapshot.
function billyTrail(state,a,dt,turnRate=0){
 const [x,z]=billyDrag(state.mx,state.my,a.stride||0,a.sprintBlend||0,a.act==='dash'?1:0);
 const phi=a.d*Math.PI/4;
 const [knot,back]=billyKnot(Math.cos(phi),Math.sin(phi));
 // The original eight channels also serve the hand-painted outfit. The
 // deeper folds need the same drag in the other ground-plane direction,
 // and their own delayed response to rotation of the shoulders.
 const angles=state.scarf??=[0,0,0,0,0,knot,back,0,...Array(12).fill(0)];
 const rates=state.scarfRates??=Array(20).fill(0);
 const twist=.49*Math.tanh(turnRate/7.5);
 function spring(i,target,freq,damping,h){
   rates[i]+=h*freq*((target-angles[i])*freq-2*damping*rates[i]);
   if(i===5)rates[i]=Math.max(-108,Math.min(108,rates[i]));
   angles[i]+=h*rates[i];
   if(Math.abs(target-angles[i])+Math.abs(rates[i])<.0002){
     angles[i]=target;rates[i]=0;
   }
 }
 for(let left=dt;left>0;left-=1/120){
   const h=Math.min(left,1/120);
   // A turning collar first pulls one end of the cloth sideways. The hem
   // retains its momentum instead of jumping to the other side of the body.
   spring(5,knot,37,.96,h);
   spring(6,back,20,.83,h);
   const tug=.38*Math.tanh(rates[5]/55);
   const inertia=.24*(x-angles[2]);
   for(let i=0;i<4;i++){
     const target=i===0?x+inertia-tug:.83*angles[i-1]+.17*x;
     spring(i,target,37-6*i,.75-.11*i,h);
   }
   spring(4,z,21,.69,h);
   for(let i=0;i<4;i++){
     spring(8+i,i ? .83*angles[7+i]+.17*z : z+.24*(z-angles[10]),37-6*i,.75-.11*i,h);
     spring(12+i,i ? .87*angles[11+i]+.13*twist : twist,35-5*i,.84-.10*i,h);
     spring(16+i,i ? .83*angles[15+i]+.17*x : x+.24*(x-angles[18]),37-6*i,.75-.11*i,h);
   }
 }
 // Let the free end resist the short shoulder recoil, then follow it back.
 const age=Math.min(...state.ages);
 angles[7]=age<.15?Math.cos(phi)*Math.sin(age*42)*(1-age/.15)*state.up:0;
}
function billyScarf(put,neck,dx,dy,tx,ty,w,fast,lift,phase,lag,t=0){
 const part=Parts.b_scarf;
 const [drag,z]=billyDrag(tx,ty,w,fast,lift),rear=dy<-.3;
 const [knot,side]=billyKnot(dx,dy),back=lag?.[6]??side;
 const at=[neck[0]+(lag?.[5]??knot),neck[1]+.28-.4*dy];
 const strip=put(rear?11.18:-13,'scarf',at);
 put(11.35,'wrap',[neck[0]-.52*dx,neck[1]+.57],dx<0?-1:1);
 // The upper fold lies against the jacket. A subtle breath reaches the hem
 // at rest, while stride-driven waves lag progressively down the length.
 const chain=[],last=part.w-1,top=part.p[1];
 const wave=phase*2*Math.PI,flutter=w*(.14+.25*fast)*(1-.45*lift);
 let x=0,y=0,minX=0,maxX=0,minY=0,maxY=0;
 for(let i=0;i<=last;i++){
   const u=i/Math.max(1,last),v=u*3,j=Math.min(2,Math.floor(v));
   const axis=lag?lag[j]+(lag[j+1]-lag[j])*(v-j):drag;
   const fold=back*(.54*(1-u)**2+.033)-(dy<-.95?.085:0);
   const air=(1-.72*w)*u*(.112*Math.sin(t*2.74-2.1*u)+.056*Math.sin(t*4.2-3.8*u));
   const ripple=flutter*(.14+.86*u)*(Math.sin(wave-4.1*u)+.43*Math.sin(2*wave-6*u+.9));
   const bend=fold+axis*(.8+.38*u)+air+ripple+.14*u*(lag?.[7]??0);
   const a=Math.abs(bend)<1?bend:Math.sign(bend)*(1+.34*Math.tanh((Math.abs(bend)-1)/.34));
   const b=(lag?.[4]??z)*(.78+.35*u)+.21*ripple;
   const stepX=Math.sin(a),stepY=Math.cos(a)*(Math.cos(b)+.34*Math.sin(b));
   const norm=Math.hypot(stepX,stepY),ux=stepX/norm,uy=stepY/norm;
   if(i){x+=stepX;y+=stepY}
   minX=Math.min(x,minX);maxX=Math.max(x,maxX);
   minY=Math.min(y,minY);maxY=Math.max(y,maxY);
   chain.push({x,y,ux,uy});
 }
 // Rasterise in native pixels. Looking up the nearest point of the curved
 // centreline preserves painted folds and avoids gaps on steep segments.
 const pad=Math.max(top,part.h-top)+1;
 const x0=Math.floor(minX)-pad,y0=Math.floor(minY)-pad;
 const width=Math.ceil(maxX)-x0+pad+1,height=Math.ceil(maxY)-y0+pad+1;
 const colors=new Uint32Array(width*height);
 // Keep the same woven edge on the same side as the cloth crosses vertical.
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
   let best=pad*pad,index=-1;
   for(let j=0;j<chain.length;j++){
     const a=chain[j],x=col+x0-a.x,y=row+y0-a.y;
     const dist=x*x+y*y;
     if(dist<best){index=j;best=dist}
   }
   if(index<0)continue;
   const a=chain[index],xx=col+x0-a.x,yy=row+y0-a.y;
   const along=xx*a.ux+yy*a.uy;
   if((!index&&along<-.5)||(index===last&&along>.5))continue;
   const sy=top+Math.round(yy*a.ux-xx*a.uy);
   if(sy>=0&&sy<part.h)colors[row*width+col]=part.v[sy*part.w+index];
 }
 strip.pixels={w:width,h:height,v:colors,p:[-x0,-y0]};
}
