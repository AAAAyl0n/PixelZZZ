// Two damped followers keep moving after the last footfall / last turn.
// Only the free player owns this state. Scrubbing any recorded pose remains deterministic.
function updateBrush(a,dt,rate){
 const b=a.plume||(a.plume={yaw:0,lift:0,vy:0,vl:0});
 const target=(a.stride??0)*(1+.28*(a.sprintBlend??0));
 // Loose cloth has less inertia at the belt than at the hem. Follow
 // sideways motion separately so a stop or reversal leaves a short ripple.
 const fabric=b.fabric??=[{drift:0,vx:0,turn:0,vt:0},{drift:0,vx:0,turn:0,vt:0}];
 const wind=target*Math.cos((a.travel??a.d??0)*Math.PI/4);
 while(dt>0){
   const h=Math.min(.008,dt);dt-=h;
   b.vy+=((rate-b.yaw)*346-b.vy*20)*h;
   b.vl+=((target-b.lift)*300-b.vl*18)*h;
   b.yaw+=h*b.vy;b.lift+=h*b.vl
   for(let i=0;i<2;i++){
     const joint=fabric[i],stiff=i?285:630,damp=i?18:34;
     joint.vx+=h*(stiff*((i?fabric[0].drift:wind)-joint.drift)-damp*joint.vx);
     joint.vt+=h*(stiff*((i?fabric[0].turn:rate)-joint.turn)-damp*joint.vt);
     joint.drift+=joint.vx*h;joint.turn+=joint.vt*h;
   }
 }
}
// Sweep a variable-width brush over the three tail joints in the same
// local pixel grid as the coat. A centre-facing tail foreshortens in depth.
function furStamp(nodes,seam){
 const w=39,h=28,p=[19,15],v=new Uint32Array(w*h);
 const weights=new Float32Array(w*h);
 const [o,a,b,c]=nodes;
 for(let i=0;i<=34;i++){
   const t=i/34,u=1-t;
   const along=k=>o[k]*u*u*u+3*a[k]*u*u*t+3*b[k]*u*t*t+c[k]*t*t*t-o[k]+p[k];
   const x=along(0),y=along(1);
   const r=t<.2?1.52+t*5:t<.5?2.52+.47*(t-.2):.43+(1-t)*4.48;
   for(let yy=Math.floor(y-r-1);yy<=Math.ceil(y+r);yy++){
     for(let xx=Math.floor(x-r-1);xx<=Math.ceil(x+r);xx++){
       const du=xx+.5-x,dv=yy+.5-y,dist=Math.sqrt(du*du+dv*dv);
       const k=yy*w+xx,m=r+.78-dist;
       if(xx<0||xx>=w||yy<0||yy>=h||m<=weights[k])continue;
       weights[k]=m;
       const shade=(dv*.86+du*.35)/r+.13*Math.sin(t*19)+t*.48;
       v[k]=m<.92?0x1c1921:shade<-.39?0xc79e69:shade<-.04?0x9b774c:
        shade<.37?0x78583e:shade<.72?0x574032:0x382a28
     }
   }
 }
 // The tail exits behind the near panel. Its root stays under the lining
 // even when a running thigh swings clear of the inside edge of the cloth.
 if(seam){
   const {chain,sign,center}=seam;
   for(let j=0;j<h;j++){
     const y=Math.round(o[1])+j+.5-p[1];
     if(y>=chain[3][1])continue;
     const i=y<chain[1][1]?0:y<chain[2][1]?1:2;
     const [x0,y0]=chain[i],[x1,y1]=chain[i+1];
     const margin=2.4*smooth((chain[0][1]+.7-y)/1.6)+1.2*smooth((y-chain[2][1])/2);
     const edge=mix(x0,x1,clamp((y-y0)/(y1-y0)))-sign*margin;
     // The flared hem covers the centre seam between the thighs as they part.
     const inside=i===2?0:-.5;
     for(let k=0;k<w;k++){
       const x=Math.round(o[0])+k+.5-p[0];
       // A turning tip can still swing out on the far side of the body.
       if(sign*(x-edge)>0&&sign*(x-center)<inside)v[j*w+k]=0;
     }
   }
 }
 return {w,h,p,v}
}
function manatoBrush({put,bone,hip,facing,torso,w,phase,stepX,stepY,lead,sprint,attack,f,mode,d,tail,t,pivot,drag,plume,incoming,seam,previousTip}){
 const viewId=view(torso),back=viewId>=3,profile=viewId===0,flight=plume?.lift??w;
 const inertia=plume?.yaw??clamp(pivot*.55+drag/25,-1,1);
 const nodes=[],[x,y]=hip,lag=clamp(tail/39,-1,1);
 const motion=(k)=>{
   if(!attack)return facing;
   const yaw=offset=>step(book[mode],Math.max(0,f-k*2.7+offset))[8];
   const angle=(yaw(-2)+2*yaw(-1)+3*yaw(0)+2*yaw(1)+yaw(2))/9;
   return facing+angle*side(d)*(1-incoming)*smooth(f/3.5);
 };
 const anchor=motion(0)*Math.PI/4;
 // The tail exits at the outside of the rear belt. Keep this socket
 // on the belt even when the tip is following the previous heading.
 const axis=Math.cos(anchor),rear=Math.max(0,-Math.sin(anchor));
 const socketX=mix(axis,Math.cos(torso*Math.PI/4),profile?.74:.46);
 const underCoat=profile?1:back||viewId===2?0:.82;
 nodes.push([x+.5*rear**6-(profile?4.32:4.12)*socketX,y+.28+1.2*underCoat]);
 const rest=Math.sin(t*3.64);
 for(let n=1;n<=3;n++){
   const q=n/3;
   const follow=motion(q)-inertia*(.23+q*1.14)+lag*.19*q;
   const angle=follow*Math.PI/4;
   const sway=(1-w)*Math.sin(t*3.27-1.34*q);
   const sideShift=(.35+q)*sway+Math.sin(phase-2*q)*w*.73;
   const rearAxis=Math.cos(angle);
   const dragX=mix(rearAxis,stepX,(seam&&rearAxis*stepX<0?.16:.33)*w);
   // On a three-quarter view clear the moving hem. Blend this margin
   // out at either axis, so the tip cannot pop across a full front view.
   const fanOut=attack&&seam&&mode!=='vault'?3.35*smooth(f/5)*smooth((book[mode].at(-1)[0]-f)/8)
      *Math.sin(2*angle)**2:0;
   const ex=-(11.75+(viewId===1?1.85:0))*dragX+sideShift*(.58+Math.abs(Math.sin(angle))+rear*.85)
      -Math.sign(dragX)*fanOut;
   const swing=Math.sin(phase*2-2.28*q-.35)*(1.06+.78*q)*w;
   const fan=attack&&mode==='vault'?smooth((f-30-2*q)/9)*smooth((56+2*q-f)/10):0;
   const ey=5.76+1.03*Math.abs(Math.sin(angle))-flight*(3.85+1.35*sprint)-fan*(5.2+q*3.7)
      -2.6*lead-2.9*lag+1.85*sway+.3*rest-swing;
   // When seen end-on the plume hangs below the belt.
   // Preserve a readable tip even when the stride lifts it towards us.
   const endOn=rear*(1-smooth(Math.abs(ex)/9));
   const fall=mix(ey,6.55+.84*sway-.63*flight-.48*swing,endOn);
   const drop=(n===1?-2.24:n===2?-1.85:0)*(1-.38*w)*(1-endOn)*(1-.38*underCoat);
   nodes.push([nodes[0][0]+q*ex,Math.min(.34,nodes[0][1]+fall*q+drop)]);
   if(incoming&&previousTip?.[n-1]){
     const residual=smooth(incoming*(1+.19*q));
     for(let j=0;j<2;j++)nodes[n][j]=mix(nodes[n][j],previousTip[n-1][j],residual);
   }
 }
 // Keep tips clear of the grass when grounded. We use the projected
 // length to decide between profile and end-on presentation.
 const id=Math.abs(nodes[3][0]-nodes[0][0])<5?'m_brushEnd':'m_brush';
 // Back views expose the entire root over the jacket (4). In profile
 // the socket is on the rear silhouette behind the near thigh.
 put(back?4.38:1.18,id,nodes[0],1,0,1,1,furStamp(nodes,seam));
 for(let j=0;j<3;j++)bone(nodes[j],nodes[j+1],'tail'+(j+1));
}
