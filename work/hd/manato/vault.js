// The right hand circles alone. Positive azimuth travels with the first
// cut. During the pause at the apex, turn the bevel for the return cut.
// f, hand radius, hand azimuth, relative height, blade azimuth, pitch,
// spread and height of the balancing left arm in shoulder coordinates.
const vaultKeys=[
 [0,5,-44,0,-176,-16,-1,6],
 [4,5.7,-59,-2,-167,-14,-4,3.5],
 [7,6.2,-78,-1,-128,-26,-6,-1.7],
 [9,7.1,-86,.7,-112,-22,-6.6,-3.2],
 [11,7.9,-76,1.4,-100,-12,-5.4,-2],
 [13,8.7,-48,.4,-70,-6,-2,1],
 [14,9,-21,0,-37,-4,1,2],
 [15,9.2,6,-.65,0,-3,3,1],
 [16,8.8,32,-1.1,34,-4,4,-.5],
 [18,7.4,55,-.8,75,-5,4.5,-2.2],
 [20,6.7,61,.22,86,-4,4,-2.6],
 [21,6.95,58,.45,81,-3,3.35,-1.5],
 [22,8,45,.4,63,-1,1,1],
 [23,8.7,23,-.48,35,-3,-1,3.25],
 [24,9.1,-6,-1.8,-2,-9,-3.6,5.1],
 [25,8.8,-36,-2.75,-38,-15,-5.6,5.67],
 [27,8.1,-72,-2,-97,-21,-6.7,4.7],
 [29,7.4,-97,.2,-135,-13,-6,2.5],
 [32,6.7,-119,3.3,-154,10,-4,0],
 [36,7.2,-136,5.3,-166,28,1,-1.8],
 [40,7.5,-143,5.6,-174,11,4.4,-4.6],
 [43,7.2,-143,5.3,-176,6,4.8,-5.3],
 [47,6.5,-127,4.6,-178,8,4.3,-3.9],
 [52,6,-80,1,-180,0,1,1],
 [58,6,-36,-.4,-180,-18,-1,6.5],
 [64,6,-30,0,-180,-18,1.75,6.6]
];
function vaultPair(d,f,chest,rest){
 const [,reach,turn,up,az,deg,off,lift]=heavySample(vaultKeys,f);
 const theta=d*45*D,s=side(d),dy=Math.sin(theta),axis=theta+s*turn*D;
 const cross=smooth((f-11)/3)*smooth((18-f)/3)-smooth((f-20)/3)*smooth((27-f)/3);
 const yaw=theta+s*D*(az-(dy>0?32:36)*cross*dy**10+
      30*smooth((f-30)/8)*dy**8);
 const pitch=deg*D,depth=Math.sin(yaw)*Math.cos(pitch);
 const cx=Math.cos(axis),sy=Math.sin(axis);
 const wind=smooth(f/9.6),drop=smooth((f-29)/9);
 const x=chest[0]+cx*reach-dy*1.25;
 const y=chest[1]+up+sy*reach*.21;
 let tx=Math.cos(yaw)*Math.cos(pitch);
 let ty=Math.sin(pitch)+depth*.52-.45*smooth((-depth-.78)/.21)*(1-drop);
 // The trailing edge settles along the grass, never plunging below it.
 const len=17.7/Math.max(1,Math.hypot(tx,ty),ty*24/Math.max(1,4-y),-ty*24/Math.max(1,45+y));
 const main=[x,y,tx*len,ty*len,clamp(sy*1.1+cx*.38+depth*.25,-1,1),0,depth];
 const spin=theta+s*heavySample(heavyBook.vault,f)[8]*Math.PI/4;
 const c=Math.cos(spin),a=Math.sin(spin),sideways=6.6+.72*Math.abs(lift);
 const reachOut=smooth((f-30)/8)*smooth((54-f)/7);
 const spread=smooth(f/5)*smooth((15-f)/5)+smooth((f-21)/5)*smooth((34-f)/6);
 const left=[chest[0]+mix(a*sideways+c*off+spread*Math.cos(theta)*off*.45,
    Math.cos(theta)*9.6+dy*5.2,reachOut),chest[1]+lift+.24*a*off,
    -c*2,-1,clamp(-c+.21*a*off,-1,1),0];
 return [main.map((v,i)=>mix(rest[0][i],v,wind)),left.map((v,i)=>mix(rest[1][i],v,wind*smooth((62-f)/11)))];
}
// Bone lengths in cells. Both feet leave the ground, one knee folds
// high, legs trade places, and the landing foot absorbs the slide.
// Time, advance, lift, knee drive, sole pitch for the two legs.
const vaultSteps=[
 [0,0,0,0,0, 0,0,0,0],
 [5,2,0,1,0, -2,0,.4,9],
 [8,3.5,0,1.2,0, -3.7,0,.5,18],
 [10,3.6,0,1,0, -4,1.2,.6,32],
 [12,2,1.35,1.8,26, -3.1,3,1,52],
 [13,1.63,3,2.54,34, -2.8,3.45,.83,53],
 [15,1,7.2,3.35,36, -2.4,4.2,.42,53],
 [18,3.1,10.4,3.9,18, -1.55,5.14,.36,48],
 [21,4.4,11.8,3.54,3, -1.5,5.9,.88,38],
 [24,5.25,11.1,3.2,-12, -2.5,6.1,.7,33],
 [28,6.4,7.9,2.35,-21, -3.8,5.4,.36,36],
 [31,7.25,6.14,1.1,-19, -4.35,4.2,.42,45],
 [34,6.4,2.9,.92,-12, -5.45,4.6,.96,51],
 [37,5.5,0,1.2,-4, -6.6,2.1,.64,31],
 [40,5.15,0,2.4,0, -7.2,0,.52,12],
 [45,5.15,0,2.36,0, -7.24,0,.51,8],
 [49,5.15,0,1.7,0, -6,0,.32,17],
 [54,3.35,0,.72,0, -2,2.2,1.1,29],
 [57,2.74,.18,.32,4, 0,0,.31,1],
 [60,1,1.15,.62,16, 0,0,.1,0],
 [64,0,0,0,0, 0,0,0,0]
];
