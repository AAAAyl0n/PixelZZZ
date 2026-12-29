'use strict';
const assert=require('node:assert/strict');

// u represents a full stride, so the next foot arrives half a cycle later.
// Offsets are in unscaled sprite cells. During stance the foot travels
// backwards at the world speed to hold the contact patch on the grass.
function walkingCycle(u,sprint){
 if(hasSilver())return silverCycle(u,sprint);
 const fast=Math.min(1,Math.max(0,sprint)),period=2*Math.PI;
 const wrap=x=>x-Math.floor(x);
 const travel=(266/3.4)*(1+.5*fast)/(3.06*(1+.33*fast));
 const support=.388-.04*fast,reach=.5*travel*support;
 const contact=.5-.5*support;
 const beat=wrap(u-contact)*2;
 const spring=.5-.5*Math.cos(period*(beat-.21));
 const swish=Math.sin(period*(beat-.23));
 const roll=Math.cos(period*(u-.018));
 function stepAt(q){
   const cycle=wrap(q-contact),pass=Math.max(0,(cycle-support)/(1-support));
   const ease=pass*pass*(3-2*pass);
   // A short roll off the toe, heel tucked under the thigh, then the
   // ankle reaches forwards. Match the velocity at both contact keys.
   const sweep=pass*(1-pass)*(1-2*pass);
   const along=pass>0?reach*(2*ease-1)-travel*(1-support)*sweep:reach-cycle*travel;
   const arc=Math.sin(Math.PI*pass),heel=arc*(.74+.26*arc)*(1+.27*Math.cos(Math.PI*pass));
   const lift=heel*(2.62+.83*fast);
   const knee=arc*(1-.32*Math.cos(Math.PI*pass));
   const toe=heel*Math.cos(Math.PI*pass);
   return {along,lift,knee,toe,pass}
 }
 return {fast,spring,swish,roll,first:stepAt(u),other:stepAt(u+.5)}
}

module.exports=rig=>{
 function sub(a,b){
   assert.equal(rig.split(a).length,2,a);
   rig=rig.replace(a,()=>b)
 }
 sub('function silverSkirtLayer(',walkingCycle.toString()+'\nfunction silverSkirtLayer(');
 sub(' const gaitSway=sin*.75*stride*(.65+.35*Math.abs(gaitY));',` const cycle=run?walkingCycle(u,sprint):null;
 // The two costumes index their left and right legs in opposite order.
 const gaitSway=run?stride*((silver?-1:1)*cycle.roll*dy*.59+cycle.swish*gaitX*.16):0;`);
 sub('Math.abs(gaitX)*3.76*swing','gaitX*3.76*swing');
 sub('   y-=stride*fly*1.4;lean=gaitX*stride*1.15+drReach*drX*1.82;nod=sin>.92&&stride>.7?.7:0;',`   // Compress on the supporting foot and lift once per step. Keep
   // the chin paired with the collar rather than adding another bob.
   y-=stride*((1.38+.48*cycle.fast)*cycle.spring-.13);
   lean=gaitX*stride*(1.05+.46*cycle.fast-.09*cycle.swish)+drReach*drX*1.58;`);
 sub('   if(run)lean=gaitX*stride*(1.48+1.35*sprint);',
     `   if(run){
     const {spring,fast}=cycle;
     y=-7+stride*(.34+.23*fast-(.98+1.04*fast)*spring);
     lean=gaitX*stride*(1.04+1.42*fast-.09*cycle.swish);
   }`);
 sub(' if(silver&&run){',` if(run&&!silver){
   // A small counter-shift cushions the upper body over the planted leg.
   chest[0]-=gaitSway*.32;
   neck[0]-=gaitSway*.46;
   neck[1]=y-6-(v===3||v===4?1:0);
 }
 if(silver&&run){`);
 sub(' let tail=run?stride*((20+trail*15)*forward-cross*10):1.9*Math.sin(3.5*t);',
     ` let tail=run?stride*((19+9*cycle.fast+7*Math.sin(beat-.82)+5*cycle.swish)*forward-cross*10):1.9*Math.sin(3.5*t);`);
 sub("if(!silver){bone(hip,knee,'thigh');bone(knee,foot,'shin')}","if(!silver&&!run){bone(hip,knee,'thigh');bone(knee,foot,'shin')}");
 sub('(silver?silverSkirtLayer:skirtLayer)({put,bone,hip,baseD,',
     '(silver?silverSkirtLayer:skirtLayer)({put,bone,hip,cycle,baseD,');
 return rig
};
