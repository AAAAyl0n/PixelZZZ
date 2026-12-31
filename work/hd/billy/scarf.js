// Drag follows travel, including backpedalling. The knot follows the coat.
function billyDrag(tx,ty,w,fast,dash){
 const speed=w*(.17+.25*fast);
 const pull=speed+(.69-speed)*dash;
 return [-tx*pull,-ty*pull];
}
// The four hinges, depth, collar offset and drape are integrated only in
// physics ticks. Poses, muzzle queries and afterimages read a snapshot.
function billyTrail(state,a,dt,turnRate=0){
 const [x,z]=billyDrag(state.mx,state.my,a.stride||0,a.sprintBlend||0,a.act==='dash'?1:0);
 // Four depth, four twist and four lateral samples, root to hem.
 const angles=state.scarf??=Array(12).fill(0);
 const rates=state.scarfRates??=Array(12).fill(0);
 const twist=.49*Math.tanh(turnRate/7.5);
 function spring(i,target,freq,damping,h){
   rates[i]+=h*freq*((target-angles[i])*freq-2*damping*rates[i]);
   angles[i]+=h*rates[i];
   if(Math.abs(target-angles[i])+Math.abs(rates[i])<.0002){
     angles[i]=target;rates[i]=0;
   }
 }
 for(let left=dt;left>0;left-=1/120){
   const h=Math.min(left,1/120);
   for(let i=0;i<4;i++){
     spring(i,i ? .83*angles[i-1]+.17*z : z+.24*(z-angles[2]),37-6*i,.75-.11*i,h);
     spring(4+i,i ? .87*angles[3+i]+.13*twist : twist,35-5*i,.84-.10*i,h);
     spring(8+i,i ? .83*angles[7+i]+.17*x : x+.24*(x-angles[10]),37-6*i,.75-.11*i,h);
   }
 }
}
