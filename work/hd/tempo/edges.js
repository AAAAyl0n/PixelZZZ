// The two wrists have independent clocks. An inactive dagger keeps its
// original sprite, even on the frame where the opposite edge is fully open.
// wrist, contact, anticipation, release, straight, intensity
const knifeBeats=[
 [[0,12,2.65,2.55,1,1],[1,23,2.75,2.4,1,1]],
 [[1,7,3.25,2.7,0,.92],[0,13,3.15,3.1,0,1]],
 [[0,1,1.25,2.14,1,.95],[1,6,2.36,2.45,1,1],
  [0,30,3.1,2.48,0,.9],[1,30,2.6,3.35,0,1],
  [1,54,3.28,2.74,0,.96],[0,58,3.1,3.65,0,1.12]]
];
function knifeMotion(p,a,j){
 if(p.weapon!==1||p.act!=='attack')return;
 const m=p.move||0,seq=stages[1][m],f=p.poseF??p.u*seq.frames;
 const beat=knifeBeats[m].find(([side,h,inF,outF])=>j===side&&f>h-inF&&f<h+outF);
 if(!beat||f<=0)return;
 const [,h,lead,release,stab,power]=beat;
 const phase=f-h,attack=smooth((phase+lead)/(lead-.2)),decay=smooth((release-phase)/(release-.15));
 const k=attack*decay;
 if(k<.05)return;
 const [x,y,vx,vy,z]=a.pair[j],L=Math.hypot(vx,vy);
 if(L<3.4)return;
 const c=vx/L,s=vy/L;
 // Read the same wrist at an earlier instant, including the previous move's
 // exit pose. Signed displacement normal to the edge sets its trailing side.
 let sweep=0,sign=1;
 if(!stab){
   const tick=Math.max(.05,f-1.48);
   const prev=pose(sampleStroke(1,m,tick,p.d,0,p.entry)).pair[j];
   const side=(y-prev[1]-prev[3])*c-(x-prev[0]-prev[2])*s;
   const angle=Math.atan2(c*(-prev[3])+s*prev[2],c*prev[2]+s*prev[3]);
   sign=Math.sign(side+.95*angle)||1;
   sweep=clamp(.09*Math.abs(side)+.32*Math.abs(angle),.17,1.05);
 }
 const length=L+k*power*(stab?2.55:.84*sweep);
 return {x,y,c,s,z,L,k,phase,stab,sign,sweep:sweep*k*power,length,j,h,m};
}
function knifeStamp(p,a,j){
 const b=knifeMotion(p,a,j);
 if(!b)return;
 const {x,y,L,c,s,stab,sweep,sign,length,k}=b;
 const collar=4,root=Math.max(.86,2*clamp(L/10,.17,1.16)-.56);
 const limit=Math.ceil(length+1.6);
 function paint(dot){
   for(let v=-limit;v<=limit;v++)for(let u=-limit;u<=limit;u++){
     const dx=u+.5,dy=v+.5;
     const dir=dx*c+dy*s,lat=(dy*c-dx*s)*sign;
     if(dir<root-.15)continue;
     const r=stab?dir:Math.hypot(dx,dy);
     if(r>length+.21)continue;
     const t=clamp((r-root)/(length-root)),t2=t*t;
     // Keep a thick, fixed ricasso and compress the flat of the striking
     // knife to a needle. A cut instead opens a crescent behind the tip.
     const width=(1.26-(stab?.56:.12)*k)*(1-.55*t2)+.12;
     const bend=sweep*r*t2*.138,flank=sweep*r*t2*.84*(1-smooth((t-.79)/.225));
     const d=stab?-lat:-Math.atan2(lat,dir)*r;
     const front=bend-width,back=bend+width+flank;
     if(d<front||d>back)continue;
     const q=(d-front)/(back-front);
     let col=q<.29?0xfffeec:q<.70?0xe9ede1:q<.9?0xbec8c2:0x929e9e;
     if(stab&&t>.32&&k>.47)col=q<.68||t>.72?0xffffed:0xc9d6d6;
     if(t<.18&&q>.2)col=q>.66?0x84918f:0xc5c8b9;
     if(t>.94)col=0xfffee7;
     dot(x+u,y+v,col)
   }
 }
 return {collar,paint}
}
// One short glint per moving edge. Only the thrust extends along the aim.
// A hit flash or a diagonal wound on the opponent is painted by voltHit.
function knifeWake(g,ox,oy,p,unit,front,a){
 for(let j=0;j<2;j++){
   const b=knifeMotion(p,a,j);
   if(!b)continue;
   const {x,y,c,s,z,k,stab,sweep,sign,length,phase}=b;
   const {ink,send}=cellSheet();
   const point=(along,side,col,alpha)=>{
     const px=x+c*along-s*side,py=y+s*along+c*side;
     const near=z>-.08&&!(Math.abs(px)<7.3&&py< -12);
     if(near===front)ink(px,py,col,alpha)
   };
   if(stab){
     // Glint on the spine, tapering into a one-cell point.
     const l=length+2.4*k;
     for(let i=0;i<=36;i++){
       const t=i/36;
       point(l*t,-(j?1:-1)*(1.8-1.5*t*t),0xf6f8e8,185*k*(.35+.65*t));
     }
   }else if(sweep>.17){
     const arc=Math.min(1.68,sweep*1.73);
     for(let i=0;i<=40;i++){
       const u=i/40,arcAt=arc*(u+.06+clamp(phase/3)*.35);
       const r=length+1.38+.94*Math.sin(u*Math.PI);
       point(r*Math.cos(arcAt),-sign*r*Math.sin(arcAt),u<.55?0xf8f9e7:0xccdbd5,230*k*Math.pow(Math.sin(Math.PI*u),.55))
     }
   }
   send(g,ox,oy,unit)
 }
}
// Anby's thrust uses a drawn-out point and two parallel speed lines.
// During the check at full reach, the bright end dies back toward the guard.
function driveWake(put,x,y,c,s,L,k,f){
 const fade=smooth((f-12.12)/2.65),end=L+2.4*k+4.4*k*(1-fade);
 const write=(along,side,col,alpha)=>put(x+c*along-s*side,y+s*along+c*side,col,alpha);
 for(let i=0;i<=64;i++){
   const t=i/64,u=t*end;
   const flare=Math.sin(Math.PI*t);
   if(t>.48)write(u,0,t>.74?0xfeffff:0xcbefff,245*k);
   if(t<.93)write(u-2,1.9-.62*t,0xc9f3ff,215*k*flare);
   if(t>.18&&t<.68)write(u,-2.2,0x99dbea,148*k*flare)
 }
}
