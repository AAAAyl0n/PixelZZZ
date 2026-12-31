// Greatsword is shouldered, never sheathed. The sixth component records
// the amount of weight on the shoulder across interrupted strokes.
function manatoRest(bearing,chest,run,beat,stride,gaitX,gaitY,sprint,t){
 const poses=[
  [6,1,-18,-5,1], [-2,1,-10,-9,.9], [-9,0,17,-6,.65], [-9,-1,18,-5,.1],
  [-7,-1,18,-5,-1], [-1,-3,10,-3,-1], [9,-1,-16,-1.4,-.55], [9,0,-18,-2.4,.65]
 ];
 const dir=mod8(bearing),i=Math.floor(dir),r=dir*45*D;
 const [x,y,u,v,z]=between(poses[i],poses[(i+1)&7],dir-i);
 const c=Math.cos(r),a=Math.sin(r);
 // The free left arm counters its own leg, including the reversal of
 // screen-space leg order on front views. Lead with the elbow.
 const drive=run?stride:0,opposite=1-2*smooth((a-.22)/.49);
 const swing=drive*Math.sin(beat-.24)*opposite;
 const ahead=Math.max(0,swing),back=Math.max(0,-swing);
 const direction=c*gaitX+a*gaitY,sideways=1-Math.abs(direction);
 const pendulum=swing*(4.35+1.24*sprint)*(1-.5*sideways);
 const lift=drive*(.31*Math.cos(beat*2-.84)-sprint*.48)-.35*swing;
 const lag=drive*(.63+.36*sprint)*Math.sin(beat*2-1.67);
 const armX=a*(7.45-.6*drive)+c*(1.75-drive*.97)+gaitX*pendulum;
 const armY=6.65-c*.6-drive*(.34+1.38*sprint)
   -(2.15+.88*sprint)*ahead*ahead-.84*back*back+gaitY*pendulum*.21;
 return [[chest[0]+x-.63*swing*gaitX,chest[1]+y+lift,u,v-lift*.76+lag,z,1,-a*.88],
 [chest[0]+armX,chest[1]+armY,-c*2,-1,-c+.46*a,0]];
}
// Skin both leaves of the original seven-column coat in the local pixel grid.
// Each pair of neighbouring bones shares one seam normal, so there is no
// gap at a bending joint. The editable pixels are sampled only once.
function manatoDrape(put,bone,z,at,flip,sx,sy,angles,side){
 const src=Parts.m_coat,[cx,cy]=src.p;
 const axes=angles.map(a=>[Math.cos(a*D),Math.sin(a*D)*flip]);
 const nodes=[[axes[0][0]*2*sx,axes[0][1]*2*sx]],lengths=[3,3,4];
 const intoScene=p=>[at[0]+p[0]*flip,at[1]+p[1]];
 for(let i=0;i<3;i++){
   const [x,y]=nodes[i],[nx,ny]=axes[i],length=sy*lengths[i];
   const end=[x-ny*length,y+nx*length];
   nodes.push(end);
   bone(intoScene(nodes[i]),intoScene(end),'coat'+side+(i+1));
 }
 const normals=[axes[0]];
 for(let i=1;i<3;i++){
   const a=(angles[i]+angles[i-1])*D*.5;
   normals.push([Math.cos(a),Math.sin(a)*flip]);
 }
 normals.push(axes[2]);
 const pad=Math.ceil(Math.max(Math.abs(cx+2),Math.abs(src.w-cx-2))*sx+2);
 const start=Math.ceil(Math.abs(cy)*sy),end=Math.ceil(Math.abs(src.h-cy-10)*sy);
 const size=Math.max(13,Math.ceil(Math.max(...nodes.flat().map(Math.abs)))+pad+Math.max(start,end));
 const n=2*size,v=new Uint32Array(n*n);
 for(let j=0;j<3;j++){
   const [x0,y0]=nodes[j],[x1,y1]=nodes[j+1],[a,b]=normals[j],[c,d]=normals[j+1];
   const extra=pad+(j===0?start:j===2?end:0);
   const l=Math.floor(Math.min(x0,x1))-extra,r=Math.ceil(Math.max(x0,x1))+extra;
   const top=Math.floor(Math.min(y0,y1))-extra,bottom=Math.ceil(Math.max(y0,y1))+extra;
   for(let y=top;y<bottom;y++)for(let x=l;x<r;x++){
     const u=x+.5-x0,t=y+.5-y0;
     const lo=a*t-b*u,hi=c*(y+.5-y1)-d*(x+.5-x1);
     if((j&&lo<0)||(j<2&&hi>=0)||lo-hi<.01)continue;
     const q=lo/(lo-hi),row=Math.floor(cy+3*j+lengths[j]*q);
     if(row<0||row>=src.h)continue;
     const nx=mix(a,c,q),ny=mix(b,d,q);
     const col=Math.floor(cx+2+((u-(x1-x0)*q)*nx+(t-(y1-y0)*q)*ny)/(sx*(nx*nx+ny*ny)));
     if(col>=0&&col<src.w)v[(y+size)*n+x+size]=src.v[row*src.w+col];
   }
 }
 put(z,'m_coat',at,flip,0,1,1,{w:n,h:n,p:[size,size],v});
 return nodes.map(intoScene);
}
function manatoCoat({put,bone,hip,c,a,up,phase,w,sprint,stepX,lead,pivot,drag,plume,tail,attack,t}){
 const [x,y]=hip,profile=Math.abs(a)<.1;
 const turn=clamp(pivot*.58+drag/28,-1,1);
 const pressure=stepX*w*(1+.28*sprint);
 const draft=(j)=>{
   const delayed=plume?.fabric?.[j-1];
   return (delayed?.drift??pressure)*(22+13*sprint)
     +(delayed?.turn??turn)*(j===2?19:13)
     +(attack?c*clamp(tail*.53,-12,20):0);
 };
 const anchor=x+.5*a**6-c*(up?2.16:1.42),span=3.04*Math.abs(a);
 let seam=null;
 for(const k of [-1,1]){
   const near=profile?k===1:k*c<-.5;
   const front=k*c>.5;
   const sign=c>0?1:-1;
   const flip=profile?-sign:k;
   const at=profile?[x-sign*(near?2.9:1.37),y-(near?1.26:.72)]:[anchor+k*span,y-.85];
   const depth=up?2.72:near?(profile?2.29:1.32):.76;
   const angles=[0,1,2].map(j=>{
     const q=j*.5;
     const drift=draft(j);
     const ripple=Math.sin(phase-.4-q*1.55-k*.45)*w;
     const idle=(1-w)*(attack?0:Math.sin(t*3.12-q*1.64+.54*k))*q;
     if(profile){
       const open=(near?2.7:4.2)+sign*drift*(.20+.34*q)+lead*(1+4*q);
       return sign*clamp(open+(1+5*q)*ripple+idle*6,-2,34);
     }
     const wind=drift*(.32+.59*q);
     const angle=front?c*clamp(wind*c+4+ripple*4,-4,26):
       wind-k*(5+q*3+5*w+4.4*lead)+ripple*(1+9*q);
     return clamp(angle+idle*7,-61,61);
   });
   const sx=profile?(near?.66:.55):front?.64:.72+.28*Math.abs(a);
   const sy=profile?(near?.94:.87):.90-.06*lead;
   const chain=manatoDrape(put,bone,depth,at,flip,sx,sy+w*.035*Math.cos(2*phase-1.18+k*.52),angles,k<0?'L':'R');
   if(near&&!up)seam={chain,sign,center:x};
 }
 return seam;
}
// The sprite spans 24 cells along its axis. The rig expresses this as
// 17.7 units at 1x and allows 1.04x for a fully broadside greatsword.
const swordAxisUnits=17.7,swordMaxScale=1.04;
function swordAxisScale(span){
 return clamp(span/swordAxisUnits,.19,swordMaxScale);
}
function bladeInclination(row){
 // End poses already include the camera tilt. Their ground depth [6]
 // resolves the sign but isn't a camera-space Z coordinate.
 const projected=swordAxisScale(Math.hypot(row[2],row[3]));
 return (row[6]<0?-1:1)*Math.acos(clamp(projected/swordMaxScale));
}
function cleaveSpan(grip,home,t){
 // Keep the physical length fixed. The screen bearing is solved below,
 // independently of the inclination toward/away from the camera.
 const tilt=mix(bladeInclination(grip),bladeInclination(home),t);
 return swordAxisUnits*swordMaxScale*Math.cos(tilt);
}
// Recover from one fixed release pose. Re-evaluating the shortest path
// against the old moving blade every tick can flip the arc by a half turn.
const releasePoses=new Map();
function returnGreatsword(d,move,fromFrame,f,seq,rest,entry){
 const fromLast=move===0&&entry?.act==='attack';
 const key=fromLast?'loop'+d:move*8+d;
 if(!releasePoses.has(key)){
   const launch=pose({...sampleStroke(2,move,fromFrame,d,0,fromLast?entry:null),rawRelease:true});
   releasePoses.set(key,launch.pair[0].slice());
 }
 const grip=releasePoses.get(key),home=rest[0];
 const t=smooth((f-fromFrame)/((move===2?seq.link:seq.frames)-fromFrame)),lift=Math.sin(t*Math.PI);
 if(t>=1)return home.slice();
 if(d===2&&move===2){
   // Seen from the front, the point is still to screen right at the
   // end of the spin. Pass low across the belt, hoist it outside the
   // right elbow and only then lean it back behind the head.
   const [,x,y,u,v]=heavySample([
     [0,...grip.slice(0,4)],[2,0,-13,9,5],[4,-6,-12,1.6,5.2],
     [6,-9,-14,-4,-.6],[8,-10,-17,-2,-10],[10,-10,-18,5,-14.5],
     [12,-9.5,-17,13.5,-11],[14,...home.slice(0,4)]
   ],f-fromFrame);
   return [x,y,u,v,mix(grip[4],home[4],t),smooth((t-.38)/.62),mix(grip[6],home[6],t)];
 }
 const theta=Math.atan2(grip[3],grip[2]),target=Math.atan2(home[3],home[2]);
 let arc=Math.atan2(Math.sin(target-theta),Math.cos(target-theta));
 if(Math.sin(theta+arc*.5)>.38&&Math.abs(arc)>2.38)arc-=Math.sign(arc)*2*Math.PI;
 if((d===0||d===1)&&move<3){
   // The cleave ends in front. Lift the point beyond the cheek, then
   // bring the elbow in as the blade tips over the right shoulder.
   // A rising cut finishes high, so lower that grip directly. The
   // diagonal sweep comes back low across the chest, below the chin.
   const cleave=move===0,outside=cleave||move===2&&d===0;
   const carry=cleave?lift*(1-smooth((t-.42)/.44)):outside?lift*(1-smooth((t-.55)/.35)):0;
   const inward=cleave?smooth((t-.08)/.86):outside?smooth((t-.28)/.72):t;
   // t already eases the entire return. A second ease in the middle
   // made the tip whip past vertical while the wrist was still extended.
   const pitch=theta+arc*t;
   const length=cleave?cleaveSpan(grip,home,t):
     mix(Math.hypot(grip[2],grip[3]),Math.hypot(home[2],home[3]),t)*(1-lift*(outside?.18:.07));
   const x=mix(grip[0],home[0],inward)+carry*(d===1?4.8:2.45);
   const y=mix(grip[1],home[1],t)+lift*(move===1?.9:outside?-.9:1.45);
   const z=mix(grip[4],home[4],t);
   const depth=mix(grip[6],home[6],outside?smooth((t-.4)/.6):t);
   return [x,y,Math.cos(pitch)*length,Math.sin(pitch)*length,z,smooth((t-.38)/.62),depth];
 }
 const overhead=move===3?0:(d===2?.48:d===7?.46:0)*lift;
 // Turn the blade upright around the outside of the cheek, then settle
 // the spine on the shoulder. Avoid sweeping horizontally at neck height.
 const len=mix(Math.hypot(grip[2],grip[3]),Math.hypot(home[2],home[3]),t)*(1-.12*lift)+overhead*3.4;
 const phi=theta+arc*t,side=[1,0,-1,-1,-1,-1,1,1][d];
 return [mix(grip[0],home[0],t)+side*lift*1.74,mix(grip[1],home[1],t)-lift*2.75-overhead*4.4,
   Math.cos(phi)*len,Math.sin(phi)*len,mix(grip[4],home[4],t),smooth((t-.17)/.83),mix(grip[6],home[6],t)];
}
// The neckline follows the chin one-for-one, while the hem stays on the belt.
// Only add cloth in the middle. Never duplicate outline, buckle or collar pixels.
function manatoJacket(id,hipY,neckY){
 const src=Parts[id];
 const extra=clamp(Math.round(hipY)-Math.round(neckY)-7,0,3);
 if(!extra)return null;
 const {w,h,p,v}=src;
 const row=clamp(p[1]-4,0,h-1),end=(row+1)*w;
 const fabric=v.slice(end-w,end);
 const copy=v.slice(0,end);
 for(let i=0;i<extra;i++)copy.push(...fabric);
 return {w,h:h+extra,p:[p[0],p[1]+extra],v:copy.concat(v.slice(end))};
}
function manatoFrame({put,bone,pair,hip,chest,neck,head,torso,tilt,run,stride,beat,gaitX,gaitY,sprint,attack,mode,f,dx,dy,twist,tail,t,turn,edgeRoll,two,entry,incoming,bearing:facing,pivot,drag,settle,move,d,at,plume}){
 const [x,y]=hip,ang=torso*45*D,c=Math.cos(ang),a=Math.sin(ang),look=view(torso);
 const sign=c<-.2?-1:1,up=look>=3;
 const w=run?stride:entry?.act==='run'?entry.stride*incoming:0;
 const phase=run?beat:entry?.act==='run'?entry.runPhase*2*Math.PI:0;
 const stepX=run?gaitX:Math.cos((entry?.travel||0)*45*D),stepY=run?gaitY:Math.sin((entry?.travel||0)*45*D);
 const loose=Math.sin(phase-.4)*w;
 const wind=tail*.32+turn*10;
 const sweep=attack?Math.min(1,Math.abs(twist)*.5):0;
 const snap=attack?clamp((y+10)/3):0;
 const lead=attack?clamp((Math.abs(tilt)*.21+snap*.8+sweep*.25))*(1-incoming):0;
 const segment=(z,id,from,to,flip,len=4)=>{
   const vx=to[0]-from[0],vy=to[1]-from[1];
   put(z,'m_'+id,from,flip,Math.atan2(-vx,vy)/D,1,Math.max(.48,Math.hypot(vx,vy)/len));
 };
 manatoLegs({put,bone,segment,hip,torso,bearing:facing,run,w,phase,stepX,stepY,lead,snap,sprint,turn,drag,settle,attack,f,mode,twist,dx,dy,pivot,
   landing:mode==='cleave'&&entry?.landing?.legs,incoming});
 put(2.35,look===2||look===4?'m_pantsCenter':'m_pants',[x,y-.5]);
 const seam=manatoCoat({put,bone,hip,c,a,up,phase,w,sprint,stepX,lead,pivot,drag,plume,tail,attack,t});
 manatoBrush({put,bone,hip,facing,torso,w,phase,stepX,stepY,lead,sprint,attack,f,mode,d,tail,t,pivot,drag,plume,incoming,seam,
   previousTip:mode==='cleave'&&entry?.landing?.brush});
 const jacket=['side','oblique','chest','turn','rear'][look];
 const base=[mix(x,chest[0],.45),y];
 const jacketTilt=tilt*3.8+w*Math.sin(phase-.36)*a*4.2;
 const garment='m_'+jacket;
 const pinned=!attack&&!incoming;
 put(4,garment,base,look===1?-sign:sign,jacketTilt,1,pinned?1:clamp((y-neck[1])/7,.91,1.18),
     pinned?manatoJacket(garment,base[1],neck[1]):null);
 const id=['profileRight','threeRight','front','angle','profile','backLeft','north','back'][mod8(Math.round(head))];
 put(10,'m_'+id,neck);
 // The sword rests on his right shoulder. Seen from his left (including
 // rear-left), that shoulder and the guard stay beyond the hair.
 const [main,other]=pair,grip=main.slice(0,2);
 const shoulderLoad=clamp(main[5]||0);
 const bearing=Math.atan2(main[3],main[2]),phi=bearing/D;
 const vx=Math.cos(bearing),vy=Math.sin(bearing);
 const close=main[4]>-.22;
 const onShoulder=shoulderLoad>.34;
 // On the right profile the sword rests on the near shoulder. Use
 // the current head and wrist depth, even while turning through a cut.
 // The returning hand can already be on the far side in a spin.
 const rightView=id==='profileRight'||id==='threeRight';
 const nearRight=rightView&&main[4]>.18;
 const behind=onShoulder?!up:!close;
 // On the far side, the head consistently occludes the steel. The hilt
 // never jumps over an ear merely because the hand is above the collar.
 const over=attack&&!onShoulder&&close&&main[4]>.42&&a>.28&&grip[1]>neck[1]+5.4&&vy>.06;
 const farPath=!onShoulder&&!close;
 const steel=nearRight?10.27:farPath?.39:behind?3.1:onShoulder?8.53:over?10.27:9.26;
 const edge=edgeRoll<0?-1:1;
 const flat=Math.abs(edgeRoll)<.28;
 const length=Math.hypot(main[2],main[3]);
 // Carry the loaded blade's curve through the first frames of a block.
 const bend=attack?steelFlex(d,move,at,f,length):(entry?.guardFlex||0)*incoming;
 const size=swordAxisScale(length)*(1-.0011*bend*bend);
 const rearHead=id==='back'||id==='north';
 const viewLoad=rearHead?smooth((1-Math.abs(mod8(facing)-6.5))/.48):0;
 const cleaving=attack&&mode==='cleave';
 const nearLift=cleaving&&d===7?smooth((29-f)/1.35)*(1-incoming):0;
 const backLoad=viewLoad*shoulderLoad;
 const width=(flat?1:.34+.66*Math.abs(edgeRoll))*(.78+.22*smooth(length/14))*(1-.11*backLoad);
 const handDepth=nearRight?10.49:close?9.49:farPath?.61:3.53;
 const blade=flat?'m_edgeOn':'m_sabre',rotation=phi-(edge===1?0:180);
 let napeCut=null;
 // From the near shoulder the blade recedes beside the head. A depth
 // crossing alone must not punch a hole in the edge along the hair.
 // Only reveal a leading tip separately when the grip is on the far side.
 if(rightView&&main[4]<-.18){
   const nearZ=main[4]*8,travelZ=(main[6]||0)*24*(1+clamp((corr?.[14]||0)/100,-.6,.8));
   if(nearZ+travelZ>0){
     const src=Parts[blade],collar=src.p[0]+3;
     napeCut=clamp(Math.round(src.p[0]-(src.w-src.p[0])*nearZ/travelZ),collar,src.w);
   }
 }
 if(backLoad>0||nearLift&&viewLoad){
   // The tip clears the far shoulder first. Move the depth boundary
   // along the steel while lifting it instead of popping the whole
   // sword through the head. The hilt stays in the wrist's plane.
   const src=Parts[blade],root=src.p[0]+3;
   // An upright blade clears the outside of the skull before its
   // depth changes. Keep its full length visible during that pass.
   const upright=smooth((-vy-.35)/.48)*smooth((grip[0]-neck[0]-4)/3);
   const windAway=mode==='vault'&&attack&&facing===6?smooth(f/4)*smooth((11-f)/4):0;
   const reveal=viewLoad*Math.max(nearLift,(1-windAway)*mix(smooth(shoulderLoad),smooth(shoulderLoad/.18),upright));
   const cut=Math.round(mix(src.w,root,reveal));
   if(cut<src.w)napeCut=cut;
 }
 put(steel,blade,grip,edge,rotation,size,width,null,bend*edge,napeCut);
 if(!flat&&onShoulder&&close)put(handDepth-.1,'m_guard',grip,edge,phi-(edge===1?0:180),size,width);
 put(handDepth-.08,'m_haft',grip,1,phi);
 const end=[grip[0]-vx*5.62-vy*.44,grip[1]-vy*5.62+vx*.44];
 const cord=stepX*w*32+wind*.96+5*Math.sin(4*t)+loose*8+
   (attack?clamp(-vx*vy*42+c*lead*31,-54,54):0);
 put(handDepth-.16,'m_cord',end,cord<0?-1:1,cord,1,clamp((2-end[1])/7,.42,1));
 const free=cleaving?counterPose(d,f,twist,chest):null;
 const clavicle=cleaving?(d+side(d)*twist)*45*D:ang;
 const axC=Math.cos(clavicle),axS=Math.sin(clavicle);
 for(let j of c>=0?[1,0]:[0,1]){
   const k=j?-1:1,row=pair[j],hand=row.slice(0,2);
   const inFront=row[4]>-.22;
   const far=c*k<-.3||up&&Math.abs(c)<.1;
   const shoulder=k*w*Math.sin(phase+.08);
   const sh=[chest[0]+.5*axS**6-k*(axS*5.25+axC*.6)+stepX*shoulder*.55,chest[1]-1.42+axC*k*.68+shoulder*.55];
   const ax=hand[0]-sh[0],ay=hand[1]-sh[1],span=Math.max(.01,Math.hypot(ax,ay));
   const reach=clamp(1-9/span);
   sh[0]+=ax*reach;sh[1]+=ay*reach;
   const flex=clamp(Math.sqrt(Math.max(0,20.25-span*span*.25)),.25,3.5);
   const down=clamp((Math.abs(ax)+.9)/3.2);
   const elbow=[mix(sh[0],hand[0],.49)-k*a*flex*.5-c*flex*.58,
     mix(sh[1],hand[1],.51)+flex*down];
   if(!j&&shoulderLoad){
     elbow[0]=mix(elbow[0],sh[0]+(hand[0]-sh[0])*.35-a*2.6-c*.8,shoulderLoad);
     elbow[1]=mix(elbow[1],sh[1]+3.84,shoulderLoad);
   }
   if(j&&two<1){
     const pump=clamp((ax*c+ay*a*.25)/5)*w;
     elbow[0]=mix((sh[0]+hand[0])/2-c*(1.18+.52*w+1.04*pump)+a*.75,elbow[0],two);
     elbow[1]=mix((sh[1]+hand[1])/2-.36+w*.58+pump*.83,elbow[1],two);
   }
   if(j&&free){
     const blend=free.weight*(1-incoming);
     for(let i=0;i<2;i++)elbow[i]=mix(elbow[i],free.elbow[i],blend);
     // Preserve the silhouette of a folded arm without stretching either
     // sleeve past its full reach on a three-quarter projection.
     for(const joint of [sh,hand]){
       const reach=Math.hypot(elbow[0]-joint[0],elbow[1]-joint[1]);
       if(reach>4.8)for(let i=0;i<2;i++)elbow[i]=mix(joint[i],elbow[i],4.8/reach);
     }
   }
   const front=nearRight&&(!j||two>.42&&inFront)?10.1:inFront?7.48:farPath?.48:3.4;
   segment(far?3.26:5.8,j?'plate':'deltoid',sh,elbow,k,4.5);
   segment(front,j?'wrap':'sleeve',elbow,hand,k,4);
   const overGrip=over&&hand[1]>neck[1]+4.5;
   put(inFront?j?(two>.42?handDepth+.21:8.75):overGrip?10.55:handDepth+.27:farPath?.72:3.72,
       j&&two<.42?'m_glove':'m_grip',hand,k);
   bone(chest,sh,'shoulder'+(j+1));bone(sh,elbow,'upperArm'+(j+1));bone(elbow,hand,'forearm'+(j+1));
 }
 bone(grip,end,'haft');
 bone(grip,[grip[0]+vx*size*24-vy*bend,grip[1]+vy*size*24+vx*bend],'edge');
}
