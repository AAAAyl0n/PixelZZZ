'use strict';
const assert=require('node:assert/strict');
module.exports=src=>{
 const sub=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b)};
 // During a moving recovery the target angle can pass the +/- pi seam
 // between any two samples. Turn the blade edge-on through depth instead
 // of picking a new full-turn direction partway through the same move.
 sub('function carryBetween(a,b,t,sign=0){',`function gather(a,b,t){
   const r=between(a,b,t);
   if(t<=0||t>=1)return r;
   const m=Math.hypot(a[2],a[3]),n=Math.hypot(b[2],b[3]);
   const bend=Math.sin(Math.PI*t)*smooth((.66-(a[2]*b[2]+a[3]*b[3])/Math.max(.001,m*n))*.63);
   const arc=Math.min(4.35,.4*Math.min(m,n));
   // A short, low passing pose keeps the point on the outside of the hip.
   r[3]+=bend*arc;
   r[3]=Math.min(r[3],Math.max(a[3],b[3],1.4-r[1]));
   r[0]+=Math.tanh((r[0]+a[0])*.3)*bend*.93;
   return r
 }
 function carryBetween(a,b,t,sign=0){`);
 sub('return carryBetween(row,[hx,hy,bx,by,depth],stride,Math.abs(ca)>.8?Math.sign(ca):0)','return gather(row,[hx,hy,bx,by,depth],stride)');
 sub('return carryBetween(base,far,drReach,front<-.45?-Math.sign(drX):0)','return gather(base,far,drReach)');
 sub('const forward=dx*gaitX+dy*gaitY,cross=dx*gaitY-dy*gaitX;',`const face=run?bearing:d;
 const forward=Math.cos((face-travel)*Math.PI/4),cross=Math.sin((travel-face)*Math.PI/4);`);
 sub('let pair=carry(weapon,bearing,stride*smooth((forward-.08)/.8),run?u:0);',
     'let pair=carry(weapon,bearing,stride*smooth(run&&weapon!==1?(forward+.21)/1.21:(forward-.08)/.8),run?u:0);');
 sub('if(run&&forward<.5){\n  pair.forEach((row,j)=>{row[1]-=stride*(.26+fly*.61); row[0]+=.58*gaitX*sin*(j?-1:1)});',`if(run&&forward<.6){
   const across=smooth((.6-forward)*2.2);
   pair.forEach((row,j)=>{row[1]-=across*stride*(.26+fly*.61); row[0]+=across*.58*gaitX*sin*(j?-1:1)});`);
 sub("const carried=turnWrist(previous[i],row,k,weapon===0&&!i&&mode==='cut');",`const folding=act!=='attack'&&entry?.act==='attack'&&!silver;
     const carried=folding?gather(previous[i],row,k):turnWrist(previous[i],row,k,weapon===0&&!i&&mode==='cut');`);
 sub('     carried[1]-=1.45*Math.sin(k*Math.PI);',`     carried[1]-=(folding?.28:1.45)*Math.sin(k*Math.PI);`);
 return src
}
