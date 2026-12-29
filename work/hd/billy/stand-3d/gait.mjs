// Local Y is up, +Z forward. One cycle starts with right heel contact.
// Travel is in model units. On the loaded part of the step the ankle
// retreats at the speed of the arena, so the planted foot stays put.
const walkRate=266/(3.4*.919*2.60),runRate=399/(3.4*.919*3.40);
const step=(velocity,zero,t)=>velocity*(zero-t);
// phase, travel, sole clearance, toe pitch, knee recovery, toe-off
const walk=[
 [0,4.80,0,-.235,0,0],
 [.052,step(walkRate,.16,.052),0,-.052,0,0],
 [.105,step(walkRate,.16,.105),0,0,0,0],
 [.220,step(walkRate,.16,.220),0,0,0,.15],
 [.295,step(walkRate,.16,.295),0,.117,.018,.7],
 [.385,-5.54,.06,.41,.145,1],
 [.457,-5.89,.42,.616,.33,.82],
 [.555,-4.94,1.06,.696,.56,.48],
 [.676,-2.18,1.58,.416,.95,.18],
 [.767,.85,1.34,.126,1,.05],
 [.875,4.26,.68,-.216,.51,0],
 [.946,5.32,.216,-.337,.12,0]
];
const run=[
 [0,5.04,0,-.16,0,0],
 [.053,step(runRate,.14,.053),0,0,0,0],
 [.135,step(runRate,.14,.135),0,0,0,.03],
 [.218,step(runRate,.14,.218),0,.104,0,.44],
 [.292,-5.43,.032,.367,.049,.88],
 [.366,-6.66,.615,.653,.173,1],
 [.456,-7.12,1.81,.99,.48,.72],
 [.555,-5.92,3.23,1.08,.85,.47],
 [.666,-2.97,3.41,.826,1,.17],
 [.752,.54,3.04,.437,.97,.03],
 [.848,4.64,2.27,-.005,.68,0],
 [.916,6.34,1.08,-.26,.30,0],
 [.965,5.987,.247,-.295,.11,0]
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
const bounce=curve([[0,-.77,-.7],[.16,-1.08,-1.65],[.29,-.96,-1.47],
   [.48,-.51,-.51],[.67,-.18,.17],[.81,-.28,.09]]);
const y=[];
export function bodyCurve(phase,s){
 const beat=phase*Math.PI*2;
 bounce(phase*2%1,y);
 return {
   sway:-(.67-.24*s)*Math.cos(beat-.94+.3*s),
   drive:-(.14+.08*s)*Math.sin(beat*2+.05),
   loadY:y[0]+s*(y[1]-y[0]),
   arm:(.87+.32*s)*Math.cos(beat-.37),
   twist:-(.13+.073*s)*Math.cos(beat-.064)
 };
}
