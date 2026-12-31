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

function billyPose(o){
 const {d=0,t=0,act='idle',sprint=0,u=0,travel=d,burst,fire}=o;
 const f=o.poseF??o.frame??u*16,shooting=act==='attack',run=act==='run';
 const mode=StudioMotion.weaponDepth(act,f);
 const edit=StudioMotion.lookup(act,1,'fire');
 const corr=edit?StudioMotion.offset(edit,act,d,f,16,u,t,sprint,1):StudioMotion.blank;
 const phi=d*45*D,dx=Math.cos(phi),dy=Math.sin(phi);
 const theta=fire?.angle??phi;
 const phase=shooting?o.gaitPhase??0:u,gait=manatoCycle(phase,sprint);
 const tx=fire?.strideX??Math.cos(travel*45*D),ty=fire?.strideY??Math.sin(travel*45*D);
 const forward=tx*dx+ty*dy,cross=ty*dx-tx*dy;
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
 // Keep the firing sockets, clock, IK and motion corrections identical
 // during firing. The painted rig also opens the wrist at rest.
 const motion=fire?.weight==null?w:smooth(fire.weight);
 const half=fire?.face,face=half==null?d:(10-Math.round(half/2))%8;
 // Respect a hand-painted head on either side of a transitional frame.
 const headAt=h=>'b_'+['front','three','side','turn','back','turn','side','three'][h%8];
 const original=half!=null&&half%2===1&&billyOriginal(headAt((half-1)/2))&&billyOriginal(headAt((half+1)/2));
 return BillyC.solve({reference:billyLook.reference,d,angle:theta,w:motion,phase,time:t,sprint:fast,dash:lift,raise,
   yaw:fire?.yaw,headDir:face,passing:original?half:null,turn:fire?.turn||0,
   pivot:fire?.pivot||0,stop:fire?.stop||0,skip:dash,lead:burst?.leg,
   travelX:tx,travelY:ty,pulses,scarf:fire?.scarf,shock:o.shock,guard:o.guard,corr,mode});
}
