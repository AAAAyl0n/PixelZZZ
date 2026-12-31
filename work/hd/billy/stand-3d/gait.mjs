// Local Y is up, +Z forward. One cycle starts with right heel contact.
// Travel is in model units. On the loaded part of the step the ankle
// retreats at the speed of the arena, so the planted foot stays put.
const walkRate=266/(3.4*.919*2.60),runRate=399/(3.4*.919*3.40);
const step=(velocity,zero,t)=>velocity*(zero-t);
// phase, travel, sole clearance, toe pitch, knee recovery, toe-off
// Roll from the heel to the toe before lifting. The travel keys account
// for the shorter ground projection of the tilted boot at each end.
const walk=[
 [0,5.48,0,-.21,0,0],
 [.055,step(walkRate,.181,.055)-.10,0,-.05,0,0],
 [.103,step(walkRate,.181,.103),0,0,0,0],
 [.252,step(walkRate,.181,.252),0,0,0,.08],
 [.333,step(walkRate,.181,.333)+.29,0,.13,.018,.46],
 [.405,-6.30,0,.38,.11,.89],
 [.468,-6.81,.04,.59,.28,1],
 [.545,-5.45,.52,.65,.53,.62],
 [.645,-2.66,1.17,.43,.91,.25],
 [.751,1.04,1.31,.12,1,.07],
 [.869,4.95,.76,-.17,.58,0],
 [.936,6.25,.29,-.306,.18,0]
];
const run=[
 [0,5.28,0,-.14,0,0],
 [.052,step(runRate,.15,.052),0,0,0,0],
 [.147,step(runRate,.15,.147),0,0,0,.05],
 [.233,step(runRate,.15,.233)+.20,0,.091,0,.41],
 [.318,-5.53,.01,.341,.036,.89],
 [.391,-7.21,.66,.72,.192,1],
 [.471,-7.46,2.03,1.02,.48,.71],
 [.565,-5.81,3.67,1.09,.85,.39],
 [.659,-2.73,3.91,.83,1,.13],
 [.758,1.66,3.12,.38,.93,.02],
 [.849,5.18,2.16,-.042,.64,0],
 [.915,6.67,1.16,-.23,.29,0],
 [.96,6.43,.36,-.26,.09,0]
];
// Periodic, shape-preserving Hermite splines. No dips below the floor
// between two zero-height poses, and no stop at the phase seam.
function curve(keys){
 const n=keys.length;
 const slopes=keys.map((b,i)=>{
   const a=keys[(i+n-1)%n],c=keys[(i+1)%n];
   const h=b[0]-a[0]+(i===0?1:0),j=c[0]-b[0]+(i===n-1?1:0);
   return b.map((v,k)=>{
     const x=(v-a[k])/h,y=(c[k]-v)/j;
     return x*y<=0?0:3*(h+j)/((h+2*j)/x+(j+2*h)/y);
   });
 });
 return (t,out)=>{
   let i=0;
   while(i+1<n&&t>=keys[i+1][0])i++;
   const j=(i+1)%n,a=keys[i],b=keys[j],h=b[0]-a[0]+(j===0?1:0);
   const f=(t-a[0])/h,g=1-f,blend=f*f*(1+2*g);
   for(let k=1;k<a.length;k++)
     out[k-1]=a[k]+(b[k]-a[k])*blend+f*g*h*(g*slopes[i][k]-f*slopes[j][k]);
 };
}
const slow=curve(walk),fast=curve(run),a=[],b=[];
export function stepCurve(t,s){
 slow(t,a);fast(t,b);
 const v=i=>a[i]+s*(b[i]-a[i]);
 return {travel:v(0),clearance:v(1),pitch:v(2),flight:v(3),push:v(4)};
}
// The hips sink after contact. On the run they rise before the next foot
// catches the ground. Hands trail the shoulder turn by part of a beat.
const bounce=curve([[0,-.83,-.74],[.18,-1.03,-1.47],[.29,-.96,-1.34],
   [.48,-.68,-.59],[.68,-.47,.13],[.79,-.51,.19]]);
const y=[];
export function bodyCurve(phase,s){
 const beat=phase*Math.PI*2;
 bounce(phase*2%1,y);
 return {
   sway:-(.61-.26*s)*Math.cos(beat-1.08+.21*s),
   drive:-(.105+.068*s)*Math.sin(beat*2-.14),
   loadY:y[0]+s*(y[1]-y[0]),
   arm:(.82+.32*s)*Math.cos(beat-.29),
   twist:-(.116+.058*s)*Math.cos(beat-.09),
   pelvis:(.083+.052*s)*Math.cos(beat+.17)
 };
}
