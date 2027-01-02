// World axes: +x right, +y down. Positions use source sprite pixels.
const Hero=(()=>{
const W=84,H=68,O=42,B=49,D=Math.PI/180;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)),mix=(a,b,t)=>a+(b-a)*t;
// f, hip drop, body drive, chin, main wrist forward/height/pitch, free wrist forward,
// torso rotation in eighth turns, free wrist height/pitch, leading hand, blade foreshortening
// Angles are unwrapped. A strike passes its contact key in one or two animation ticks.
const book={
 cut:[
 [0,0,0,0,4,-6,50,0,0,-5],
 [2,0,-.6,0,6,-10,-63,-2,.6,-8],
 [3,0,-1,0,6,-12,-104,-3,1,-8],
 [4,0,-1,0,5,-12,-167,-3,1,-8],
 [5,0,-1,0,5,-12,-211,-3,.8,-7],
 [7,0,-1,0,5,-13,-237,-3,.42,-7],
 [10,0,-1,0,5,-13,-230,-3,.4,-7],
 [12,0,-1,0,5,-13,-211,-3,.6,-8],
 [14,1,-1,0,6,-14,-181,-4,.7,-8],
 [15,1,0,0,7,-14,-145,-4,.5,-8],
 [16,1,1,0,8,-13,-96,-4,.3,-8],
 [17,1,3,0,9,-10,-42,-5,0,-8],
 [18,2,3,1,10,-7,-5,-5,0,-8],
 [20,3,3,1,9,-6,3,-5,0,-7],
 [22,2,2,1,7,-8,0,-4,0,-7],
 [24,1,1,0,6,-10,0,-3,0,-6],
 [27,1,1,0,5,-10,0,-2,0,-6],
 [29,0,1,0,5,-10,-2,-2,0,-6],
 [32,0,0,0,4,-9,8,0,0,-5],
 [36,0,0,0,1,-7,30,2,0,-6],
 [39,0,0,0,-1,-5,23,3,0,-6],
 [43,0,0,0,-3,-5,4,3,0,-6]],
 thrust:[
 [0,0,1,0,5,-10,-2,-2,0,-6],
 [1,.3,0,0,2,-11,-8,-1,.4,-6],
 [2,0,-1,0,-.5,-12,-9,2,1,-7],
 [3,.6,-1,0,.5,-12,-9,2,.8,-7],
 [4,.7,2,0,6,-13,-4,-1,.4,-8],
 [5,1,4,0,11,-13,0,-5,0,-9],
 [7,1,4,0,11,-13,0,-5,0,-9],
 [9,1,3,0,10,-13,-2,-5,0,-9],
 [11,.5,2,0,8,-13,-3,-4,0,-8],
 [13,0,1,0,5,-12,-9,-3,0,-7],
 [15,0,0,0,3,-11,-16,-1,0,-7],
 [18,0,0,0,2,-8,9,1,0,-6],
 [22,0,0,0,-1,-6,18,2,0,-6],
 [26,0,0,0,-3,-5,6,3,0,-6]],
 riposte:[
 [0,0,0,0,3,-11,-16,-1,0,-7],
 [2,0,0,0,3,-13,-47,-1,0,-8],
 [4,0,-.7,0,1,-15,-78,1,0,-8],
 [6,0,-1,0,-1,-16,-103,3,0,-9],
 [8,1,0,0,1,-16,-102,2,0,-9],
 [9,1,1,0,4,-15,-78,0,0,-9],
 [10,1,2,0,8,-11,-36,-4,0,-9],
 [11,2,3,1,9,-6,13,-5,0,-8],
 [12,3,3,1,8,-5,20,-4,0,-7],
 [13,3,3,1,7,-4,26,-3,0,-7],
 [14,3,2,1,7,-6,15,-2,.3,-7],
 [15,2,2,0,7.5,-8,5,-2,.6,-8],
 [16,1,2,0,8,-10,0,-3,.4,-9],
 [17,1,3,0,10,-11,-8,-5,0,-9],
 [18,0,3,0,10,-12,-11,-5,0,-9],
 [20,0,2,0,8,-12,-8,-4,0,-8],
 [23,0,2,0,6,-10,8,-2,.36,-7],
 [25,1,1,0,5,-8,24,-2,.65,-7],
 [26,1,1,0,5,-8,26,-2,.65,-7],
 [27,1,1,0,6,-9,11,-2,.5,-7],
 [28,0,0,0,6,-11,-42,-2,.3,-7],
 [29,0,0,0,5,-12,-102,-1,0,-7],
 [30,0,0,0,4,-12,-157,-1,0,-7],
 [31,0,0,0,3,-11,-206,0,0,-7],
 [33,0,0,0,1,-9,-238,1,0,-7],
 [35,0,0,0,-1,-7,-286,2,0,-6],
 [37,0,0,0,-2,-6,-323,2,0,-6],
 [39,0,0,0,-3,-5,-355,3,0,-6]],

 jab:[
 [0,0,0,0,4,-7,5,0,0,-5,52,0],
 [3,0,0,0,3,-8,-6,-2,.15,-7,111,0],
 [5,-1,-.4,0,1,-9,-14,-4,.2,-9,205,0],
 [8,-1,-1,0,-.5,-10,-11,-5,.3,-10,246,0],
 [10,.5,-1,0,.8,-10,2,-3,.9,-10,258,0],
 [11,1,0,0,3,-10,6,-3,1.6,-9,267,0],
 [12,1,1,1,7.6,-10,3,-4,1.8,-9,265,0],
 [13,2,2,1,9.5,-10,0,-5,1.25,-9,257,0],
 [14,2,3,0,10.4,-10,0,-5.4,.75,-10,252,0],
 [17,2,3,0,10,-10,1,-6,.45,-10,248,0],
 [19,2,2,0,7.7,-9,8,-6,.15,-10,235,0],
 [20,2,1,0,5,-8,23,-5,0,-11,245,0],
 [21,1,0,0,2,-6,48,-2.45,-.24,-10,235,0],
 [22,.4,0,0,-2,-8,114,2.8,-.64,-12,297,1],
 [23,1,2,0,-5,-9,179,9,-.8,-11,349,1],
 [24,1,3,0,-5,-10,214,10,-.8,-10,366,1],
 [26,.5,2,0,-4,-10,241,7.6,-1.2,-9,376,1],
 [27,0,1,0,-4,-10,254,5,-1.6,-9,369,1],
 [29,0,.6,0,-4,-9,269,3,-1,-8,366,1],
 [32,0,0,0,-1,-8,312,2,-.32,-6,377,1],
 [35,0,0,0,2,-7,356,1,0,-5,390,1],
 [37,0,0,0,3,-7,364,1,0,-5,403,1]],
 reverse:[
 [0,0,1,0,-4,-10,254,5,-1.6,-9,369,1],
 [2,.2,0,0,-5,-10,253,1,-1.65,-10,326,1],
 [4,1,-1,0,-4,-9,225,-3,-1.45,-11,249,1],
 [5,1,-1,0,-4,-10,204,-1.5,-1.48,-12,260,1],
 [6,.8,1,0,-5,-11,177,4.2,-1.55,-12,306,1],
 [7,1,3,1,-5,-11,171,9.2,-1.68,-11,351,1],
 [8,2,3,1,-5,-10,169,10,-1.6,-10,367,1],
 [9,2,3,1,-5,-10,181,9,-1.32,-9,379,1],
 [10,2,2,1,-4,-11,221,7,-.9,-8,392,1],
 [11,1,1,0,-1,-12,260,3,-.53,-7,436,1],
 [12,1,1,0,4.3,-12,310,-2,0,-8,491,0],
 [13,2,3,1,9.5,-11,355,-5,.55,-10,545,0],
 [14,3,3,1,10,-10,367,-5,.74,-10,557,0],
 [16,3,3,0,9,-9,369,-5,.69,-9,548,0],
 [19,2,2,0,7,-9,375,-5,.46,-9,539,0],
 [22,1,1,0,5,-9,370,-4,.25,-8,533,0],
 [24,0,-.45,0,1,-8,360,-4,0,-7,521,0],
 [26,.4,-1,0,2,-9,355,-3,0,-6,512,0],
 [27,.4,.3,0,5,-10,358,-3,.22,-6,520,0],
 [29,0,0,0,4,-9,363,-2,.12,-6,495,0],
 [32,0,0,0,3,-7,372,0,0,-6,434,0],
 [35,0,0,0,3,-7,368,1,0,-5,408,0]],
 flurry:[
 [0,.4,.3,0,5,-10,-2,-3,.22,-6,160,0],
 [1,1,2,0,9.5,-12,-3,-4,.62,-7,172,0],
 [2,1,3,0,10.4,-12,0,-5,.7,-8,185,0],
 [3,1,3,0,7,-12,11,-3,.46,-7,122,0],
 [4,1,2,0,3,-11,43,.7,.16,-7,70,0],
 [5,1,2,0,-.5,-9,98,5,-.36,-10,22,1],
 [6,1,3,0,-4,-8,141,9.6,-.73,-12,-4,1],
 [8,2,3,1,-5,-9,178,10.6,-.74,-12,0,1],
 [11,2,3,1,-5,-10,189,10,-.61,-12,3,1],
 [14,2,3,1,-5,-10,216,8,-.48,-11,8,1],
 [18,2,3,0,-5,-10,239,6,-.36,-10,3,1],
 [22,3,3,0,-5,-9,251,5,-.34,-9,12,1],
 [25,4,4,1,-4,-7,233,4,-.45,-7,25,1],
 [28,4,4,1,-1,-6,144,4,-.48,-7,38,1],
 [29,3,3,1,2,-5,90,6.4,-.22,-8,21,2],
 [30,2,3,0,6.2,-6,33,9.4,.05,-11,-3,2],
 [31,.4,2,0,7,-8,10,9,.23,-13,-19,2],
 [32,-1,2,-1,7,-10,-19,7,.47,-15,-54,2],
 [33,-2,1,-1,6,-12,-58,4,.75,-15,-96,2],
 [34,-3,0,0,4,-13,-85,1,1.1,-13,-135,2],
 [36,-4,-1,0,3,-12,-118,-4,1.94,-12,-184,2],
 [38,-4,-1,0,2,-11,-159,-5,2.86,-11,-175,2],
 [40,-3,-1,0,-1,-10,-187,-4,3.85,-11,-164,2],
 [42,-1,-1,0,-4,-9,-207,0,4.8,-10,-147,2],
 [44,0,-1,0,-5,-7,-242,2,5.74,-9,-131,2],
 [46,1,-1,0,-4,-6,-259,3,6,-8,-110,2],
 [50,1,-1,0,-4,-6,-266,2,6,-8,-127,2],
 [52,1,-2,0,-4,-6,-270,3,6,-9,-151,1],
 [53,.7,0,0,-5,-7,-269,5,6,-11,-112,1],
 [54,1,2,0,-5,-7,-256,8.5,6.18,-12,-50,1],
 [55,1,3,0,-4,-9,-214,10,6.62,-11,-22,1],
 [56,2,2,0,-1,-11,-158,9,7.08,-8,8,1],
 [57,2,2,0,3.2,-13,-99,6,7.66,-6,26,1],
 [58,1,3,0,7.6,-13,-41,1,8.25,-6,65,0],
 [59,2,4,1,10,-13,-27,-3,8.6,-7,127,0],
 [60,3,4,1,10,-10,1,-4,8.74,-8,160,0],
 [62,3,3,1,9,-8,22,-5,8.57,-9,169,0],
 [64,2,2,0,7,-7,39,-5,8.32,-8,148,0],
 [67,1,1,0,5,-7,35,-4,8.18,-8,136,0],
 [70,0,0,0,3,-7,11,-4,8,-8,105,0],
 [73,0,0,0,3,-7,6,-2,8,-6,71,0],
 [77,0,0,0,3,-7,5,1,8,-5,50,0]],

 cleave:[
 [0,0,0,0,4,-6,0,0,1],[5,1,0,0,1,-7,-61,3,0],[11,1,0,0,-2,-12,-107,5,0],
 [16,0,-1,0,-6,-15,-145,3,0],[19,-1,-1,0,-7,-16,-171,3,0],[26,0,0,0,-6,-15,-173,3,0],
 [27,0,0,0,-5,-16,-156,2,0],[28,1,1,0,-1,-17,-103,1,0],[29,2,2,1,5,-13,-54,-2,0],
 [30,4,3,1,8,-4,6,-4,0],[31,5,3,1,8,-3,4,-4,0],[33,5,3,1,7,-3,3,-3,0],
 [35,3,2,0,7,-7,-35,-2,0],[38,2,1,0,4,-10,-79,0,0],[40,1,0,0,1,-10,-95,2,0],
 [44,0,0,0,0,-8,-48,3,0],[47,0,0,0,-1,-7,-16,3,0],[51,0,0,0,-2,-5,13,3,0],[56,0,0,0,-2,-5,5,3,0]],
 rise:[
 [0,1,0,0,1,-10,-95,2,0],[4,1,-1,0,-4,-11,-119,3,1],[8,2,0,1,-6,-8,-126,3,1],
 [11,3,2,1,-7,-6,-165,5,1],[13,3,3,1,-4,-4,-205,3,1],[13.5,2,3,1,1,-5,-274,0,0],[14,1,3,0,6,-5,-304,-3,0],
 [15,0,2,0,10,-10,-358,-3,0],[16,-2,1,0,5,-16,-413,-4,0],[18,-5,0,-1,-3,-15,-465,1,0],
 [21,-6,-1,0,-6,-14,-468,2,0],[24,-4,-1,0,-6,-11,-458,4,0],[27,-1,0,0,-6,-9,-451,3,0],
 [28,0,0,0,-6,-9,-451,3,0],[32,1,0,1,-5,-7,-427,3,0],[36,0,0,0,-4,-6,-379,3,0],
 [39,0,0,0,-3,-5,-348,3,0],[44,0,0,0,-2,-5,-356,3,0]],
 sweep:[
 [0,0,0,0,-6,-9,-91,3,0],[4,1,-1,0,-6,-9,-136,4,-1],[7,1,-1,0,-7,-10,-174,3,-2],
 [10,2,-1,0,-6,-7,-194,1,-2],[12,2,0,0,-3,-6,-204,1,-2],[13,2,1,0,2,-6,-273,-3,-1],
 [14,1,3,1,10,-12,-354,-6,0],[16,1,3,1,11,-13,-361,-6,0],[20,1,3,1,11,-13,-360,-5,0],
 [22,1,2,0,7,-13,-392,-4,0],[26,0,0,0,3,-12,-414,1,1],[28,-1,-1,0,0,-10,-462,2,3.5],
 [30,0,-1,1,-3,-10,-524,3,4.2],[33,1,-1,1,-5,-8,-551,2,6],[37,0,-1,0,-6,-10,-538,3,6],
 [38,.2,-1,0,-5.6,-11,-531,3,6.08],[39,.5,-.8,0,-4,-13,-510,2,6.42],
 [40,.7,0,0,-1,-15,-477,1,6.9],[41,.8,1,0,3.5,-15,-439,-1,7.45],
 [42,1,2,0,7.5,-11.4,-400,-3,8],[43,2,3,1,10,-8,-373,-5,8],
 [44,2.8,3,1,9.6,-5.8,-356,-6,8],[45,3,3,1,8,-6,-352,-6,8],
 [46,2,2,0,7,-7.6,-372,-4,8],[47,1,2,0,6.8,-9.8,-397,-3,8],
 [48,2,3,1,9,-7.3,-368,-4,8],[49,2.8,3,1,9.4,-5.4,-350,-5,7.85],[50,3,3,1,8,-4.9,-340,-5,7.6],
 [52,2,2,0,4,-6,-328,-3,7],[54,1,1,0,1,-7,-315,-1,6],[57,0,0,0,-4,-9,-402,2,6],
 [60,0,0,0,-5,-9,-410,3,7],[64,0,0,0,-3,-7,-380,2,8],[67,0,0,0,-3,-5,-350,2,8],[72,0,0,0,-3,-5,-357,2,8]]
};
// Named contacts: animation tick, number of frames braced, sweep shape (0 down,1 stab,2 up,3 across), reach.
const action=(kind,name,link,entry,contacts,drive,ref)=>{
 const last=book[kind].at(-1)[0];
 return {kind,name,frames:last,duration:last/60,link,entry,contacts,drive,ref,hit:contacts.map(c=>c[0]/last),distance:drive.at(-1)[1]}
};
const stages=[
 [action('cut','回身劈',29,6,[[18,2,0,106]],[[0,0],[7,-5],[14,-12],[16,-6],[18,17],[21,27],[27,25],[32,21]],306),
  action('thrust','抽腕刺',15,3,[[5,2,1,114]],[[0,0],[3,-4],[5,16],[7,22],[11,17],[15,10]],335),
  action('riposte','斩挑',39,5,[[11,1.7,0,103],[17,2.3,2,100]],[[0,0],[6,-14],[8,-14],[11,19],[13,23],[16,21],[18,32],[22,34],[30,26],[36,25]],350)],
 [action('jab','交替刺',27,5,[[12,1.2,1,80],[23,1.4,1,80]],[[0,0],[9,3],[11,6],[12,19],[13,23],[17,23],[21,18],[23,30],[26,32],[34,24]],546),
  action('reverse','反手切',27,5,[[7,1,3,83],[13,1.5,3,82]],[[0,0],[5,-5],[8,14],[11,10],[14,23],[18,20],[22,8],[26,6]],573),
  action('flurry','疾刺回旋',77,2,[[1,1,1,85],[6,1.5,1,87],[30,1.6,2,82],[54,1,3,89],[58,1.8,3,90]],[[0,0],[2,8],[5,8],[7,23],[12,29],[21,0],[27,-8],[30,8],[34,14],[41,2],[48,-6],[52,-3],[55,24],[59,26],[67,12],[72,10]],600)],
 [action('cleave','沉身劈',40,7,[[30,3.5,0,119]],[[0,0],[13,-5],[20,9],[26,13],[28,18],[30,34],[32,37],[37,34]],907),
  action('rise','踏步上撩',28,6,[[14,2.5,2,111]],[[0,0],[6,10],[12,16],[14,33],[17,37],[23,37],[28,32]],947),
  action('sweep','回旋连斩',72,5,[[14,2,3,121],[42,1.5,0,110],[48,2.6,3,115]],[[0,0],[6,9],[12,15],[14,31],[19,32],[28,3],[33,-9],[40,1],[43,20],[47,19],[50,16],[55,-5],[61,-14],[67,-14]],975)]
];
const clips=book;
const mod8=d=>((d%8)+8)%8;
const shortTurn=(a,b)=>mod8(b-a+4)-4;
function driveAt(seq,t){
 const m=seq.drive;let k=1;while(k<m.length-1&&m[k][0]<t)k++;
 let a=m[k-1],b=m[k];
 return mix(a[1],b[1],smooth((t-a[0])/(b[0]-a[0])))
}
// Compress the follow-through only on a real hit. Empty air carries no pause.
function braced(seq,f,mask){
 let z=f;
 for(let i=0;i<seq.contacts.length;i++){
  const [h,t]=seq.contacts[i],a=f-h;
  if((mask&(1<<i))&&a>=0&&a<t+2.5)z=h+Math.max(0,a-t)*(1+t/2.5)
 }
 return z
}
function sampleStroke(w,m,f,d,mask=0,entry=null){
 const seq=stages[w][m],frame=clamp(f,0,seq.frames),poseF=braced(seq,frame,mask);
 let phase='蓄力',pulse=0,cut=0,release=0;
 seq.contacts.forEach(([t,wait],i)=>{
   let diff=frame-t;
   if(diff>=-3){phase=diff<0?'出刀':diff<wait&&mask&(1<<i)?'命中':diff<3?'随挥':'回摆';cut=i;
    release=clamp((poseF-t)/6);pulse=Math.exp(-Math.pow((poseF-t-.45)/2.5,2))}
 });
 if(frame>=seq.link&&seq.link<seq.frames||frame>=seq.frames-10)phase='收刀';
 const lead=Math.min(seq.entry,seq.contacts[0][0]),plant=entry?.plant||0;
 const k=entry?clamp((f+plant)/(lead+plant)):1;
 const p={act:'attack',weapon:w,move:m,d,head:d,bearing:d,u:poseF/seq.frames,frame,poseF,mask,phase,pulse,cut,release,entry,carryMix:k};
 if(entry&&k<1){
   p.previous=entry.pair;
   p.bearing=entry.bearing+shortTurn(entry.bearing,d)*smooth(k);
   p.head=mod8(Math.round(entry.head+shortTurn(entry.head,d)*smooth(k*1.6)));
 }
 return p
}
function snap(p){
 const a=pose(p);return {two:a.two,edgeRoll:a.edgeRoll,shoulders:p.weapon===1?a.bones.filter(t=>t[2].startsWith('shoulder')).map(t=>t[1]):null,pair:a.pair.map(row=>row.slice()),hip:a.hip,neck:a.neck,head:a.head,bearing:a.bearing,tail:a.tail,act:p.act,runPhase:p.u||0,travel:p.travel??p.d,stride:p.stepWeight??(p.act==='run'?1:0)}
}
function seriesFrames(w){const a=stages[w];return a[0].link+a[1].link+a[2].frames}
function series(w,f,d,mask=-1,entry=null){
 for(let m=0;m<3;m++){
   const s=stages[w][m];
   if(f<s.link||m===2)return sampleStroke(w,m,f,d,mask,entry);
   entry=snap(sampleStroke(w,m,s.link,d,mask,entry));f-=s.link
 }
}
function driveSeries(w,f){
 let dist=0;
 for(let m=0;m<3;m++){
   const s=stages[w][m];dist+=driveAt(s,Math.min(f,s.link));if(f<s.link)break;f-=s.link
 }return dist
}

