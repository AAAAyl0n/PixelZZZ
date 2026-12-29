// The firing loop and stride use separate clocks. Only the silhouettes
// snap to eight octants. Both pistols use one continuous sight direction.
const oldTwins=stages[1],fireStages=[{kind:'fire',name:'双枪连射',entry:0,link:16,frames:16,duration:16/60,contacts:[[0,0,1,800],[8,0,1,800]],hit:[0,.5],drive:[[0,0],[16,0]],distance:0,ref:0}];
Object.defineProperty(stages,1,{enumerable:true,get:()=>isBilly()?fireStages:oldTwins});
// Keys are ticks after a given hand's ignition at 60 Hz. The slide peaks
// first, then the elbow compresses, then the shoulder and sternum catch it.
// A small undershoot and an opposite-hand lead set up the next contact.
// t, slide, wrist lift (1/20 px), retreat, elbow drop, shoulder, pressure, follow-through
const billyImpulse=[
 [0,   0, 0,    0,   0,    0,    0,    0],
 [.8,  1, 12,  1.55, .05, .16, .02, .08],
 [1.7,.43,20,  2.8,  .55, .57, .21, .3],
 [2.7, 0, 17,  3.1,  1.1, .96, .58, .57],
 [3.8, 0, 10.5,2.45,1.46,1,    .92, .88],
 [5.1, 0, 4,   1.7, 1.17,.64, 1,   1],
 [6.6, 0,-1.7, 1.15, .7, .22, .74, .76],
 [8,   0,-2.5, .74,  .36, 0,  .4,  .38],
 [10,  0,-1.2, .29,  .06,-.1, .09, .08],
 [12,  0, 0,   .08,   0,   0,  0,   0],
 [14,  0, 0,     0,   0,   0,  0,   0]
];
function billySample(time){
 let i=1;
 while(i<billyImpulse.length-1&&billyImpulse[i][0]<time)i++;
 const a=billyImpulse[i-1],b=billyImpulse[i];
 const t=clamp((time-a[0])/(b[0]-a[0]));
 return a.map((n,j)=>mix(n,b[j],t));
}

// The projected arm can shorten towards the camera, but neither part
// can grow beyond its full side view. Slide the elbow towards the wrist
// if the pole chosen for the silhouette would stretch the forearm.
function billyElbow(shoulder,grip,elbow){
 const span=Math.hypot(grip[0]-shoulder[0],grip[1]-shoulder[1]);
 const limit=Math.max(6.05,.5*span);
 for(const anchor of [grip,shoulder]){
   const x=elbow[0]-anchor[0],y=elbow[1]-anchor[1],length=Math.hypot(x,y);
   if(length>limit){
     elbow[0]=anchor[0]+x*limit/length;
     elbow[1]=anchor[1]+y*limit/length;
   }
 }
 // Very extended reaches can touch both limits simultaneously.
 const x=grip[0]-shoulder[0],y=grip[1]-shoulder[1];
 if(Math.hypot(elbow[0]-grip[0],elbow[1]-grip[1])>limit+1e-5){
   const h=Math.sqrt(Math.max(0,limit*limit-.25*span*span));
   const dir=Math.sign(x*(elbow[1]-shoulder[1])-y*(elbow[0]-shoulder[0]));
   elbow[0]=shoulder[0]+x*.5-dir*h*y/span;
   elbow[1]=shoulder[1]+y*.5+dir*h*x/span;
 }
 return elbow;
}

