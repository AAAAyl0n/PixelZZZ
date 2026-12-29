// Keys in the fighter's own frame. Forward reach, wrist elevation on screen,
// blade pitch, wrist yaw, blade yaw, and the distance off the centre line.
// The last two keys of a cut lead into the next stroke's opening guard.
const heavyCuts=[
 [
  [0, 5,-16,-164,0,0,6.5],[6, 2,-18,-155,0,0,7.1],
  [12,-2,-21,-146,0,0,7.3],[18,-4,-22,-151,0,0,7.2],
  [23,-4.5,-21.6,-157,0,0,7.1],[25,-4.4,-22,-156,0,0,7.1],
  [26,-3.7,-22.4,-149,0,0,7],[27,-1.9,-23,-129,0,0,7],
  [28,1.6,-22.2,-90,0,0,6.8],[29,5.5,-17.65,-41,0,0,6.3],
  [30,8,-12.8,-4,0,0,5.5],[31,8.25,-10.4,10,0,0,5.1],
  [32,8,-9.8,14,0,0,5],[34,7.6,-10.4,10,0,0,5.1],
  [36,6.7,-12.4,-11,0,0,5.3],[39,5.3,-14,-37,0,0,5.5],
  [40,5.1,-14.4,-41,0,0,5.5]
 ],[
  [0,5.1,-14.4,-41,0,0,5.5],[4,3,-13,-22,12,20,5.7],
  [8,.3,-11,3,20,55,6],[11,-.6,-10,15,21,60,6.2],
  [12,1,-10,22,22,52,6.1],[13,4.5,-10.6,20,18,32,5.8],
  [14,7.8,-12.5,-1,6,8,5.3],[15,8.5,-15.4,-33,0,0,5.1],
  [16,6.9,-18.1,-59,0,0,5.7],[17,4.5,-19.9,-76,0,0,6.2],
  [18,1.58,-21,-90,0,0,6.5],
  [19.7,-2.5,-22,-112,0,0,6.7],[21.4,-3.6,-21.5,-124,0,0,6.8],
  [24,-3,-18,-116,0,0,6.8],[28,-2,-16,-99,0,0,6.5]
 ],[
  [0,-2,-16,-99,0,0,6.5],[3,2,-15.6,-80,-69,-92,4.5],[5,4.6,-14.5,-53,-95,-136,3.2],
  [8,6,-13,-19,-96,-129,1.8],[10,6.2,-12,-8,-88,-116,1],
  [11,6.8,-12,-5,-74,-97,1],[12,7.3,-12.5,-4,-49,-71,1],
  [13,8.1,-13.6,-5,-19,-39,1],[14,8.2,-14.1,-7,5,-2,1.6],
  [15,8.1,-14.3,-7,22,25,1.1],[17,7.6,-14.4,-9,32,39,.7],
  [20,7,-14.5,-8,44,55,.6]
 ]
];
// The left elbow opens before the wrist. Axes are forward, anatomical
// left and down from the sternum (then the same three for the elbow).
// The wrist travels outside the ribs, never back through the chest.
const counterKeys=[
 [0,1.7,7.4,6.6, .4,6.9,2.7],
 [6,3.6,5.6,3.4, .15,6.4,2.7],
 [12,4.9,2.8,.5, .9,6.3,2.15],
 [18,4.7,1.1,-.2, 1.6,5.6,1.72],
 [23,4.6,.8,.22, 1.7,5.4,2.15],
 [26,4.65,1.65,.61, 1.42,5.9,2.28],
 [28,4.1,4.3,1.92, -.4,6.75,2.46],
 [30,.24,7.36,5.17, -2.4,7.3,1.44],
 [32,-5.12,7.85,3.75, -3.7,7.35,.47],
 [34,-8.2,7.12,1.12, -4.65,6.5,-.58],
 [36,-7.44,7.05,1.66, -4.35,6.6,-.31],
 [40,-2.5,7.1,5.62, -2.95,7.3,1.9],
 [44,1.66,6.84,6.1, -.44,6.7,2.65],
 [49,2.13,7.21,6.45, -.22,6.9,2.76]
];
function counterPose(d,f,twist,chest){
 const [,forward,left,down,elbow,wide,low]=heavySample(counterKeys,f);
 // The free arm trails the torso instead of turning back with it.
 const back=smooth((f-27)/5)*smooth((42-f)/5);
 const axis=(d+side(d)*mix(twist,-.05,back))*45*D,c=Math.cos(axis),a=Math.sin(axis);
 const joint=(u,v,h)=>[chest[0]+c*u+a*v,chest[1]+h+.18*(a*u-c*v),clamp((a*u-c*v)/3,-1,1)];
 return {hand:joint(forward,left,down),elbow:joint(elbow,wide,low),weight:smooth(f/9)*smooth((49-f)/9)};
}
function counterHand(d,f,twist,chest,rest){
 const {hand,weight}=counterPose(d,f,twist,chest);
 return between(rest,[hand[0],hand[1],rest[2],rest[3],hand[2],0],weight);
}
function manatoCut(d,move,f,chest){
 // Begin uncoiling before the two arms cross the viewing axis.
 if(move===2&&d===6&&f<10)f+=.52*Math.sin(Math.PI*f/5);
 const [,reach,y,deg,turn,arc,lateral]=heavySample(heavyCuts[move],f);
 const theta=d*45*D,sign=side(d),dx=Math.cos(theta),dy=Math.sin(theta);
 const endOn=dy**6,hand=theta+turn*D*sign;
 // On an away-facing sweep, let the delayed tip arrive from the
 // outside of the far shoulder while the hands cross the centre line.
 const across=move===2?smooth((f-10)/3)*smooth((16.4-f)/2.4):0;
 const yaw=theta+(arc-31*across*Math.max(0,-dy)**10)*D*sign;
 const chop=move===2?smooth((7-f)/7):1;
 // Keep an overhead stroke in a vertical plane just beyond the right
 // shoulder. From either end the wide face turns into a thin bevel.
 const high=clamp((-deg-94)/64);
 const pitch=(deg+endOn*chop*high*34)*D;
 const extent=Math.cos(pitch),rise=Math.sin(pitch);
 const clear=smooth((-deg-66)/40)*chop;
 const lane=(.12+.88*endOn)*lateral;
 const outside=dy<-.98;
 const gap=outside?chop*(1.65+.65*clamp((deg+35)/49)):0;
 const outsideHand=move===0?smooth(f/9)*smooth((29-f)/10):
    move===1?smooth((f-14)/10):smooth((7-f)/7);
 let hx=mix(chest[0]*.42+Math.cos(hand)*reach-dy*lane,
    -dx*6.65-dy*endOn*6.4,mix(outsideHand,clear,endOn))+gap;
 if(move===0&&d===7){
   // In this view the right wrist clears the right ear before the
   // sword leaves the nape. Do not mirror the far shoulder's path.
   const rail=chest[0]+lateral+1.35+reach*.13;
   hx=mix(hx,rail,smooth((36-f)/8));
 }
 const loaded=move===0&&d===7?smooth(f/11)*smooth((28-f)/4):0;
 // Settle into the shoulder with the sinking torso. Without the shoulder
 // support the foreshortened blade bounces up, then drops before release.
 const settle=loaded*smooth((20-f)/7);
 const hy=y+Math.sin(hand)*reach*.18+loaded*4.14+settle*1.56;
 let tx=extent*Math.cos(yaw)-dy*chop*(.08+(outside?.31:.20)*endOn)*(.85-.16*rise);
 tx-=dx*.13*clear;
 let ty=rise+.55*extent*Math.sin(yaw);
 ty+=loaded*(.014+.067*smooth((f-15)/3)*smooth((23-f)/5))+settle*.18;
 const depth=extent*Math.sin(yaw);
 // A cut viewed down the blade clears the ear at the top. Preserve
 // the cutting direction as perspective shortens the projected length.
 if(outside&&move!==1){
   const rail=.08+.32*smooth((deg+125)/135);
   tx=mix(tx,rail,chop);
 }
 // Lift the point as a circular sweep passes behind the crown.
 if(move===2)ty-=.43*smooth((-depth-.78)/.19)*(1-chop);
 const len=Math.max(1,Math.hypot(tx,ty));
 tx/=len;ty/=len;
 // Project the point as the blade lines up with the viewing ray.
 // A downward cut finishes at the target's feet, not below the ground.
 const lower=ty>0?Math.min(1,(9-hy)/(24*ty)):1;
 const upper=ty<0?Math.min(1,(-45-hy)/(24*ty)):1;
 const scale=17.7*Math.min(lower,upper);
 let camera=Math.sin(hand)*Math.max(2,reach)*.15+Math.cos(hand)*.66+depth*.42;
 if(move===0&&d===7)camera=mix(camera,.78,smooth((31-f)/3));
 // Retain the signed depth of the point independently of the grip.
 // Foreshortening alone cannot tell which end passes behind the head.
 return [hx,hy,tx*scale,ty*scale,clamp(camera,-1,1),0,depth];
}
// Rotate through the spine during the preparation, before the edge leads
// the accelerating cut. The light rail of m_sabre is on its negative Y.
function manatoRoll(d,move,f,home){
 const s=side(d),endOn=Math.abs(Math.sin(d*45*D));
 const vertical=1-.63*endOn**3;
 const seq=stages[2][move],release=seq.recover,finish=move===2?seq.link:seq.frames;
 let roll=move===0?mix(home,-s*vertical,smooth((f-5)/11)):
   move===1?s*vertical*(2*smooth((f-3)/6)-1):
   move===2?mix(s*vertical,-s*.71,smooth((f-1)/7)):
   mix(mix(home,-s*.82,smooth((f-3)/7)),s*.79,smooth((f-17)/5));
 const t=smooth((f-release)/(finish-release));
 if(move===0&&(d===0||d===1)&&f>release){
   // Interpolate the wrist's axial angle, then project the face. The
   // editor applies its own additional roll to this same orientation.
   return Math.cos(mix(Math.acos(roll),Math.acos(home),t));
 }
 const returning=mix(roll,home,t);
 // Only the horizontal sweep rolls onto its edge. Keep the cleave on
 // the same face as it rises, including while crossing the vertical.
 if(f>release&&move===2&&d===0){
   const pass=smooth((t-.24)/.31)*smooth((.91-t)/.28);
   return returning*(1-.93*pass);
 }
 return returning;
}
// A section of flexible steel accelerates from the guard towards the tip.
// Let the wrist stop on impact while the tip catches up and oscillates.
function steelFlex(d,move,clock,poseTime,length){
 let amount=0;
 const sign=side(d);
 for(const [hit] of stages[2][move].contacts){
   const quick=move===3,wind=move===1?.94:0;
   const t=(clock-hit-wind)*(quick?1.11:1);
   if(t<=-5||t>=6)continue;
   const deflect=heavySample([[-5,0],[-3.5,.13],[-2.1,.46],[-1,.89],[-.32,1],
     [.25,.88],[1,.45],[1.9,-.34],[2.6,-.29],[3.9,.09],[5,.025],[6,0]],t)[1];
   const fromSide=Math.abs(Math.cos(d*45*D));
   const amplitude=(move===0?8.15:quick?6.6:7.3)*(.61+.39*fromSide);
   amount+=sign*(move===1||move===3&&hit===24?1:-1)*deflect*amplitude;
 }
 return amount*clamp(length/14,.36,1);
}
