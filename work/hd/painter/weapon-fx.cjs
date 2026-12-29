// The strike windows replace the sprite's exposed steel with procedural ink.
// Match that ink and its separate air trail to the same edited blade. Neither
// the combo's incoming wrist pose nor collision feedback should be rescaled.
module.exports=function weaponFx(patch){
  patch('function cellSheet(){\n if(!sheenTile){',`function cellSheet(a){
 const {W,H,O,B}=a&&(a.blades.some(b=>b.scale!==1||b.bend)||a.layers.some(l=>l.tunedAngle))?wideGrid:nativeGrid;
 if(!sheenTile||sheenTile.width!==W){`);
  patch('const {ink,mark,send}=cellSheet();\n const cold=', 'const {ink,mark,send}=cellSheet(a);\n const cold=');
  patch('const {ink,send}=cellSheet();\n   const point=', 'const {ink,send}=cellSheet(a);\n   const point=');
  patch('function knifeMotion(p,a,j){',`
function fxBladeHand(pose,j){
 const row=pose.pair[j],blade=pose.blades?.[j];
 if(!blade||blade.scale===1&&!blade.bend)return row;
 const scaled=[row[0],row[1],row[2]*blade.scale,row[3]*blade.scale,row[4]];
 scaled.blade=blade;
 return scaled
}
function fxBladeSag(blade,along){
 if(!blade?.bend)return 0;
 const u=clamp(along/Math.max(.001,blade.length*blade.scale));
 return blade.bend*u*u*(.52+.48*u)
}
// Roll changes the visible cross section, never the wrist axis, the
// direction of travel or the trailing side of a cut.
function fxBladeRoll(blade){
 const face=blade?.rollCos??1,side=blade?.rollSin??0,width=Math.abs(face);
 return {face,side,width,light:width*(face<0?.82:1)+(1-width)*(.68+.19*side)}
}
function fxBladeBand(d,axis,lo,hi,roll){
 const width=roll.width;
 if(width<1e-6){
   // A half-open, one-cell band avoids a double row on a horizontal edge.
   if(d-axis<-.50000001||d-axis>=.49999999)return -1;
   return roll.side>0?.12:.89
 }
 if(width!==1){
   const half=.5*(1-width);
   lo=axis+(lo-axis)*width-half;
   hi=axis+(hi-axis)*width+half
 }
 if(d<lo||d>hi)return -1;
 const t=(d-lo)/(hi-lo),q=roll.face<0?1-t:t;
 return width<.25?mix(roll.side>0?.12:.89,q,width*4):q
}
function fxRollRim(w,width,roll){
 return roll.face===1?w:width*.5+(w-width*.5)*roll.face
}
// A moving rim traces the *tip* of past poses. The dynamic steel itself
// still needs the original axis for its own lag, flare and thrust.
function fxBladeTip(hand){
 const blade=hand.blade;
 if(!blade?.bend)return hand;
 const {root,tip}=blade;
 return [root[0],root[1],tip[0]-root[0],tip[1]-root[1],hand[4]]
}
function knifeMotion(p,a,j){`);

  // Twin daggers. Apply the inverse normal displacement before sampling the
  // existing smear, including its radial cutoff. Do not bend the guard.
  patch('const [x,y,vx,vy,z]=a.pair[j],L=Math.hypot(vx,vy);',
    'const [x,y,vx,vy,z]=fxBladeHand(a,j),L=Math.hypot(vx,vy);');
  patch('const prev=pose(sampleStroke(1,m,tick,p.d,0,p.entry)).pair[j];',
    'const prev=fxBladeHand(pose(sampleStroke(1,m,tick,p.d,0,p.entry)),j);');
  patch('return {x,y,c,s,z,L,k,phase,stab,sign,sweep:sweep*k*power,length,j,h,m};',
    'return {x,y,c,s,z,L,k,phase,stab,sign,sweep:sweep*k*power,length,j,h,m,blade:a.blades?.[j]};');
  patch('const collar=4,root=Math.max(.86,2*clamp(L/10,.17,1.16)-.56);',
    'const scale=b.blade?.scale??1,collar=4,root=Math.max(.86,2*clamp(L/scale/10,.17,1.16)*scale-.56);');
  patch('const limit=Math.ceil(length+1.6);',
    'const roll=fxBladeRoll(b.blade),limit=Math.ceil(length+1.6+Math.abs(b.blade?.bend||0));');
  patch('const dir=dx*c+dy*s,lat=(dy*c-dx*s)*sign;',
    'const dir=dx*c+dy*s,sag=fxBladeSag(b.blade,dir),lat=(dy*c-dx*s-sag)*sign;');
  patch('const r=stab?dir:Math.hypot(dx,dy);',
    'const r=stab?dir:sag?Math.hypot(dir,lat):Math.hypot(dx,dy);');
  patch('if(d<front||d>back)continue;\n     const q=(d-front)/(back-front);',
    `const q=fxBladeBand(d,bend,front,back,roll);
     if(q<0)continue;`);
  patch('const point=(along,side,col,alpha)=>{',`const roll=fxBladeRoll(b.blade);
   const point=(along,side,col,alpha)=>{
     if(stab)side*=roll.face;
     alpha*=roll.light;
     side+=fxBladeSag(b.blade,along);`);

  // Straight swords. Use the straight axis for each strike's native smear,
  // and the curved centerline for the final pixel positions.
  patch('const hand=a.pair[0], [x,y,vx,vy,depth]=hand,L=Math.hypot(vx,vy);',
    'const hand=fxBladeHand(a,0), [x,y,vx,vy,depth]=hand,L=Math.hypot(vx,vy);');
  patch('return q.drawn?q.pair[0]:hand','return q.drawn?fxBladeHand(q,0):hand');
  patch('const reach=Math.ceil(length+2),c=vx/L,s=vy/L;',
    'const roll=fxBladeRoll(a.blades?.[0]),reach=Math.ceil(length+2+Math.abs(z.hand.blade?.bend||0)),c=vx/L,s=vy/L;');
  patch('const ahead=dx*c+dy*s,side=(dy*c-dx*s)*dir;\n   const r=Math.hypot(dx,dy);',
    `const ahead=dx*c+dy*s,sag=fxBladeSag(z.hand.blade,ahead),side=(dy*c-dx*s-sag)*dir;
   const r=sag?Math.hypot(ahead,side):Math.hypot(dx,dy);`);
  patch('if(edge<lead||edge>tail)continue;\n   const q=(edge-lead)/(tail-lead),colIndex=',
    `const q=fxBladeBand(edge,lag*r,lead,tail,roll);
   if(q<0)continue;
   const colIndex=`);

  // Cuts interpolate the actual projected tip. Thrust lines run beside the
  // blade, so sample its bend at each point instead of rotating the whole line.
  patch('const {x:gx,y:gy,vx,vy,depth,L,theta,weight:k,stab,dir,span,prior,hand,turn,silver,m,f,start,end,off}=z;',
    `const {x:gx,y:gy,depth,weight:k,stab,dir,span,turn,silver,m,f,start,end,off}=z;
 const hand=stab?z.hand:fxBladeTip(z.hand),prior=dt=>fxBladeTip(z.prior(dt));
 const vx=hand[2],vy=hand[3],L=Math.hypot(vx,vy),theta=Math.atan2(vy,vx);`);
  patch('const depthInk=(u,v,col,alpha,near=depth)=>{',`const roll=fxBladeRoll(a.blades?.[0]);
 const depthInk=(u,v,col,alpha,near=depth)=>{
   alpha*=roll.light;
   if(stab&&(hand.blade?.bend||roll.face!==1)){
     const cross=((v-gy)*vx-(u-gx)*vy)/L;
     const sag=fxBladeSag(hand.blade,((u-gx)*vx+(v-gy)*vy)/L)+cross*(roll.face-1);
     u-=sag*vy/L;v+=sag*vx/L
   }`);
  patch('depthInk(curve(0)+curve(3)*w,curve(1)+curve(4)*w,w<.6?',
    `const offset=fxRollRim(w,1.55*tail*k,roll);
         depthInk(curve(0)+curve(3)*offset,curve(1)+curve(4)*offset,w<.6?`);
  patch('const [px,py,d]=point(t,w);','const [px,py,d]=point(t,fxRollRim(w,width,roll));');
  patch('len=start+i;\n       depthInk(gx+c*len',`len=(start+i)*(hand.blade?.scale??1);
       depthInk(gx+c*len`);
};