function billyPose(o){
 const {d=0,t=0,act='idle',sprint=0,u=0,travel=d,burst,fire}=o;
 const f=o.poseF??o.frame??u*16,shooting=act==='attack',run=act==='run';
 const mode=StudioMotion.weaponDepth(act,f);
 const edit=StudioMotion.lookup(act,1,'fire');
 const corr=edit?StudioMotion.offset(edit,act,d,f,16,u,t,sprint,1):StudioMotion.blank;
 const layers=[],bones=[],pair=[],blades=[];
 function put(z,key,at,flip=1,r=0,sx=1,sy=1){
   const layer={z,id:'b_'+key,at:flip<0?[at[0]+1,at[1]]:at,flip,r,sx,sy};
   layers.push(layer);return layer;
 }
 const link=(a,b,name)=>bones.push([a,b,name]);
 function segment(z,part,a,b,name,arm=false,capSide=0){
   link(a,b,name);
   const x=b[0]-a[0],y=b[1]-a[1];
   const piece=put(z,part,a,1,Math.atan2(y,x)/D-90,1,clamp(Math.hypot(x,y)/5,.48,1.78));
   if(arm)piece.arm=b;
   if(capSide){
     piece.capSide=capSide;
     put(z+.04,'shoulder',a,capSide);
   }
 }
 const phi=d*45*D,dx=Math.cos(phi),dy=Math.sin(phi),flip=d>=3&&d<=5?-1:1;
 const theta=fire?.angle??phi,X=Math.cos(theta),Y=Math.sin(theta);
 const phase=shooting?o.gaitPhase??0:u,gait=manatoCycle(phase,sprint);
 const tx=fire?.strideX??Math.cos(travel*45*D),ty=fire?.strideY??Math.sin(travel*45*D);
 const forward=tx*dx+ty*dy,cross=ty*dx-tx*dy,side=Math.abs(dx),flank=Math.abs(cross);
 const w=clamp(o.stepWeight??(run?1:0)),fast=clamp(sprint);
 const dash=burst?skipPose(burst,gait,true,false,forward,cross,tx,ty):null;
 const lift=dash?.blend??0;
 // The hands brace into the dash over three frames. Raise the guns on
 // approach to foot contact so the first legal shot is already lined up.
 const tuck=burst?smooth(burst.tick/3.3)*(1-smooth((burst.tick-6.35)/5)):0;
 const height=fire?.raise??(shooting?1:0);
 const raise=height*(1-tuck);
 const ages=fire?.ages??(shooting?[f%16/60,(f+8)%16/60]:[3,3]);
 const pulses=ages.map(v=>billySample(60*v));
 // Body art has its own preview. Head sprites, layer keys and motion
 // corrections always work on the default articulated model.
 if(!billyLook.useFlat()){
   const motion=fire?.weight==null?w:smooth(fire.weight);
   const half=fire?.face,face=half==null?d:(10-Math.round(half/2))%8;
   // Respect a hand-painted head on either side of a transitional frame.
   const headAt=h=>'b_'+['front','three','side','turn','back','turn','side','three'][h%8];
   const original=half%2===1&&billyOriginal(headAt((half-1)/2))&&billyOriginal(headAt((half+1)/2));
   return BillyC.solve({d,angle:theta,w:motion,phase,time:t,sprint:fast,dash:lift,raise,
     yaw:fire?.yaw,headDir:face,passing:original?half:null,turn:fire?.turn||0,
     pivot:fire?.pivot||0,stop:fire?.stop||0,skip:dash,lead:burst?.leg,
     travelX:tx,travelY:ty,pulses,scarf:fire?.scarf,shock:o.shock,corr,mode});
 }
 const [right,left]=pulses;
 const kick=(right[5]+left[5])*raise,load=(right[6]+left[6])*raise;
 const shift=(right[6]-left[6])*raise,twist=(right[5]-left[5])*raise;
 const ready=raise*smooth((Math.min(...ages)-.24)/.27);
 const hit=o.shock,knock=hit?.weight??0;
 const angular=(phase-.5)*2*Math.PI;
 // Carry the weight over the planted foot. The head tracks the target
 // while the jacket, pelvis and heels take different amounts of the jolt.
 const support=gait.roll*w,roll=gait.swish*w;
 const breath=Math.sin(t*4.2)*(1-w)*(1-.54*raise);
 const bounce=w*(gait.spring-.42)*(1-.28*lift),lean=1.07+fast*1.12;
 const stance=fire?.stance??phi,sx=Math.cos(stance),sy=Math.sin(stance);
 const lateral=(.78+.45*flank)*support-.64*shift;
 const hip=[-sy*lateral+tx*w*.32-X*.48*load+(dash?.drift||0)+corr[10]+knock*(hit?.x||0),
   -11+.45*raise+.51*w*flank-1.65*bounce+.76*load+.31*dx*support+(dash?.sink||0)+corr[11]];
 const neck=[hip[0]+tx*w*lean+X*(1.15*raise-1.45*kick)+dy*(.42*support-.78*twist)+
     (dash?.lean||0)+corr[12]+knock*2*(hit?.x||0),
   hip[1]-9+.57*breath+.87*bounce-.35*dx*support+.35*w+.38*raise-.48*kick+
     (dash?.lower||0)+corr[13]+(hit?.drop||0)];
 const head=[neck[0]+.25*X*raise+.34*dy*twist,neck[1]+.24*bounce-.24*load];
 const waist=[hip[0],hip[1]-1];
 // Both clavicles start at the base of the neck, not halfway down the coat.
 const centre=[mix(neck[0],hip[0],.09),neck[1]+.38];
 link([0,0],hip,'root');link(hip,centre,'spine');link(centre,neck,'neck');
 link(neck,[head[0],head[1]-8],'head');
 const face=['side','three','front','three','side','turn','back','turn'][d];
 const coat=['profile','oblique','chest','oblique','profile','rear3','rear','rear3'][d];
 for(let j=0;j<2;j++){
   const s=j?-1:1,foot=j?gait.other:gait.first;
   const broadside=smooth((Math.abs(sx)-.72)/.28);
   const hipWidth=sx*1.6*broadside-sy*2.6;
   const h=[hip[0]+s*hipWidth,hip[1]+s*sx*.66];
   // Keep a short stagger at rest. Run in two lanes, roll over the toe
   // and lift the heel before bringing the knee forward. The foot nearest
   // the direction of a sidestep opens, the trailing one closes to centre.
   const stagger=sx*broadside*(1.38+1.29*raise)*(1-.76*w*(1-flank));
   const spread=stagger-sy*(3.14+raise*.81+.25*w*flank);
   const closing=foot.along*tx*spread*s<0;
   const along=foot.along*w;
   const shuffle=flank*flank*w*(1-lift),drift=foot.knee*shuffle;
   const pivot=foot.toe*w*(side*forward+Math.abs(tx)*.31);
   const liftToe=Math.max(0,Math.sin(pivot*D));
   const rocking=Math.min(1,Math.abs(pivot)/28);
   const ground=-3+s*sx+along*ty*(.45-.12*shuffle)+s*sy*cross*shuffle*.86;
   const lateralStep=tx*along*(1-shuffle*(closing?.83:.63))
      +dx*shuffle*(foot.along*.21+drift*1.31)-.38*w*dy*support;
   const ankle=[s*spread+lateralStep-(side>.85?dx*liftToe*.8:0),
     ground-foot.lift*w*(1-.24*shuffle)-.52*rocking-(side>.85?liftToe*1.38:0)];
   const strideKnee=foot.knee*w;
   const knee=[mix(h[0],ankle[0],.51)+dx*(1+2.7*strideKnee+raise*.52)
       -dy*s*(.4*raise+.36*load)+tx*(.6*strideKnee+drift*1.36),
     mix(h[1],ankle[1],.55)+dy*(.42+1.16*strideKnee)-.81*strideKnee];
   const z=(s*sx+.19*along*ty>0?4:0);
   segment(z,'leg',h,knee,'thigh');segment(z+1,'leg',knee,ankle,'shin');
   const toePitch=side>.85?dx*(pivot+drift*23):tx*foot.toe*w*.44+dy*s*foot.knee*w*9;
   const outside=side<.3&&flank>.7&&w>.6&&s*spread*tx>0;
   const shoe=side>.85&&!(ty<-.8&&s*dx<0&&w>.7)?'shoe':dy<-.3||ty<-.8&&side>.85?'heel':'boot';
   const toeDir=outside?(tx<0?-1:1):side>.3?flip:-s;
   put(z+2,shoe,ankle,toeDir,clamp(toePitch,-61,61));
   const wind=-(tx*w*(28+fast*15)+lift*tx*22)+Math.sin(angular-.7)*w*10;
   put(7,'flap',[hip[0]-s*5*dy-dx*(2+w)-tx*w,hip[1]-3],s,
     -s*dy*15+wind+shift*12+s*3*breath);
 }
 const jacket=put(10,coat,waist,flip,0,1,clamp((hip[1]-neck[1]+1)/10,.82,1.24));
 jacket.pixels=billyCoat(jacket.id,neck,hip,dx*(.65*roll-.98*twist),flip);
 put(11,'belt',hip,flip);put(20,face,head,flip);
 billyScarf(put,neck,dx,dy,tx,ty,w,fast,lift,phase,fire?.scarf,t);
 // The object-facing azimuth is continuous across sprite boundaries.
 // Roots follow the ribcage. Each elbow folds down and out as the wrist
 // comes back. The other arm reaches past it, countering the shoulder turn.
 const shoulderAngle=phi+Math.atan2(Math.sin(theta-phi),Math.cos(theta-phi))*raise;
 const cx=Math.cos(shoulderAngle),cy=Math.sin(shoulderAngle);
 // From screen direction recover a horizontal world vector (front,depth).
 // Its camera-projected right vector is (-depth, front*barrelDepth).
 const yaw=Math.atan2(Y/barrelDepth,X),front=Math.cos(yaw),depth=Math.sin(yaw);
 const carry=Math.atan2(1.12,.97*dx),turnUp=Math.atan2(Math.sin(theta-carry),Math.cos(theta-carry));
 const facing=raise===1?theta:carry+turnUp*raise;
 const geometry=billyProject(facing,0);
 const rearArc=smooth((Math.atan2(-Y,Math.abs(X))/D-43)/30);
 const rearQuarter=smooth((-Y-.12)/.57)*(1-rearArc);
 const spacing=5.25+rearArc*3.28;
 for(let j=0;j<2;j++){
   const s=j?-1:1,idx=j*5,[,slide,rise,retreat,dip,recoil]=pulses[j];
   const other=pulses[1-j],lead=other[7]*raise;
   // Between bursts the next hand keeps the sight high. During a stride
   // the other elbow absorbs the swing so the two guns don't bob in sync.
   const waiting=ready*((fire?.next??0)===j?-.32:.32);
   const near=s*cx;
   // The profile collar extends below the chin. Seat the visible sleeve
   // at its outer edge, and let the shoulder rise as the pistol comes up.
   const outside=smooth(near);
   const shoulderSet=outside*(.84+.16*raise);
   const anchorShift=cx*shoulderSet*1.2*(1-.65*Math.abs(cy));
   const turn=s*(-.88*twist+.57*roll*forward*(1-.5*raise))+.42*lead;
   // In a rear three-quarter view the far shoulder rolls forward. The
   // far pistol passes *behind* the head, then clears the far cheek.
   const reachAround=smooth((-s*X-.23)/.54)*smooth((-Y-.07)/.54);
   const shoulder=[centre[0]-cy*4.65*s+cx*(turn+.7*smooth(-near))-s*2.5*reachAround*raise-anchorShift,
     neck[1]+.74+.36*near+.36*(1-raise)-.16*outside*raise+
       cy*turn*.32-.32*recoil*raise+.21*support*s];
   link(centre,shoulder,'shoulder'+(j+1));
   const swing=-s*roll,fold=(.5+.5*s)*lift;
   const rest=[shoulder[0]-dy*s*2.8+dx*(3.2-near*2.4)+tx*(3.15*swing-lift*4+fold*5),
     shoulder[1]+8.15+near*2.02-Math.max(0,swing)*2.7-lift*2.4-fold*2];
   const across=smooth(front*s*2)*smooth(depth*1.4);
   const opposite=smooth(-front*s*2)*smooth(depth*1.4);
   const straightUp=smooth((-Y-.72)/.28);
   // Translate along the rail for recoil. The opposite arm keeps reaching
   // without rotating either sight. The wrists then clear the jacket at the
   // sides and the temples in the rear view, before solving both elbows.
   const pull=retreat*(.86-.24*smooth(-near));
   // A little stagger of the shoulders leaves the far cuff visible in
   // profile. The lead hand can slide back without merging into the jaw.
   const profile=smooth((Math.abs(X)-.81)/.19);
   const extend=mix(9.42+.36*near+.72*lead-pull-ready*(.98+.33*s*roll)-waiting,
     11.12+.26*lead-.68*pull-.38*ready-.18*waiting,profile*smooth(-near));
   const breadth=spacing+.28*recoil;
   const reach=front*extend-depth*s*breadth;
   const clear=reachAround*(1-rearArc);
   // Open the close elbow on the return towards a rear view; let the
   // other hand tuck behind the head rather than cutting across its face.
   const open=smooth(near*1.5)*rearQuarter;
   const farSide=rearArc*smooth(-s*X*3.4);
   const aimX=neck[0]+mix(reach,-s*(5.55+.28*lead-.25*pull),clear)+tx*.16*roll+
     X*1.32*open+s*farSide*1.92;
   const height=.72+depth*(depth>0?1.29:2.88)+.46*ready+.28*bounce+
     profile*(.76-.31*near)-.88*smooth((Y-.55)/.44);
   const aimY=neck[1]+height+front*s*breadth*barrelDepth+open*1.04-.36*clear+
     depth*barrelDepth*(extend-9.42)-.045*rise-.19*recoil+.11*s*roll+.36*waiting;
   const grip=[mix(rest[0],aimX,raise),mix(rest[1],aimY,raise)];
   // A bent elbow moves off the shoulder-wrist line, not straight down.
   // Don't treat the camera's foreshortening as elbow flexion. The wrist
   // starts the kick, the elbow takes the slack on the next two ticks.
   const foldOut=.5+1.67*depth*depth+.74*dip+.64*ready-.35*lead+.65*smooth(Y)-
     (.98+.38*dip)*across-.58*opposite-.89*straightUp;
   const foldBack=.24+.92*dip+.69*ready-.27*lead+.33*waiting;
   const elbow=billyElbow(shoulder,grip,[mix(shoulder[0],grip[0],.49)-
     mix(cx*.84+cy*s*.87,front*foldBack+depth*s*foldOut,raise),
     mix(shoulder[1],grip[1],.49)+mix(.72,1.36+.88*dip-.54*lead+.61*ready-.4*across-
       outside*(.45+.34*ready+.34*profile)+
       depth*foldOut*.32+.31*support*s,raise)]);
   // Authored wrist and elbow corrections always get the last word.
   elbow[0]+=corr[idx+3];elbow[1]+=corr[idx+4];
   grip[0]+=corr[idx];grip[1]+=corr[idx+1];
   // Compute camera depth separately for the upper arm, forearm and gun.
   // A hand emerging from behind the ribs does not bring the entire upper
   // arm in front of the chest. Back-facing muzzles stay behind the head.
   const shoulderZ=near*4.65+cy*turn;
   const elbowZ=shoulderZ+mix(dy*1.2,depth*extend*.36,raise);
   const handZ=mix(shoulderZ+dy*1.8,front*s*breadth+depth*extend,raise);
   const upper=(shoulderZ+elbowZ)*.5,fore=(elbowZ+handZ)*.5;
   segment(upper<-.38?-10+upper*.1:12+.12*upper,'sleeve',shoulder,elbow,'upperArm'+(j+1),true,
     near>.42?s:0);
   const frontWrist=near>0&&depth<0;
   segment(fore<-.65?(frontWrist?-3:-7)+fore*.1:14+.12*fore,'glove',elbow,grip,'forearm'+(j+1),true);
   const shown=mode?.[j?'off':'main'];
   // Editor rotation is a screen-space correction applied after perspective.
   const angle=Math.atan2(geometry.axis[1],geometry.axis[0])+corr[idx+2]*D;
   const ax=Math.cos(angle),ay=Math.sin(angle),scale=clamp(1+corr[14+2*j]/100,.4,1.8);
   const projection=mix(.91,geometry.projection,raise);
   const nominal=Parts.b_gun.w-.5-Parts.b_gun.p[0];
   const length=Math.max(1,nominal)*scale*projection;
   const tip=[grip[0]+ax*length,grip[1]+ay*length];
   const reachZ=handZ+geometry.depth*3.4*raise;
   const natural=reachZ<-.55?(frontWrist?-2:-4):reachZ>1.85?23:17;
   const gunZ=(shown==='front'?26:shown==='behindHead'?18:shown==='behindBody'?-1:natural)+clamp(reachZ*.03,-.5,.5);
   const mirror=Math.abs(ax)<.24?s:(ax<0?-1:1);
   const blade={root:grip,tip,axis:[ax,ay],aimOffset:corr[idx+2]*D,length,projection,spatialZ:geometry.depth,
     depth:shown||'auto',behind:gunZ<20,scale,roll:0,rollCos:1,rollSin:0,bend:0,flex:0};
   put(gunZ,'gun',grip,mirror,angle/D-(mirror<0?180:0),scale*projection).pistol={blade,j,slide};
   link(grip,tip,'edge');
   pair.push([...grip,ax*length,ay*length,handZ]);
   blades.push(blade);
 }
 return {bones,layers:layers.sort((a,b)=>a.z-b.z),pair,blades,hip,neck,head:d,bearing:d,
   tail:[],two:0,drawn:true,tilt:neck[0]-hip[0],nativeRoll:0};
}
