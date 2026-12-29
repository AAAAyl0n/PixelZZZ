// One short push, flight, and foot plant. Times are visual ticks at 60 Hz.
// Values after 11.4 are an interruptible settling motion, never a hold.
// frame, compression, reach of spine, leading heel (x,z,knee,pitch),
// trailing heel (x,z,knee,pitch), free arm, carried sword lag
const skipKeys=[
 [0,   0,   0,    1,0,0,0,          -1,0,0,0,           0,0],
 [1.3, 2.2, 1.8,  2,.7,.62,9,      -3,0,.54,12,       .72,2],
 [2.6, 1.6, 3.9,  3,2.7,.94,16,    -6.6,.4,.16,32,    1,6],
 [4.6, .58, 5.1,  4.5,3.5,1,7,     -8.2,2.8,.10,49,  .3,10],
 [6.3, .35, 4.7,  6.6,2.3,.55,-17, -7.7,3.6,.21,55, -.65,7],
 [8,   1.2, 3.5,  7.2,.3,.14,-18,  -6.9,2.3,.4,47,   -1,0],
 [9.3, 2.4, 2.1,  5.5,0,.77,-3,    -5.5,.8,.47,24,  -.82,-6],
 [11.4,1,   1.3,  3.2,0,.43,0,     -3.5,.48,.42,12, -.36,-3],
 [13,  .22, .4,   2,0,.16,0,       -2.2,.24,.21,6,  -.04,1],
 [16,  0,   0,    1,0,0,0,         -1,0,0,0,           0,0]
];
function skipPose(dash,cycle,manato,silver,forward,cross,tx,ty){
 const t=dash.tick;
 const [,drop,lead,x1,z1,k1,p1,x2,z2,k2,p2,arm,lag]=heavySample(skipKeys,t);
 const blend=smooth(t/1.5)*(1-smooth((t-(dash.flow?9.1:10.6))/(dash.flow?3.8:5.4)));
 const back=clamp(-forward),flank=Math.abs(cross);
 const size=manato?1:silver?.82:.72;
 const drive=(1-.51*back-.05*flank)*size*1.08;
 const width=1-.12*back-.06*flank;
 const brace=1-smooth((t-7)/3.6);
 const shift=lead*drive;
 const spring=clamp((t-1.8)/2.4)*clamp((8.9-t)/2);
 // Drive both leg rigs using their native contact and roll channels.
 // The leading knee folds; the toe of the rear foot is the last to lift.
 function leg(heel,front){
   const [x,z,knee,pitch]=front?[x1,z1,k1,p1]:[x2,z2,k2,p2];
   const reach=x*size*width*(front?1.03:1.16);
   const out={along:reach,lift:z*size*(front?.69:.9)+spring*(back+.45*flank),knee,toe:pitch*(manato||silver?1:1/28),
     load:front?1-brace:brace,pass:z>.3?(front?.78:.22):0};
   for(const key of Object.keys(out))out[key]=mix(heel[key]||0,out[key],blend);
   return out;
 }
 cycle.first=leg(cycle.first,dash.leg===1);
 cycle.other=leg(cycle.other,dash.leg===-1);
 cycle.spring=mix(cycle.spring,spring,blend);
 cycle.swish=mix(cycle.swish,-.55*arm,blend);
 cycle.roll=mix(cycle.roll,.27*arm,blend);
 return {blend,back,flank,arm,lag,spring,tx,ty,cycle,
   sink:(drop+(.86-1.95*back-.83*flank)*spring)*size,lean:shift*tx,lower:(.34+.29*Math.abs(ty)+.15*ty)*lead*size,
   drift:tx*(spring*.85-.35*arm)*size};
}

function skipArms(skip,pair,bearing,chest,weapon,manato,silver,dx,dy,incoming){
 const {blend,tx,ty,arm,back,flank,lag,spring}=skip;
 const fade=blend*(1-incoming);
 if(!fade)return;
 const [right,left]=pair;
 const reach=(manato?4.8:3.5)*arm;
 function wrist(row,x,y){
   row[0]=mix(row[0],x,fade);row[1]=mix(row[1],y,fade);
 }
 function tip(row,angle){
   const a=angle*fade*D,c=Math.cos(a),s=Math.sin(a),x=row[2],y=row[3];
   row[2]=c*x-s*y;row[3]=s*x+c*y;
 }
 if(manato){
   // Keep the grip on the shoulder and let the far end settle later.
   const p=manatoRest(bearing,chest,false,0,0,tx,ty,0,0)[0];
   wrist(right,p[0]-.6*tx*spring,p[1]+lag*.02);
   tip(right,-(Math.sign(right[2])||1)*lag*.47);
   wrist(left,chest[0]+dy*6.7+dx*(1.4+back*2.5)+tx*reach,
      chest[1]+4.4-2.2*Math.max(arm,0)+ty*reach*.27);
 }else if(silver){
   // Reach back to the belt. No draw / attack pose is triggered.
   wrist(right,chest[0]-dy*4.1-dx*1.2-tx*(2.1+spring*2.3),chest[1]+3.5-ty*1.5);
   wrist(left,chest[0]+dy*4.2+dx*(1.1+back*2.1)+tx*reach,
     chest[1]+3.4-Math.max(arm,0)*2.35+ty*reach*.28);
 }else{
   // The two daggers stay tucked during a dodge; long trailing arms
   // belong to the sprint. The off hand is free on the heavier swords.
   const h=weapon===1?2.6:3.6;
   wrist(right,chest[0]-dy*3.9+dx*(.8+back*2.5)-tx*(h*arm*(1-back*.6)+1.4),
     chest[1]+3.7-ty*arm*.9-back*spring*2);
   wrist(left,chest[0]+dy*3.9+dx*(1.4+back*2.2)+tx*reach*(1-back*.6),
     chest[1]+3.4-1.4*Math.max(0,arm)+ty*reach*.24-back*spring);
   tip(right,(dx||1)*(lag-6*flank));
   if(weapon===1)tip(left,-dx*lag);
 }
}