const view=d=>[0,1,2,1,0,3,4,3][(d+8)&7],side=d=>(d>=3&&d<=5)||d===2?-1:1;
const pic=['profile','angle','front','back','north'];
const step=(rows,u)=>{let i=1;while(i<rows.length-1&&rows[i][0]<u)i++;let a=rows[i-1],b=rows[i],t=clamp((u-a[0])/(b[0]-a[0]));return a.map((v,j)=>mix(v,b[j],t))};
// Right and left are anatomical. Each key stores grip (x,y), grip-to-tip vector and depth.
const guards=[
 [[-4,-4,14,1,1],[-4,-6,1,6,1],[-5,-6,-10,4,1],[-4,-6,-14,0,.8],[-3,-7,-15,-2,-1],[0,-8,-13,-7,-1],[4,-7,8,-10,.5],[2,-4,16,0,1]],
 [[0,-5,4,5,1],[-2,-5,6,3,1],[-5,-5,-6,4,1],[-4,-7,-6,1,-.6],[-4,-7,-7,-1,-1],[0,-7,-8,-4,-.6],[5,-6,4,-6,1],[1,-4,6,3,1]],
 [[-4,-4,13,1,1],[-4,-6,1,5,1],[-5,-6,-9,2,1],[-4,-6,-13,-1,1],[-3,-7,-16,-1,-1],[0,-8,-14,-7,-1],[4,-7,9,-10,.4],[2,-5,17,-1,1]]
];
const leftGuard=[
 [4,-7,7,-1,-1],[4,-7,6,1,-.6],[5,-5,6,4,1],[2,-5,-6,3,1],[0,-5,-4,5,1],[-3,-5,-6,3,1],[-6,-6,-4,-6,1],[3,-8,5,0,-1]
];
const freeGuard=[
 [1,-6,0,0,-1],[2,-7,0,0,-.4],[5,-5,0,0,1],[1,-5,0,0,1],[0,-4,0,0,1],[-3,-5,0,0,1],[-4,-6,0,0,1],[-3,-7,0,0,-1]
];
const between=(a,b,k)=>a.map((n,i)=>mix(n,b[i],k)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
function carryBetween(a,b,t,sign=0){
   const row=between(a,b,t);
   if(t<=0||t>=1)return row;
   const m=Math.hypot(a[2],a[3]),n=Math.hypot(b[2],b[3]);
   if(Math.min(m,n)<3)return row;
   let dot=(a[2]*b[2]+a[3]*b[3])/(m*n);
   if(dot>.35)return row;
   const ang=Math.atan2(a[3],a[2]),sine=(a[2]*b[3]-a[3]*b[2])/(m*n);
   let sweep=Math.atan2(sine,dot);
   if(dot<-.86&&sign&&sign*sweep<0)sweep+=sign*2*Math.PI;
   const theta=ang+sweep*t,length=mix(m,n,t)*(1-.29*Math.sin(Math.PI*t));
   row[2]=Math.cos(theta)*length;row[3]=Math.sin(theta)*length;
   if(row[3]>0)row[3]=Math.min(row[3],Math.max(a[3],b[3],3-row[1]));
   return row
 }
function orbit(table,f){let i=Math.floor(f),j=(i%8+8)%8;return carryBetween(table[j],table[(j+1)%8],f-i)}
function carry(w,bearing,stride,phase){
 const r=bearing*Math.PI/4,ca=Math.cos(r),sa=Math.sin(r),beat=phase*Math.PI*2,sin=Math.sin(beat),bob=Math.abs(Math.sin(beat+.18));
 const base=[orbit(guards[w],bearing),orbit(w===1?leftGuard:freeGuard,bearing)];
 const dragSlot=orbit([
    [-6,-8,-16,-2],[-7,-9,-13,-6],[-5,-9,-8,-7],[2,-9,14,-5],
    [6,-9,16,-3],[7,-7,13,2],[5,-6,10,4],[-1,-6,-14,4]
  ],bearing);
 const pair=base.map((row,j)=>{
  const h=j===0?1:-1;
  let swing=h*sin,hx,hy,bx,by;
  if(w===1){
   hx=ca*(3.1+swing*2.45)-sa*h*3.75;
   hy=-7.0+sa*(1.75+swing*1.05)+ca*h-1.5*bob+swing*1.1;
   bx=ca*6.3-sa*h*2.1;by=sa*2.45+3.0-swing*1.4;
   if(sa<0){let k=-sa;hx=mix(hx,h*4.8,k);hy=mix(hy,-6.5+h*sin*1.35,k);bx=mix(bx,4*h,k);by=mix(by,-4.2,k)}
   if(sa>.2&&Math.abs(ca)>.5){hx+=h*1.7;by+=h*1.0}
  }else{
   hx=-ca*h*(5.9-1.55*sin)-sa*h*4.6;
   hy=-7.7-bob*1.35+ca*h*.5+(h===1?-sa*2.4:sa*1.9)+swing*1.45;
   bx=-ca*(w===2?17:15.7)-sa*3.1;
   by=-sa*7.4-2.6+1.1*sin;
   if(j===0){
     hx=dragSlot[0]+sin*ca*1.12;hy=dragSlot[1]-bob*.9+sin*.92;
     bx=dragSlot[2]*(w===2?1.07:1);by=dragSlot[3]+sin*.7
   }
  }
  let depth=ca*h*.91+(w===1?.6:-h*.7)*sa;
  return carryBetween(row,[hx,hy,bx,by,depth],stride,Math.abs(ca)>.8?Math.sign(ca):0)
 });
 return pair
}
// Fast stop through the back view. The wrist circles the hip before the tip straightens.
const settleKeys=[
 [0,0,-8,-14,0,-1],[1,0,-8,-14,0,-1],[2,0,-8,-12,2,-.7],
 [3,-3,-6,7,9,1],[4,-3,-6,7,9,1],[5,2,-4,16,1,1],[6,2,-4,16,0,1],[15,2,-4,16,0,1]
];

function skirtLayer({put,hip,d,act,u,t,lean,drag=0,q,windup,slam,move,weapon,run,attack,s,dx,dy,v,stepWeight,gaitPhase=0,gaitX=0,gaitY=0}){
 const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
 const weight=clip(stepWeight??(run?1:0),0,1);
 const [x,y]=hip,top=Math.round(y),phase=u*Math.PI*2;
 const wave=Math.sin(phase),lift=Math.cos(phase),stride=Math.abs(wave);
 const vertical=v===2||v===4,sideways=!vertical;
 const h=vertical?1:s;
 let dir=h,cloth=['Side','Quarter','Front','Away','North'][v];
 let rise=0,angle=clip(drag*.36,-10,10),origin=top,depth=6;
 let reach=vertical?3:2.7,planted=Math.min(0,top+7);

 if(run&&weight>.15){
   const sw=Math.sin(phase-.43),step=Math.floor(((u+.015)%1+1)%1*8);
   if(weight>.32){
     if(v===0)cloth=['Gather','Pass','Drive','Reach','Fold','Near','Reach','Pass'][step];
     if(v===1)cloth=Math.abs(sw)<.28?'Gather':sw>0?'Near':'Far';
     if(v===3)cloth=Math.abs(sw)<.28?'Fold':sw>0?'Wake':'Return';
     if(vertical&&Math.abs(sw)>.25){cloth=v===2?'Toward':'Behind';dir=sw>0?1:-1}
   }
   angle+=weight*(vertical?-sw*7:s*(1.6+4.7*Math.sin(phase*2-.95)));
   reach=vertical?3:2.7+weight*(4.9*wave-2.7);
   if(stride>.72&&weight>.65)rise=1;
 }else if(attack){
   const strength=Math.sin(Math.PI*clip(u,0,1)),swing=clip(lean/3,-1,1),jump=top<-9;
   reach+=(vertical?1:1.7)*strength;
   const wheel=weapon===2&&move===2||weapon===1&&move===1;
   if(strength>.22){
     if(windup||swing<-.1){cloth='Fan';dir=-h}
     else if(wheel&&u>.35&&u<.86){cloth='Sweep';dir=u>.67?-h:h}
     else if(jump){cloth='Fall';depth=7}
     else if(strength>.58)cloth=vertical?(v===2?'Toward':'Behind'):'Fan';
   }
   if(top>=-4||slam){
     origin=Math.min(-4,top);
     if(top>=-3){cloth='Ground';depth=4}
     else {cloth='Press';depth=5}
   }
   if(!windup&&!slam)angle+=clip((sideways?s*swing:0)*5+Math.sin(phase)*strength*5,-6,6);
   
 }
 // With the upper edge tucked behind the sash the pivot stays registered to the hip.
 // Keep the bottom of the hem at most two rows above the planted shoe.
 const floor=Math.min(planted,origin+depth+1);
 const span=clip(floor-origin-rise,Math.max(3,depth-1),depth+1);
 const level=clip(angle+(attack?weight*Math.sin(gaitPhase*Math.PI*2)*7:0),-10,10);
 for(const k of [-1,1]){
   let toe=k*reach,sole=floor,key=vertical?'Foot':k*h===-1?'Heel':'Toe';
   if(run){
     const raised=Math.max(0,k*lift)*weight;
     sole-=Math.round(raised*2.85+stride*weight*.37);
     toe+=dx*weight*.42;
     if(raised>.28)key='Lift';
     else if(!vertical)key=toe*h<0?'Heel':'Toe';
   }else if(attack&&top<-9&&k===-h){sole-=1;key='Lift'}
   if(attack&&weight>.045&&top>=-8){
     const t=gaitPhase*Math.PI*2;
     toe+=Math.sin(t)*gaitX*weight*4*k;
     const lift=Math.max(0,k*Math.cos(t));
     sole-=Math.round((lift*3-gaitY*k*Math.sin(t))*weight);
     if(lift*weight>.31)key='Lift'
   }
   put(k===h?1.84:1.61,'skirt'+key,[x+Math.round(toe),sole+1],h);
 }
 put(2.25,'skirt'+cloth,[x,origin],dir,level,1,span/depth);
}


const pose=({d=4,head=d,weapon=0,act='idle',u=0,t=0,move=0,drag=0,turn=0,bearing=d,stepWeight,sprint=0,gaitPhase=0,settle=-1,exchange=0,previous=null,carryMix=1,travel=d,frame,poseF,pulse=0,entry=null})=>{
 const seq=stages[weapon][move],mode=seq.kind;
 const f=clamp(poseF??u*seq.frames,0,seq.frames),at=frame??f;
 const attack=act==='attack'&&f>0&&f<seq.frames,run=act==='run',baseD=d;
 const incoming=entry&&carryMix<1?1-smooth(carryMix):0;
 const stride=clamp(stepWeight??(run?1:0)),restingTurn=settle>=0&&settle<15&&d===7&&weapon===0&&!attack;
 const beat=u*Math.PI*2,sin=Math.sin(beat),fly=Math.abs(Math.sin(beat+.18)),trail=Math.sin(beat-.9);
 const dx=Math.cos(d*Math.PI/4),dy=Math.sin(d*Math.PI/4);
 const gaitX=Math.cos(travel*Math.PI/4),gaitY=Math.sin(travel*Math.PI/4);
 const forward=dx*gaitX+dy*gaitY,cross=dx*gaitY-dy*gaitX;
 const dirkRun=run&&weapon===1;
 const drX=Math.cos(bearing*Math.PI/4),drY=Math.sin(bearing*Math.PI/4);
 const drDrive=dirkRun?smooth((gaitX*drX+gaitY*drY-.08)/.84):0;
 const drReach=drDrive*stride*smooth(sprint);
 let s=side(d),q=0,x=0,y=-6,lean=0,nod=0,a,b,angle,off,twist=0,body,offY,offPitch,reverse=0;
 let torso=d,hdir=head;
 const windup=attack&&mode==='cleave'&&view(d)===0&&f>=8&&f<28,slam=attack&&mode==='cleave'&&view(d)===0&&f>=29.98&&f<40;
 const entryTime=seq.entry,finish=smooth((seq.frames-f)/(mode==='sweep'?14:mode==='flurry'?12:10));
 if(run){
   y-=stride*fly*1.4;lean=gaitX*stride*1.15+drReach*drX*1.82;nod=sin>.92&&stride>.7?.7:0;
   x=sin*.75*stride*(.65+.35*Math.abs(gaitY));
 }else if(attack){
   const row=step(book[mode],f);
   [,q,lean,nod,a,b,angle,off,twist,offY,offPitch,reverse]=row;
   reverse=reverse||0;y+=q;
   let roll=twist*(weapon===1?-1:s);
   torso=mod8(Math.round(d+roll));
   const lead=step(book[mode],Math.min(f+(weapon===1?.8:1.18),seq.frames))[8]*(weapon===1?-1:s);
   let look=lead;
   if(weapon===1){
     // Focus on the target during the short thrusts. Only commit the
     // head to the whole turn on the back cut and the aerial spin.
     const axial=Math.abs(dy)>.99;
     const turn=mode==='flurry'?smooth((f-32)/3):0;
     const end=turn>0?8:0;
     const range=mode==='reverse'?1:axial?.22:.34;
     if(!turn||f>57)look=-end+(lead+end)*range;
   }
   hdir=mod8(Math.round(head+look));
   if(windup){lean=f>25?1:0;y=f>25?-6:f>17?-7:-6;nod=1}
   if(slam){lean=1;nod=1;y=f<34?-3:-4}
   if(stride>0){let shift=stride*Math.sin(gaitPhase*Math.PI*2);x+=shift*gaitX*.95;y-=Math.abs(shift)*.75;drag+=cross*stride*17}
   if(mode==='cleave')u=step([[0,0],[5,.15],[11,.27],[16,.33],[19,.43],[26,.52],[28,.566],[30,.61],[31,.65],[33,.71],[35,.79],[38,.86],[40,.91],[56,1]],f)[1];
   if(mode==='flurry'&&f>24&&f<34)nod+=Math.sin((f-24)*Math.PI/5)*1.35;
   if(mode==='sweep'&&f>25&&f<47)nod+=Math.sin((f-25)*Math.PI/11)*.85
 }
 if(incoming>0){
   torso=mod8(Math.round(bearing+shortTurn(d,torso)*(1-incoming)));
   if(carryMix<.54)hdir=head;
   x=mix(x,entry.hip[0],incoming);y=mix(y,entry.hip[1],incoming)
 }
 let v=view(torso),hv=view(hdir),hs=side(hdir),bodySign=side(torso);
 const tilt=run?lean:lean*dx;
 const breathing=(!attack&&!run&&!incoming&&t>0&&Math.sin(t*3.5)>.70)?-1:0;
 const hip=[x,y],chest=[x+tilt*.64,y-4+lean*.14*dy],neck=[x+tilt,y-6+(v===3||v===4?-1:0)+nod+breathing+lean*dy*.36];
 if(windup){neck[0]=s*(f<16?0:2);neck[1]=y-5}
 if(slam){neck[0]=s;neck[1]=f<34?-8:-9}
 if(dirkRun){
   neck[0]+=drReach*drX*.43;
   neck[1]+=drReach*(.88+drY*.68+.17*Math.sin(beat*2-.3));
 }
 if(incoming){neck[0]=mix(neck[0],entry.neck[0],incoming);neck[1]=mix(neck[1],entry.neck[1],incoming)}
 const roots=[[4,-1],[5,-1],[4,-1],[1,-1],[3,-1]];
 const knot=[neck[0]+roots[hv][0]*(hv<2?-hs:hs),neck[1]+roots[hv][1]];
 let tail=run?stride*((20+trail*15)*forward-cross*10):1.9*Math.sin(3.5*t);
 if(attack){
   let lag=step(book[mode],Math.max(0,f-2.35)),speed=lean-lag[2],traveling=step(book[mode],Math.max(0,f-1.4));
   const snap=clamp((angle-traveling[6])*.14,-12,12);
   tail=smooth(f/4)*finish*clamp(lag[2]*7-3*q+speed*6+snap+7*Math.sin(at*.46)+(mode==='cleave'&&f<29?22:5),-19,54);
   drag+=Math.sin((at-f)*.8)*3.5;
 }
 tail+=drag;
 if(attack&&stride)tail+=stride*(8*forward-cross*12);
 if(incoming)tail=mix(tail,entry.tail,incoming);

 let layers=[],bones=[];
 const put=(z,id,at,flip=1,r=0,sx=1,sy=1)=>layers.push({z,id,at,flip,r,sx,sy});
 const bone=(parent,child,name)=>bones.push([parent,child,name]);
 const axis=[0,0];bone(axis,hip,'root');bone(hip,chest,'spine');bone(chest,neck,'neck');bone(neck,[neck[0]+(hv<2?hs*2:0),neck[1]-8],'head');
 const native=v===0||v>=3?1:-1;
 let fl=v===2?1:bodySign*native;
 body=['bodyE','bodyA','bodyF','bodyB','bodyN'][v];
 if(d===1&&!attack&&stride<.1)body='shoulderSE';
 if((run||attack&&finish>.22)&&v===0)body='bodyW';
 const air=run?Math.abs(Math.sin(beat))*stride:0;
 const movement=run?Math.round(sin*4.9*stride):0;
 for(let k of [-1,1]){
   let stepHeight=Math.max(0,k*Math.cos(beat))*3.55+air*.5;
   let foot=[x+k*(run?(Math.abs(gaitX)<.01?3:movement):3.5),run?(-stepHeight+gaitY*k*sin*.85):Math.min(0,y+6)];
   let knee=[mix(x,foot[0],.53)+(run?gaitX*1.7:dx*1.2),mix(y,foot[1],.54)-.8];
   bone(hip,knee,'thigh');bone(knee,foot,'shin');

 }
 const runEntry=incoming>.42&&entry.act==='run';
 const feetD=run?travel:runEntry?entry.travel:torso;
 skirtLayer({put,hip,d:feetD,act,u:runEntry?entry.runPhase:u,t,lean,drag:drag+cross*stride*16,q,windup,slam,move,weapon,run:run||runEntry,attack:attack&&!runEntry,s:side(feetD),dx:Math.cos(feetD*Math.PI/4),dy:Math.sin(feetD*Math.PI/4),v:view(feetD),gaitPhase,gaitX,gaitY,stepWeight:runEntry?entry.stride*incoming:stride});
 const topY=windup||slam?neck[1]+6:y;
 put(4,body,[x+tilt*.44,topY],body==='bodyW'?-bodySign:body==='shoulderSE'?1:fl,tilt*4,1,1);
 if(hv===1)put(2.8,'nape',neck,hs);
 if(hv===3||hv===4){
  const l=[neck[0]-hs*4,neck[1]-1],r=[neck[0]+hs*(hv===3?1:3),neck[1]-1];
  
  if(restingTurn&&settle<5){
    put(9,'turnLock',l);put(9,'turnTail',r,1,settle>=3?-17:0);
  }else{
    put(9,'locks',l,hs,hs*(tail+2+turn*20));put(9,'tail',r,hs,hs*(tail*.75-1+turn*24))
  }
  for(let pt of [l,r]){bone(neck,pt,'tie');bone(pt,[pt[0]-hs*Math.sin(tail*D)*11,pt[1]+Math.cos(tail*D)*11],'hair')}
 } else if(hv===2){
  put(1,'locks',[neck[0]-4,neck[1]-1],1,8+drag);put(1,'locks',[neck[0]+4,neck[1]-1],-1,-8+drag);
  put(5,'hairFar',[neck[0]-5,neck[1]-1]);put(5,'hairSide',knot);
  bone(neck,knot,'tie');bone(knot,[knot[0]+1,knot[1]+9],'hair')
 } else {
  let angleTail=hv===1,loose=angleTail&&hs<0&&(!run||forward<.4||turn>.4);
  let hair=loose?'tailMove':hv===0&&(!attack&&!run||q>3)?'tailE':'tailShort';
  let swing=tail+(angleTail&&run?14*stride*forward:0)+turn*32;if(hv===1&&hs>0&&!run&&drag<0)swing=0;
  let rot=hs*(swing+(angleTail?0:attack?-4:0));
  let z=hv===1?1:8;
  if(windup)put(z,'swingTail',knot,-hs,u<.49?0:-12*hs);
  else if(slam)put(z,'holdTail',knot,-hs);
  else put(z,hair,knot,hair==='tailE'?hs:-hs,rot);
  bone(neck,knot,'tie');let beta=(rot+(loose?hs*35:0))*D;
  bone(knot,[knot[0]-Math.sin(beta)*11,knot[1]+Math.cos(beta)*11],'hair');
 }
 put(10,hv===1&&hs>0?'threeRight':pic[hv],neck,hv===1&&hs>0?1:hv<2?-hs:hv===3?hs:1);

 function arm(index,from,hand,z,bend=1,skin=true){
   let vx=hand[0]-from[0],vy=hand[1]-from[1],l=Math.hypot(vx,vy)||.001;
   let lift=Math.max(.38,Math.min(2.35,Math.sqrt(Math.max(0,16-l*l*.25))))*bend;
   // In profile the forward direction sets the elbow pole, not the depth of the hand.
   // A relaxed arm is close to its full length, with almost no elbow deflection.
   const profile=v===0,far=z<4,armed=index===1||weapon===1;
   const sideWeight=profile?1:v===1||v===3?.46:0;
   const restWeight=sideWeight*(1-attackWeight);
   const motion=smooth(stride)*smooth((forward+.2)/1.2)*.76+smooth(Math.abs(vx)/5)*.24;
   const rearPole=bodySign*Math.min(Math.abs(lift),.075+motion*1.65);
   lift=mix(lift,rearPole,restWeight);
   // At rest a long hanging sleeve has only a slight crease in any of the eight views.
   const hangs=smooth((vy-1.2)/2.5)*(1-smooth((Math.abs(vx)-1.1)/3.5));
   const neutral=(1-smooth(stride))*(1-attackWeight)*hangs;
   lift=mix(lift,Math.sign(lift)*Math.min(.14,Math.abs(lift)),neutral);
   if(run&&index===2&&!armed){
     // On the backswing the wrist drops and the elbow almost straightens.
     const c=Math.cos(bearing*Math.PI/4),forwardArm=vx*c;
     lift=mix(lift,c*(.22+smooth((forwardArm+.7)/4.3)*1.03),smooth(stride));
   }
   const open=profile&&!far&&!armed;
   if(open||profile&&!far&&weapon===1){
      const rest=(1-smooth(stride))*(1-attackWeight);
      lift=mix(lift,bodySign*(armed?.44:.36),rest);
   }
   if(v===1&&weapon===1){
      lift=mix(lift,bodySign*(far?.54:.39),(1-smooth(stride))*(1-attackWeight));
   }
   if(dirkRun)lift=mix(lift,drX*.40,drReach);
   let joint=[(from[0]+hand[0])/2-vy/l*lift,(from[1]+hand[1])/2+vx/l*lift];
   if(twinPose){
     // Point each elbow down and away from the ribcage. Remove the
     // component along the wrist so the joint never hinges backwards.
     const k=index===1?1:-1;
     const px=-dx*.8-dy*k*.91,py=.92+.18*dy;
     const t0=(vx*px+vy*py)/(l*l);
     const nx=px-vx*t0,ny=py-vy*t0;
     const amt=clamp(Math.sqrt(Math.max(0,14.9-l*l*.25)),.16,2.05)/Math.max(.82,Math.hypot(nx,ny));
     joint[0]=mix(joint[0],(from[0]+hand[0])/2+nx*amt,attackWeight);
     joint[1]=mix(joint[1],(from[1]+hand[1])/2+ny*amt,attackWeight);
   }
   if(profile&&far&&!armed){
     const maxForward=1.1+Math.max(0,bodySign*hand[0]-2)*.6;
     const excess=Math.max(0,bodySign*joint[0]-maxForward);
     joint[0]-=bodySign*excess*restWeight
   }
   bone(chest,from,'shoulder'+index);bone(from,joint,'upperArm'+index);bone(joint,hand,'forearm'+index);
   if(skin){
    const soft=open&&attackWeight<.4;
    for(let [i,base,end] of [[0,from,joint],[1,joint,hand]]){
     let vx=end[0]-base[0],vy=end[1]-base[1],r=Math.atan2(-vx,vy)/D;
     const fitted=profile&&attackWeight<.22;
     const id=soft?(i?'easyFore':'easyUpper'):fitted?(i?'lowerSide':'upperSide'):(i?'cuff':'sleeveEnd');
     put(z+i*.1,id,base,fitted?bodySign:1,r,1,Math.max(.56,Math.hypot(vx,vy)/4));
    }
    if(!armed)put(z+.35,soft?'openHand':'knuckle',hand,soft?1:profile?bodySign:1)
   }
 }
 // All weapon layers are placed from the same wrist used by the elbow solver.
 const rearTurn=settle>=0&&settle<15&&d===7&&weapon===0&&!attack;
 const rest=carry(weapon,bearing,0,0);
 let pair=carry(weapon,bearing,stride*smooth((forward-.08)/.8),run?u:0);
 if(run&&forward<.5){
  pair.forEach((row,j)=>{row[1]-=stride*(.26+fly*.61); row[0]+=.58*gaitX*sin*(j?-1:1)});
 }
 let bladePose='';
 if(rearTurn){
   pair[0]=step(settleKeys,settle).slice(1);
   pair[1]=between([5,-8,0,0,.6],pair[1],smooth((settle-2)/4));
   bladePose=settle<2?'swordBack':settle<3?'swordArc':settle<5?'swordCross':settle<6?'swordSet':''
 }
 // The free wrist follows a pendulum from the shoulder. It lags the
 // opposite foot, passes the hip, and has a shorter arc while strafing.
 if(run&&weapon!==1&&!rearTurn){
   const r=bearing*Math.PI/4,c=Math.cos(r),sine=Math.sin(r);
   const along=gaitX*c+gaitY*sine,drive=.48+.52*smooth((along+.05)/1.05);
   const wave=Math.sin(beat-.42),swing=wave*drive;
   const sx=chest[0]+3.65*sine+.9*c,sy=chest[1]-.9-.76*c;
   const wx=sx+.84*sine+.72*gaitX+Math.abs(gaitX)*3.76*swing;
   const wy=sy+6.08-1.55*swing*swing+.96*gaitY*swing-.65*Math.max(0,c*swing);
   const depth=-c+.38*sine+.22*gaitY*wave;
   pair[1]=between(rest[1],[wx,wy,0,0,depth],smooth(stride));
 }

 const primaryX=-Math.sin(torso*Math.PI/4),primaryZ=Math.cos(torso*Math.PI/4);
 function shoulder(j){
   let sign=j===0?1:-1;
   if(run&&j===1&&weapon!==1){
     const r=bearing*Math.PI/4,cs=Math.cos(r),sn=Math.sin(r);
     return [chest[0]+sn*3.65+cs*.9,chest[1]-.9-cs*.76]
   }
   return [chest[0]+sign*(primaryX*3.65-primaryZ*.9),chest[1]-.9+sign*primaryZ*.76]
 }
 // Project each arm from its own shoulder. The near hand carries the
 // lower blade in profile. At the front and back the wrists fan out.
 if(dirkRun){
   pair=rest.map((row,j)=>{
     const h=j?-1:1,front=h*drX;
     const coil=Math.sin(beat-.38)*h, pulse=Math.sin(beat*2-.47);
     const sx=chest[0]-h*(3.65*drY+.9*drX),sy=chest[1]-.9+h*drX*.76;
     const wedge=2*drY*front, inner=clamp(-wedge), axial=1-wedge*wedge;
     const frontView=Math.max(0,drY)*axial, behind=Math.max(0,-drY);
     let ax=-drX*(6.95+.24*coil+inner*(drY>0?5.1:1.7))-drY*h*(2.85+frontView*1.56);
     let ay=.95-4.37*drY+1.98*front+.48*coil+.19*pulse+4.84*frontView;
     // Foreshorten the rear arm as it travels behind the collar.
     if(drY>0)ay-=drY*smooth(inner*3)*Math.max(0,4.65-Math.abs(ax))*.89;
     const scale=Math.min(1,7.50/Math.hypot(ax,ay));
     const bx=-drX*(6.95+inner*2.34)-drY*h*(4.48-inner*4.3+.85*frontView);
     const by=1.47*front-4.1*drY+.34*coil+.17*pulse+1.39*frontView-1.95*behind*inner;
     const far=[sx+ax*scale,sy+ay*scale,bx,by,front-drY*.61];
     const base=row.slice();
     // Near and far wrists pass at different heights during the normal
     // stride, with a small countermotion independent of the aim angle.
     const span=Math.abs(gaitX),near=.5+.5*front,sw=coil*stride;
     base[0]-=sw*span*(1.25+.94*near)+stride*.25*gaitY*h;
     base[1]-=stride*(.18+.78*fly+.37*span*coil*coil+.17*coil-.77*gaitY*coil+span*(1-near)*(1.22+.48*drX*coil));
     const angle=sw*span*(.075+.07*near),c=Math.cos(angle),s=Math.sin(angle);
     base[2]=row[2]*c-row[3]*s;base[3]=row[2]*s+row[3]*c;
     return carryBetween(base,far,drReach,front<-.45?-Math.sign(drX):0)
   })
 }
 // Each dagger keeps its own hand. Rotate a continuous shoulder line
 // under the eight drawn torso views, including the airborne turn.
 const twinPose=weapon===1&&attack;
 function farDrive(j,reach){
   // In the rear three-quarter views the far thrust passes the outside
   // of the hair. Lead it with the shoulder so the edge clears the head.
   return (d===5&&!j||d===7&&j)?smooth((reach+3)/11):0
 }
 function twinShoulder(j){
   const side=j?-1:1,axis=(d-twist)*Math.PI/4;
   let pt=[chest[0]-side*(3.38*Math.sin(axis)+.78*Math.cos(axis)),
           chest[1]-.72+side*.78*Math.cos(axis)];
   pt[0]+=dx*farDrive(j,j?off:a)*1.68;
   if(incoming&&entry?.shoulders?.[j])pt=between(pt,entry.shoulders[j],incoming);
   return pt
 }
 function twinWrist(j,reach,height,pitch){
   const h=j?-1:1,spin=twist*Math.PI/4;
   const axial=Math.abs(dy)>.98,near=h*Math.cos((d-twist)*Math.PI/4);
   const c=Math.cos(pitch*D),sn=Math.sin(pitch*D);
   // Foreground depth belongs to the actual arm, not whichever blade
   // happens to be extending this frame.
   const lateral=h*(axial?4.65:3.38)*Math.cos(spin);
   const swing=mode==='flurry'?smooth((f-32)/3)*smooth((48-f)/4):0;
   const lane=h*(axial?(dy<0?5.8:4.8):3.35);
   const offset=mix(lane,lateral,swing);
   let wx=dx*reach-dy*offset;
   let wy=height+dy*reach*.43+near*(.62+swing*.95);
   let tx=dx*c-dy*h*(axial?(dy<0?.69:.5):.16)*(.81+.21*Math.abs(sn));
   let ty=sn+dy*c*.66;
   const pass=mode==='flurry'?
      j?smooth((f-52)/2)*smooth((57-f)/2):smooth((f-56)/2)*smooth((62-f)/2):0;
   if(pass){
     const perspective=pass*Math.abs(dy);
     tx+=dx*(1-c)*perspective*.74;
     ty=mix(ty,dy*.8+sn*.1,perspective);
     wy+=dy*perspective*(j?1:2.4);
   }
   if(mode==='flurry'&&!j&&dy<-.1){
     const rising=smooth((f-28)/2)*smooth((33-f)/2);
     // The upward cut seen from behind must clear the skirt on its
     // way to the target, even when foreshortened into the screen.
     wy-=3.6*rising;
     ty=mix(ty,-.69,rising);
     tx+=.31*dx*rising;
     tx+=dx*.75*smooth((f-28)/.9)*smooth((30-f)/.99);
   }
   if(mode==='flurry'&&!j&&Math.abs(dy)>.1&&f>53&&f<60){
     // The last blade goes behind the shoulder and over the head.
     // Its arc in perspective is not linear in the pitch of the wrist.
     const knots=axial?(dy>0?
       [[53,-.4,.91],[55,-.78,.25],[56,-.6,-.34],[57,-.69,.04],[58,-.48,.78],[59,-.43,.8],[60,-.39,.7]]:
       [[53,.39,.91],[55,.88,.3],[56,.83,-.28],[57,.48,-.81],[58,.39,-.92],[60,.36,-.7]]):
       dy>0?[[53,-.24,.91],[55,-.79,.15],[56,-.5,-.6],[57,.52,-.66],[58,.79,.34],[59,.8,.31],[60,.62,.42]]:
       [[53,-.15,.91],[55,-.82,.52],[56,-.89,-.18],[57,-.14,-.96],[58,.65,-.87],[59,.77,-.7],[60,.78,-.46]];
     const [,x1,y1]=step(knots,f);
     const k=smooth(f-53)*smooth(60-f);
     tx=mix(tx,x1*(axial?1:Math.sign(dx)),k);ty=mix(ty,y1,k);
   }
   if(mode==='flurry'&&j&&d===3){
     tx-=.59*smooth((f-52)/.9)*smooth((54.5-f)/1.4);
   }
   // Clear the chin when drawing the near blade past the belt.
   if(mode==='reverse'&&j&&d===3){
     const raise=smooth((f-1)/2)*smooth((7-f)/2);
     wx+=3.3*raise;wy+=2*raise;
   }
   if(mode==='reverse'&&!j&&(d===1||d===7)){
     const bend=smooth((f-9)/2)*smooth((14-f)/2);
     wy+=3*bend;
     tx+=.36*bend;
     if(d===7){
       const belt=smooth((f-.5)/2.5)*smooth((5-f)/1.75);
       wy+=2.2*belt;wx-=1.4*belt;
     }
   }
   if(mode==='jab'&&j&&d===3){
     const bend=smooth((f-20)/2)*smooth((24-f)/2);
     wy+=3.4*bend;
     tx-=.5*bend;
   }
   const reachOut=farDrive(j,reach);
   if(reachOut){
     const split=mode==='flurry'?smooth((f-28)/2)*smooth((33-f)/2):0;
     wx+=dx*reachOut*3.55;
     wy+=reachOut*(1.15+(j?-2.1:2.1)*split);
     tx=mix(tx,dx*1.38,reachOut*.9*smooth((c+.32)/.86));
   }
   const z=near*.93+dy*reach*.17;
   const scale=8.7/Math.max(1,Math.hypot(tx,ty));
   return [wx,wy,tx*scale,ty*scale,z]
 }

 const sideStrike=Math.abs(dy)<.01;
 function limb(j,dist,height,pitch,leading){
   const sign=j===0?1:-1,lateral=-dy*sign,reach=clamp((Math.abs(dist)-3)/7);
   const axial=Math.abs(dx)<.01,far=dy<-.01;
   let moveX=dx*dist+lateral*(axial?5.3:mix(3.25,1.5,reach));
   let moveY=height+dy*dist*.38+.5*dx*sign;
   if(axial&&far){moveX+=lateral*1.25*reach;moveY-=reach*1.5}
   const ang=pitch*D,bx=Math.cos(ang),by=Math.sin(ang);
   let tx=dx*bx+s*Math.abs(dy)*.26*by,ty=by+dy*bx*.64;
   if(axial)tx=lateral*(.2+.29*Math.abs(by));
   if(!leading&&axial&&weapon===1)tx=lateral*.68;
   let z=far&&bx>-.25?-.72:bx>.1||dist>0?.87:-.85;
   if(!leading){z=primaryZ*sign+.4*dy;if(weapon===1&&far&&Math.abs(dx)>.2)moveX-=dx*2.25}
   const userLength=[16,8.6,18][weapon],norm=Math.max(1,Math.hypot(tx,ty));
   return [moveX,moveY,tx*userLength/norm,ty*userLength/norm,z]
 }
 function activeArm(j){
   const hand=limb(j,a,b,angle,true);
   let other=limb(1-j,off,offY??y-2.1-Math.abs(off)*.32,offPitch??-146,false);
   return j?[other,hand]:[hand,other]
 }
 function turnWrist(p,r,k,roll=false){
   if(k<=0)return p.slice();if(k>=1)return r.slice();
   let row=between(p,r,k);
   const p0=Math.atan2(p[3],p[2]),p1=Math.atan2(r[3],r[2]);
   let delta=Math.atan2(Math.sin(p1-p0),Math.cos(p1-p0));
   if(roll&&Math.abs(dx)<.01&&attack){
     // In an end-on view the point stays on the sword side of the body.
     // Unwrap it there, even if the incoming run faced the opposite way.
     const ref=dy>0?Math.PI:0;
     delta=Math.atan2(Math.sin(ref-p0),Math.cos(ref-p0))+Math.atan2(Math.sin(p1-ref),Math.cos(p1-ref));
   }else if(roll&&attack){
     let from=Math.atan2(p[3],p[2]*s);
     if(mode==='cut'&&from>104*D)from-=2*Math.PI;
     const target=((angle+(mode==='riposte'?360:0))*D-from)*s;
     delta+=Math.round((target-delta)/(2*Math.PI))*2*Math.PI;
   }
   const len=mix(Math.hypot(p[2],p[3]),Math.hypot(r[2],r[3]),k)*(1-.19*Math.abs(delta)/Math.PI*Math.sin(Math.PI*k));
   row[2]=Math.cos(p0+delta*k)*len;row[3]=Math.sin(p0+delta*k)*len;
   return row
 }
 let attackWeight=0;
 if(attack){
   let shot=activeArm(0);
   if(weapon===1)shot=[twinWrist(0,a,b,angle),twinWrist(1,off,offY,offPitch)];
   if(weapon===2){
     // The blade stays over the shoulder through the plant. The wrists
     // pass the head first and pull the edge over in the following tick.
     if(mode==='cleave'){
       const [,reach,high,deg,trail]=step([
         [0,3,-6,12,0],[3,4,-6,-22,0],[6,4,-8,-63,.1],
         [8,3,-10,-81,.2],[11,1,-13,-103,.4],[14,-1.2,-15,-128,.7],
         [17,-3.6,-16.3,-156,.94],[20,-4.4,-17.3,-174,1],
         [24,-4.6,-17.4,-174,1],[26,-4.1,-17,-172,1],
         [27,-3.1,-17.6,-156,.9],[28,.4,-18.2,-109,.65],
         [29,6.3,-13.6,-55,.14],[30,8.4,-4.1,6,0],[31,8.3,-3.3,5,0],
         [33,8,-3.5,5,0],[34,7.7,-4.3,-4,0],[36,6.9,-7.7,-38,0],
         [39,5.5,-10,-79,0],[41,4,-10,-90,0],[44,3,-8,-50,0],
         [47,2,-7,-16,0],[51,1,-5,12,0],[56,0,-5,8,0]
       ],f);
       const co=Math.cos(deg*D),si=Math.sin(deg*D),vertical=Math.abs(dy);
       const rearBias=Math.abs(dx)<.1?-dy:Math.abs(dy)<.1?0:-Math.sign(dx)*.64;
       let px=dx*reach+mix(-dy*1.4,rearBias*6.7,trail),py=high+dy*reach*.21;
       if(d===2){px-=1.2*trail;py+=1.55*trail}
       // A lifted blade foreshortens towards the viewer. Its edge must
       // remain above the hands during the load, including on the back view.
       let tx=dx*co+mix(-dy*(.24+.14*Math.abs(si)),rearBias*.72,trail);
       let ty=si+dy*co*(co<0?.29:.63);
       ty-=vertical*trail*.39;
       // Keep the tip outside the head silhouette on the through-plane cut.
       if(d===6)tx+=.5*smooth((f-28)/2)*smooth((40-f)/4);
       if(d===1||d===3){
         const highReturn=smooth((f-34)/5)*smooth((47-f)/5);
         tx+=dy*.27*highReturn;px+=dy*1.5*highReturn;
       }
       const len=17.7/Math.max(1,Math.hypot(tx,ty));
       shot[0]=[px,py,tx*len,ty*len,dy<-.05&&reach>1?-.8:.88];
     }else{
       // Lead the upswing with both wrists at the hip. Use the same
       // angular keys and contact frames as the original combo.
       let reach=a;
       if(mode==='rise'&&f>=9&&f<15){
         reach=step([[9,-6.33],[11,-5.7],[13,-.8],[14,6],[15,10]],f)[1];
       }
       let axial=Math.abs(dx)<.1;
       shot[0][0]=dx*reach-dy*(axial?3.35:2.15);
       shot[0][1]=b+dy*reach*.3;
       if(mode==='sweep'){
          const lift=smooth((f-23)/4)*smooth((31-f)/3);
          shot[0][3]-=5.5*lift;
         // Present the edge beyond the cheek at each horizontal contact.
         // The final reverse uses a lower grip as the back foot pivots.
         const outward=smooth((f-12)/2)*smooth((24-f)/4);
         const backhand=smooth((f-40)/2)*smooth((54-f)/4);
         const force=outward+backhand;
         shot[0][0]+=dy*force*1.15;
         shot[0][1]+=3.6*outward;
         shot[0][2]+=dx*backhand*1.35;
       }
       if(mode==='rise'&&d===1){
         const highPass=smooth((f-14)/2)*smooth((19-f)/2);
         shot[0][0]+=1.6*highPass;shot[0][2]+=2.5*highPass;
       }
       if(axial){
         const co=Math.cos(angle*D),si=Math.sin(angle*D);
         shot[0][2]=-dy*18*(.38+.14*Math.abs(si));
         shot[0][3]=18*(si+dy*co*.65);
         if(d===2&&f>=6&&f<=18){
           // In front view the tip crosses the centreline as the wrist
           // turns. Keeping it on the hip side would reverse the edge.
           const [,tx,ty]=step(mode==='rise'?[
             [6,-7,-17],[8,-5,-17],[9,1,-18],[10,8,-16],
             [11,14,-11],[12,14,-5],[13,9,4],[14,-3,11],
             [15,-11,8],[16,-13,-3],[17,-10,-13],[18,-7.4,-16.4]
           ]:[
             [6,-7.4,-16.4],[7,-4,-17],[8,2,-18],[9,9,-15],
             [10,13,-11],[11,15,-6],[12,13,1],[13,4,11],
             [14,-8.9,13.4],[15,-9,12.5],[16,-8.5,11.4],[18,-7,11.5]
           ],f);
           shot[0][2]=tx;shot[0][3]=ty;
         }
         if(d===6){
           // Keep the cutting side outside the back silhouette. Open
           // the arc before contact so the tip passes the far shoulder.
           const knots=mode==='rise'?
             [[8,9,-8],[10,6,4],[11,4,10],[12,3,12],[13,7,11],
              [14,14,4],[15,13,-7],[16,7,-16],[18,9,-14]]:
             f<20?[[9,7,14],[11,4,13],[12,6,12],[13,13,5],
                  [14,11,-9],[15,8,-11],[16,7,-12]]:
                  [[37,7,11],[38,9,3],[39,8,-8],[40,1,-17],
                   [41,5,-17],[42,12,-13],[43,14,-9],[44,13,-6],
                   [45,11,-6],[46,9,-14],[47,7,-16.6],[48,10,-13],
                   [49,11,-8],[50,8,-5]];
           if(f>=knots[0][0]&&f<=knots[knots.length-1][0]){
             const [,tx,ty]=step(knots,f);
             shot[0][2]=tx;shot[0][3]=ty;
           }
         }
         const scale=18/Math.max(18,Math.hypot(shot[0][2],shot[0][3]));
         shot[0][2]*=scale;shot[0][3]*=scale;
       }
     }
     // Keep the hands reachable when the torso leans into the cut.
     const lead=shot[0],u0=lead[0]-chest[0],v0=lead[1]-chest[1];
     const limit=Math.min(1,(mode==='cleave'&&f>12&&f<29?9.28:8.35)/Math.hypot(u0,v0));
     lead[0]=chest[0]+u0*limit;lead[1]=chest[1]+v0*limit;
     if(lead[3]>0){
       const depth=Math.min(1,Math.max(2,8-lead[1])/lead[3]);
       lead[2]*=depth;lead[3]*=depth;
     }
     // The second hand approaches from the belt before closing on the pommel.
     shot[1]=[chest[0]+dy*2.9+dx*1.2,chest[1]+5.3,0,0,-dx+.4*dy];
   }

   if(weapon===0){
     // Length along the screen changes as the wrist turns in and out of the plane.
     const swordRigV2={
       cut:[[0,.81],[2,.9],[4,.82],[6,.64],[9,.65],[13,.89],[16,.94],[18,1],[22,.95],[29,.73],[37,.89],[43,1]],
       thrust:[[0,.73],[2,.54],[3,.55],[4,.86],[5,1],[10,1],[15,.88],[22,.86],[26,1]],
       riposte:[[0,.88],[3,.95],[6,1],[9,.97],[11,1],[13,.87],[15,.72],[17,1],[20,.9],[26,.68],[29,.81],[31,.7],[33,.65],[36,.92],[39,1]]
     };
     const length=step(swordRigV2[mode],f)[1]*16;
     const X=Math.cos(angle*D),Y=Math.sin(angle*D),ax=Math.abs(dx)<.01;
     const swing=shot[0];
     let tx=dx*X+s*Math.abs(dy)*.38*Y,ty=Y+dy*.64*X;
     if(!ax&&dy<-.1){
       if(mode==='thrust'){
         const pull=smooth(f/2)*smooth((5-f)/2);
         swing[0]+=s*3*pull;
         tx+=s*.23*pull;
       }
       if(mode==='riposte'){
         const turn=smooth((f-26)/2)*smooth((34-f)/3);
         swing[4]=Math.max(swing[4],turn*1.8-.9);
       }
     }
     if(ax){
       tx=-dy*(.32+.23*Math.abs(Y));
       ty=Y+dy*.69*X;
       if(dy<0)ty-=.15*X*X;
     }
     const scale=length/Math.max(1,Math.hypot(tx,ty));
     swing[2]=tx*scale;
     swing[3]=ty*scale;
     for(let j=0;j<2;j++){
       const sh=shoulder(j),hand=shot[j],vx=hand[0]-sh[0],vy=hand[1]-sh[1];
       const k=Math.min(1,(j?7.5:8.7)/Math.max(.01,Math.hypot(vx,vy)));
       hand[0]=sh[0]+vx*k;hand[1]=sh[1]+vy*k;
     }
   }

   if(sideStrike&&weapon===2){
     // Hide part of the steel on the return across the viewing axis.
     const depthKeys={
       cut:[[0,1],[3,.44],[7,.72],[10,.45],[14,.43],[16,.78],[18,1],[26,1],[29,.83]],
       thrust:[[0,.83],[3,.66],[5,1],[11,.97],[15,.83]],
       riposte:[[0,.83],[3,.88],[7,.76],[9,.87],[11,1],[22,1],[29,.57],[34,.89],[39,1]],
       cleave:[[0,.62],[5,.47],[10,.82],[16,.95],[18,1],[41,1],[48,.56],[56,1]],
       rise:[[0,.96],[5,.63],[10,.47],[13,.62],[14,.87],[15,1],[18,.86],[22,.66],[28,.7],[38,1]],
       sweep:[[0,.7],[5,.78],[9,.54],[12,.64],[14,1],[24,.87],[32,.52],[36,.54],[40,.75],[43,1],[50,1],[55,.68],[63,.8],[72,1]]
     };
     const depth=step(depthKeys[mode],f)[1];
     shot[0][2]*=depth;shot[0][3]*=depth;
   }
   const start=entry?1:smooth(f/(mode==='cut'?3.5:Math.min(seq.entry,seq.contacts[0][0])));
   attackWeight=start*finish;
   pair=shot.map((row,i)=>turnWrist(rest[i],row,attackWeight,weapon===0&&!i&&(mode==='cut'&&f<6||mode==='riposte'&&f>28)));
 }
 if(previous&&carryMix<1){
   const k=smooth(carryMix);
   pair=pair.map((row,i)=>{
     const carried=turnWrist(previous[i],row,k,weapon===0&&!i&&mode==='cut');
     if(twinPose&&mode==='jab'){
       // A moving endpoint can cross the shortest-angle branch halfway
       // through the entry. Pick the rotation using the middle guard.
       const anchor=twinWrist(i,0,-9,i?111:-6);
       const mid=Math.atan2(anchor[3],anchor[2]),from=Math.atan2(previous[i][3],previous[i][2]),to=Math.atan2(row[3],row[2]);
       const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
       const arc=wrap(mid-from)+wrap(to-mid);
       const radius=mix(Math.hypot(previous[i][2],previous[i][3]),Math.hypot(row[2],row[3]),k)*(1-.17*Math.abs(arc)/Math.PI*Math.sin(k*Math.PI));
       carried[2]=radius*Math.cos(from+arc*k);carried[3]=radius*Math.sin(from+arc*k);
     }
     carried[1]-=1.45*Math.sin(k*Math.PI);
     return carried
   })
 }

 // The grip is solved after entry and wrist rotation. A linked stroke
 // inherits the previous grip, including the zero tick and hit freezes.
 let two=0;
 if(weapon===2){
   const held=entry?.two||0;
   if(attack){
     const [join,lock,release,free]=[[2,8,43,52],[0,5,30,41],[0,4,55,67]][move];
     two=Math.max(held,smooth((f-join)/(lock-join)))*smooth((free-f)/(free-release));
   }else if(previous&&carryMix<1)two=held*(1-smooth(carryMix));
 }
 const linked=two>0;
 // A curved edge has a direction independent of the screen bearing.
 // Roll it through a thin silhouette behind the shoulder, not on contact.
 let edgeRoll=s;
 if(weapon===2){
   const last=entry?.edgeRoll;
   if(attack){
     if(mode==='rise')edgeRoll=s*(1-2*smooth((f-2)/6)+2*smooth((f-31)/7));
     if(mode==='sweep')edgeRoll=s*(-1+2*smooth((f-30)/6));
   }
   if(last!=null&&previous&&carryMix<1){
     edgeRoll=mix(last,edgeRoll,smooth(carryMix))
   }
 }
 let direction,spacing;
 if(linked){
   const [main,other]=pair;
   const len=Math.hypot(main[2],main[3])||1;
   direction=[main[2]/len,main[3]/len];
   spacing=2.7+.68*smooth((len-4)/10);
   const [rx,ry]=direction;
   const wx=Math.round(main[0]),wy=Math.round(main[1]);
   const target=[wx-rx*spacing,wy-ry*spacing];
   const joining=two*(1-two)*4;
   other[0]=mix(other[0],target[0],two);
   other[1]=mix(other[1],target[1],two)+.82*joining;
   other[4]=mix(other[4],main[4],two);
   for(const row of pair){row[0]=Math.round(row[0]);row[1]=Math.round(row[1])}
 }

 let twinNear=-1;
 if(twinPose){
   const [R,L]=pair,ax=R[0]-L[0],ay=R[1]-L[1];
   // Offset the returning grip in screen space as the arms cross.
   // Do not exchange the parent bones, even for an end-on thrust.
   const dist=Math.hypot(ax,ay);
   if(dist<3.45){
     const space=(3.45-dist)*.5;
     const nx=dist<.01?0:ax/dist,ny=dist<.01?1:ay/dist;
     R[0]+=nx*space;L[0]-=nx*space;
     R[1]+=ny*space;L[1]-=ny*space;
   }
   // A hand crossing the tunic belongs above the body and below the fringe.
   const near=R[4]>L[4]?0:1;
   if(pair[near][4]>-.3)twinNear=near;
 }

 const change=clamp(exchange);
 let bend=0;
 if(change>0&&change<1){
   bend=Math.sin(change*Math.PI);
   pair=pair.map((r,i)=>[mix(r[0],i?2:-2,bend*.47),r[1]-3*bend,r[2]*(1-.63*bend),r[3]*(1-.46*bend)+2*bend,r[4]])
 }
 if(linked){
   const [main,rear]=pair;
   const [ex,ey]=direction,phi=Math.atan2(ey,ex)/D;
   const handle=main.slice(0,2),pommel=rear.slice(0,2);
   const behind=dy<-.25&&main[4]<0;
   const near=primaryZ>=0?0:1;
   const loading=attack&&mode==='cleave'&&f>=8&&f<29;
   // An overhead grip is visible over the side of the hair, but passes
   // behind the cheek during the fast crossing, unlike a chest-high guard.
   const beyondFace=hv===2?Math.abs(pommel[0]-neck[0])>=5:
      (pommel[0]-neck[0])*hs<=-2&&(handle[0]-neck[0])*hs<=-2;
   const lifted=loading&&beyondFace&&hv<=2;
   const turningCut=attack&&mode==='sweep'&&f>=37&&f<42&&hv===0&&
       (handle[0]-neck[0])*hs< -2;
   const drawDepth=behind?2.92:lifted||turningCut?10.65:9.56;
   const sides=primaryZ>=0?1:-1;
   const raise=smooth((neck[1]+2-main[1])/6)*two;
   for(const j of [1-near,near]){
     const h=j===0?1:-1,close=j===near;
     const wrist=j?pommel:handle,far=behind||(!close&&two>.6);
     let sh=shoulder(j);
     const toX=wrist[0]-sh[0],toY=wrist[1]-sh[1];
     const tense=two*clamp(1-6.9/Math.max(1,Math.hypot(toX,toY)),0,.5);
     sh[0]+=toX*tense;sh[1]+=toY*tense-raise*.94;
     // Bend both elbows below the grip. The near elbow opens out;
     // the other passes beneath the blade towards the centreline.
     const vx=wrist[0]-sh[0],vy=wrist[1]-sh[1];
     const l=Math.hypot(vx,vy),flex=clamp(Math.sqrt(Math.max(0,14.9-.25*l*l)),.28,2.72);
     const elbowX=primaryX*h*(close?1.12:.8)-primaryZ*(close?1:-.46)
       +primaryZ*raise*(close?1.4:.27);
     const elbowY=clamp((Math.abs(vx)+1)/5,.25,1)-.28*raise;
     // Remove the component along the forearm. A pole aimed directly
     // at the blade must not stretch one bone and collapse the other.
     const dot=(elbowX*vx+elbowY*vy)/Math.max(l*l,1);
     const px=elbowX-vx*dot,py=elbowY-vy*dot;
     const k=flex/Math.max(.78,Math.hypot(px,py));
     const joint=[(sh[0]+wrist[0])*.5+px*k,(sh[1]+wrist[1])*.5+py*k];
     if(lifted&&close&&hv<2){
       const back=Math.min(joint[0]*hs,neck[0]*hs-2.2);
       joint[0]=hs*back;
       joint[1]=Math.min(wrist[1]+3.5,Math.max(joint[1],neck[1]-.6));
       const distance=Math.hypot(joint[0]-wrist[0],joint[1]-wrist[1]);
       if(distance>4){
         joint[0]=mix(wrist[0],joint[0],4/distance);
         joint[1]=mix(wrist[1],joint[1],4/distance)
       }
     }
     const n=j+1;
     bone(chest,sh,'shoulder'+n);bone(sh,joint,'upperArm'+n);bone(joint,wrist,'forearm'+n);
     const zUp=far?3.46:lifted&&hv<2?10.05:6.15;
     const zLow=behind?3.58:lifted&&close&&hv<2?10.18:close?8.45:6.56;
     const sleeve=lifted&&close?'raisedSleeve':'cuff';
     for(let [base,end,id,z] of [[sh,joint,'sleeveEnd',zUp],[joint,wrist,sleeve,zLow]]){
       const ux=end[0]-base[0],uy=end[1]-base[1],theta=Math.atan2(-ux,uy)/D;
       put(z,id,base,h,theta,1,Math.max(.54,Math.hypot(ux,uy)/3.96));
     }
   }
   // The wrapped handle, leading grip, and edge all share the same
   // unrounded axis. Only their final sprite coordinates are quantised.
   const face=edgeRoll<0?-1:1,bladeAngle=phi-(face<0?180:0),bladeLen=Math.hypot(main[2],main[3]);
   const crossing=attack&&mode==='sweep'&&f>=39&&f<42&&hv===0;
   const steel=behind?2.80:lifted||turningCut||crossing?10.33:9.28;
   const flat=Math.abs(edgeRoll)<.29,bladeWidth=(bladeLen<7?.77:1)*(.42+.58*Math.abs(edgeRoll));
   put(steel,flat?'edgeOn':'sabre',handle,face,bladeAngle,clamp(bladeLen/18,.15,1.16),flat?1:bladeWidth);
   put(drawDepth-.2,'longHaft',handle,1,phi,.62+.38*two);
   put(drawDepth+.07,'rearGrip',pommel,-sides);
   put(drawDepth+.13,'frontGrip',handle,sides);
   bone(handle,pommel,'haft');
   bone(handle,[main[0]+main[2],main[1]+main[3]],'edge')
 }

 for(let j=0;j<2&&!linked;j++){
   let [hx,hy,bx,by,zdir]=pair[j],h=j===0?1:-1;
   const armed=j===0||weapon===1,sh=shoulder(j);
   const isFar=zdir<-.08,front=zdir>.18;
   let depth=isFar?1.18:front?6.45:3.35;
   if(zdir<-.08&&dy<-.1&&!attack&&v===4)depth=3;
   let special=j===0&&!previous&&!bend?bladePose:'';
   if(attackWeight<.015&&!rearTurn&&stride<.12&&!previous&&!bend&&Math.abs(bearing-Math.round(bearing))<.13){
     if(j===0&&weapon!==1&&d===1)special=weapon===2?'sabreEnd':'swordEnd';
     if(j===0&&weapon===2)special=({0:'sabreE',2:'sabreFront',3:'sabreSide'})[d]||special;
     if(weapon===1){
       special=[
         ['dirkDown','dirkOut'],['dirkLow','dirkFar'],['dirkLow','dirkLow'],
         ['dirkFar','dirkLow'],['dirkOut','dirkDown'],['dirkRear','dirkLow'],
         ['dirkUp','dirkUp'],['knife','knife2']
       ][d][j]
     }
   }
   if(twinPose){
     const sh2=twinShoulder(j);
     sh[0]=mix(sh[0],sh2[0],attackWeight);
     sh[1]=mix(sh[1],sh2[1],attackWeight);
     const ax=hx-sh[0],ay=hy-sh[1],span=Math.hypot(ax,ay);
     const length=Math.min(1,7.76/Math.max(.01,span));
     hx=sh[0]+ax*length;hy=sh[1]+ay*length;
     if(front)depth=8.72+(zdir>1?.25:0);
     if(j===twinNear)depth=9.21;
   }
   const grip=[Math.round(hx),Math.round(hy)],elbowBend=primaryZ*h>.1?1:-1;
   const turnFrame=rearTurn&&settle<5;
   const seHold=attackWeight<.02&&!rearTurn&&d===1&&!j&&stride<.12&&!bend&&(special==='sabreEnd'||special==='swordEnd');
   // Project the far shoulder inside the collar at rest. The hand and
   // weapon still use their original anchors during the blend into motion.
   if(torso===1&&j===1){
     sh[0]-=1.28*(1-smooth(stride))*(1-attackWeight);
   }
   const nearSide=v===0&&primaryZ*h>.5;
   // The F1074 arm includes the pommel and curled fingers. It is
   // exclusively the sword hand, never the bare hand or a dagger grip.
   const relaxed=nearSide&&armed&&weapon!==1&&bodySign===1&&
       !turnFrame&&attackWeight<.18&&stride<.3&&grip[0]===-4&&grip[1]===-4;
   if(nearSide){
      const w=(1-smooth(stride)*smooth((forward+.2)/1.2))*(1-attackWeight);
      const anchor=weapon===1?-1.4*bodySign:armed?-2.65:.77;
      sh[0]=mix(sh[0],anchor,w);
      sh[1]=mix(sh[1],chest[1],w)
   }
   if(dirkRun){
     sh[0]=mix(sh[0],chest[0]-h*(3.65*drY+.9*drX),drReach);
     sh[1]=mix(sh[1],chest[1]-.9+h*drX*.76,drReach)
   }
   if(dirkRun&&drReach>.35&&front)depth=9.17;
   const handCover=turnFrame||seHold||relaxed;
   const crossFace=weapon===0&&j===0&&attack&&!isFar&&attackWeight>.4&&
      (mode==='cut'&&f>=3&&f<=16||mode==='riposte'&&(f>=1&&f<10||f>=28&&f<34));
   const lay=crossFace?10.1:seHold?6:depth;
   arm(j+1,sh,grip,lay,elbowBend,!handCover);
   if(relaxed)put(7.6,'armE',[grip[0]+bodySign*2,grip[1]-5],bodySign);
   if(seHold)put(6,'turnHand',[grip[0],grip[1]-4]);
   if(turnFrame&&j===1)put(6,'turnElbow',[4,-11]);
   if(!armed)continue;
   const steelZ=lay+.23;
   if(attack&&attackWeight>.12&&by>0&&weapon!==1){
     let k=clamp(((dy>.5?9:dy<-.5?2:4)-grip[1])/by,.32,1);
     bx*=k;by*=k
   }
   let len=Math.hypot(bx,by),tip=[grip[0]+bx,grip[1]+by];
   if(special==='high')put(steelZ,'high',grip,-s,u<.43?10*s:0);
   else if(special){
     const factor=special==='swordArc'?.85:1;
     put(steelZ,special,grip,special.startsWith("dirk")?Math.sign(bx):1,0,factor,1)
   }else{
     const piece=weapon===1?'steelTwin':weapon===0?'blade':'sabre';
     const frontSide=twinPose?(Math.abs(dx)>.1?Math.sign(dx):j?1:-1):attack&&sideStrike&&attackWeight>.25?s:(bx<0?-1:1);
     const target=weapon===1?10:weapon===0?16:18;
     const r=Math.atan2(by,bx*frontSide)/D*frontSide;
     const scalar=clamp(len/target,.15,1.16);
     put(steelZ,piece,grip,frontSide,r,scalar,weapon===1?.86:len<6?.62:1)
   }
   if(!relaxed&&(!turnFrame||settle<3))put(lay+.43,isFar?'knuckleFar':'knuckle',grip,primaryZ*h<0?-1:1);
   pair[j]=[grip[0],grip[1],bx,by,zdir];
   bone(grip,tip,'edge')
 }
 return {layers:layers.sort((a,b)=>a.z-b.z),bones,hip,neck,pair,two,edgeRoll,head:hdir,bearing:torso,tail};
};

const aboveGrass=new Set(['openHand','easyFore','dirkOut','dirkDown','dirkLow','dirkFar','dirkUp','dirkRear','edgeOn','longHaft','frontGrip','rearGrip','armE','knuckle','knuckleFar','turnHand','lowHand','cuff','lowerSide','sabreE','sabre','blade','swordEnd','swordArc','swordSet','swordBack','swordCross','sabreEnd','sabreSide','sabreFront','steelTwin','knife','knife2','high']);
function raster(opts){
 const raised=opts.grassMask?new Uint8Array(W*H):null;
 let result=pose(opts),pix=new Uint32Array(W*H),sun=opts.sun||0;
 for(let {at,id,r,sx,sy,flip} of result.layers){
  const isHigh=raised&&aboveGrass.has(id);
  let {w,h,v,p:[cx,cy]}=Parts[id],x=O+Math.round(at[0]),y=B+Math.round(at[1]);
  let c=Math.cos(r*D),s=Math.sin(r*D);
  let radius=Math.ceil(Math.hypot(Math.max(w-cx,cx)*sx,Math.max(h-cy,cy)*sy));
  for(let j=Math.max(0,y-radius);j<Math.min(H,y+radius);j++){
   let vy=j+.5-y;
   for(let i=Math.max(0,x-radius);i<Math.min(W,x+radius);i++){
    let vx=i+.5-x,xx=Math.floor((c*vx+s*vy)*flip/sx+cx),yy=Math.floor((c*vy-s*vx)/sy+cy);
    if(xx<0||xx>=w||yy<0||yy>=h)continue;
    let col=v[yy*w+xx];if(col){pix[j*W+i]=col;if(raised)raised[j*W+i]=isHigh?1:0}
   }
  }
 }
 let rgba=new Uint8ClampedArray(W*H*4);
 const pigment=opts.arena&&Pigment.brush(pix,W,O,B,opts.sun,false,opts.illumination);
 for(let i=0;i<pix.length;i++){
  let v=pix[i];if(!v)continue;
  if(pigment)v=pigment(i,v);
  let r=v>>16,g=v>>8&255,b=v&255;
  let l=sun*(.74+.32*clamp((O+6-i%W)/12));
  if(!pigment&&l>0){
    let gain=l*clamp((g-27)*.02,.18,1);if(r>166&&r-g>17&&g-b>12)gain*=.45;
    r=r+gain*(r*.76+14);g=g+gain*(g*.78+11);b=b+gain*(b*.73+9);
  }
  rgba[i*4]=r;rgba[i*4+1]=g;rgba[i*4+2]=b;rgba[i*4+3]=255;
 }
 return {...result,rgba,raised}
}
let tile;
function draw(g,x,y,opts={},unit=3.4,hint=false){
 if(!tile){tile=document.createElement('canvas');tile.width=W;tile.height=H}
 let a=raster(opts);tile.getContext('2d').putImageData(new ImageData(a.rgba,W,H),0,0);
 if(opts.arena&&Rooftop.enabled)Rooftop.castActor(g,x,y,a.rgba,W,O,B);
 if(opts.arena&&Stream.enabled)Stream.reflect(g,x,y,opts.t,tile,O,B,unit);
 g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(x),Math.round(y));g.drawImage(tile,-O*unit,-B*unit,W*unit,H*unit);
 if(hint){
   g.lineWidth=.55;g.strokeStyle='#142120';g.fillStyle='#ffec97';
   let bladeIndex=0;
   for(let [p,q,label] of a.bones){g.beginPath();g.moveTo(p[0]*unit,p[1]*unit);g.lineTo(q[0]*unit,q[1]*unit);g.strokeStyle='#182624';g.lineWidth=1.25;g.stroke();const hand=opts.weapon===1?(label==='edge'?++bladeIndex:/^(shoulder|upperArm|forearm)/.test(label)?+label.slice(-1):0):0;
    g.strokeStyle=hand?(hand===1?'#ffbf57':'#4eeeff'):opts.weapon===1?'#97b4a5':label==='edge'?'#ffc966':'#8ef9eb';
    g.lineWidth=hand?(label==='edge'?1.38:1.05):.62;g.stroke();
    g.fillStyle='#203734';g.fillRect(q[0]*unit-1.25,q[1]*unit-1.25,2.5,2.5);g.fillStyle='#fffac2';g.fillRect(q[0]*unit-.75,q[1]*unit-.75,1.5,1.5)}
 }
 g.restore();return a
}
return {stages,clips,snap,sampleStroke,series,seriesFrames,driveAt,driveSeries,braced,pose,raster,draw,W,H,O,B,guards,leftGuard,freeGuard,carry,settleKeys}
})();
