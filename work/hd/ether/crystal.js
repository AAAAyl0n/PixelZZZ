const Rival=(()=>{
'use strict';
// All parts share the 3.4 world unit texel of the playable sprites.
// The pivot is the centre of the hind foot line, not the centre of the art.
const W=96,H=104,O=48,B=76,S=3.4;
let form='normal';
function setForm(name){form=name==='heavy'?'heavy':'normal';return form}
const C={
 '#':0x13141b,'0':0x1e1e27,'1':0x2b2b34,'2':0x3c3c46,'3':0x52525c,
 '4':0x70727a,'5':0x979aa1,'6':0xcccfd2,'7':0xf5f4eb,
 k:0x383c27,b:0x5b681c,g:0x899f14,o:0xb7cc13,l:0xddee19,y:0xf8fa36,h:0xffff92,
 a:0x0c0b12,v:0x1b1e0c,u:0x56620f,j:0xa8b42a,i:0x88e4fc,m:0xff77d1,p:0xd3bdfa,w:0xf8ffff,
 z:0xff9f22,r:0xff6543
};
const cap=x=>Math.min(1,Math.max(0,x)),ease=x=>cap(x)**2*(3-2*cap(x)),mix=(a,b,k)=>a+(b-a)*k;
const R=Math.round,pi=Math.PI;
// One light ramp for the forearm crystals and the shards they release.
// Keep the shell charcoal. Let reflected light catch only its raised edges.
const charge=Object.freeze({
 k:0x5f6828,b:0x93ac26,g:0xb5d82f,o:0xcff74a,l:0xe3ff78,y:0xf3ffb6,h:0xfffff1
});
const hot={...charge,'#':0x191b1e,'0':0x2b2f29,'1':0x353733,
 '2':0x505343,'3':0x929662,'4':0xe1ed9a};
// Keep the yellow core. The turquoise gauntlets distinguish a discharged
// pulse fighter even when the mask is turned away or hidden by a guard.
const fissure={f:0x07636a,t:0x00dccb,n:0x8bfff2};
const jadeInk={...C,...fissure};
const jadeArms={...jadeInk,k:0x153f47,b:0x0a716d,g:0x0aafa5,o:0x27d8bb,l:0x67f4ce,y:0xa6ffe3,h:0xe8fff6};
const amber={...C,A:0x733526,B:0xbe5624,D:0xf58b20,E:0xffc339,F:0xfff098};
const amethyst={...C,A:0x4c3176,B:0x7746c8,D:0xb676ff,E:0xe6bcff,F:0xfff6ff};
const violetEye={...amethyst,i:0x9762ff,w:0xf1c5ff,m:0x9f55ee,p:0xe197ff,
 v:0x33204d,u:0xad60fd,j:0xfff4ff};
// One fork above the socket in each view, one on the moving arm plane.
const maskCracks=[
 [[4,3],[5,4],[4,5],[4,6],[3,5],[5,5]],
 [[6,3],[6,4],[5,5],[5,6],[4,5],[6,5]],
 [[7,4],[7,5],[6,6],[5,7],[5,6],[6,5]]
];
const armCrack=[[1,3],[0,4],[1,5],[0,6],[-1,4],[1,4]];
function chargeLevel(t){
 const rise=ease(t/.125),release=1-ease((t-hammer.contact(true))/.058);
 const highlight=.84+.16*ease((t-.10)/.235)*(.5+.5*Math.cos((t-.462)*32));
 return rise*highlight*release
}
function litInk(level,base,target){
 if(!level)return base;
 const palette={...base};
 for(const key in target){
   const channel=n=>R(mix(base[key]>>n&255,target[key]>>n&255,level));
   // Flag only the visible crystal faces. Occluded pixels disappear as
   // later body layers are painted, before any light is scattered.
   const flag=key in charge?0x1000000:0;
   palette[key]=flag|channel(16)<<16|channel(8)<<8|channel(0)
 }
 return palette
}
// Native-resolution light spill. The crystal surface and pixel silhouette
// stay sharp; diffuse illumination falls across nearby armour and grass.
const fringe=[];
for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){
 const r=Math.hypot(x,y);
 if(r>0&&r<5.4)fringe.push([x,y,(1-r/5.4)**1.7])
}
function glow(rgba,w,h,level,mask){
 if(level<=0)return;
 const tint=charge.l;
 const halo=new Float32Array(w*h);
 for(let i=0;i<mask.length;i++){
   if(!(mask[i]&0x1000000))continue;
   const x=i%w,y=i/w|0;
   for(const [dx,dy,p] of fringe){
     const u=x+dx,v=y+dy;
     if(u<1||v<1||u>=w-1||v>=h-1)continue;
     const j=v*w+u;
     if(p>halo[j])halo[j]=p
   }
 }
 for(let i=0;i<halo.length;i++){
   if(!halo[i]||(mask[i]&0x1000000))continue;
   const j=i*4,a=halo[i]*level;
   if(!rgba[j+3]){
     rgba[j]=tint>>16;rgba[j+1]=tint>>8&255;rgba[j+2]=tint&255;
     rgba[j+3]=R(171*a)
   }else{
     rgba[j]+=R((255-rgba[j])*.27*a);
     rgba[j+1]+=R((255-rgba[j+1])*.32*a);
     rgba[j+2]+=R((255-rgba[j+2])*.10*a)
   }
 }
}
// Front, turned and profile are painted separately. The void and rim are
// indexed independently of the shell so its energy line can blink in place.
const masks=[
 [
 '......##..#.....',
 '...##.2#.#4#....',
 '..#hy#ll#23#.#..',
 '.#ylllyylllg#g#.',
 '..#lolhhyloog#..',
 '.#yyhhhhylolgg#.',
 '#hyyylllllylyg#.',
 '.#yllloolyyhg#..',
 '..#ylloglllylo#.',
 '.#yyllogoylllg#.',
 '#hyllloolylgo#..',
 '.#olgolylolgb#..',
 '..##.glylog#o#..',
 '....#yllbg#.#...',
 '....#yo#.#......',
 '.....##.........'
 ],[
 '...#...##.......',
 '..#2#.#3#..#....',
 '..#32#0#..#5#...',
 '.#g#3#ll##34#...',
 '#4#gllyylll#hh#.',
 '.#2olhyhhyyll#..',
 '..#glllylllylyh#',
 '.#0ollylloyylll#',
 '..#ollyllolgo##.',
 '..#gyyllyyylyh#.',
 '.#kgyylllllylo#.',
 '.#golyolllylg#..',
 '.#olg#lyllg##...',
 '.#og#.glylg#....',
 '..#...#ylo#.....',
 '.......##.......'
 ],[
 '..#...#.......',
 '.#3#.#4#......',
 '.#32#23#.##...',
 '..#210#g#4##..',
 '.#0#oglhylgol#.',
 '.#2#glyyhyl#...',
 '.#1#olyylllyyh#',
 '..#oglyllllloh#',
 '..#golyllllg##.',
 '.#2#olylylllyh#',
 '.#0#glyhlylllg#',
 '.#kgoylyyyylg#.',
 '..#goloyyyll#..',
 '..#gl#lol#lo#..',
 '..#b#.#lyo##...',
 '...#..#og#.....',
 '......##.......'
 ]
];
const eyes=[
 ['..iiww..','.iwvvwi.','iwvaavwi','wvaaaavw','muujuuup','mpvaavwi','.mpvvww.','..ppww..'],
 ['..iiww..','.iwvvwi.','iwvaavwi','wvaaaavw','muujuuup','mpvaavwi','.mpvvww.','..ppww..'],
 ['..iiw.','.iwvwi','iwaavw','wvaavw','mujuup','mpvavw','.mpvwi','..ppw.']
];
const capRaised=[
 '...##..',
 '.#432#.',
 '#33221#',
 '#22211#',
 '#11110#',
 '.#100#.',
 '..###..'
];
const capRaisedHeavy=[
 '...####...',
 '.##4332##.',
 '.#4332221#',
 '#33222221#',
 '#32222111#',
 '#22111110#',
 '.#111100#.',
 '..#0010#..',
 '...####...'
];
const capSmall=[
 '...###...',
 '.#4322#..',
 '#332221#.',
 '#2222111#',
 '#1211110#',
 '.#11000#.',
 '..#####..'
];
const capLarge=[
 '....#####....',
 '..##54332##..',
 '.#433322222#.',
 '.#332222221#.',
 '#33222222211#',
 '#22222111111#',
 '#22221111110#',
 '.#111111100#.',
 '.#011110000#.',
 '..#0000010#..',
 '...#######...'
];
// A thin bevel along the existing joint in capLarge. It is painted
// before the head and forearm so only uncovered armour can light up.
const capSeam=[
 '.............',
 '.............',
 '.............',
 '.........tt..',
 '.....tttqs...',
 '..ttqssq.....',
 '..sq.........'
];
// Fade back into the actual shaded plate, even when it has started
// changing colour underneath a counter warning.
const seamHot={t:0xad4f24,s:0xff9f31,q:0xffed94};
const seamDots=capSeam.flatMap((row,y)=>[...row].flatMap((key,x)=>
 key==='.'?[]:[{x,y,tone:capLarge[y][x],hot:seamHot[key]}]));
const largeEyes=[
 ['....iiww....','..iiwwwwwi..','.iwvvaavvwi.','.ivaaaaaavw.','iwaaaaaaaavw','wvaaaaaaaavw','mujuuuuuuujp','mpvaaaaaaavw','.mpaaaaaavw.','.mpvvaavvwi.','..mmppwwwi..','....ppww....'],
 ['...iiww....','..iwwwwwi..','.iwvvaavwi.','iwvaaaaavwi','ivaaaaaaavw','wvaaaaaaavw','mujuuuuuujp','mpvaaaaaavw','.mpaaaaavw.','.mpvvaavwi.','..mmppwwi..','....ppw....'],
 ['...iiw..','..iwwwi.','.iwvavwi','.ivaaavw','iwaaaavw','wvaaaavw','mujuuujp','mpvaaavw','.mpaaavw','.mpvavwi','..mppwi.','...ppw..']
];
const backLarge=[
 '...#...#.....#....#.',
 '..#4#.#42#..#3#..#3#',
 '..#32#3222##222##32#',
 '.#32##21101111#121#.',
 '#3#olgo##0000#glg#2#',
 '#1#oyylog###golyo#1#',
 '.#21#hyyllolyyy#10#.',
 '.#321#ylllolyh#123#.',
 '..#2210#lyyl#1022#..',
 '...#221#oyyo#122#...',
 '....#21#oly#112#....',
 '....#110#lo#011#....',
 '.....#210#o#11#.....',
 '......#011#00#......',
 '.......######.......'
];
const collar=[
 '......#55#...',
 '...#676657#..',
 '..#776765455#',
 '.#6767766654#',
 '#67556665553#',
 '#6654554443#.',
 '.#554433332#.',
 '..#4433322#..',
 '...#32221#...',
 '....#####....'
];
const rear=[
 '...#..#....#..',
 '..#3##4#..#3#.',
 '..#2122###21#.',
 '.#2og#011#g0#.',
 '#3#llgo#gol#3#',
 '#20#yyylly#21#',
 '.#210#hyl#11#.',
 '..#32#lyo#2#..',
 '...#21#og#1#..',
 '....#10#o##...',
 '.....#####....'
];
// Upper arm flexion starts at the side, increases towards the face, then
// reverses along the same path. The elbow is a hinge in a plane carried
// by the upper arm. No independent hand rotation or per-frame arm length.
const hammerKeys=[
 // time    lift   bend  flare  plane    guard lift/bend/flare/plane
 [0,        -22,   38,    16,    20,       26,  7, 16,  4],
 [.075,     -21,   55,    21,    24,       20, 22, 18, 14],
 [.157,       4,   78,    29,    29,        5, 38, 23, 23],
 [.237,      56,   80,    32,    31,       -4, 49, 25, 27],
 [.312,     107,   62,    25,    24,       -5, 49, 26, 24],
 [.392,     117,   64,    18,    16,        1, 44, 24, 26],
 [.471,     122,   67,    16,    16,        2, 42, 24, 25],
 [.501,     123,   71,    15,    18,       -2, 39, 22, 23],
 [.537,     106,   74,    16,    21,      -11, 34, 20, 21],
 [.566,      80,   68,    12,    24,      -29, 30, 19, 18],
 [.590,      53,   56,     7,    29,      -39, 24, 20, 15],
 [.608,      32,   42,     2,    33,      -46, 21, 21, 15],
 [.620,      19,   33,    -1,    34,      -48, 20, 21, 15],
 [.692,      19,   33,    -1,    34,      -49, 21, 21, 15],
 [.742,      19,   33,    -1,    34,      -40, 22, 21, 15],
 [.780,      13,   50,     4,    36,      -32, 24, 22, 17],
 [.841,       0,   68,    15,    36,      -13, 29, 21, 18],
 [.900,     -13,   61,    19,    31,        9, 24, 19, 15],
 [.957,     -22,   45,    17,    25,       21, 12, 17, 10],
 [1,        -22,   38,    16,    20,       26,  7, 16,  4]
];
// Separate heavy strike. The elbows open OUT as the fists approach
// each other. Both shoulders pitch forward on the same beat. The arms
// stay braced through the first part of recovery while the hips settle.
const doubleHammerKeys=[
 // time   near lift/bend/flare/plane   far lift/bend/flare/plane
 [0,       -22,38,16,20,       26, 7,16, 4],
 [.058,    -26,59,24,27,       12,35,24,17],
 [.116,    -15,80,34,39,        1,68,35,37],
 [.180,     20,88,37,43,       28,81,36,43],
 [.245,     69,81,33,42,       70,80,33,42],
 [.310,    111,67,23,37,      111,67,23,37],
 [.383,    132,56,16,38,      132,56,16,38],
 [.462,    140,52,14,39,      140,52,14,39],
 [.504,    143,55,14,39,      143,55,14,39],
 // Turn the shoulder first and keep the forearm folded until the last
 // part of the fall. Both elbows open into the original ground pins.
 [.526,    132,64,16,40,      132,64,16,40],
 [.547,    108,72,17,40,      108,72,17,40],
 [.564,     82,69,14,37,       82,69,14,37],
 [.579,     57,59,10,35,       57,59,10,35],
 [.592,     33,49, 6,33,       33,49, 6,33],
 [.600,     18,42, 3,33,       18,42, 3,33],
 [.746,     18,42, 3,33,       18,42, 3,33],
 [.785,     14,54, 8,36,       14,54, 8,36],
 [.840,      2,71,16,38,        4,70,17,37],
 [.902,    -17,63,23,35,        0,53,22,33],
 [.962,    -23,44,18,22,       19,19,17,10],
 [1,       -22,38,16,20,       26, 7,16, 4]
];
// The jumper sweeps both elbows behind its hips, then throws them up
// with the takeoff. The same raised fists and impact bones as the hammer
// take over at the apex, including their eight-way contact projection.
const leapArmKeys=[
 doubleHammerKeys[0],
 [.055,    -40,72,28,24,        4,54,28,20],
 [.109,    -60,90,36,30,      -32,86,37,28],
 [.160,      2,96,37,38,        9,92,36,37],
 [.224,     51,85,33,43,       55,81,32,42],
 [.301,    107,68,23,39,      108,67,23,39],
 ...doubleHammerKeys.filter(a=>a[0]>=.383)
];
// Local texel offsets. Keep both soles fixed until liftoff and after
// touchdown. Each foot follows its own arc as the lead knee comes up.
// beat    pelvis chest lean  knee  near f/lift  far f/lift  width
const leapKeys=[
 [0,       0,    0,    0,    0,      0,0,          0,0,       0],
 [.48,     2,    1,    1,    1,      0,0,          0,0,       0],
 [.74,     4,    2,    3,    3,      0,0,          0,0,       0],
 [1,      -2,   -3,    4,   -1,      0,0,          0,0,       0],
 [1.10,   -2,   -3,    3,    0,      1,2,         -1,0,       0],
 [1.38,    0,    0,    0,    2,      3,8,         -2,4,      -2],
 [1.56,    2,    2,   -1,    3,      3,9,         -2,6,      -2],
 [1.79,    0,    1,    1,    2,      2,5,         -2,5,      -1],
 [1.95,   -1,    0,    1,    0,      0,1,         -1,2,       0],
 [2,       0,    0,    0,    0,      0,0,          0,0,       0],
 [2.08,    2,    0,    0,    2,      0,0,          0,0,       0],
 [2.30,    0,    0,    0,    0,      0,0,          0,0,       0]
];
function leapPose({t,launch,start,total}){
 const p=t<launch?t/launch:t<start?1+(t-launch)/(start-launch):2+(t-start)/(total-start);
 const [hip,chest,lean,knee,front,up,back,trail,width]=sampleKeys(p,leapKeys);
 return {hip,chest,lean,knee,front,up,back,trail,width}
}
// A two-step approach under the raised fists. Transfer support halfway
// through the drive. Compensate the grounded sole for real root travel
// so a blocked step shortens the stride without carrying the other foot.
function stridePose({t,launch,start,total,drive,travel}){
 const u=(t-launch)/(start-launch),v=(t-start)/(total-start);
 const a=ease((u+.11)/.61),b=ease((u-.50)/.50);
 const catchUp=ease((v-.27)/.25),reset=ease((v-.58)/.26);
 const advance=travel/S,plant=Math.min(advance,drive*.5/S)+7;
 const trail=4*Math.sin(pi*a**1.24)+1.9*Math.sin(pi*catchUp);
 const up=4.6*Math.sin(pi*b**.82)+2*Math.sin(pi*reset);
 const lift=trail+up,settle=Math.sin(pi*cap((u-.28)/.44))**2;
 return {hip:1.3*settle-.27*lift,chest:1.9*settle-.44*lift,
   lean:.56*trail-.17*up,knee:.21*lift,
   front:(2.5+advance)*b-advance-2.5*reset,up,
   back:(plant*a-advance)*(1-catchUp),trail,
   width:1.8*(b-reset),farWidth:1.4*(a-catchUp)}
}
// Put the leading foot down with the fists. The trailing foot stays on
// its original patch of ground through impact, then takes a shorter step.
// Travel may be cut short by a collision. Do not move the planted sole
// by the intended distance when the root actually advanced less.
function hammerPose(m,u,big){
 const contact=hammer.contact(big),advance=(m?.travel||0)/S;
 // Static previews can still supply phase alone.
 const stride=m?(m.t-m.launch)/(m.start-m.launch):1+(u-contact)/(big?.114:.18);
 const recover=(u-contact)/(1-contact);
 const lift=ease((stride+.18)/1.18),reset=ease((recover-.56)/.30);
 const follow=ease((recover-.055)/.285),stance=lift-reset;
 const up=(big?3.65:3.1)*Math.sin(pi*lift)+2*Math.sin(pi*reset);
 const trail=2.25*Math.sin(pi*follow);
 const brake=Math.sin(pi*cap((recover+.06)/.30))**2;
 return {hip:.82*brake-.21*up,chest:-.31*up,lean:-.19*up+.16*trail,
   front:(big?2.5:1.7)*stance-advance*(1-lift),up,back:-advance*(1-follow),trail,
   width:(big?1.85:1.1)*stance,farWidth:0,knee:.8*brake}
}
const hammer={
 contact:big=>big?.60:.62,seconds:big=>big?2.30:1.28,reach:big=>big?79:62,
 // Half the distance between the two knuckles in the ground plane.
 spacing:5.25,
 knuckles(dx,dy){return [-dy*this.spacing-(Math.abs(dy)<.01?2.65:0),.78*dx*this.spacing]}
};
// A monotone cubic does not overshoot a flexion limit or bounce through
// either of the two holds, even at the 60 Hz samples near the strike.
function sampleKeys(t,p,offset=0,count=p[0].length-1){
 let k=0;while(k+2<p.length&&t>p[k+1][0])k++;
 const a=p[k],b=p[k+1],dur=b[0]-a[0],u=cap((t-a[0])/dur);
 const slope=(i,j)=>{
   if(!i||i===p.length-1)return 0;
   const before=(p[i][j]-p[i-1][j])/(p[i][0]-p[i-1][0]);
   const after=(p[i+1][j]-p[i][j])/(p[i+1][0]-p[i][0]);
   return before*after>0?2*before*after/(before+after):0
 };
 const channel=j=>mix(a[j],b[j],ease(u))+dur*u*(1-u)*((1-u)*slope(k,j)-u*slope(k+1,j));
 return Array.from({length:count},(_,j)=>channel(j+offset+1))
}
const armLengths=[[9.2,12.6],[11.7,16.5]];
function limb(t,big,lead=true,jump=false){
 const angles=sampleKeys(t,jump?leapArmKeys:big?doubleHammerKeys:hammerKeys,lead?0:4,4);
 return armVectors(...angles.map(a=>a*pi/180),big)
}
function armVectors(a,b,s,r,big){
 const sin=Math.sin,cos=Math.cos;
 const axis=[sin(a)*cos(s),sin(s),cos(a)*cos(s)];
 // The perpendicular basis transports the elbow's bending direction as
 // the shoulder lifts. Only positive flexion rotates the distal segment.
 const pole=[cos(a)*cos(r)+sin(a)*sin(s)*sin(r),-cos(s)*sin(r),
             -sin(a)*cos(r)+cos(a)*sin(s)*sin(r)];
 const [arm,wrist]=armLengths[+big];
 const upper=axis.map(q=>q*arm);
 const lower=axis.map((q,i)=>(q*cos(b)+pole[i]*sin(b))*wrist);
 return {upper,lower,bend:b}
}
const planted=[limb(hammer.contact(false),false),limb(hammer.contact(true),true)].map(({upper,lower})=>upper.map((n,i)=>n+lower[i]));
// Pose time is split at contact and release. The same keys follow changes
// to the move clock, including the separate launch in a running punch.
//   beat   torso forward/side/dip  yaw  shoulder drop  fist f/o/z  guard flexion
const readyArm=[0, 0,0,0, 0,0, 1,9,20, 26,7];
const restArm=[3,...readyArm.slice(1)];
const strikeKeys={
 // Sit onto the rear leg; the hips leave the coil well before the
 // elbow. The free arm draws backwards as the loaded shoulder crosses.
 jab:[readyArm,
   [.27,  -.8,  .4,1.4, -16, 1.0,  2,10,15.5,  5,31],
   [.52, -2.2, 1.2,3.4, -36, 1.9,  0,11,10.1, -2,48],
   [.66, -2.4, 1.4,3.9, -43, 2.1, -2,10, 8.2, -4,60],
   [.78,  -.7,  .8,3.3, -28, 1.7,  0, 9, 7.7,-12,69],
   [.90,  1.8, -.5,2.1,   6, 1.2,  6, 5, 6.3,-28,68],
   [1,    2.9,-1.7,1.3,  25,  .5, 15, 1, 4.6,-41,57],
   [1.56, 3.6,-2.6,1.5,  37, -.5, 20, 1, 2.6,-54,47],
   [2,    3.2,-2.3,2.1,  34, -.2, 20, 1, 3.2,-47,51],
   [2.18, 2.1, -.7,2.8,  16,  .7, 11, 5, 5.6,-22,62],
   [2.39, -.3,  .3,2.0, -10, 1.2,  6, 9, 8.5,  7,58],
   [2.67,-.95, .25,1.0, -13,  .8,  4,10,14.2, 20,43],
   restArm],
 chase:[readyArm,
   [.32, -.7,.6,2.5, -23,1, -2,10,13, 18,45],
   [.58,-2.1,1.2,5,  -42,2, -4,11, 8, 26,54],
   [.70, -.7,1,4.6,  -44,2, -4,11, 7, 21,55],
   [.85, 3.7,.4,.6,  -23,1,  3, 9, 6, -9,39],
   [1,   5.1,-.6,-.4, 12,0, 14, 4, 4,-44,26],
   [1.5, 5.4,-1, 1,   33,0, 23, 1, 3,-54,18],
   [2,   5.6,-1,3.6,  41,1, 23, 1, 4,-50,20],
   [2.15,5.8,-.8,4.5, 36,2, 19, 2, 8,-32,26],
   [2.55, 2,0, 2,   -6,1,  6, 7,14,  5,33],
   restArm],
 sweep:[readyArm,
   [.32,-1,1,2, -17,0, -1,14,15,  5,49],
   [.67,-2,2.6,3, -49,-1,-12,20, 6,  8,62],
   [.82,-1.8,2.5,2.6,-48,-.7,-11,21,4,5,61],
   [1,  -.2,1.9,1.6,-26,0,4,22, 4, -5,52],
   [1.47,3,.2,.7, 34,0,22, 0, 3,-37,36],
   [2,   3,-3,2.4, 96,1,5,-21,6,-53,27],
   [2.14,2,-3,3.2,103,1,-1,-18,9,-42,19],
   [2.45,2,-1,2.4,61,1,10,-10,12,-16,22],
   [2.72,.6,0,1,14,0,9,4,15,6,25],
   restArm],
 cleave:[readyArm,
   [.22,-1,0,4, -11,2,  0,11,17,  8,35],
   [.53,-2,2,4, -40,2, -7,17,13, 18,42],
   [.76,-2,3,5, -61,1,-16,19, 5, 13,57],
   [.84,-1.7,3,4.9,-60,1,-16,19, 5, 12,56],
   [1,  .6,2.3,3, -32,0,  0,22, 5,  2,47],
   [1.42,4,.5,1.2,  27,0, 21, 0, 3,-31,35],
   [1.81,4,-2.7,2, 80,1, 10,-17,5,-52,23],
   [2,   3,-4,4, 98,1,  3,-21,7,-58,21],
   [2.09,4,-4,6,111,2, -3,-19,9,-53,16],
   [2.42,3,-2,4, 72,2,  7,-12,12,-22,21],
   [2.68,1,0,2, 15,1,  9, 5,14,  5,32],
   restArm]
};
// Two rigid segments. The elbow folds away from the rib cage as the
// target retracts. At full reach clamp the span instead of stretching.
function reachArm(v,pole,big){
 const [a,b]=armLengths[+big];
 const r=Math.hypot(...v),d=Math.max(b-a+.1,Math.min(r,a+b-.05));
 const n=v.map(x=>x/r),dot=pole.reduce((sum,x,i)=>sum+x*n[i],0);
 const cross=pole.map((x,i)=>x-dot*n[i]),h=(d*d+a*a-b*b)/(2*d);
 const k=Math.sqrt(a*a-h*h)/Math.hypot(...cross);
 const upper=n.map((x,i)=>h*x+k*cross[i]);
 return {upper,lower:n.map((x,i)=>d*x-upper[i])}
}
// Continue from the last active sweep key, with the other arm still
// trailing. Open the elbow past the shoulder, then chop down to the
// centre of the heavy ground disc. Beat 1 is the first contact.
const backhandKeys=[
 // beat   body f/o/z   yaw/drop  retiring fist f/o/z   chop lift/bend/flare/plane
 [0,        3,-4, 4,     98, 1,      3,-21, 7,           -58,21,25,14],
 [.12,      3,-4, 5,     94, 1,      3,-19,10,           -37,49,33,28],
 [.28,      2,-2, 3,     68, 2,      8,-12,12,             9,85,43,31],
 [.43,     .4, 0, 0,     37, 3,     10, -2,13,            63,82,41,30],
 [.61,     -2, 2,-2,      8, 3,      6,  8,12,           134,58,28,33],
 [.72,   -1.5, 2,-2,     -9, 3,      1, 13,13,           137,54,23,32],
 [.81,     .5, 2,-1,    -19, 3,     -3, 14,12,           118,55,22,35],
 [.91,      4, 1, 2,    -31, 1,    -10, 14,10,            61,54,14,35],
 [1,        6, 0, 6,    -40,-2,    -13, 14, 7,            18,42, 3,33],
 [1.04,     7, 0, 8,    -43,-2,    -14, 13, 6,            18,42, 3,33],
 [1.15,     6, 0, 7,    -43,-2,    -13, 14, 9,            18,42, 3,33],
 [1.37,     5, 0, 6,    -39,-2,    -10, 14,11,            18,42, 3,33],
 [1.56,     3, 1, 4,    -26,-1,     -7, 13,13,            11,52, 8,36],
 [1.76,     1, 0, 1,     -6, 0,     -3, 11,16,            -1,57,23,38],
 [2,        0, 0, 0,      0, 0,      1,  9,20,            26, 7,16, 4]
];
// Time, centre of mass (forward, lateral, dip), yaw, shoulder drop,
// followed by the upper arm lift, elbow bend, flare, plane, floor pin.
const ramKeys=[
 [0,     0, 0,0,   0, 0,-8,30,17,11,0],
 [.14, -.6,.2,1.6, 7,.4,-26,57,30,22,0],
 [.29, 2.1,.5,5.4,22, 1,  3,45,24,15,.46],
 [.44, 3.6,.6,7.1,34, 1, 12,37,19,14,1],
 [.57, 3.1,.7,7.5,38, 1, 12,37,19,14,1],
 [.66, 5.4,-.6,5.5,43,.7,-12,34,25,21,.25],
 [.76, 6.1,-1,3.7,49, 0,-72,54,30,22,0],
 [1.14,5.9,-1,4.2,48,.3,-66,50,29,25,0],
 [1.27,5.6,.2,6.9,22, 1,  4,58,26,26,0],
 [1.46, .8,1.1,3.8,-12,.6,17,38,31,15,0],
 [1.68,-.5,.3,1.3,-6,.3,-14,35,22,8,0],
 [1.86, 0, 0,0,  0,0,-8,30,17,11,0]
];
const reflectedKeys=[
 [.66, -1,0,0,0,0,7,52,30,8,0],
 [.78,-5.8,1,-3,-18,-1,39,53,59,-9,0],
 [1.04,-4.8,-1,-2,-6,1,-18,54,66,-5,0],
 [1.20,-3.3,0,2,5,1,-40,58,48,13,0],
 [1.31,-1.4,0,6,12,1,-17,49,26,22,0],
 [1.52,.8,0,4,-7,0,10,37,23,18,0],
 ramKeys[ramKeys.length-1]
];
// Open both palms, draw them towards the core, lift and drop together.
const gravityKeys=[
 [0,       0,0, 0,0,0, -8,30,17,11,0],
 [.11,   -.5,0,-1,0,0, -9,37,42,-9,0],
 [.25,    .7,0,3.8,0,0,12,41,68,-26,0],
 [.44,     0,0,2.4,0,0,37,58,65,-18,0],
 [.93,    -1,0,.2,0,0,62,74,49,8,0],
 [1.20,   .5,0,2.5,0,0,79,73,33,21,0],
 [1.32, -1.5,0,-3,0,0,137,41,18,14,0],
 [1.37,   .2,0,-1,0,0,105,53,14,21,0],
 [1.42,  2.5,0,5.3,0,0,26,38,11,18,.42],
 [1.44,  3.4,0,7.8,0,0,4,43,10,17,1],
 [1.52,  3.8,0,8.3,0,0,4,43,10,17,1],
 [1.70,  3.1,0,7.5,0,0,4,43,10,17,1],
 [1.91,  1.1,0,3.7,0,0,-26,66,32,22,0],
 [2.13,  -.3,0,.6,0,0,-18,41,22,16,0],
 [2.30,    0,0,0,0,0,-8,30,17,11,0]
];
function specialPose(m){
 const {id,t,reflected}=m,ram=id==='ram';
 const [f,o,z,yaw,drop,lift,bend,spread,plane,plant]=sampleKeys(t,ram?reflected?reflectedKeys:ramKeys:gravityKeys);
 const p=ram?t<.66?t/.66:t<1.2?1+(t-.66)/.54:2+(t-1.2)/.66:
   t<1.44?t/1.44:2+(t-1.44)/.86;
 const awake=ease(t/.16)*(1-ease((p-2.54)/.46));
 const run=ram&&!reflected?ease((t-.65)/.1)*(1-ease((t-1.15)/.11)):0;
 const step=(m.travel||0)*2*pi/130,rock=run*Math.sin(step);
 const turn=(yaw+4*rock)*pi/180;
 const side=Math.cos(turn)*6.55*.83,lead=Math.sin(turn)*6.55*.83;
 const shoulder=j=>[f-1.9+j*lead,o+j*side,j*drop];
 const limb=j=>armVectors((lift+j*(rock*18-10*run))*pi/180,bend*pi/180,spread*pi/180,plane*pi/180,false);
 return {p,f,o,z:z-.96*run*Math.sin(step*2),turn,shoulder,awake,plant,ram,run,
   arc:limb(1),brace:limb(-1)}
}
function strikePose(m,big,scale,build){
 if(m.id==='ram'||m.id==='gravity')return specialPose(m);
 const {id,t,start,end,total,launch,sweepAngle}=m;
 const chase=id==='chase',backhand=id==='backhand',wide=id==='sweep'||id==='cleave'||backhand;
 let p;
 if(backhand)p=t<start?t/start:1+(t-start)/(total-start);
 else if(t>end)p=2+(t-end)/(total-end);
 else if(t>=start)p=1+m.progress;
 else if(!chase)p=t/start;
 else if(t<launch)p=.7*t/launch;
 else p=.7+.3*(t-launch)/(start-launch);
 const [f,o,z,yaw,drop,xf,xo,xz,guard,bend,flare,plane]=sampleKeys(p,backhand?backhandKeys:strikeKeys[id]);
 const turn=yaw*pi/180,side=Math.cos(turn)*6.55*build,lead=Math.sin(turn)*6.55*build;
 const shoulder=j=>[(f-1.9)*scale+j*lead,o*scale+j*side,j*drop*scale];
 // A linked chop starts at the final sweep angle. Withdraw the swept
 // fist as the opposite elbow opens, keeping the outgoing wrist on its arc.
 const aim=backhand?-m.prevArc:wide?sweepAngle:0,reach=backhand?m.prevReach:m.reach;
 const extend=id==='jab'?.295:id==='cleave'?.18:.22,release=wide?.29:.28;
 const out=backhand?1-ease(p/.23):ease((p-1+extend)/extend)*(1-ease((p-2)/release));
 // Let the hips turn before the jab reaches full extension. Its leading
 // wrist catches the live contact path exactly at beat one.
 const reachMix=id==='jab'&&p<1?out*out:out;
 const target=[mix(xf*scale,Math.cos(aim)*reach/S,reachMix),mix(xo*scale,Math.sin(aim)*reach/S,reachMix),xz*scale];
 const root=shoulder(1),v=target.map((x,i)=>x-root[i]);
 // Fold the elbow towards the sweep's radial capsule at contact.
 const pole=wide?
   [mix(Math.sin(turn),.28*Math.sin(aim),out),mix(Math.cos(turn),-.28*Math.cos(aim),out),1]:
   [-1+.65*out,.74-.38*out,1-.25*out];
 // During the return chop the retiring fist crosses under its shoulder.
 // Carry the elbow out behind it before the wrist vector can line up
 // with the shoulder normal and flip the elbow to the other side.
 if(backhand){
   const fold=ease((p-.44)/.32)*(1-ease((p-1.14)/.52));
   pole[0]=mix(pole[0],-1,fold);
   pole[1]=mix(pole[1],.88,fold);
   pole[2]=mix(pole[2],-.32,fold)
 }
 const arc=reachArm(v,pole,big);
 const brace=armVectors(guard*pi/180,bend*pi/180,backhand?mix(flare*pi/180,.44,out):.44,
   backhand?mix(plane*pi/180,.25,out):.25,big);
 const awake=backhand?1-ease((p-1.68)/.32):ease(p/.27)*(1-ease((p-2.63)/.37));
 const pin=backhand?ease((p-.87)/.13)*(1-ease((p-1.37)/.25)):0;
 // Aim between octants without flipping the character. The far arm's
 // lateral axis has the opposite sign in project().
 const offset=(m.aimOffset||0)*(backhand?1-ease(p/.61):wide?awake:out);
 const c=Math.cos(offset),s=Math.sin(offset);
 const rotate=([x,y,h],j=1)=>[x*c-y*s*j,y*c+x*s*j,h];
 const [front,across]=rotate([f,o,z]);
 const orient=(a,j)=>({upper:rotate(a.upper,j),lower:rotate(a.lower,j)});
 return {p,f:front,o:across,z,turn:turn-offset,shoulder:j=>rotate(shoulder(j)),
   arc:orient(arc,1),brace:orient(brace,-1),awake,pin}
}
// Local corrections from the original idle stance. Take world travel
// out of the supporting foot. Transfer it back only as that foot lifts.
function strikeStep(m,p,j,face){
 const change=(a,b)=>ease((p-a)/(b-a)),step=(a,b)=>Math.sin(pi*cap((p-a)/(b-a)));
 if(m.id==='gravity'){
   const stagger=j>0?.04:.20;
   return [0,1.8*(step(stagger,stagger+.19)+step(2.46+stagger,2.67+stagger)),
     2.8*(change(stagger,stagger+.19)-change(2.46+stagger,2.67+stagger))]
 }
 if(m.id==='ram'){
   if(m.reflected){
     const curl=change(1,1.29)-change(1.78,2.08);
     return [curl*(j>0?3.6:2.1),curl*(j>0?4.5:2.1),1.3*curl]
   }
   // Advance the supporting shoe by actual travel. A stopped rush
   // cannot keep cycling its feet against a wall.
   const cycle=((m.travel||0)/130+(j>0?0:.5))%1;
   const swing=cap((cycle-.29)/.71);
   const gait=change(1,1.11)-change(2,2.22);
   const stride=5.55-11.1*cap(cycle/.29)+11.1*ease(swing);
   const spread=face===2?4.15:face<2?-1.4:1.4;
   const plant=change(.12,.44)-change(.94,1.09)+change(1.93,2.13)-change(2.36,2.72);
   return [(stride-j*spread)*gait+2.4*j*plant,4.2*Math.sin(pi*swing)*gait+
     1.6*(step(.12,.44)+step(2.36,2.72)),1.8*plant+.8*gait]
 }
 const advance=m.travel/S,left=Math.max(0,m.drive-m.travel)/S;
 if(m.id==='backhand'){
   // Match the final sweep stance. The rear foot catches up first,
   // then stays on the ground until the leading heel has landed.
   const trail=m.prevTravel/S;
   if(j<0)return [-(trail*(1-change(.12,.46))+advance)*(1-change(1.17,1.45)),
     2.6*step(.12,.46)+2.4*step(1.17,1.45),0];
   const reset=change(1.52,1.83),land=change(.53,1);
   return [(2+m.prevDrive/S-trail)*(1-land)+3*land+left*land-(3+left)*reset,
     4.5*step(.53,1)+2.4*step(1.52,1.83),3*(1-reset)]
 }
 if(m.id==='chase'){
   const flight=cap((m.t-m.launch)/(m.end-m.launch));
   // If the root is stopped by another body or the edge, set down the
   // lead foot instead of hovering through the rest of the dash.
   const blocked=ease((m.drive*ease(flight)-m.travel)/22);
   if(j===1){
     const knee=change(.50,.83),land=1-Math.max(blocked,ease((flight-.67)/.26));
     const place=knee*(1-change(2.45,2.74));
     // Let the raised knee clear the far leg on the front diagonal.
     return [place*(1.65+Math.min(3,left)),4.6*knee*land+1.6*step(2.45,2.74),
       (face===1?4.4:face===3?2.7:1)*place]
   }
   const trail=Math.min(3.6,advance)*(1-change(2,2.31));
   return [-trail,(3.8-2.6*blocked)*ease((flight-.04)/.34)*(1-change(2,2.31)),0]
 }
 if(m.id==='jab'){
   // Rear toes stay pinned during push-off. Set the lead shoe down
   // before the fist arrives, then reset the feet one at a time.
   if(j<0)return [-advance*(1-change(2.16,2.44)),1.4*step(2.16,2.44),0];
   const plant=change(.46,.91),reset=change(2.48,2.83);
   return [(m.drive/S+2.5)*plant-advance-(2.5+left)*reset,
     2.1*step(.46,.91)+1.55*step(2.48,2.83),(face===1?3.4:1.2)*(plant-reset)]
 }
 if(m.id==='sweep'){
   // Open the stance before winding up; the trailing heel pivots as
   // the chest crosses centre, with the front shoe taking the weight.
   if(j<0)return [0,1.2*step(1.18,2.08),0];
   const open=change(.17,.51)-change(2.48,2.84);
   return [1.25*open,1.6*(step(.17,.51)+step(2.48,2.84)),2.5*open]
 }
 if(j<0)return [-advance*(1-change(2.08,2.4)),2.3*step(2.08,2.4),0];
 return [(m.drive/S+2)*change(1.41,1.96)-advance-(2+left)*change(2.63,2.9),
   2*step(.06,.34)+3*step(1.41,1.96)+2*step(2.63,2.9),3*(change(.06,.34)-change(2.63,2.9))]
}
// Hip travel, lateral weight transfer, compression, knee flexion
// and rear heel roll. Each peak leads the corresponding shoulder key.
const jabBase=[
 [0,0,0,0,0,0], [.36,-.7,.45,1.65,.65,0], [.55,-1.6,.85,3,1,0],
 [.71,.3,.25,2.45,.72,.3], [.93,2.2,-.65,1.25,.17,1],
 [1.54,2.6,-.8,1.5,.18,1], [2,2.2,-.6,2.1,.4,.7],
 [2.19,1.4,-.1,2.5,.62,0], [2.54,-.45,.2,.9,.28,0], [3,0,0,0,0,0]
];
const views=Array.from({length:8},(_,d)=>{
 const face=[2,1,0,1,2,3,4,3][d];
 return {face,back:face>2,mirror:d>=3&&d<=5,
   dx:[0,.71,1,.71,0][face],dy:[1,.71,0,-.71,-1][face]}
});
const maskX=[0,5,8,5,0],maskY=[2,3,3,0,-1],smallEyeX=[-4,-3,-2];
const normalHeight=face=>face===0||face===4?26:25;
const projectArm=([f,o,z],side,dx,dy)=>[dx*f-dy*o*side,z*(1-.07*dy*dy)+dy*f*.66+dx*o*side*.33];
function strikeHeight(strike,dx,dy,scale,height){
 return R(-height+(strike.z+.48*dy*strike.f+.31*dx*strike.o)*scale)
}
function strikeShoulder(strike,j,dx,dy,scale,topY){
 const [f,o,z]=strike.shoulder(j);
 return [dx*f-dy*o,topY+dx*j*.85+z+dy*(f/scale-strike.f+1.9)*.48]
}
// The wake follows these same projected joints. The caller compensates
// for root travel, including early stops on contact.
function strikeTip(d,m,big=false){
 const {dx,dy,face,mirror}=views[d];
 const scale=big?1.38:1,q=strikePose(m,big,scale,big?1.35:.83);
 const top=big?31+(!dx?1:face===1?-1:0):normalHeight(face);
 const height=strikeHeight(q,dx,dy,scale,top);
 const [sx,sy]=strikeShoulder(q,1,dx,dy,scale,height);
 const [ux,uy]=projectArm(q.arc.upper,1,dx,dy);
 const [fx,fy]=projectArm(q.arc.lower,1,dx,dy);
 const [a,b]=q.shoulder(1),[f,o]=q.arc.upper,[r,h]=q.arc.lower;
 const z=(a+f+r)*dy+(b+o+h)*dx;
 return {x:(mirror?-1-sx-ux-fx:sx+ux+fx)*S,y:(sy+uy+fy)*S,z:z*S}
}
const jabTip=(d,m)=>strikeTip(d,m,false);
const ready=Promise.resolve();
// A composite may consume its drawImage sources after the next fighter has
// been rasterized. Keep one source per battle slot, independent of draw order.
const tiles=[];
function makeTile(){
 const tile=document.createElement('canvas');tile.width=W;tile.height=H;
 const ctx=tile.getContext('2d');
 return {ctx,image:ctx.createImageData(W,H),cells:new Uint32Array(W*H),depth:new Float32Array(W*H)}
}
// Armoured attacks heat the bevels of the shoulder plates and dorsal
// spines. The forearm colour remains reserved for the spike telegraph.
const bracedInk={...C,'2':0x803728,'3':0xe85926,'4':0xffb531,'5':0xfff8bb};
const guardInk={...C,'3':0x3285a7,'4':0x8ceff4,'5':0xeaffff};
// The bevel catches the light first. The recessed faces stay dark a
// little longer and lose their colour first as the arm comes down.
const ember=[0x593030,0x963a29,0xe0602e,0xffb759];
const frost=[C[2],0x385775,0x409ab8,0x8ceff4];
function shoulderInk(p){
 if(!p.heat&&!p.guard)return C;
 const out={...C};
 for(let i=0;i<4;i++){
   const key=i+2,delay=(3-i)*.085;
   const phase=t=>cap((t-delay)/(1-delay));
   const heat=phase(p.heat),guard=phase(p.guard),sum=heat+guard;
   if(!sum)continue;
   // A guard can flow straight into a planted attack. Cross-fade the
   // palettes instead of adding two highlights on the same texel.
   const t=cap(sum),cool=guard/sum;
   const channel=n=>{
     const part=c=>c>>n&255;
     const mid=mix(part(ember[i]),part(frost[i]),cool);
     const end=mix(part(bracedInk[key]),part(guardInk[key]),cool);
     return R(t<.5?mix(part(C[key]),mid,t*2):mix(mid,end,t*2-1))
   };
   out[key]=channel(16)<<16|channel(8)<<8|channel(0)
 }
 return out
}
const spentInk={...C,y:0xb2bc49,l:0x82952b,h:0xd6d871,g:0x5c6524,i:0x437e88,w:0x75aaad,p:0x804970};
const jadeSpent={...spentInk,...fissure};
// Start from the actual guard angles. The elbows open first, the wrists
// fall behind them, then the knees take the weight before the hands reset.
// time  brace  sink  lift   bend   flare  plane  arm blend
const jadeBreakKeys=[
 [0,     1,    0,    1.05,  1.64,  .15,    .38, 1],
 [.12,  .42,   0,     .51,  1.13,  .76,    .02, 1],
 [.24,   0,   .22,   -.53,   .71, 1.02,   -.24, 1],
 [.48,   0,  1.25,   -.67,   .84,  .58,    .06, 1],
 [.68,   0,  1.14,   -.43,   .61,  .44,    .19, 1],
 [.84,   0,   .55,   -.37,   .77,  .4,     .26,.72],
 [1,     0,    0,    -.32,   .79,  .36,    .26, 0]
];
// Body displacement is in unscaled texels. Fold the incoming impulse
// once to match the octant raster; depth is compressed only on projection.
function response(r,mirror,dx,dy,scale){
 const t=r.jadeBreak&&r.jade?.recover>0?cap(1-r.jade.recover/EtherPulse.spec.recovery):r.u;
 const x=(mirror?-1:1)*r.x,y=r.y,side=dx*y-dy*x;
 const blocking=r.kind==='guard',broken=r.kind==='break',local=r.kind==='local';
 const beat=(a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c));
 const flinch=beat(0,.12,.17,broken?.41:.61)-.22*beat(.36,.55,.55,.93);
 const burst=r.jadeBreak&&r.jade&&r.kind==='stun'?sampleKeys(t,jadeBreakKeys):null;
 const brace=blocking?r.brace:burst?burst[0]:0;
 const collapse=broken?beat(.085,.34,.70,1):0;
 // As the stagger resolves the heavy draws in its elbows and loads
 // the knees. Blend from the flinch instead of adding a second dip.
 const gather=r.gather||0;
 const settle=local||blocking||broken?0:burst?burst[1]:Math.max(beat(.14,.44,.54,1),.68*gather);
 const force=blocking?r.weight*2.1:r.weight*flinch*(local?1.1:3.15);
 const lean=scale*(collapse*3.6-brace*.7+settle+.65*gather*(1-collapse));
 const drop=scale*(collapse*9.5+brace*1.8+settle*2.4+(blocking?r.weight*1.7:0));
 const tx=x*force+dx*lean,ty=y*force*.78-Math.abs(force)*.36+dy*lean*.48+drop;
 return {local,blocking,broken,brace,collapse,settle,burst,t,
   torsoX:R(tx),torsoY:R(ty),
   headX:R(tx+x*force*.55+1.4*dx*collapse),headY:R(ty+y*force*.4+.28*drop-Math.abs(force)*.33),
   hipX:local?0:R(x*force*.35-dx*(collapse+brace)),
   hipY:local?0:R(drop*.57+y*force*.22),
   twist:side*force*.45,throwBack:blocking?r.weight:local?0:Math.abs(flinch)*r.weight,
   down:!burst&&(r.down||collapse>.55)}
}
// Sample once when the wave detaches. Use the planted guard and midpoint
// of the one-texel idle breath, independent of hit recoil and current form.
function jadeCore(d){
 const {face,back,mirror,dx,dy}=views[d&7];
 const hold=response({kind:'guard',x:0,y:0,u:1,weight:0,brace:1},mirror,dx,dy,1);
 const iris=back?0:smallEyeX[face]+eyes[face][0].length/2;
 const x=hold.headX+maskX[face]+iris;
 const y=hold.headY+maskY[face]-normalHeight(face)-.5+(back?0:1);
 return [(mirror?-x:x)*S,y*S]
}
function raster(d=4,act='idle',phase=0,sun=0,flash=0,variant='plain',motion=null,reaction=null,surface=null,scratch=null){
 d=(d+8)%8;
 const {face,back,mirror,dx,dy}=views[d];
 const heavy=(surface?.form??form)==='heavy',scale=heavy?1.38:1,build=heavy?1.35:.83;
 const rx=reaction?.kind?response(reaction,mirror,dx,dy,scale):null;
 const jade=!heavy&&reaction?.jade;
 const ram=!heavy&&(reaction?.species==='ram'||motion?.id==='ram');
 const gravity=!heavy&&(reaction?.species==='gravity'||motion?.id==='gravity');
 // The fracture stays attached to the surface. Grow it on contact,
 // hold it through the break and close it as the arms settle.
 const strain=!jade||act==='death'?0:rx?.burst?
   1-ease((rx.t-.52)/.44):cap(jade.charge/jade.limit);
 const cracks=jade?4+R(2*strain):0;
 const glint=jade?.flash>.07||rx?.burst&&rx.t<.14;
 const crackInk=i=>i===0||i===3?'f':glint?'n':'t';
 const base=jade?jadeInk:C;
 const spent=jade?jadeSpent:spentInk;
 const gather=heavy&&act==='hit'&&reaction?.gather||0;
 const levels=heavy&&reaction?.plates;
 const lineHeat=levels?ease(levels.seam):gather;
 const plate=levels?shoulderInk(levels):reaction?.armor?bracedInk:rx?.brace>.4?guardInk:null;
 const plateInk=plate||base;
 const pix=scratch?scratch.cells.fill(0):new Uint32Array(W*H);
 let ink=base,reflectArm=false;
 // Only an attack needs a depth surface. Measure it in local texels
 // before the final horizontal mirror. A capped segment interpolates
 // between both joints, even when only the wrist passes behind the head.
 const depth=act==='attack'?(scratch?.depth??new Float32Array(W*H)).fill(-Infinity):null;
 let plane=0,along=null;
 function segment(a,b,start,end,radius){
   if(!depth)return;
   const x=b[0]-a[0],y=b[1]-a[1],len=x*x+y*y;
   const sign=reflectArm?-1:1;
   along=(u,v)=>{
     const t=len>1?cap(((sign*u-a[0])*x+(v-a[1])*y)/len):+(end>start);
     return mix(start,end,t)+radius
   }
 }
 function dot(x,y,c){
   if(reflectArm)x=-x;
   const u=O+(mirror?-1-x:x),v=y+B;
   if(u<0||u>=W||v<0||v>=H)return;
   const i=v*W+u;
   if(depth){
     const z=along?along(x,y):plane;
     if(z<depth[i]-.0001)return;
     depth[i]=z
   }
   pix[i]=ink[c]||0
 }
 function stamp(rows,x,y,flip=false,shade){
   const ox=R(x),oy=R(y);
   for(let v=0;v<rows.length;v++){
     const line=rows[v];
     for(let i=0;i<line.length;i++){
       const c=line[i]; if(c!=='.')dot(ox+(flip?-i:i),oy+v,shade?.[c]||c)
     }
   }
 }
 function line(x0,y0,x1,y1,c){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(x0-x1),Math.abs(y0-y1))));
   for(let j=0;j<=n;j++)dot(R(mix(x0,x1,j/n)),R(mix(y0,y1,j/n)),c)
 }
 // Integer scan conversion. No image scaling or subpixel opacity on edges.
 function poly(c,vs,edge=''){
   const n=vs.length;
   let lo=H,hi=-H;
   for(let i=1;i<n;i+=2){lo=Math.min(lo,vs[i]);hi=Math.max(hi,vs[i])}
   for(let y=Math.ceil(lo);y<hi;y++){
     const xs=[];
     for(let i=0,j=n-2;i<n;j=i,i+=2){
       const u=vs[i+1],v=vs[j+1];
       if((y>=u)!==(y>=v))xs.push(vs[i]+(vs[j]-vs[i])*(y-u)/(v-u))
     }
     xs.sort((a,b)=>a-b);
     for(let q=0;q+1<xs.length;q+=2)
       for(let x=Math.ceil(xs[q]);x<=xs[q+1];x++)dot(x,y,c);
   }
   if(edge)for(let i=0;i<n;i+=2)line(vs[i],vs[i+1],vs[(i+2)%n],vs[(i+3)%n],edge)
 }
 function local(x,y,X=1,Y=0){
   return (c,vs,edge)=>{
     const out=[];
     for(let j=0;j<vs.length;j+=2){
       const a=vs[j],b=vs[j+1];
       out.push(R(x+X*a+Y*b),R(y-Y*a+X*b))
     }
     poly(c,out,edge)
   }
 }
 function joint(a,b,width0,width1,col,lit,side=1){
   const [x,y]=a,[u,v]=b,l=Math.hypot(u-x,v-y)||1;
   const ink=local(x,y,(v-y)/l,(u-x)/l);
   const w=width0*side*build,k=width1*side*build;
   ink(col,[-w*.7,-1,w*.65,-1,w,1,k,l-1,k*.45,l+1,-k*.65,l+1,-k,l-1,-w,1],'#');
   ink(lit,[-w*.6,0,w*.4,0,w*.64,l*.33,-k*.56,l-1]);
 }
 const backhand=heavy&&act==='attack'&&motion?.id==='backhand';
 const jump=heavy&&act==='attack'&&motion?.id==='leap'?leapPose(motion):null;
 const approach=heavy&&act==='attack'&&motion?.id==='stride'?stridePose(motion):null;
 const ground=act==='attack'&&(!motion||motion.id==='slam'||motion.id==='hammer');
 // Draw the knees up in flight, plant the feet, then let the hips and
 // shoulders take the weight before the first step toward the player.
 const entry=act==='idle'?surface?.entryTime:null;
 const tuckLegs=entry==null?0:1-ease((entry+.21)/.21);
 const land=entry==null?0:ease((entry+.04)/.10)*(1-ease((entry-.06)/.16));
 const arrival=entry==null?null:{front:2*tuckLegs,back:-3*tuckLegs,up:5*tuckLegs,trail:2*tuckLegs,
   lean:1.5*land,width:1.6*land,knee:1.8*tuckLegs+2.2*land};
 const legs=jump||approach||arrival||(ground?hammerPose(motion,phase,heavy):null);
 const strike=act==='attack'&&motion&&!legs?strikePose(motion,heavy,scale,build):null;
 const hit=act==='hit',swing=act==='attack'&&!strike,dying=act==='death',moving=act==='run';
 const u=cap(phase),beat=u*2*pi,breath=act==='idle'?Math.cos(beat):0;
 const inhale=breath>.27?1:0;
 const recoil=hit&&!rx?ease(u/.14)*(1-ease((u-.19)/.78)):0;
 const key=(t,span)=>swing?ease((u-t)/span):0;
 const double=heavy&&swing;
 const power=double&&variant==='spike'?chargeLevel(u):0;
 const forearmInk=power?litInk(power,C,hot):jade?jadeArms:base;
 const dip=arrival?1.8*land:double?key(0,.11)-key(.118,.175):key(0,.095)-key(.098,.15);
 const load=double?key(.03,.23)-key(.476,.101):key(.07,.245)-key(.49,.103);
 const turn=double?key(.128,.25)-key(.501,.073):key(.12,.195)-key(.475,.108);
 const rise=double?key(.131,.25)-key(.51,.078):key(.17,.19)-key(.494,.104);
 const sling=double?key(.49,.108)-key(.767,.178):key(.47,.135)-key(.752,.21);
 const press=double?key(.551,.052)-key(.767,.187):key(.566,.058)-key(.735,.235);
 const punch=double?key(.593,.026)-key(.626,.052)+.37*(key(.68,.03)-key(.715,.06)):key(.606,.016)-key(.656,.082);
 const flare=backhand?.47*(1-ease(strike.p/.11))+ease((strike.p-.32)/.29)*(1-ease((strike.p-.87)/.13)):strike?
   strike.awake*ease((strike.p-.61)/.32)*(1-ease((strike.p-1.75)/.48)):
   double?key(.25,.164)-key(.56,.042):key(.22,.15)-key(.57,.05);
 const arc=strike?strike.arc:swing?limb(u,heavy,true,jump):null;
 // At either end of the facing axis there is no foreshortened far arm.
 // The stagger in a profile wind-up should not stagger a frontal slam.
 const axial=dx===0;
 const guard=strike?strike.brace:double&&axial?arc:swing?limb(u,heavy,false,jump):null;
 const plantArm=double?(jump?key(.548,.052):key(.529,.071))-key(.746,.131):key(.514,.106)-key(.742,.142);
 const awake=strike?strike.awake:double?key(0,.075)-key(.918,.082):key(0,.105)-key(.89,.11);
 // Body-space to sprite-space projection. Depth can shorten a bone
 // but never reverses the hinge or rotates the hand on its own.
 const project=(v,side)=>projectArm(v,side,dx,dy);
 // Give the far fist its own silhouette in profile. Both ground pins
 // are symmetric around the hit point, including in mirrored views.
 const profile=face===2?1:0;
 function anchor(j){
   const [x,y]=project(planted[+heavy],j);
   const [ox,oy]=backhand?[0,0]:double?hammer.knuckles(dx,dy):[-dy*2.3*scale,0];
   return [dx*hammer.reach(heavy)/S-x+ox*j,dy*.78*hammer.reach(heavy)/S-y+oy*j]
 }
 const contactShoulder=swing?anchor(1):[0,0];
 const contactHeight=double?(contactShoulder[1]+anchor(-1)[1])*.5:contactShoulder[1];
 const fall=dying?ease((u-.07)/.69):0;
 const step=moving?Math.sin(beat):0,bounce=moving?R(1.9*Math.abs(step)):0;
 const sway=(double?-2.65*turn+3.95*sling+2.2*press+.72*punch:-2*recoil-3.2*turn+3.9*sling+1.3*press+1.9*fall)*scale+(legs?.lean||0);
 const liftSpine=(face===0||face===4)?1:0;
 const shoulderHeight=heavy?liftSpine+31-(face===1?1:0):normalHeight(face);
 const jab=strike&&motion.id==='jab'?sampleKeys(strike.p,jabBase):null;
 const weight=strike?strike.f*.52:double?-1.45*load+1.8*sling+.96*press:-2*load+2.45*sling+press;
 const pelvisX=(rx?.hipX||0)+R(-dx*1.5*scale+(jab?dx*jab[0]-dy*jab[1]:dx*weight*scale)+dx*(fall-recoil*.9)+(double?0:dy*(turn-press))),
       pelvisY=(rx?.hipY||0)-(heavy?12:11)-bounce+R(jab?jab[2]+.42*dy*jab[0]:strike?strike.z*.63*scale:double?2.3*dip-1.2*rise+2.15*press+1.3*punch+(legs?.hip||0):1.7*dip-rise+1.9*press+1.2*punch+6*fall);
 const topX=strike?R((dx*strike.f-dy*strike.o)*scale):R(dx*sway+step*dy+(double?0:dy*(turn*1.75-press*1.45))),
       idleY=-shoulderHeight-inhale-bounce+R(double?4.1*dip-3.35*rise+5.4*sling+3.6*press+(legs?.chest||0):(dip*2.3-rise*1.7+sling*2.3+press*4.1+punch*.85)*scale-recoil*1.4+(heavy?21:17)*fall),
       topY=strike?strikeHeight(strike,dx,dy,scale,shoulderHeight):R(mix(idleY,contactHeight-scale*(double?1.6-2.55*punch+.5*dy:2.35-1.26*punch+.55*dy),plantArm));
 // Keep the gaze on the target as the shoulder winds across the chest.
 // The collar travels with the rib cage. The head follows only part of
 // the sideways shift and nods once when a rushing foot accepts weight.
 const yaw=strike?Math.sin(strike.turn):0;
 const chestTurn=dy*yaw*scale;
 const twistHead=strike?R(1.65*chestTurn+dy*strike.o*scale*.22):0;
 const nod=strike&&motion.id==='chase'?ease((strike.p-1.84)/.32)-ease((strike.p-2.16)/.33):0;
 const bodyX=topX+(rx?.torsoX||0),bodyY=topY+(rx?.torsoY||0);
 // Brace the chin away from the advancing shoulder.
 const tuck=jab?ease((strike.p-.7)/.42)*(1-ease((strike.p-2)/.32)):0;
 const coreX=topX-R(dx*2.8*tuck)+(rx?.headX||0)+twistHead+R(maskX[face]*scale)+R(dx*(press*(double?-3.3:1.3)-turn*1.4-recoil+fall*2)+(double?0:dy*(turn*1.3+press))),
       coreY=topY+R(1.45*nod)-R(dx*1.6*tuck)+(rx?.headY||0)+R(maskY[face]*scale)+R((double?.25*press+1.65*punch-2.35*rise:1.35*press-.9*rise)+dy*sway*.47);
 const lead=backhand&&strike.p>.21?-1:1;
 function leg(j){
   const near=j>0,w=j*step;
   // Feet pass underneath the hip on a stride. The staggered idle
   // stance would otherwise keep one leg planted ahead of the other.
   const spread=moving?(face===2?.45:0):face===2?4.15:dy>0?-1.4:1.4;
   const f=(w*5.4+j*spread)*scale;
   let lift=moving?Math.max(0,Math.cos(beat)*j)*2.8:0;
   const ankle=[R(dx*(f-1.65*scale+fall*2.4)-j*dy*(heavy?7.45:4.28)),R(-1+dx*j+dy*w*1.65-lift)];
   if(legs){
     const forward=near?legs.front:legs.back;
     const wide=near?legs.width:(legs.farWidth??legs.width);
     lift=near?legs.up:legs.trail;
     ankle[0]=R(dx*(f+forward-1.65*scale)-j*dy*((heavy?7.45:4.28)+wide));
     ankle[1]=R(-1+dx*j+dy*forward*(jump?.67:.78)-lift)
   }else if(strike){
     const [forward,up,spread]=strikeStep(motion,strike.p,j,face);
     const turn=(motion.reflected?0:motion.aimOffset||0)*(backhand?1-ease((strike.p-(near?.53:.12))/(near?.47:.34)):1),c=Math.cos(turn),s=Math.sin(turn);
     ankle[0]=R(-1.65*dx*scale-j*dy*((heavy?7.45:4.28)+spread)+dx*f+(dx*c-dy*s)*forward);
     ankle[1]=R(-1+dx*j+(dy*c+dx*s)*forward*.78-up);
     lift=up
   }
   const hip=[pelvisX-j*dy*2.8*build,pelvisY-.5+j*dx*.65];
   // The swinging knee leads its foot. Flex the planted knee less so
   // the leg carrying the body does not mimic the moving leg.
   const flexion=legs?legs.knee+(jump?0:.32*lift):0;
   const knee=[R((ankle[0]+hip[0])*.5+dx*((2.1+1.2*load+fall*2)*scale+flexion)-dy*j*1.33*build),
      R((hip[1]+ankle[1])*.5-.85+dy*(1.35-load+flexion*.55)-lift*.52)];
   if(jab){
     const flex=jab[3],spring=jab[4],bend=near?1.5*flex+spring:2.1*flex-1.45*spring;
     knee[0]+=R(dx*bend-dy*j*flex);
     knee[1]+=R(dy*bend*.7-(near?0:spring*.75))
   }
   if(rx&&!rx.local){
     const flex=rx.brace+rx.settle+2.1*rx.collapse;
     knee[0]+=R((dx*1.45-dy*j*.94)*flex);
     knee[1]+=R(rx.collapse*(near?-2:3)+dy*.45*flex)
   }
   const shade=near||face===0||face===4;
   joint(hip,knee,3.1,2.25,shade?'2':'1',shade?'3':'2',j);
   joint(knee,ankle,2,1.37,'0',shade?'2':'1',j);
   const a=local(...knee,build);
   a(shade?'3':'2',[-2,0,0,-2,2,-1,1,1,0,2],'1');
   const s=face===0?-j:face===4?j:face===1&&j===1?-1:1;
   const [x,y]=ankle;
   if(heavy){
     const foot=local(x,y);
     foot('1',[-3*s,-2,1*s,-2,4*s,0,4*s,2,-3*s,2],'#');
     foot('3',[-2*s,-1,1*s,-1,3*s,0,-1*s,0]);
     line(x-2*s,y+1,x+3*s,y+1,'0');
     dot(x+3*s,y+1,'4');dot(x+1*s,y+1,'3');dot(x-1*s,y+1,'3');
     return
   }
   if(jab&&!near&&jab[4]>.35){
     const rise=R(2*jab[4]);
     poly('1',[x-2*s,y-1-rise,x+1*s,y-1,x+3*s,y+1,x+3*s,y+2,x-2*s,y+2-rise],'#');
     line(x-1*s,y-rise,x+2*s,y+1,'2');
     dot(x+2*s,y+1,'4');dot(x-2*s,y+1-rise,'3');
     return
   }
   poly('1',[x-2*s,y-1,x+1*s,y-1,x+3*s,y+1,x+3*s,y+2,x-2*s,y+2],'#');
   line(x-1*s,y,x+1*s,y,shade?'3':'2');
   dot(x+2*s,y+1,'4');dot(x,y+1,'3');dot(x+1*s,y+2,'#');dot(x+3*s,y+2,'#')
 }
 function chest(){
   const x=bodyX,y=bodyY,p=(pelvisX-x)/build,q=(pelvisY-y)/scale;
   const a=(c,vs,edge)=>poly(c,vs.map((v,i)=>R(i%2?y+v*scale:x+v*build)),edge);
   a('1',[p-4,q,p-3,q-5,-7,5,-8,-1,-3,-4,4,-4,8,0,7,5,p+3,q-4,p+4,q,p,q+2],'#');
   a('2',[p-3,q-1,p-2,q-7,2,4,p+3,q-3,p+1,q+1]);
   a('3',[p-2,q-6,p+2,q-5,p-1,q-2]);
   a('0',[-6,2,6,3,p+3,q-5,p,q-4,p-3,q-5],'#');
   a('2',[-6,1+yaw,6,-2-yaw,5,4,p+chestTurn,6,-6,3],'0');
   line(pelvisX-R(3*build),pelvisY-3,pelvisX,pelvisY-1,'0');
   line(pelvisX+1,pelvisY-1,pelvisX+R(3*build),pelvisY-2,'0');
   if(!back)stamp(collar,coreX-6-dx*6.4,coreY-5);
   else{
     if(rx?.down)ink=spent;
     // The ridge turns away from the leading shoulder.
     const center=x-R(1.4*chestTurn);
     if(heavy)stamp(backLarge,center-10,y-8);else stamp(rear,center-7,y-6);
     if(jade){
       dot(center-1,y-1,'f');dot(center,y,crackInk(1));dot(center-1,y+1,crackInk(2))
     }
     if(gravity){
       ink=amethyst;
       stamp(['..A..','.ADA.','AEEBA','.BDA.','..A..'],center-2,y-2)
     }
     ink=base;
     a('3',[-4,3,0,5,4,3,2,6,0,7,-3,5],'0');
     a('g',[-1,4,1,4,0,6])
   }
 }
 function shoulders(j){
   if(rx&&!rx.local){
     return [bodyX-6.55*build*dy*j-1.9*dx*scale+dx*j*rx.twist,
       bodyY+dx*j*.85+rx.twist*j+rx.collapse*(j+1)-rx.brace*scale*2+gather*(1-rx.collapse)]
   }
   if(strike){
     const q=strikeShoulder(strike,j,dx,dy,scale,topY);
     if(backhand&&j<0&&strike.pin){
       const target=anchor(j);
       return q.map((v,i)=>mix(v,target[i],strike.pin))
     }
     return q
   }
   if(double){
     const pitch=dx*(sway-2.6+2.45*sling-3.5*j*profile*awake);
     const x=pitch-dy*j*(8.85+dip*1.4-.65*rise);
     const y=topY+dx*j*(.85+2.18*awake)-2.7*rise+1.9*press;
     const pin=anchor(j);
     return [mix(x,pin[0],plantArm),mix(y,pin[1],plantArm)]
   }
   const twist=j*(-.52*turn+2.85*sling);
   const x=topX-6.55*build*dy*j-1.9*dx*scale+dx*twist*scale-j*1.85*step*dx;
   const y=topY+dx*j*.85+scale*(j*(-1.56*rise+1.3*press)+dy*twist*.48)+.5*fall;
   const lock=j===lead?plantArm:0;
   return [mix(x,contactShoulder[0],lock),mix(y,contactShoulder[1],lock)]
 }
 function arm(j){
   const near=j>0,side=face===0?-j:face===4?j:-1;
   const light=near||face===0||face===4||backhand&&j===lead&&strike.p<1.73;
   const shoulder=shoulders(j),[ax,ay]=shoulder;
   const active=double||j===lead,xdir=face===2?(near?-1:1):-dy*j;
   const reflected=axial&&xdir>0;
   const roundX=x=>reflected?-R(-x):R(x);
   const elbow=[roundX(ax+xdir*(3.0*build+1.6*recoil+fall*3)-dx*step*j*2.3*scale+dx*(near?-1.1:heavy&&profile?-.92:2)*scale),
     R(ay+(heavy?9.4:8.45)-dy*step*j*.98*scale+.57*recoil+(breath<-.45?.66:0)-4.4*fall*scale)];
   const axis=dx*(.36+.13*step*j)+xdir*.095-.22*dx*recoil+.64*fall*xdir;
   let angle=axis,length=heavy?1.4:1.05;
   let bones=near?arc:guard,blend=awake;
   if(strike?.plant){
     // Solve to two distinct points on the ground in the current view.
     // The palms brace in front of a charge and flank the gravity epicentre.
     const [sf,so]=strike.shoulder(j),forward=strike.ram?8:1,width=strike.ram?10:5;
     const f=forward-sf,o=width-so*j;
     const y=(dy*forward+dx*j*width)*.78-1;
     const z=(y-ay-dy*f*.66-dx*o*j*.33)/(1-.07*dy*dy);
     const hand=reachArm([f,o,z],[-1,.54,.2],false);
     const blendBone=(a,b)=>{
       const v=a.map((q,i)=>mix(q,b[i],strike.plant));
       const k=Math.hypot(...a)/Math.hypot(...v);
       return v.map(q=>q*k)
     };
     bones={upper:blendBone(bones.upper,hand.upper),lower:blendBone(bones.lower,hand.lower)}
   }
   if(rx&&!rx.local){
     // Hold the guard with bent elbows. On a break the fists hang
     // outside the knees, with the lower knuckle just above the ground.
     const {brace,collapse,settle,throwBack}=rx;
     if(rx.burst){
       const [,,lift,bend,flare,plane,weight]=rx.burst;
       blend=weight;
       const open=ease(rx.t/.18)*(1-ease((rx.t-.27)/.3));
       bones=armVectors(lift+dx*j*(.08*brace-.46*open),bend,flare,plane,false)
     }else if(rx.blocking){
       // Flex the hinge through the lift instead of interpolating the
       // forearm through a zero-length vector on its way to vertical.
       blend=ease(brace/.45);
       const start=near||axial?-.37:.35;
       const fold=throwBack*(near?1:.72);
       bones=armVectors(mix(start,1.05+.08*dx*j-.26*fold,brace),mix(.54,1.64+.36*fold,brace),.15,.38,heavy)
     }else if(rx.broken){
       blend=cap(collapse+throwBack*.55);
       const f=(near?9.5:6.5)*scale,o=4.4*scale;
       const z=(-ay-2-dy*f*.66-dx*o*j*.33)/(1-.07*dy*dy);
       bones=reachArm([f,o,z],[-1,.78,.35],heavy)
     }else{
       blend=cap(settle*.65+throwBack);
       // Pull the elbows back a little as the chest settles. Keep the
       // knuckles below the hinge even in the rear projection.
       bones=armVectors(-.56+.3*settle-.14*gather,.99+.09*gather,.64-.1*gather,.28,heavy)
     }
   }
   if(bones){
     const [ux,uy]=project(bones.upper,j),[fx,fy]=project(bones.lower,j);
     const ex=mix(elbow[0],ax+ux,blend),ey=mix(elbow[1],ay+uy,blend);
     elbow[0]=roundX(ex);elbow[1]=R(ey);
     const end=active||axial?12:11;
     const wx=mix(end*length*Math.sin(axis),fx,blend);
     const wy=mix(end*length*Math.cos(axis),fy,blend);
     angle=Math.atan2(wx,wy);
     length=Math.hypot(wx,wy)/end;
   }
   const bent=active&&arc&&(strike?awake>.45:u>.13&&u<.91);
   // Keep world joints and strike pins untouched. Paint in the left
   // gauntlet's coordinates and mirror whole texels after scan conversion.
   // This also mirrors the thumb, facets and highlights in a one-arm swing.
   const root=reflected?[-ax,ay]:shoulder;
   const hinge=reflected?[-elbow[0],elbow[1]]:elbow;
   reflectArm=reflected;
   // The shoulder girdle follows torso yaw. Include both lateral and
   // forward travel in depth, not screen height (a raised hand can be
   // on either side). Match the second arm's opposite lateral axis.
   let shoulderZ=0,elbowZ=0,wristZ=0;
   if(depth){
     const baseZ=dx*j*6.55*build-dy*1.9*scale;
     if(strike){
       const [f,o]=strike.shoulder(j);
       shoulderZ=dy*(f-strike.f*scale)+dx*(o-strike.o*scale)
     }else shoulderZ=baseZ;
     const part=([f,o])=>(dy*f+dx*j*o)*blend;
     elbowZ=shoulderZ+part(bones.upper);
     wristZ=elbowZ+part(bones.lower);
     segment(root,hinge,shoulderZ,elbowZ,2.1*build)
   }
   joint(root,hinge,3.3,2.2,bent?'2':light?'1':'0',bent?'4':light?'3':'2',axial?1:j);
   const flip=!axial&&side>0;
   const armor=light?null:{'4':'3','3':'2','2':'1','1':'0'};
   const high=bent&&(backhand?strike.p>.4&&flare>.32:rise>.32);
   const plate=high?(heavy?capRaisedHeavy:capRaised):(heavy?capLarge:capSmall);
   // Local flinches move the pauldron, never the elbow or wrist path.
   const px=rx?.local?R(rx.torsoX*.64)*(reflected?-1:1):0;
   const py=rx?.local?R(rx.torsoY*.64+rx.twist*j):0;
   // A curved plate recedes from the shoulder socket towards its rim.
   // Reveal the eye progressively as the shoulder rolls away.
   if(depth)along=(x,y)=>shoulderZ+3.95*build-
     Math.min(2.3*build,((x-ax)**2+(y-ay)**2)/(13*build));
   ink=plateInk;
   const left=root[0]+px+(flip?1:-1)*Math.floor(plate[0].length/2),top=ay+py-Math.floor(plate.length/2);
   stamp(plate,left,top,flip,armor);
   if(ram){
     // Paired swept horns tip forward with the shoulder girdle.
     ink=amber;
     const lock=motion?.id==='ram'&&!motion.reflected?
       ease((motion.t-.22)/.3)*(1-ease((motion.t-1.2)/.26)):0;
     const aim=(reflected?-1:1)*(dx*(6+7*lock)-dy*j*8);
     const side=aim<0?-1:1,X=Math.abs(aim),Y=-9+5*lock;
     const horn=(c,vs,edge)=>poly(c,vs.map((v,k)=>R(k%2?ay+py+v:root[0]+px+side*v)),edge);
     horn('A',[-3,0,-4,-4,-1,-6,X*.6,Y*.7,X,Y,X*.8,Y*.45,4,0,2,2],'#');
     horn('D',[-2,-3,0,-5,X*.6,Y*.7,X,Y+1,X*.65,Y*.48,2,-2]);
     horn(lock>.74?'F':'E',[-1,-4,0,-5,X*.6,Y*.7,X-1,Y+1,2,-3]);
     horn('2',[-3,-1,0,-4,5,-2,5,2,2,4,-3,1],'#');
     horn('B',[-3,-1,0,-3,5,-1,4,1,0,-1,-2,0]);
     horn('E',[-2,-1,0,-3,4,-1,0,-1]);
     horn('D',[1,1,4,2,2,3]);
     ink=plateInk
   }
   if(lineHeat&&!high){
     ink={};
     for(const {x,y,tone,hot} of seamDots){
       const from=plateInk[armor?.[tone]||tone];
       const ch=n=>R(mix(from>>n&255,hot>>n&255,lineHeat));
       ink.seam=ch(16)<<16|ch(8)<<8|ch(0);
       dot(R(left)+(flip?-x:x),R(top)+y,'seam')
     }
     ink=plateInk
   }
   if(high){
     // Leave the highlighted upper-arm plate visible between joint caps.
     const ux=hinge[0]-root[0],uy=hinge[1]-ay;
     segment(root,hinge,shoulderZ,elbowZ,2.12*build);
     line(root[0]+.43*ux,ay+.43*uy,root[0]+.79*ux,ay+.79*uy,'4')
   }
   ink=forearmInk;
   if(depth){
     const end=active||axial?12:11;
     const wrist=[hinge[0]+(reflected?-1:1)*Math.sin(angle)*length*end,
       hinge[1]+Math.cos(angle)*length*end];
     segment(hinge,wrist,elbowZ,wristZ,3.3*build)
   }
   gauntlet(hinge,reflected?-angle:angle,length,axial||near,light,active);
   along=null;reflectArm=false;ink=base
 }
 function gauntlet([ex,ey],angle,length,near,light,active){
   // In a head-on view, the fist may eclipse the elbow. Draw the end
   // face of the gauntlet rather than turning a flat strip through 180°.
   if((arc||gather)&&back&&length<.42*scale){
     // A receding forearm presents the armored elbow, not a front-facing fist.
     const face=local(ex,ey,scale);
     face('1',[-3,-1,-1,-3,2,-2,3,1,1,3,-2,2],'#');
     face('3',[-2,-1,-1,-2,1,-1,-1,1]);
     face('g',[1,-1,3,0,1,2]);
     face('l',[1,-1,2,0,1,1]);
     return
   }
   if(arc&&length<.36*scale){
     const cx=R(ex+Math.sin(angle)*length*8),cy=R(ey+Math.cos(angle)*length*8);
     const end=local(cx,cy,scale);
     end(light?'l':'g',[-4,-1,-2,-4,2,-3,4,0,2,3,-3,3],'#');
     end(light?'h':'o',[-3,-1,-1,-3,1,-3,0,1]);
     end('1',[-2,-1,0,-2,2,-1,2,2,-2,2],'#');
     end('3',[-2,-1,0,-1,0,1,-2,1]);
     return
   }
   const place=local(ex,ey,Math.cos(angle),Math.sin(angle));
   const a=(c,vs,edge)=>place(c,vs.map((v,i)=>v*(i%2?length:heavy?1.4:.83)),edge);
   const bright=light?'y':'o',mid=light?'l':'g',shade=light?'o':'b',dark=light?'g':'k';
   const len=near||backhand&&active||double&&u>.095&&u<.93?10:9;
   a('1',[-2,-2,1,-3,3,-1,3,3,2,len-1,0,len+2,-1,len-1,-3,len-2,-4,4],'#');
   a(light?'3':'2',[-3,-1,1,-2,-1,2,-3,3]);
   a('0',[1,-2,3,-4,3,1,1,3],'#');
   a('4',[1,-2,2,-3,2,0]);
   // The forearm grows out as two oblique, angular crystal planes.
   a(dark,[-3,3,0,1,1,-1,2,2,3,4,2,len-2,0,len,-3,len-3],'#');
   a(mid,[-2,3,0,1,1,-1,1,3,2,5,0,len-1,-2,len-3]);
   a(bright,[-2,3,1,1,1,4,0,len-1]);
   a(shade,[-3,4,-2,3,0,len-1,-3,len-3]);
   a(light?'h':'l',[-2,3,1,2,0,3]);
   a(light?'h':'l',[1,1,1,4,0,3]);
   a(shade,[-2,4,0,6,2,5,0,len-1]);
   a(mid,[-2,4,0,6,0,len-1]);
   if(active&&arc&&(strike?awake>.45:double?u>.105&&u<.894:u>.19&&u<.84)){
     a('1',[-3,len-2,0,len,2,len-2,3,len+1,2,len+2,-2,len+2,-3,len+1],'#');
     a('3',[-2,len-1,0,len+1,-2,len+1]);
     a('4',[1,len+1,2,len,2,len+1]);
     a(flare>.45?'h':bright,[-2,3,0,2,0,5]);
     if(flare>.8){a('h',[-2,4,1,6,0,9]);a('y',[1,1,2,5,0,6])}
   }else{
   a('0',[-3,len-2,0,len,1,len+1,-2,len+3,-2,len+1,-4,len],'#');
   a('3',[-3,len-1,-1,len,-2,len+1]);
   a('1',[1,len-2,2,len-2,2,len,1,len+2],'#');
   }
   a(dark,[2,5,3,4,3,8,1,len],'0');
   a(mid,[2,5,3,4,2,8]);
   if(cracks&&(length>.68||rx?.blocking&&length>.5)){
     const c=Math.cos(angle),s=Math.sin(angle);
     for(let i=0;i<cracks;i++){
       const [x,y]=armCrack[i];
       dot(R(ex+c*x+s*y*length),R(ey-s*x+c*y*length),crackInk(i))
     }
   }
 }
 // The larger skull has separate facets. The narrow edge on the far side
 // compresses when the eye turns to profile.
 function largeMask(cx,cy,lit){
   const bright=lit?'h':'y',mid=lit?'y':'l',low=lit?'z':'o';
   const shell=local(cx,cy);
   const u=face===2?-2:face===1?-1:0;
   shell('1',[-9,-1,-10,-5,-8,-5,-9,-10,-5,-8,-3,-6,0,-10,2,-7,5,-8,7,-5,9+u,0,7+u,5,2,7,-5,7,-10,3],'#');
   shell('4',[-9,-9,-6,-7,-5,-5,-7,-6]);
   shell('4',[-2,-7,0,-9,0,-6]);
   shell('3',[-9,-3,-7,-3,-6,-1,-8,-1]);
   shell(low,[-8,-4,-4,-7,-1,-7,-2,-10,3,-8,6+u,-6,10+u,-6,7+u,-3,10+u,-2,11+u,0,7+u,1,10+u,4,7+u,6,6+u,6,5+u,10,3,8,0,10,-3,10,-1,6,-6,8,-8,7,-7,4,-9,1],'#');
   shell(mid,[-7,-3,-4,-6,1,-6,0,-9,4,-7,5+u,-5,8+u,-5,6+u,-2,9+u,-1,9+u,0,6+u,1,8+u,4,5+u,5,4+u,8,3,7,-1,9,1,5,-5,6,-6,7,-4,2,-7,1]);
   shell(bright,[-6,-2,-3,-5,1,-5,0,-9,4,-6,5+u,-3,9+u,-1,5+u,1,7+u,4,4+u,4,3,6,-4,4]);
   shell('h',[-5,-4,0,-6,5+u,-3,-1,-3]);
   shell(low,[1,-8,4,-7,5+u,-4]);
   shell('h',[5+u,-1,9+u,-1,6+u,0]);
   shell(mid,[3,5,5+u,4,4+u,8]);
   shell(bright,[-3,4,2,5,-1,8,0,6,-5,6]);
   shell('g',[-7,2,-5,3,-7,6]);
   if(face===0){
     shell(mid,[-4,-6,-9,-6,-7,-3,-10,-1,-7,1,-9,4,-6,4,-5,6,-4,3],'#');
     shell(bright,[-5,-5,-7,-5,-6,-3,-9,-1,-5,0,-6,3,-4,4]);
   }else{
     shell('2',[-10,-5,-7,-6,-6,-3,-8,-3],'#');
     shell('3',[-9,-5,-7,-5,-7,-4]);
     shell('1',[-10,-2,-7,-2,-6,0,-8,0],'#');
   }
 }
 function mask(){
   if(back){
     const a=local(coreX,coreY,scale);
     a('2',[-6,1,-5,-4,-2,-6,1,-6,5,-4,6,2,3,5,-4,4],'#');
     a('3',[-5,-3,-2,-5,1,-5,4,-3,2,1,-4,0]);
     if(face===3){
       a('g',[1,-5,4,-5,7,-3,6,-2,8,0,5,0,6,3,3,5,3,0],'#');
       a('l',[2,-4,4,-4,6,-3,4,-1,5,1,4,3]);
     }
     return
   }
   const cx=coreX,cy=coreY;
   const lit=flare>.62;
   const iris=act==='idle'&&u>.41&&u<.56;
   if(heavy)largeMask(cx,cy,lit);
   else stamp(masks[face],cx-8,cy-8,false,lit?{y:'h',l:'y',g:'z',o:'z'}:null);
   for(let i=0;i<cracks;i++){
     const [x,y]=maskCracks[face][i];
     dot(cx-8+x,cy-8+y,crackInk(i))
   }
   const eyeX=heavy?[-6,-4,-2]:smallEyeX;
   if(gravity)ink=violetEye;
   stamp((heavy?largeEyes:eyes)[face],cx+eyeX[face],cy-(heavy?5:3),false,
     gravity?null:lit?{i:'h',u:'r',j:'w',v:'u',m:'z',p:'z'}:iris?{u:'j',j:'y'}:null);
   if(gravity){
     const x=cx+eyeX[face]+(face===2?3:4);
     stamp(['.D.','BFD','.D.'],x-1,cy)
   }
 }
 const spine=local(bodyX-R(1.4*chestTurn),bodyY,scale);
 function ridge(){
   const z=face===2?-1:0;
   for(const [x,y,k] of [[-4,-3,-2],[0,-4,0],[4,-3,1]]){
     const t=x+z;
     spine('1',[t-2,y+2,t+k,y-3,t+1,y,t+2,y+2],'#');
     spine('4',[t-1,y+1,t+k,y-2,t,y]);
   }
   spine('2',[-6,1,-5,-4,-1,-5,4,-4,5,1,1,2],'#');
   spine('g',[-5,-3,-2,-5,2,-4,4,-3,0,-2]);
   spine('l',[-4,-3,-1,-4,1,-4,0,-3])
 }
 plane=-1;
 leg(-1);leg(1);
 if(gravity){
   // A split crown closes around the core as the pull gathers.
   ink=amethyst;
   const focus=motion?.id==='gravity'?ease(motion.t/1.22)*(1-ease((motion.t-1.3)/.16)):0;
   const x=bodyX-R(dx*1.8),y=bodyY-7-R(3*focus);
   for(const j of [-1,1]){
     const k=j*(dy?1:.77)*(1-.15*focus);
     const vane=(c,vs,e)=>poly(c,vs.map((v,i)=>R(i%2?y+v:x+k*v)),e);
     vane('A',[8,2,10,-1,6,-5,4,-6,10,-5,13,-2,12,1],'#');
     vane('D',[6,-5,10,-4,12,-2,10,0,11,-2]);
     vane('E',[6,-5,10,-4,11,-3,9,-3])
   }
   stamp(['..#..','.#D#.','#BFE#','.#B#.','..#..'],x-2,y-6-inhale);
   ink=base
 }
 function drawMask(){
   if(rx?.down)ink=spent;
   mask();ink=base
 }
 // The back of the skull sits under the ridge; the eye is forward
 // of the sternum. Only the actual crossing part can cover either.
 if(back)drawMask();
 plane=.5*build;
 ink=plateInk;
 ridge();
 ink=base;
 const blocking=rx?.brace>.35;
 const behind=!depth&&blocking&&face===4;
 const paired=!depth&&axial;
 if(!depth&&(!paired||behind))arm(-1);
 if(behind)arm(1);
 plane=(back?3.1:2.15)*build;
 chest();
 if(back){
   if(depth){arm(-1);arm(1)}
   else if(!behind){if(paired)arm(-1);arm(1)}
   else{
     const [x,y]=shoulders(1);
     const plate=heavy?capLarge:capSmall;
     ink=plateInk;
     if(paired){
       const left=-x-Math.floor(plate[0].length/2),row=y-Math.floor(plate.length/2);
       stamp(plate,left,row);stamp(plate,-R(left),row,true)
     }else stamp(plate,x+Math.floor(plate[0].length/2),y-Math.floor(plate.length/2),true);
     ink=base
   }
 }else{
   if(!depth&&!blocking){if(paired)arm(-1);arm(1)}
   plane=3*scale;
   if(face>0){
     const r=local(coreX-6*scale,coreY-1,scale);
     r('4',[-3,-1,0,-5,2,-3,5,2,2,7,-1,6,-3,3],'0');
     r('6',[-3,-1,-1,-3,0,-2,1,-4,3,3,-2,1]);
     r('7',[-2,-1,0,-3,1,0,-2,0]);
     r('5',[-2,1,2,2,1,5]);
   }
   plane=(3.7+dy*6.3)*scale;
   drawMask();
   if(depth||blocking){if(depth||paired)arm(-1);arm(1)}
 }
 if(surface&&depth){
   // The effect tile and actor share an origin and texel pitch. Test the
   // actual fragment under each glint, including when the arm recrosses.
   const rootZ=strike?scale*(dy*strike.f+dx*strike.o):dy*sway;
   surface.visible=(x,y,z)=>{
     const col=O+x,row=B+y;
     return col<0||col>=W||row<0||row>=H||z/S>=rootZ+depth[row*W+col]
   }
 }
 const rgba=scratch?scratch.image.data.fill(0):new Uint8ClampedArray(W*H*4);
 const light=cap(sun)*.17,hitFlash=cap(flash)*.85;
 const pigment=surface?.arena&&Pigment.brush(pix,W,O,B,sun,true,surface.illumination);
 for(let i=0;i<pix.length;i++){
   let c=pix[i]; if(!c)continue;
   let x=i%W-O,y=(i/W|0)-B;
   if(dying&&u>.45){
     const keep=1-ease((u-.45)/.53);
     const hash=(((x*71+y*113+x*y*17)%37+37)%37)/37;
     if(hash>keep)continue
   }
   if(pigment)c=pigment(i,c);
   const blink=c>>24?hitFlash*.25:hitFlash;
   let r=(c>>16)&255,g=(c>>8)&255,b=c&255;
   // Ambient light is already restricted to the silhouette. Damage flash
   // and the crystal's own charge animation are independent of daylight.
   const k=pigment?0:(g<36?.19:g>155?.34:1)*light*(c>>24?1-power:1);
   rgba[4*i]=mix(r+(r+22)*k,255,blink);
   rgba[4*i+1]=mix(g+(g+19)*k,253,blink);
   rgba[4*i+2]=mix(b+(b+19)*k,235,blink);
   rgba[4*i+3]=255
 }
 if(power)glow(rgba,W,H,power,pix);
 return rgba
}
function draw(g,x,y,d=4,act='idle',phase=0,sun=0,flash=0,variant='plain',motion=null,reaction=null,arena=false,prepared=null){
 const surface=prepared||{arena};
 const slot=surface.slot??0;
 const source=tiles[slot]??=makeTile();
 if(surface.rgba)source.image.data.set(surface.rgba);
 else raster(d,act,phase,sun,flash,variant,motion,reaction,surface,source);
 source.ctx.putImageData(source.image,0,0);
 g.save();g.imageSmoothingEnabled=false;
 if(arena&&Rooftop.enabled)Rooftop.castActor(g,x,y,source.image.data,W,O,B,surface.lift);
 if(arena&&Stream.enabled)Stream.reflect(g,x,y,clock,source.ctx.canvas,O,B,S);
 g.translate(R(x),R(y));g.drawImage(source.ctx.canvas,-O*S,-B*S,W*S,H*S);g.restore();
 return surface.visible
}
return {kind:'ethereal',hammer,charge,glow,jabTip,strikeTip,jadeCore,get form(){return form},setForm,W,H,O,B,ready,raster,draw};
})();
