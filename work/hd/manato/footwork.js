// Keep the sole travelling backwards at ground speed throughout support.
// Both preview and free movement advance one cycle per pair of footfalls.
function manatoRate(fast=0){return 2.60+.80*clamp(fast)}
function manatoCycle(u,sprint){
 const fast=clamp(sprint),period=2*Math.PI,wrap=q=>q-Math.floor(q);
 const support=.448-.098*fast,contact=.5-support/2;
 const travel=(266/3.4)*(1+.5*fast)/manatoRate(fast);
 const reach=travel*support*.5;
 const beat=period*(u-contact)*2;
 const spring=.5-.5*Math.cos(beat-1.22);
 function foot(q){
   const t=wrap(q-contact),pass=clamp((t-support)/(1-support));
   const arc=Math.sin(pass*Math.PI),pendulum=Math.cos(pass*Math.PI);
   const along=t<=support?reach-t*travel:
     reach*(2*smooth(pass)-1)-travel*(1-support)*pass*(1-pass)*(1-2*pass);
   // The heel folds first. The knee comes through a little later and the
   // toe rises briefly before contact; the return is faster than the lift.
   const lift=arc*(.70+.30*arc)*(1+(.39+.10*fast)*pendulum)*(2.48+1.65*fast);
   const knee=arc*(1-.42*pendulum);
   // The ankle is already flexing while the sole is on the ground.
   // Keep the last swing angle equal to the first contact angle.
   const load=clamp(t/support);
   const landing=-16+5*fast,release=26+13*fast;
   const peak=45+19*fast,reachAngle=-19-4*fast;
   const toe=pass===0?landing*(1-smooth(load/.24))+release*smooth((load-.53)/.47):
     mix(release,peak,smooth(pass/.235))
       +(reachAngle-peak)*smooth((pass-.235)/.565)
       +(landing-reachAngle)*smooth((pass-.80)/.20);
   return {along,lift,knee,toe,load,pass};
 }
 return {fast,spring,roll:Math.cos(period*(u-.03)),swish:Math.sin(beat-1.52),first:foot(u),other:foot(u+.5)};
}
// Nine hand-drawn shoe views cover a half turn; reflect only the toe.
const manatoBoots=[
 'm_bootSide','m_bootSideIn','m_bootIn','m_bootToeIn','m_bootFront',
 'm_bootHeelOut','m_bootOut','m_bootSideOut','m_bootBack'
];
// Looking along the foot, ankle pitch changes which face of the shoe we
// see. Lengthen the instep or expose the tread instead of tipping sideways.
function manatoSole(id,angle,axis){
 const src=Parts[id],{w,h,p}=src;
 if(Math.abs(axis)<.64||src.customSize||Math.abs(angle)<10)return null;
 const front=axis>0,down=angle>0;
 const showSole=front!==down;
 const extra=down&&angle>32?1:0;
 const v=src.v.slice();
 if(extra)v.splice(3*w,0,...src.v.slice(2*w,3*w));
 if(showSole){
   const rows=down&&angle>47?2:1;
   for(let j=0;j<rows;j++)for(let i=1;i<w-1;i++){
     const at=(h+extra-2-j)*w+i;
     if(v[at]&&v[at]!==0x191721)v[at]=j?(i%2?0x4d4c57:0x373440):0x26232d;
   }
 }else if(front&&angle>25){
   for(let i=1;i<w-1;i++){
     const at=(h+extra-1)*w+i;
     if(v[at])v[at]=0x191721;
   }
 }
 return {w,h:h+extra,p,v,extra};
}
// Weight goes onto the back foot before the chop, then across the
// planted toe on the uppercut. A pivot at the heel leads the sweep.
const heavySteps={
 cleave:[[0,0,0,0,0,0,0,0,0],[9,0,0,.24,0,-1.1,0,.4,0],
  [19,-.6,0,.45,-8,-1,0,.66,0],[24,-1.4,1.15,1.36,9,-1,0,.57,0],
  [27,1.2,1.84,1.64,-12,-1,0,.25,4],[30,1.85,0,.75,0,-1.6,0,0,19],
  [33,1.45,0,.87,0,-1.47,0,.4,22],[37,1,0,.5,0,-.63,.65,.66,14],
  [40,0,0,0,0,0,0,0,0],[56,0,0,0,0,0,0,0,0]],
 rise:[[0,0,0,0,0,0,0,0,0],[6,1.24,0,.62,0,-.4,1,.88,10],
  [12,1.72,0,1.32,0,-1.87,0,.66,17],[15,1.6,.72,1.37,18,-1.4,0,.2,23],
  [19,2,1.85,1.97,21,-1.74,.05,.31,34],[22,2.4,1.05,1.33,3,-1.67,.72,.62,38],
  [26,1.27,0,.74,-6,-.97,.7,.48,15],[28,0,0,0,0,0,0,0,0],[44,0,0,0,0,0,0,0,0]],
 sweep:[[0,0,0,0,0,0,0,0,0],[6,-.93,.85,1.21,12,-.74,0,.44,1],
  [10,.85,1.45,1.44,-11,-.56,0,.37,0],[14,1.35,0,1.1,0,-1.55,0,.22,15],
  [18,1.47,0,.72,0,-.89,1.5,1.03,32],[22,1.5,0,.43,0,.46,.78,.7,18],
  [28,.62,.95,.94,9,.12,0,0,0],[34,0,0,0,0,0,0,0,0],[72,0,0,0,0,0,0,0,0]]
};
function manatoLegs({put,bone,segment,hip,torso,bearing=torso,run,w,phase,stepX,stepY,lead,snap,sprint,turn=0,drag=0,attack,f,mode,twist,dx,dy,pivot=0,landing,incoming}){
 const [x,y]=hip,rad=Math.PI/4;
 const drive=clamp(w),cycle=drive?manatoCycle(phase/(2*Math.PI),sprint):null;
 const sign=side(mod8(Math.round(Math.atan2(dy,dx)/rad)));
 // The first two strokes plant the lead foot. The spinning cut takes a
 // full turn with the shoulder, then braces the front leg for contact.
 const spin=attack&&mode==='sweep',vault=attack&&mode==='vault';
 const finish=attack?smooth(f/5)*smooth(((spin?34:vault?64:mode==='rise'?44:56)-f)/9):0;
 const roll=twist*sign*(spin?.57:vault?.48:.35);
 const heading=mod8(bearing+(attack?shortTurn(0,roll)*finish:0));
 const a=Math.cos(heading*rad),b=Math.sin(heading*rad);
 const forward=a*stepX+b*stepY,across=a*stepY-b*stepX;
 const lateral=Math.abs(across),reverse=clamp(-forward);
 const force=vault?0:lead*finish;
 // A moving foot picks up, rotates and lands before its partner leaves
 // the ground. Use angular progress even when scrubbing the turn by hand.
 const yaw=pivot||turn||(!attack?drag/12:0);
 const rotating=Math.max(Math.abs(clamp(yaw,-1,1)),Math.abs(Math.sin(Math.PI*heading)));
 const direction=yaw<0?-1:1;
 const origin=direction>0?Math.floor(heading):Math.ceil(heading);
 const progress=Math.abs(heading-origin);
 const leading=(Math.min(origin,origin+direction)&1)?1:-1;
 const turnLoad=(1-drive)*rotating;
 const air=run?0:Math.min(0,y+10)*(1-drive);
 const advance=dx<-.01?-1:1;
 const step=attack?heavySample(vault?vaultSteps:heavySteps[mode],f):null;
 const takeoff=vault?smooth((f-8)/9)*smooth((37-f)/6):0;
 const legs=[];
 for(const h of [-1,1]){
   const first=h===leading;
   const swivel=smooth((progress-(first?0:.40))/.60);
   const pick=Math.sin(swivel*Math.PI)*turnLoad;
   const yawAt=origin+direction*swivel;
   const c=Math.cos(yawAt*rad),s=Math.sin(yawAt*rad);
   // Project the stance across the pelvis. In profile the far shoe
   // peeks out by two cells. The feet open again on a planted strike.
   const width=1.10+2.76*Math.abs(s);
   const stagger=c*h;
   const heel=(cycle&&(h>0?cycle.first:cycle.other))||{along:0,lift:0,knee:0,toe:0,pass:0,load:0};
   const strideLeg=h===advance;
   const [ahead,rise,fold,toePitch]=attack?step.slice(strideLeg?1:5,strideLeg?5:9):[0,0,0,0];
   const kick=drive*heel.knee;
   const swept=heel.along*(1-.46*lateral*lateral-.08*reverse);
   const lane=3.32*Math.max(stepY*stepY,lateral*.94);
   const moveX=swept*stepX+h*lane;
   const distance=mix((width+force*(.65+3.47*Math.abs(dx)))*h,moveX,drive);
   const along=heel.along*stepY;
   const spacing=stepX*stepY;
   const depth=mix(stagger+force*dy*h,along*.48+h*(a*.55-spacing*1.86),drive)+ahead*dy*.46+(strideLeg?1:-1)*takeoff;
   const far=clamp(-depth);
   const lift=heel.lift*drive*(1-.14*lateral)+pick*(first?1.85:1.34)+kick*Math.abs(spacing)*1.45;
   // Project an oblique pass in depth. Without this separation both
   // ankles fall on the same pixel as the rear leg comes through.
   const sole=clamp(along*.47-h*spacing,-2.25,1.9);
   const plantedY=(vault?0:air)-rise+ahead*dy*.19-far*(1-drive)+drive*sole-lift*(vault?.42:1);
   // On front/back frames the spine goes through the centre of a cell.
   // Offset the pair together, tapering continuously to profile.
   const center=.5*s**6;
   const foot=[x*(1-drive)+distance-h*pick*.83+center+dx*ahead,plantedY];
   // The planted ankle stays square to its last bearing. The airborne
   // boot opens slightly toward travel while aiming across the stride.
   const toe=yawAt+drive*across*(.18+.45*heel.knee);
   const toeX=Math.cos(toe*rad),toeY=Math.sin(toe*rad);
   const flip=Math.abs(toeX)<.10?h:Math.sign(toeX);
   const angle=Math.round(Math.asin(clamp(toeY,-1,1))*2/rad);
   const index=angle>=0?angle:angle===-4?8:8+angle;
   let id=manatoBoots[index];
   // Backpedalling reverses contact order; a sidestep rolls less.
   const roll=drive*heel.toe*(.36+.64*Math.abs(forward))*(1-1.56*reverse)+toePitch;
   let pitch=toeX*(roll+pick*12);
   // Use the edited profile throughout the stride if the player replaced it.
   let sideRise=0;
   if(index===0&&drive>0&&!Parts[id].customSize&&!Parts[id].editedProfile){
     const key=roll<=-9?'Land':roll<10?'':roll<24?'Roll':roll<38?'Push':roll<55?'Lift':'Fold';
     if(key){
       id='m_boot'+key;
       pitch=0;
       sideRise=key==='Land'||key==='Roll'?1:key==='Fold'?3:2;
     }
   }
   const pixels=manatoSole(id,roll,toeY);
   // Pivot about the contacting edge, not the centre of the shoe.
   // The planted toe stays put as the heel rises. Let go during flight.
   const theta=roll*D,cs=1-Math.cos(theta),sn=Math.sin(theta);
   const edge=roll>0?3.4:-1.5;
   const contact=attack?1-smooth((rise-air)/3):1-smooth((heel.pass-.05)/.47)*smooth((.98-heel.pass)/.30);
   const rocker=Math.max(0,edge*sn-1.5*cs);
   foot[0]+=toeX*(edge*cs+1.5*sn)*contact;
   foot[1]-=(sideRise||rocker*(.27+.73*Math.abs(toeX)))*(.43+.57*contact)+(pixels?.extra||0);
   const rootX=mix(h*(2.18-.74*c*c),clamp(.34*moveX+h*lane*.35,-2.62,2.62),drive)+center;
   const hipPoint=[x+rootX,y+.8];
   const bend=c*(.34+snap*1.48+.9*pick)+kick*((1.8+.46*sprint)*a+.65*stepX)
     +a*drive*(1-clamp(heel.lift))*(1-(cycle?.spring??1))*.88;
   const knee=[mix(hipPoint[0],foot[0],.48)+bend+dx*fold,
     Math.min(foot[1]-1,(hipPoint[1]+foot[1])*.5-.48-kick-pick*.32-fold*.86)];
   // Keep the final landing under the body as the next cleave loads.
   // The trailing foot comes in first. The planted shoe follows later.
   const plant=landing?.[h<0?0:1];
   if(plant?.foot&&incoming){
     const brace=strideLeg?smooth(incoming*1.28):incoming;
     for(let j=0;j<2;j++){
       foot[j]=mix(foot[j],plant.foot[j],brace);
       knee[j]=mix(knee[j],plant.knee[j],incoming);
       hipPoint[j]=mix(hipPoint[j],plant.root[j],incoming);
     }
   }
   legs.push({h,depth,knee,hipPoint,foot,flip,pitch,id,pixels,kneeUp:strideLeg?takeoff:0});
 }
 legs.sort((p,q)=>p.depth-q.depth);
 legs.forEach(({h,hipPoint,knee,foot,flip,pitch,id,pixels,kneeUp},j)=>{
   bone(hip,hipPoint,'pelvis');bone(hipPoint,knee,'thigh');bone(knee,foot,'shin');
   const z=kneeUp>.46&&dy>=-.2?4.56:1.4+j*.65;
   segment(z,'thigh',hipPoint,knee,-h,5);
   segment(z+.1,'shin',knee,foot,-h,5);
   put(z+.2,id,foot,flip,pitch,1,1,pixels);
 });
}
