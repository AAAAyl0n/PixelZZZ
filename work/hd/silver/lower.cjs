'use strict';
// Only texels inside the existing atlas windows belong to the skin.
// The pivots of small sock strips still use the parent tile's local coordinates.
const original=require('../kit/parts.json'),parts={};
const ink={'.':0,'#':0x151624,c:0x292937,d:0x414052,h:0x686579,
  l:0xc5ef49,g:0x98c832,m:0x597c2c,o:0xff7733,
  s:0xffe2c7,t:0xd88c74,w:0xdde2f1,b:0x979bae,
  a:0x4c4859,f:0x353342,i:0x242230,r:0x865954};
function paint(key,offset,...rows){
  const id='skirt'+key,{w,h,p}=original[id],v=Array(w*h).fill(0);
  rows.forEach((line,y)=>[...line].forEach((symbol,j)=>{
    const x=p[0]+offset+j;
    if(x<0||x>=w||y>=h||!(symbol in ink))throw Error(id+': '+line);
    v[y*w+x]=ink[symbol];
  }));
  parts[id]={w,h,p:[...p],v};
}
// Legacy shoe windows remain available for older user-edited atlases.
paint('Toe',-2,'#mg#.','#dbw#');
paint('Heel',-2,'#mg.','#bw#');
paint('Foot',-2,'#lg.','#wb#');
paint('Lift',-2,'.#mg','.#w#');
// The larger trainers occupy previously unused leg cells in the shared sheet.
// Their sole ends at local y=3, with the same ankle anchor for all views.
function trainer(id,offset,...rows){
 const {w,h,p}=original[id],v=Array(w*h).fill(0);
 rows.forEach((line,y)=>[...line].forEach((c,i)=>{
   let x=p[0]+offset+i;
   if(!(c in ink)||x<0||x>=w||y>=h)throw Error(id);
   v[y*w+x]=ink[c]
 }));
 parts[id]={w,h,p:[...p],v}
}
trainer('legsF',-2,'#glg#.','#mdww#','.#dd#.');
trainer('stepB',-2,'#glg#','#bww#','.#cd#');
trainer('legsE',-2,'#mgl#..','#dgwww#','.#cddb#');
trainer('legsB',-2,'#mgm#.','#chbw#','.####.');
trainer('legsN',-2,'#mgg#','#ddb#','.#c#.');
trainer('legsW',-2,'#mg#..','#dhbw#','.#ccd#');
trainer('stepA',-3,'.#mg#.','#dhgl#','.#cbw#');
// Each pleat has a dark valley and a lit face. Registration row tucks under the belt.
paint('Front',-5,'.#dfcccod#.','#dh#cfd#cd#','.#...#...#.');
paint('Side',-5,'.#dciccc#.','#ad#fd#cc#','.#...#....');
paint('Quarter',-6,'.#dcfcdoic#.','#ad#cd#fdic#','.#...##...#.');
paint('Away',-6,'.#ccficcdd#.','#cd#fd#chdc#','..#..##...#.');
paint('North',-6,'.#cdcfcdcc#.','#ad#fc#fddc#','.#...##...#.');
paint('Gather',-5,'.#ccdicc#.','#df#dc#fc#','#..#..#...');
paint('Pass',-6,'.#cfcidcc#.','#da#dc#fdc#','.#...#.....');
paint('Drive',-7,'..#fdcicdc#.','.#dh#fd#cdcc#','.##...##...#.');
paint('Fan',-7,'..#dccfccdc#.','.#dh#cd#fdcc#','.##...##...#.');
paint('Sweep',-8,'...#cfdcicc#.','.#dh#cd#fdicc#','.##....##...#.');
paint('Fall',-6,'..#dcccdc#.','.#ad#df#cc#','.#d#..#.##.');
paint('Press',-6,'.#cdcifcdd#.','#ad#fd#cdcc#','...#...#....');
paint('Ground',-6,'..#cdcdid#..','#dc#fc#fdcc#');
// Short bare strip, thin top band, a grey knee reflection and a narrow ankle.
// The row-wise construction lets socks bend cleanly without rotating single pixels.
paint('Near',-2,'#tss#');
paint('Far',-2,'#tts#');
paint('Toward',-2,'#cfi#');
paint('Behind',-2,'#icc#');
paint('Reach',-2,'#fda#');
paint('Fold',-2,'#cfc#');
paint('Wake',-2,'#cf#');
paint('Return',-2,'#ic#');

