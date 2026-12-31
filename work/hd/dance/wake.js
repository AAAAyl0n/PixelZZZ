// Only the free edge of the swing paints air. Blade deformation is already
// in the character raster. Collision feedback is handled separately below.
function volt(g,x,y,p,unit=3.4,front=true){
 if(p.deflect||p.act!=='attack')return;
 if(p.weapon===1)return knifeWake(g,x,y,p,unit,front,pose(p));
 if(p.weapon!==0)return;
 const a=pose(p),z=steelMotion(p,a);
 if(!z)return;
 const {x:gx,y:gy,vx,vy,depth,L,theta,weight:k,stab,dir,span,prior,hand,turn,silver,m,f,start,end,off}=z;
 const {ink,mark,send}=cellSheet();
 const cold=silver&&m===2,fin=cold&&start>35;
 const white=silver?0xf6ffff:0xfffce7,outer=silver?0xaddef6:0xf7f3d7;
 const depthInk=(u,v,col,alpha,near=depth)=>{
   // Break the rim behind the hair. No flare is ever drawn on the opponent.
   const facing=near>-.15&&!(Math.abs(u)<7.2&&v< -12&&v> -27);
   if(facing===front)ink(u,v,col,alpha)
 };
 if(silver&&m===0){
   // Sample the projected tip. A horizontal waist cut looks almost flat
   // in profile. A polar arc centred on the current wrist would rise high.
   const dt=Math.min(f-9.18,2.7+.45*clamp((f-13)/2));
   const pts=[hand,prior(dt/3),prior(dt*2/3),prior(dt)].map(([hx,hy,bx,by,z])=>{
     const l=Math.hypot(bx,by)||1;
     return [hx+bx*1.14,hy+by*1.12,z,bx/l,by/l]
   });
   const fall=clamp((f-off)/(end-off));
   for(let i=0;i<3;i++){
     const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(i+2,3)];
     const n=Math.max(12,Math.ceil(2.35*Math.hypot(c[0]-b[0],c[1]-b[1])));
     for(let j=0;j<=n;j++){
       const t=j/n,u=(i+t)/3;
       const curve=h=>mix(b[h],c[h],smooth(t))+.5*t*(1-t)*((1-t)*(c[h]-a[h])-t*(d[h]-b[h]));
       const tail=Math.sin(Math.PI*u)**.64;
       const a1=252*k*tail*(1.25-u*.57);
       for(let w=0;w<=1.55*tail*k;w+=.49){
         depthInk(curve(0)+curve(3)*w,curve(1)+curve(4)*w,w<.6?white:outer,a1,curve(2));
       }
       if(u>.21&&u<.68&&k>.62)depthInk(curve(0)+curve(3)*2.85,curve(1)+curve(4)*2.85,0x85c8e2,a1*.56*(1-fall),curve(2))
     }
   }
   send(g,x,y,unit);return
 }
 if(stab&&silver){
   driveWake(depthInk,gx,gy,vx/L,vy/L,L,k,f);
   send(g,x,y,unit);return
 }
 if(stab){
   // Two short feathers near the forte, never a diagonal impact cross.
   const c=vx/L,s=vy/L;
   for(let sign of [-1,1]){
     const start=sign<0?.8:4,reach=sign<0?12:9;
     for(let i=0;i<=reach;i+=.45){
       const u=i/reach,rad=2.3+(1-u)*(sign<0?1.45:.72),len=start+i;
       depthInk(gx+c*len-s*sign*rad,gy+s*len+c*sign*rad,sign<0?outer:white,k*(65+145*Math.sin(u*Math.PI)))
     }
   }
   send(g,x,y,unit);return
 }
 const flower=!silver&&m===0&&start<1;
 const delay=Math.min(f-start+.15,flower?1.78:2.18),old=prior(delay);
 const mid=prior(delay*.50),unwrapped=turn(old,mid)+turn(mid,hand);
 const sign=Math.abs(unwrapped)>.18?Math.sign(unwrapped):dir;
 const sweep=clamp(Math.abs(unwrapped)*.92+.34*span,.27,flower?1.63:2.86);
 const weight=k*clamp(.46+Math.abs(unwrapped)*.54);
 const fading=clamp((f-off)/(end-off));
 const bend=.26*span;
 const oldLength=Math.hypot(old[2],old[3]);
 const outerRadius=L+(flower?3.25:2.05)+.6*k;
 // The leading gap and the two tips get thinner as the hand settles.
 const startAngle=theta-sign*(bend*.42+.06+sweep*.30*fading);
 const reach=sweep*(1-fading*.49);
 const n=Math.ceil(Math.max(6,outerRadius*reach*2.4));
 const point=(t,dr)=>{
   const u=t*t*(3-2*t),angle=startAngle-sign*reach*t;
   const rad=outerRadius+dr+u*clamp((oldLength-L)*.58,-4,3);
   return [gx+(old[0]-gx)*u*.59+Math.cos(angle)*rad,gy+(old[1]-gy)*u*.59+Math.sin(angle)*rad,mix(depth,old[4],u)]
 };
 for(let i=0;i<=n;i++){
   const t=i/n;
   const fall=Math.sin(Math.PI*t)**.66;
   const power=fall*(1.2-.47*t)*weight;
   const width=(fin?2.07:cold?1.51:1.15)*power;
   const alpha=(flower?204:255)*clamp((1.12*k+.1)*(.28+.95*fall))*(1-fading*.42);
   if(t>.006&&t<.99)for(let w=0;w<=width;w+=.57){
     const [px,py,d]=point(t,w);
     depthInk(px,py,w<.43?white:outer,alpha,d)
   }
   if(!flower&&reach>1.53&&power>.39&&t>.49&&t<.79){
     const [px,py,d]=point(t,2.4+.75*fall);
     depthInk(px,py,cold?0x79bcf3:outer,alpha*(cold?.94:.77),d)
   }
   if(cold&&power>.32&&t>.16&&t<.78){
     const [px,py,d]=point(t,-1.02);
     depthInk(px,py,fin?0x538ceb:0x68aff1,alpha*.88,d);
   }
 }
 send(g,x,y,unit)
}
