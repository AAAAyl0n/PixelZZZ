// Billy C. One articulated pose drives muzzle sockets, the editor rig,
// and the depth raster. Only the last step depends on the destination canvas.
import {Quaternion,Vector3,Euler,Matrix4} from 'three';
import {model,syncMesh,render} from './project.mjs';
import {raiseGuns} from './model.mjs';
import {prepareScarf,updateScarf} from './scarf-live.mjs';
import {stepCurve,bodyCurve} from './gait.mjs';
const rad=Math.PI/180,tilt=19,V=Math.sin(tilt*rad),U=Math.cos(tilt*rad);
const vec=(...v)=>new Vector3(...v),quat=()=>new Quaternion();
const sat=x=>Math.max(0,Math.min(1,x)),ease=v=>{const f=sat(v);return f*f*(3-2*f)};
const {root,head,hips,chest,scarf,legs,arms}=model;
const poseRest=()=>arms.map(({shoulder,elbow,wrist})=>{
 const up=shoulder.quaternion.clone(),lo=up.clone().multiply(elbow.quaternion);
 return [up,lo,lo.clone().multiply(wrist.quaternion)];
});
model.pose({slim:true});const rest=poseRest();
prepareScarf(model);
// Only the slide travels. The muzzle, grip, trigger guard and chamber stay
// rigidly attached to the socket used by the tracer and aim calculation.
const slideParts=arms.map(({gun})=>gun.children.filter(m=>m.position.y>4&&m.position.y<11&&m.position.z<-2.15).map(m=>[m,m.position.y]));
const scaleOf=(p,j)=>Math.max(.4,Math.min(1.8,1+(p.corr?.[14+j*2]||0)/100));
// Authoring offsets are measured in sprite pixels. Lift those vectors into
// the camera plane after IK. Bend just the two affected sleeve sections;
// the gun, fingers and palm translate as a single rigid socket.
function correct(p){
 const a=p.corr,c=Math.cos(p.theta),s=Math.sin(p.theta);
 const delta=i=>vec(c*a[i]-s*V*a[i+1],-U*a[i+1],s*a[i]+c*V*a[i+1]);
 const at=o=>vec().setFromMatrixPosition(o.matrixWorld);
 const shift=d=>new Matrix4().makeTranslation(d.x,d.y,d.z);
 const move=(part,m)=>part.traverse(n=>n.matrixWorld.premultiply(m));
 const offset=delta(10),neck=delta(12);
 move(hips,shift(offset));move(chest,shift(neck));
 function fit(start,end,da,db){
   const pos=at(start),old=at(end).sub(pos),next=old.clone().add(db).sub(da);
   if(next.length()<.01)return;
   const q=quat().setFromUnitVectors(old.clone().normalize(),next.clone().normalize());
   const m=shift(pos.clone().add(da)).multiply(new Matrix4().makeRotationFromQuaternion(q));
   // Scale along the segment instead of a global screen axis.
   const k=next.length()/old.length()-1,axis=old.normalize();
   const stretch=new Matrix4();
   for(let r=0;r<3;r++)for(let j=0;j<3;j++)
     stretch.elements[4*r+j]+=k*axis.getComponent(r)*axis.getComponent(j);
   m.multiply(stretch).multiply(shift(pos.negate()));
   for(const n of start.children)if(n.isMesh)n.matrixWorld.premultiply(m);
   start.matrixWorld.premultiply(shift(da));
 }
 for(const [i,{shoulder,elbow,wrist,hand,gun}] of arms.entries()){
   const joint=delta(i*5+3),grip=delta(i*5);
   fit(shoulder,elbow,vec(),joint);fit(elbow,wrist,joint,grip);
   move(wrist,shift(grip));
   const origin=at(hand);
   const rotation=new Matrix4().makeRotationAxis(vec(s*U,-V,-c*U),a[5*i+2]*rad);
   move(hand,shift(origin).multiply(rotation).multiply(shift(origin.clone().negate())));
   const stretch=new Matrix4().makeScale(1,scaleOf(p,i),1);
   move(gun,gun.matrixWorld.clone().multiply(stretch).multiply(gun.matrixWorld.clone().invert()));
   fit(legs[i].leg,legs[i].knee,offset,vec());
 }
}
const gaitFeet=legs.map(({leg,knee,ankle},i)=>({
  a:knee.position.length(),b:ankle.position.length(),
  thigh:knee.position.clone().normalize(),shin:ankle.position.clone().normalize(),
  idle:leg.position.clone().add(knee.position).add(ankle.position),
  ready:vec((i?1:-1)*3.98,2,.4-(i?1:-1)*2.18)
}));
// Grounded two-link IK. Transfer the pelvis first, then free the rear heel.
// Keep the original two limb lengths when a sprint reaches full extension.
function stride(i,p,plant,shift,load,side,forward,base){
 const {leg,knee,ankle}=legs[i],s=i?1:-1,{a,b,thigh,shin,idle,ready}=gaitFeet[i];
 const w=p.w,t=(p.phase+i*.5)%1,fast=p.sprint;
 const gait=stepCurve(t,fast),burst=p.skip?.cycle[i?'other':'first'];
 const blend=p.dash;
 const along=gait.travel+(burst?blend*(burst.along-gait.travel):0);
 const pass=gait.flight,across=side*along*w;
 const foot=idle.clone().lerp(ready,plant);
 // Narrow two forward tracks; open the outside leg on a lateral cut and
 // gather the other foot without letting the ankles cross each other.
 const lateral=Math.abs(side),ahead=Math.abs(forward);
 foot.x-=s*(.92-.41*plant)*w*ahead;
 const gather=Math.max(0,s*foot.x-2.55-.64*lateral);
 foot.x+=s*across<0?-s*gather*Math.tanh(.36*Math.abs(across)/Math.max(.01,gather)):across*.75;
 foot.z*=1-w*(.78-.47*lateral);
 foot.z+=along*w*forward+side*w*s*.48;
 const swap=4*p.theta+i*Math.PI;
 const turning=Math.tanh(Math.abs(p.turn||0)*.48)*(1-w)*(1-plant);
 const turnStep=turning*(.5-.5*Math.cos(swap))**2;
 const pivot=(p.pivot||0)*(1-plant)*(1-w)-turning*.19*Math.sin(swap);
 const xx=foot.x,zz=foot.z;
 foot.x=xx*Math.cos(pivot)+zz*Math.sin(pivot);
 foot.z=zz*Math.cos(pivot)-xx*Math.sin(pivot);
 const plantStep=(i?1.05:.45)*Math.sin(plant*Math.PI)*(1-w);
 const clearance=burst?gait.clearance*(1-blend)+burst.lift*blend:gait.clearance;
 const lift=w*clearance*(1-.24*lateral)+plantStep+1.03*turnStep;
 // Roll about whichever corner of the sole touches first, not the ankle.
 const pitch=burst?gait.pitch*(1-blend)+burst.toe*rad*blend:gait.pitch;
 const toe=w*(pitch*forward+.21*lateral*pass)+turnStep*.17;
 const bank=-side*w*(pass*.19+.085*gait.push);
 const bottom=Math.cos(toe)*(1.98*Math.cos(bank)+2.065*Math.abs(Math.sin(bank)))+
   Math.sin(toe)*(toe<0?-2.3:3.96);
 foot.y=bottom+.02+lift;
 leg.position.set(s*1.94+shift,base-.56,-load);
 const dir=foot.sub(leg.position),d=Math.max(2.9,Math.min(a+b-.018,dir.length()));
 dir.normalize();
 const pole=vec(s*(.43-.28*w*ahead)+side*w*(.28+.42*pass),0,1);
 pole.addScaledVector(dir,-pole.dot(dir)).normalize();
 const at=(a*a-b*b+d*d)/(2*d);
 const upper=dir.clone().multiplyScalar(at).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-at*at)));
 const lower=dir.multiplyScalar(d).sub(upper);
 leg.quaternion.setFromUnitVectors(thigh,upper.normalize());
 const shinQ=quat().setFromUnitVectors(shin,lower.normalize());
 knee.quaternion.copy(leg.quaternion).invert().multiply(shinQ);
 ankle.quaternion.copy(shinQ.invert()).multiply(quat().setFromEuler(
   new Euler(toe,s*(.18+.055*plant-w*(.13*ahead+.11*lateral))+side*w*(.24+.17*pass)+pivot,bank,'YXZ')));
}
function perform(p){
 const {w,theta,phase,sprint,dash,time,travelX,travelY,pulses,shock}=p;
 const lift=ease(p.raise),plant=ease(p.raise*1.18);
 const [r,l]=pulses,turn=(r[5]-l[5])*lift,load=(r[6]+l[6])*lift;
 const kick=(r[5]+l[5])*lift,weight=(r[6]-l[6])*lift;
 const {sway,drive,loadY,arm,twist}=bodyCurve(phase,sprint);
 const roll=arm*w,stop=p.stop||0;
 const sn=Math.sin(theta),cs=Math.cos(theta);
 const side=travelX*cs-travelY*sn,forward=travelX*sn+travelY*cs;
 const bank=Math.tanh((p.turn||0)/7)*(1-lift);
 const shift=.68*weight+sway*w*(1-.36*lift)+side*(w*.52+stop*.36)+dash*side*.53-.26*bank;
 const back=.48*load-(.32*w+drive*w+.38*stop)*forward;
 const base=11.81-.4*plant-.59*load+w*loadY*(1-.16*lift)-1.4*dash-.38*stop;
 hips.position.set(shift,base,-back);
 for(let i=0;i<2;i++)stride(i,p,plant,shift,back,side,forward,base);
 const wave=Math.sin(time*2.67)*(1-w);
 chest.position.set(0,.38-.19*plant+(.17-.074*plant)*wave,0);
 const lean=w*(.082+sprint*.118)*(1-.78*dash)+.18*dash+.036*stop;
 const hit=shock?.weight||0;
 chest.rotation.set(-.012+.137*plant+.012*wave+forward*lean-.108*kick-.102*hit,
   -.048+.126*plant-.115*turn+twist*w*(1-.7*lift)*(.64+.36*forward)+.062*bank,
   -.014+.021*plant+.007*wave-lean*side+.048*turn+.052*sway*w-.025*bank-hit*.105*(shock?.x||0));
 head.rotation.set(.033-.112*plant-.066*forward*w+.056*kick,
   -chest.rotation.y*.85,-chest.rotation.z*.82);
 updateScarf(model,p);
 raiseGuns(chest,arms,{pulses});
 for(const [i,{shoulder,elbow,wrist}] of arms.entries()){
   const [up0,lo0,hand0]=rest[i];
   const up=shoulder.quaternion,lo=up.clone().multiply(elbow.quaternion);
   const hand=lo.clone().multiply(wrist.quaternion);
   // The elevated ground camera compresses depth. A shared small wrist pitch
   // keeps both sights on the pointer without turning the torso end-on.
   hand.multiply(quat().setFromAxisAngle(vec(1,0,0),p.pitch));
   // The hand holding the upright pistol tips forward first. The lowered
   // pistol passes outside the hip as that elbow swings forward.
   const handT=ease((p.raise-(i?.1:0))/(i?.9:.88));
   const armT=ease((p.raise-(i?0:.045))/(i?.935:.955));
   const arc=Math.sin(Math.PI*armT);
   up.slerp(up0,1-armT);lo.slerp(lo0,1-armT);hand.slerp(hand0,1-handT);
   const swing=(i?-1:1)*roll*(1-lift)*(.52+.48*forward)*(1-.75*dash);
   const carry=(w+.38*dash)*(1-lift);
   // On a lateral plant the outside knee passes close to the low pistol.
   // Open the elbow and clear a lane before the foot comes through.
   const clear=i?Math.max(0,side)*carry*(.62+.38*sprint):0;
   up.premultiply(quat().setFromEuler(new Euler((i?.225:.144)*swing-.14*dash,(i?1:-1)*arc*.15,
     (i?1:-1)*(arc*.14+(i?.205:.085)*carry)-bank*.046+.23*clear)));
   lo.premultiply(quat().setFromEuler(new Euler((i?.185:.102)*swing-(i?.47*carry:.068*carry),
     (i?1:-1)*arc*.11,-bank*.037+.16*clear)));
   hand.premultiply(quat().setFromEuler(new Euler((i?-.61:.37+.09*sprint)*carry+.09*swing,0,i?-.12*carry:0)));
   elbow.quaternion.copy(up).invert().multiply(lo);
   wrist.quaternion.copy(lo).invert().multiply(hand);
   for(const [piece,y] of slideParts[i])piece.position.y=y-.88*pulses[i][1]*lift;
 }
 root.updateMatrixWorld(true);
 if(p.corr?.some(v=>v))correct(p);
}
function makeFrame(p){
 perform(p);
 const a=p.theta,c=Math.cos(a),s=Math.sin(a),point=vec();
 const project=(obj,x=0,y=0,z=0)=>{
   const v=point.set(x,y,z).applyMatrix4(obj.matrixWorld),depth=v.z*c-v.x*s;
   return [v.x*c+v.z*s,-v.y*U+depth*V,depth*U+v.y*V];
 };
 const xy=(o,...args)=>project(o,...args).slice(0,2);
 const bones=[],pair=[],blades=[],link=(a,b,k)=>bones.push([a,b,k]);
 const hip=xy(hips),neck=xy(head),center=xy(chest,0,8.2,0);
 link([0,0],hip,'root');link(hip,center,'spine');link(center,neck,'neck');link(neck,xy(head,0,8,0),'head');
 for(const [j,{shoulder,elbow,hand,gun}] of arms.entries()){
   const {leg,knee,ankle}=legs[j],side=j+1;
   link(xy(leg),xy(knee),'thigh');link(xy(knee),xy(ankle),'shin');
   link(center,xy(shoulder),'shoulder'+side);link(xy(shoulder),xy(elbow),'upperArm'+side);
   const grip=xy(hand),bore=xy(gun,0,0,-1.59),depth=project(gun,0,11.4,-1.59);
   const tip=depth.slice(0,2),dx=tip[0]-bore[0],dy=tip[1]-bore[1],length=Math.hypot(dx,dy);
   const axis=[dx/length,dy/length],layer=p.mode?.[j?'off':'main']||'auto';
   const behind=layer==='auto'?depth[2]<project(chest,0,8.2,0)[2]-.7:layer!=='front';
   link(xy(elbow),grip,'forearm'+side);link(grip,tip,'edge');
   blades.push({root:grip,bore,tip,axis,length,projection:length/9.576,behind,depth:layer,
    scale:scaleOf(p,j),roll:0,rollCos:1,rollSin:0,bend:0,flex:0,aimOffset:(p.corr?.[5*j+2]||0)*rad,spatialZ:depth[2]});
   pair.push([...grip,tip[0]-grip[0],tip[1]-grip[1],depth[2]]);
 }
 const hd=p.headDir??p.d,dir=(10-hd)%8,face=['side','three','front','three','side','turn','back','turn'][hd];
 const coat=['profile','oblique','chest','oblique','profile','rear3','rear','rear3'][p.d];
 const ids=[coat,face,'sleeve','sleeve','gun','gun','scarf','leg','leg','belt'].map(s=>'b_'+s);
 const stamp=(parts,grid,pix,raised,pick)=>{
   // A pose may be cached by the editor or a dash afterimage. Only reuse
   // joint matrices when no other actor has been posed in between.
   if(last!==p){perform(p);last=p}
   syncMesh(true,true);
   const {w,h,out,ids:mask}=render(a/rad,tilt,'mixed',1,false,{dir,parts,passing:p.passing,
     aligned:p.raise>=.86&&blades.every(g=>!g.aimOffset&&g.scale===1&&g.depth==='auto'),pitch:p.pitch,blades});
   const {O,B,W,H}=grid;
   for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
     if(!out[k*4+3])continue;
     const X=x+O-w/2,Y=y+B-h+5;
     if(X<0||Y<0||X>=W||Y>=H)continue;
     const u=Y*W+X,n=4*k,tag=mask[k];
     pix[u]=out[n]<<16|out[n+1]<<8|out[n+2];
     if(raised&&tag>=2&&tag<=6)raised[u]=1;
     if(pick?.index===u)pick.id=ids[tag]||ids[0];
   }
 };
 last=p;
 return {bones,hip,neck,pair,blades,head:hd,bearing:(10-a/(45*rad))%8,tail:[],two:0,drawn:true,
   scarfTip:xy(scarf,...scarf.userData.tip.toArray()),
   nativeRoll:0,tilt:neck[0]-hip[0],layers:ids.map((id,z)=>({id,z,at:hip,flip:1,r:0,sx:1,sy:1})),stamp};
}
let last;
export function solve(p){
 const yaw=p.yaw??(2-p.d)*Math.PI/4;
 const depth=.59+.165*Math.abs(Math.cos(p.angle));
 const target=Math.atan2(Math.cos(p.angle),Math.sin(p.angle)/depth);
 p.pitch=Math.atan((depth-V)*Math.cos(target)/U);
 p.theta=yaw+ease(p.raise)*Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
 return makeFrame(p);
}
