// Blade paint and the airborne rim share a past-pose sampler. The opponent,
// damage, collision normal and flash timer are deliberately absent here.
function steelMotion(p,a){
 if(p.weapon!==0||p.act!=='attack'||!a.drawn)return;
 const silver=hasSilver(),m=p.move??0,seq=stages[0][m];
 const f=p.poseF??(p.u||0)*seq.frames;
 if(f<=0||f>=seq.frames)return;
 const bands=(silver?[
   [[9.6,12.35,14.64,17.9,1]],
   [[9.2,11.88,12.6,15.22,1,1]],
   [[7,10.25,13.5,17,.93],[19,23,27,31,1],[36,40,44,49.6,1.05]]
 ]:[
   [[.75,3,5.3,9,.95],[12,15.8,18,21,1]],
   [[2,4.05,6.2,9.1,1,1]],
   [[1.35,3.7,5,7.7,.55],[7.8,10.2,12,14.35,.95],[14.5,17,19,22.2,.85],[26,29,31.7,35.2,.76]]
 ])[m];
 const band=bands.find(b=>f>b[0]&&f<b[3]);
 if(!band)return;
 const [start,on,off,end,power,stab]=band;
 const weight=smooth((f-start)/(on-start))*smooth((end-f)/(end-off))*power;
 if(weight<.043)return;
 const hand=a.pair[0], [x,y,vx,vy,depth]=hand,L=Math.hypot(vx,vy);
 if(L<3.35)return;
 const theta=Math.atan2(vy,vx);
 const prior=dt=>{
   const tick=Math.max(f-dt,.03),entry=p.entry,lead=Math.min(seq.entry,seq.contacts[0][0]),plant=entry?.plant||0;
   const opts={...p,frame:tick,poseF:tick,u:tick/seq.frames,carryMix:entry?clamp((tick+plant)/(lead+plant)):1};
   if(entry&&opts.carryMix<1)opts.previous=entry.pair;
   const q=pose(opts);
   return q.drawn?q.pair[0]:hand
 };
 const flourish=!silver&&!m&&start<1;
 const old=prior(flourish?1.72:1.36);
 const turn=(s,t)=>Math.atan2(s[2]*t[3]-s[3]*t[2],s[2]*t[2]+s[3]*t[3]);
 const travel=turn(old,hand);
 const dir=travel<0?-1:1;
 const rate=clamp(Math.abs(travel)/1.08);
 const span=stab?0:Math.min(silver&&!m?.71:flourish?1.07:1.13,Math.abs(travel)*.96)*weight;
 return {x,y,vx,vy,depth,L,theta,weight,stab,dir,rate,span,prior,hand,turn,silver,m,f,start,on,off,end}
}
// Replace only the exposed steel. The hilt, fingers and occlusion remain
// on the regular rig. The outer part of the blade lags behind its root,
// then catches up. Its concave edge opens into a tapered smear on fast arcs.
function edgeStamp(p,a){
 const z=steelMotion(p,a);
 if(!z)return;
 const {x,y,L,vx,vy,theta,span,dir,silver,stab,weight:k,rate}=z;
 const face=Parts.blade,collar=silver?7:6;
 const root=Math.max(.85,(collar-face.p[0])*(L/16)-.68);
 const length=L+(stab?2.35:rate*.54)*k;
 const bright=silver?0xf9ffff:0xfffae1,light=silver?0xd6f4ff:0xf5edce;
 const rim=silver?0x98cce9:0xdcd5b3,shadow=silver?0x576893:0xb4ae8b;
 const steel=(i,j,fallback)=>face.v[j*face.w+clamp(i,collar,16)]||fallback;
 function paint(dot){
  const reach=Math.ceil(length+2),c=vx/L,s=vy/L;
  // The counterweight clears the fist as the short moulinet turns over.
  if(!silver&&z.m===0&&z.start<1){
   const back=2+3.6*k;
   for(let j=-6;j<=5;j++)for(let i=-6;i<=5;i++){
     const left=i+.5,up=j+.5,d=-left*c-up*s,w=left*s-up*c;
     if(d>=1.45&&d<back&&Math.abs(w)<1)dot(x+i,y+j,d>=back-.86?0xc3a16b:w>.1?0x785436:0x9d7547)
   }
  }
  for(let j=-reach;j<reach;j++)for(let i=-reach;i<reach;i++){
   const dx=i+.5,dy=j+.5;
   const ahead=dx*c+dy*s,side=(dy*c-dx*s)*dir;
   const r=Math.hypot(dx,dy);
   if(r<root||r>length+.22)continue;
   const u=clamp((r-root)/(length-root));
   // Keep the base straight in the socket. Widen only the moving edge.
   const lag=span*.15*u*u;
   const edge=stab?-side:-Math.atan2(side,ahead)*r;
   if(stab&&ahead<root-.38)continue;
   const fast=span*clamp(L/13),blade=fast*r*Math.pow(u,1.43)*.83;
   const cutback=1-smooth((u-.84)/.166);
   const line=mix(silver?1.84:1.06,stab?.79:1.04,k);
   const w=line*(1-.45*u*u)+.27*fast;
   const lead=lag*r-w-.12*fast*r*u;
   const tail=lag*r+w+blade*cutback;
   if(edge<lead||edge>tail)continue;
   const q=(edge-lead)/(tail-lead),colIndex=Math.floor(2+r*16/L);
   let col=q<.21?bright:q<.65?light:q<.88?rim:shadow;
   if(silver&&q>.84&&k<.58)col=0x37445e;
   if(stab)col=(q<.67||u>.61)?bright:rim;
   if((u<.14||k<.26)&&q>.41)col=steel(colIndex,silver?3:2,shadow);
   if(k<.19&&q<.41)col=steel(colIndex,silver?2:3,light);
   if(u>.97||(!stab&&fast>.53&&q<.59))col=bright;
   dot(x+i,y+j,col)
  }
 }
 return {paint,collar}
}