function silverSkirtLayer({put,bone,hip,cycle,d,baseD=d,entry,carryMix=1,sprint=0,act,u,t,lean,drag=0,q,windup,slam,move,weapon,run,attack,s,dx,dy,v,stepWeight,gaitPhase=0,gaitX=0,gaitY=0}){
 const clip=(a,l=0,h=1)=>Math.max(l,Math.min(a,h)),round=Math.round;
 const mix=(a,b,t)=>a+(b-a)*t,soft=x=>clip(x)**2*(3-2*clip(x));
 const origin=round(hip[0]),sword=weapon===0;
 // Hold the two soles through the compression, including the half-grid hip bob.
 const ground=sword&&attack&&move===2?soft((u-.63)/.043)*soft((.848-u)/.04):0;
 const waist=round(hip[1]-.13*ground);
 // The first sample of a linked stroke has zero pose time. Keep its planted
 // foot instead of returning to a one-frame idle stance at that boundary.
 const link=act==='attack'&&move>0&&entry?.act==='attack'&&u<.001&&!run;
 const cut=(attack||link)&&sword;
 // The supporting leg is the character's left. Keep it closer to the hip.
 // Use the original line of attack while chest and head rotate past it.
 // d follows travel in the running rig. Shoes, hip lanes, pleats and the
 // direction the knee bends still belong to the actor, even at a full stop.
 const face=cut||run?baseD:d,ax=Math.cos(face*Math.PI/4),ay=Math.sin(face*Math.PI/4);
 if(run){
   v=[0,1,2,1,0,3,4,3][face];s=face>=2&&face<=5?-1:1
 }
 const side=Math.abs(ax)>.99,axial=Math.abs(ay)>.99;
 const home=[[-1,1],[1,-2],[2,-2],[1,-2],[1,-1],[-1,2],[-2,2],[-1,2]][face];
 const homeZ=[-1,-1,0,1,1,1,0,-1][face];
 const catchRun=cut&&entry?.act==='run'&&carryMix<1?clip(entry.stride??1)*(1-soft(carryMix)):0;
 // Preserve the planted ankle and speed as the first slash takes over.
 if(!cycle&&entry?.act==='run'&&(run||catchRun))cycle=silverCycle(entry.runPhase,entry.sprint??0);
 const phase=2*Math.PI*(run?u:catchRun>0?entry.runPhase:gaitPhase),wave=Math.sin(phase),lift=Math.cos(phase);
 const weight=clip(stepWeight??(run?1:0)),stride=run?weight:Math.max(catchRun,attack?weight*.78:0);
 const along=run?dx:catchRun?Math.cos(entry.travel*Math.PI/4):gaitX,depth=run?dy:catchRun?Math.sin(entry.travel*Math.PI/4):gaitY;
 const vertical=v===2||v===4,dir=vertical?1:s;
 const gaiting=run||catchRun>0,fast=cycle?.fast??0;
 const forward=ax*along+ay*depth,across=ay*along-ax*depth;
 const sidestep=across*across,reverse=clip(-forward);
 const widthStep=(4.38+fast*.94)*(1-sidestep*.69-reverse*.12);
 // From the front or rear, a side-step opens and closes the stance.
 // The trailing foot follows instead of crossing through the planted knee.
 const gap=axial?2.12+Math.abs(across)*(.88+.18*fast):sidestep*2.95;
 const kneeDir=gaiting?ax:along;
 const push=attack?Math.sin(Math.PI*clip(u)):0,crouch=clip((waist+5)/3);
 const jump=clip((-waist-8)/3);
 // Normalised phase, action blend, leading offsets L/R, lifted heels L/R,
 // knee thrust, and air under both feet. Linked stages share exact footfalls.
 let step;
 if(cut){
   const rows=move===0?[
    [0,0,-1,1,0,0,0,0],[.14,.22,-1,.6,0,0,.2,0],
    [.24,.68,-2,.2,0,1.9,1,0],[.31,.91,-3.1,2.6,0,1.3,1.1,0],
    [.365,1,-3.8,4.4,0,0,1.4,0],[.44,1,-4.2,3.8,.4,0,1.3,0],
    [.52,1,-2.8,2.9,1.2,0,.65,0],[.605,1,-2,2,0,0,.4,0],
    [.71,.88,-2,1.5,0,.95,.35,0],[.88,.17,-1,1,0,.1,.25,0],[1,0,0,0,0,0,0,0]
   ]:move===1?[
    [0,1,-2,2,0,0,.4,0],[.14,1,-2.7,2.4,0,0,.7,0],
    [.27,1,-3.2,3.6,.25,0,1.1,0],[.35,1,-3.4,4,0,0,1.4,0],
    [.43,1,-.6,2,2.2,0,1,0],[.51,1,2.8,-.8,1.05,0,1.05,0],
    [.565,1,3.4,-2.2,0,.6,1,0],[.618,1,2,-2,0,0,.6,0],
    [.73,.84,1.4,-1.7,0,1.4,.65,0],[.9,.13,.3,.4,0,0,.25,0],[1,0,0,0,0,0,0,0]
   ]:[
    [0,1,2,-2,0,0,.6,0],[.10,1,1,-2.2,1.1,0,1,0],
    [.19,1,4,-3,0,0,1.28,0],[.25,1,3.2,-3.3,0,1,1.1,0],
    [.32,1,1,-.8,0,2.3,.7,0],[.38,1,-1.4,2.3,.8,0,.45,.75],
    [.42,1,-2.5,1.7,1.75,0,-.35,1.35],[.49,1,-2.7,.15,.75,1,-.55,1.05],
    [.54,1,-1.9,-.9,0,1.75,.2,.3],[.58,1,-2.5,.9,0,2.2,.85,0],
    [.635,1,-3.7,3.4,0,1,1.2,0],[.677,1,-5.86,3.45,0,0,1.85,0],
    [.744,1,-5.86,3.36,0,0,1.7,0],[.808,1,-5.86,3.25,0,0,1.48,0],
    [.85,1,-3.3,3.2,1,0,.8,0],[.9,.83,-1.8,2.6,0,.4,.6,0],
    [.944,.45,-1.2,1.5,0,.9,.45,0],[1,0,0,0,0,0,0,0]
   ];
   let i=1;while(i<rows.length-1&&rows[i][0]<u)i++;
   const a=rows[i-1],b=rows[i],r=soft((u-a[0])/(b[0]-a[0]));
   step=a.map((x,j)=>mix(x,b[j],r));
   if(move&&entry?.act!=='attack')step[1]*=soft(u/.13)
 }
 const blend=cut?step[1]:attack?soft(push*1.4):0;
 const rest=vertical?1.94:v===0?1.04:1.52;
 const base=cycle?2:2-Math.max(0,-waist-8,cut?round(step[7]):0);
 const feet=[];
 for(const k of [1,-1]){
   const left=k===1;
   const hx=sword?home[left?0:1]:k*rest;
   const hz=sword?k*homeZ:vertical?0:k*dir;
   const lead=cut?step[left?2:3]:0;
   const shift=cut?lead*ax+k*ay*(axial?2.1+Math.abs(lead)*.24:.84):k*(rest+(v===0?1.62:.69)*push+crouch*1.06);
   const depthKey=cut?clip((lead*ay-k*ax*2)*.6,-1,1):hz;
   const rise=cut?step[left?4:5]:jump*(k===-dir?1.35:.2);
   const gaitFoot=cycle&&(k>0?cycle.first:cycle.other);
   const air=gaitFoot?gaitFoot.knee:clip(k*lift);
   const flight=4.6*k*wave-1.55*air;
   const arc=gaitFoot?gaitFoot.along*(1-sidestep*(axial?.74:.41)-reverse*.06):k*wave*widthStep;
   const sx=gaiting?arc*along+k*ay*gap+hx*sidestep*(side?1.52:.11)
      -ax*air*(1.48+.34*fast-.75*sidestep):flight*along+k*2.15*depth**7;
   const sz=gaiting?clip(arc*depth*.31-k*ax*.64,-1,1):clip(flight*depth*.37-k*along*.4,-1,1);
   // Both feet travel backwards under the pelvis while in contact.
   // Keep the lane width constant as the heel passes the supporting knee.
   const nextX=gaitFoot?clip(arc*along+k*ay*gap+hx*sidestep*(side?1.3:.06),-6.45,6.45):sx;
   const x=mix(mix(hx,shift,blend),nextX,stride),depthAt=mix(mix(hz,depthKey,blend),sz,stride);
   const kick=gaitFoot?stride*gaitFoot.lift*(1-.14*sidestep):mix(rise*blend,air*(gaiting?2.65+.52*fast-.54*sidestep:2.75),stride);
   feet.push({k,hx,x,kick,depthAt,air,toe:gaitFoot?gaitFoot.toe:0,pass:gaitFoot?.pass??0})
 }
 feet.sort((a,b)=>a.depthAt-b.depthAt);
 for(let i=0;i<2;i++){
   const {k,hx,x,kick,depthAt,air,toe,pass}=feet[i],near=i===1,z=near?1.86:1.59;
   const h=axial?((gaiting?hx:x)<0?-1:1):Math.sign(ax);
   // Meet the two outlines on column zero. Move the whole leg together,
   // so the sock stripes never shear against the top of the trainer.
   const legOrigin=origin+(face===2&&h<0?1:0);
   const profileNear=gaiting&&sword?k*homeZ>0:near;
   const shoe=kick>.78&&!(gaiting&&axial)?'stepA':axial?(ay<0?'legsN':'stepB'):!profileNear?'legsW':side?'legsE':ay<0?'legsB':'legsF';
   const pitch=toe*stride*(1-.62*sidestep)*(1-1.57*reverse);
   const pixels=cycle?silverTrainer(shoe,pitch,ax,ay,profileNear):null;
   const extra=pixels?pixels.h-3:0;
   // Pivot on the toe at push-off. Fold back towards the seat on the
   // passing frame, then open the knee for the next heel contact.
   const angle=pitch*Math.PI/180;
   const pivot=(pitch>0?3.35:-1.5)*(1-Math.cos(angle))+1.5*Math.sin(angle);
   const contact=1-soft(pass/.38)*soft((1-pass)/.27);
   const swing=cycle?ax*(pivot*contact-air*(.4+1.03*fast)*(1-.76*sidestep))*stride:0;
   const foot=legOrigin+round(x+swing)-(cycle?round(origin*stride):0);
   const stagger=Math.max(0,-depthAt)*(1-.75*crouch)*(.9-.44*stride)*(1-ground*.65);
   const sole=base-round(kick+stagger);
   const ankle=sole-2-extra;
   const trailing=ground>.52&&x*ax<-2.2;
   const first=waist+(trailing?1:2),last=cycle?Math.max(ankle-1,first+1):ankle-1;
   const fixed=sword?Math.sign(hx)*(side?1:2):k*(v===0?1.1:1.92);
   const lane=clip(.57*x+.43*k*ay*2.1,-3,3);
   const root=legOrigin+round(mix(mix(fixed,lane,blend),clip((cycle ? .38 : .51)*x+.65*air*kneeDir+k*(gaiting?ay:depth)*1.12,-3.2,3.2),stride));
   const homeKnee=sword?(axial||k===1?hx:side?hx+ax*.94:hx-Math.sign(hx)*.96):fixed;
   const bend=.5*(root-legOrigin+x)+(cut?step[6]*ax*(x*ax>0?1:.56):dir*crouch*.6);
   const gait=cycle ? .58*(root-legOrigin)+.42*(foot-legOrigin)+air*kneeDir*(2.18+.68*fast):
       .44*(root-legOrigin)+.56*x+air*kneeDir*(2.28+.36*fast);
   const knee=trailing?foot+2*h:legOrigin+round(mix(mix(homeKnee,bend,blend),gait,stride));
   if(bone){
     const joint=[knee,Math.min(sole-1,(first+last)*.5-.25*air*stride)];
     bone(hip,joint,'thigh');bone(joint,[foot,cycle?ankle:sole],'shin')
   }
   for(let y=first;y<=last;y++){
     const a=(y-first)/Math.max(1,last-first);
     const compressed=cut&&last-first<=1&&x*ax>1.25&&y===first;
     const mid=compressed?knee:round(a<.5?mix(root,knee,2*a):mix(knee,foot,2*a-1));
     const reach=2*(last-y)+(cycle?1:0);
     const xx=clip(mid,foot-reach,foot+reach);
     const id=axial&&stride<.15&&blend<.2?(y===first?'Near':y===first+1?'Toward':y===last?'Wake':'Reach'):
       trailing?(y===last?'Fold':y>first?'Reach':'Toward'):first===last?(near?'Reach':'Fold'):y===first?(near?'Near':'Far'):y===first+1?(near?'Toward':'Behind'):
       y===last?(near?'Wake':'Return'):(near?'Reach':'Fold');
     put(z,'skirt'+id,[xx,y],h)
   }
   put(z+.06,shoe,[foot,ankle],h,pixels?0:pitch*ax,1,1,pixels)
 }
 let cloth=['Side','Quarter','Front','Away','North'][v];
 if(attack||link){
   if(waist>=-3)cloth='Ground';
   else if(waist===-4)cloth='Press';
   else if(jump>.55)cloth='Fall';
   else if(move===2&&push>.63)cloth='Sweep';
   else if(push>.45||windup)cloth='Fan'
 }else if(run&&stride>.28&&!vertical){
   const sw=Math.sin(phase-(cycle ? .53 : .31));
   cloth=Math.abs(sw)<.32?'Gather':Math.abs(sw)>.77?'Drive':'Pass'
 }
 const restTilt=sword?homeZ*2.4:0;
 const drape=cycle?(3.85+fast)*Math.sin(phase-.52)*(vertical?ay:dir)+along*(1.75+cycle.swish*2.45):0;
 const swish=mix(restTilt,cycle?drape:(4.5+fast*.8)*wave*(vertical?ay:dir),stride);
 const tilt=clip(drag*.18+(run?swish:attack?lean*dir*1.25:restTilt),-6,6)*(1-ground);
 put(2.25,'skirt'+cloth,[origin,waist],dir,tilt)
}
module.exports={parts,source:silverSkirtLayer.toString()};

