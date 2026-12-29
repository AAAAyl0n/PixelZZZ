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
function chargeLevel(t){
 const rise=ease(t/.125),release=1-ease((t-hammer.contact(true))/.058);
 const highlight=.84+.16*ease((t-.10)/.235)*(.5+.5*Math.cos((t-.462)*32));
 return rise*highlight*release
}
function spikeInk(level){
 if(!level)return C;
 const palette={};
 for(const key in hot){
   const channel=n=>R(mix(C[key]>>n&255,hot[key]>>n&255,level));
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
     rgba[j]=charge.l>>16;rgba[j+1]=charge.l>>8&255;rgba[j+2]=charge.l&255;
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
 [.075,     -19,   51,    20,    25,       20, 22, 18, 14],
 [.157,       8,   72,    26,    30,        5, 38, 23, 23],
 [.237,      61,   74,    30,    32,       -4, 49, 25, 27],
 [.312,     108,   62,    25,    24,       -5, 49, 26, 24],
 [.392,     118,   64,    16,    16,        1, 44, 24, 26],
 [.471,     123,   65,    15,    16,        2, 42, 24, 25],
 [.508,     126,   68,    15,    18,       -2, 39, 22, 23],
 [.545,     115,   65,    16,    20,      -11, 34, 20, 21],
 [.574,      89,   57,    12,    24,      -29, 30, 19, 18],
 [.601,      47,   40,     5,    30,      -43, 23, 20, 15],
 [.620,      19,   33,    -1,    34,      -48, 20, 21, 15],
 [.692,      19,   33,    -1,    34,      -49, 21, 21, 15],
 [.742,      19,   33,    -1,    34,      -40, 22, 21, 15],
 [.795,      11,   47,     4,    37,      -28, 23, 22, 17],
 [.868,      -8,   60,    14,    36,       -8, 25, 20, 18],
 [.945,     -18,   48,    18,    27,       18, 15, 17, 14],
 [1,        -22,   38,    16,    20,       26,  7, 16,  4]
];
// Separate heavy strike. The elbows open OUT as the fists approach
// each other. Both shoulders pitch forward on the same beat. The arms
// stay braced through the first part of recovery while the hips settle.
const doubleHammerKeys=[
 // time   near lift/bend/flare/plane   far lift/bend/flare/plane
 [0,       -22,38,16,20,       26, 7,16, 4],
 [.058,    -24,54,23,29,       12,29,22,17],
 [.116,    -12,78,31,46,        1,65,32,40],
 [.180,     25,84,32,44,       30,82,32,43],
 [.245,     73,76,28,40,       73,76,28,40],
 [.310,    114,64,20,38,      114,64,20,38],
 [.383,    135,54,14,38,      135,54,14,38],
 [.448,    139,54,14,39,      139,54,14,39],
 [.497,    139,55,14,39,      139,55,14,39],
 [.524,    141,59,15,40,      141,59,15,40],
 [.548,    134,65,16,40,      134,65,16,40],
 [.565,    110,65,17,40,      110,65,17,40],
 [.580,     78,54,14,37,       78,54,14,37],
 [.592,     43,42, 6,32,       43,42, 6,32],
 [.600,     18,42, 3,33,       18,42, 3,33],
 [.746,     18,42, 3,33,       18,42, 3,33],
 [.793,     11,52, 8,36,       11,52, 8,36],
 [.852,     -2,64,18,40,       -2,64,18,40],
 [.906,    -18,58,23,35,       -8,51,21,33],
 [.962,    -25,39,18,22,       19,17,17, 9],
 [1,       -22,38,16,20,       26, 7,16, 4]
];
const hammer={
 contact:big=>big?.60:.62,seconds:big=>big?2.30:1.28,reach:big=>big?79:62,
 // Half the distance between the two knuckles in the ground plane.
 spacing:5.25,
 knuckles(dx,dy){return [-dy*this.spacing-(Math.abs(dy)<.01?2.65:0),.78*dx*this.spacing]}
};
// A monotone cubic does not overshoot a flexion limit or bounce through
// either of the two holds, even at the 60 Hz samples near the strike.
function hingeAngles(t,offset,p){
 let k=0;while(k+2<p.length&&t>p[k+1][0])k++;
 const a=p[k],b=p[k+1],dur=b[0]-a[0],u=cap((t-a[0])/dur);
 const slope=(i,j)=>{
   if(!i||i===p.length-1)return 0;
   const before=(p[i][j]-p[i-1][j])/(p[i][0]-p[i-1][0]);
   const after=(p[i+1][j]-p[i][j])/(p[i+1][0]-p[i][0]);
   return before*after>0?2*before*after/(before+after):0
 };
 const angle=j=>mix(a[j],b[j],ease(u))+dur*u*(1-u)*((1-u)*slope(k,j)-u*slope(k+1,j));
 return [1,2,3,4].map(j=>angle(j+offset)*pi/180)
}
function limb(t,big,lead=true){
 const [a,b,s,r]=hingeAngles(t,lead?0:4,big?doubleHammerKeys:hammerKeys);
 const sin=Math.sin,cos=Math.cos;
 const axis=[sin(a)*cos(s),sin(s),cos(a)*cos(s)];
 // The perpendicular basis transports the elbow's bending direction as
 // the shoulder lifts. Only positive flexion rotates the distal segment.
 const pole=[cos(a)*cos(r)+sin(a)*sin(s)*sin(r),-cos(s)*sin(r),
             -sin(a)*cos(r)+cos(a)*sin(s)*sin(r)];
 const upper=axis.map(q=>q*(big?11.7:9.2));
 const lower=axis.map((q,i)=>(q*cos(b)+pole[i]*sin(b))*(big?16.5:12.6));
 return {upper,lower,bend:b}
}
const planted=[limb(hammer.contact(false),false),limb(hammer.contact(true),true)].map(({upper,lower})=>upper.map((n,i)=>n+lower[i]));
const ready=Promise.resolve();
const tile=document.createElement('canvas');tile.width=W;tile.height=H;
const ctx=tile.getContext('2d');
function raster(d=4,act='idle',phase=0,sun=0,flash=0,variant='plain'){
 d=(d+8)%8;
 const face=[2,1,0,1,2,3,4,3][d],back=face>2,mirror=d===3||d===4||d===5;
 const dx=[0,.71,1,.71,0][face],dy=[1,.71,0,-.71,-1][face];
 const heavy=form==='heavy',scale=heavy?1.38:1,build=heavy?1.35:.83;
 const pix=new Uint32Array(W*H);
 let ink=C,reflectArm=false;
 function dot(x,y,c){
   if(reflectArm)x=-x;
   x=O+(mirror?-1-x:x);y+=B;
   if(x>=0&&x<W&&y>=0&&y<H)pix[y*W+x]=ink[c]||0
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
 const hit=act==='hit',swing=act==='attack',dying=act==='death',moving=act==='run';
 const u=cap(phase),beat=u*2*pi,breath=act==='idle'?Math.cos(beat):0;
 const inhale=breath>.27?1:0;
 const recoil=hit?ease(u/.14)*(1-ease((u-.19)/.78)):0;
 const key=(t,span)=>swing?ease((u-t)/span):0;
 const double=heavy&&swing;
 const power=double&&variant==='spike'?chargeLevel(u):0;
 const forearmInk=spikeInk(power);
 const dip=double?key(0,.11)-key(.118,.175):key(0,.095)-key(.098,.15);
 const load=double?key(.03,.23)-key(.476,.101):key(.07,.245)-key(.49,.103);
 const turn=double?key(.128,.25)-key(.501,.073):key(.12,.195)-key(.475,.108);
 const rise=double?key(.131,.25)-key(.51,.078):key(.17,.19)-key(.494,.104);
 const sling=double?key(.49,.108)-key(.767,.178):key(.47,.135)-key(.752,.21);
 const press=double?key(.551,.052)-key(.767,.187):key(.566,.058)-key(.735,.235);
 const punch=double?key(.593,.026)-key(.626,.052)+.37*(key(.68,.03)-key(.715,.06)):key(.606,.016)-key(.656,.082);
 const flare=double?key(.25,.164)-key(.56,.042):key(.22,.15)-key(.57,.05);
 const arc=swing?limb(u,heavy):null;
 // At either end of the facing axis there is no foreshortened far arm.
 // The stagger in a profile wind-up should not stagger a frontal slam.
 const axial=dx===0;
 const guard=double&&axial?arc:swing?limb(u,heavy,false):null;
 const plantArm=double?key(.529,.071)-key(.746,.131):key(.514,.106)-key(.742,.142);
 const awake=double?key(0,.075)-key(.918,.082):key(0,.105)-key(.89,.11);
 // Body-space to sprite-space projection. Depth can shorten a bone
 // but never reverses the hinge or rotates the hand on its own.
 const project=([f,o,z],side)=>[dx*f-dy*o*side,z*(1-.07*dy*dy)+dy*f*.66+dx*o*side*.33];
 // Give the far fist its own silhouette in profile. Both ground pins
 // are symmetric around the hit point, including in mirrored views.
 const profile=face===2?1:0;
 function anchor(j){
   const [x,y]=project(planted[+heavy],j);
   const [ox,oy]=double?hammer.knuckles(dx,dy):[-dy*2.3*scale,0];
   return [dx*hammer.reach(heavy)/S-x+ox*j,dy*.78*hammer.reach(heavy)/S-y+oy*j]
 }
 const contactShoulder=anchor(1);
 const contactHeight=double?(contactShoulder[1]+anchor(-1)[1])*.5:contactShoulder[1];
 const fall=dying?ease((u-.07)/.69):0;
 const step=moving?Math.sin(beat):0,bounce=moving?R(1.9*Math.abs(step)):0;
 const sway=(double?-2.65*turn+3.95*sling+2.2*press+.72*punch:-2*recoil-3.2*turn+3.9*sling+1.3*press+1.9*fall)*scale;
 const liftSpine=(face===0||face===4)?1:0;
 const shoulderHeight=liftSpine+(heavy?31-(face===1?1:0):25);
 const weight=double?-1.45*load+1.8*sling+.96*press:-2*load+2.45*sling+press;
 const pelvisX=R(-dx*1.5*scale+dx*weight*scale+dx*(fall-recoil*.9)+(double?0:dy*(turn-press))),
       pelvisY=-(heavy?12:11)-bounce+R(double?2.3*dip-1.2*rise+2.15*press+1.3*punch:1.7*dip-rise+1.9*press+1.2*punch+6*fall);
 const topX=R(dx*sway+step*dy+(double?0:dy*(turn*1.75-press*1.45))),
       idleY=-shoulderHeight-inhale-bounce+R(double?4.1*dip-3.35*rise+5.4*sling+3.6*press:(dip*2.3-rise*1.7+sling*2.3+press*4.1+punch*.85)*scale-recoil*1.4+(heavy?21:17)*fall),
       topY=R(mix(idleY,contactHeight-scale*(double?1.6-2.55*punch+.5*dy:2.35-1.26*punch+.55*dy),plantArm));
 const coreX=topX+R([0,5,8,5,0][face]*scale)+R(dx*(press*(double?-3.3:1.3)-turn*1.4-recoil+fall*2)+(double?0:dy*(turn*1.3+press))),
       coreY=topY+R([2,3,3,0,-1][face]*scale)+R((double?.25*press+1.65*punch-2.35*rise:1.35*press-.9*rise)+dy*sway*.47);
 const lead=1;
 function leg(j){
   const near=j>0,w=j*step;
   // Feet pass underneath the hip on a stride. The staggered idle
   // stance would otherwise keep one leg planted ahead of the other.
   const spread=moving?(face===2?.45:0):face===2?4.15:dy>0?-1.4:1.4;
   const stride=double?key(.045,.12)-key(.85,.125):key(.29,.23)-key(.816,.162);
   const plant=double?(j===lead?stride*2.5:-stride*.94):j===lead?stride*3.35:-.62*load;
   const f=(w*5.4+j*spread+plant)*scale;
   const lift=moving?Math.max(0,Math.cos(beat)*j)*2.8:double?(j===lead?1.75*(key(.04,.054)-key(.094,.07)+key(.849,.046)-key(.905,.07)):0):j===lead?2.3*(key(.26,.128)-key(.388,.13)):sling*1.3;
   const ankle=[R(-1.65*dx*scale-j*dy*(double?7.45+stride*1.83:heavy?7.45:4.28)+dx*f+dx*fall*2.4),R(-1+dx*j+dy*(w*1.65+plant*.67)-lift)];
   const hip=[pelvisX-j*dy*2.8*build,pelvisY-.5+j*dx*.65];
   const knee=[R((ankle[0]+hip[0])*.5+dx*(2.1+1.2*load+fall*2)*scale-dy*j*1.33*build),
      R((hip[1]+ankle[1])*.5-.85+dy*(1.35-load)-lift*.52)];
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
   poly('1',[x-2*s,y-1,x+1*s,y-1,x+3*s,y+1,x+3*s,y+2,x-2*s,y+2],'#');
   line(x-1*s,y,x+1*s,y,shade?'3':'2');
   dot(x+2*s,y+1,'4');dot(x,y+1,'3');dot(x+1*s,y+2,'#');dot(x+3*s,y+2,'#')
 }
 function chest(){
   const x=topX,y=topY,p=(pelvisX-x)/build,q=(pelvisY-y)/scale;
   const a=(c,vs,edge)=>poly(c,vs.map((v,i)=>R(i%2?y+v*scale:x+v*build)),edge);
   a('1',[p-4,q,p-3,q-5,-7,5,-8,-1,-3,-4,4,-4,8,0,7,5,p+3,q-4,p+4,q,p,q+2],'#');
   a('2',[p-3,q-1,p-2,q-7,2,4,p+3,q-3,p+1,q+1]);
   a('3',[p-2,q-6,p+2,q-5,p-1,q-2]);
   a('0',[-6,2,6,3,p+3,q-5,p,q-4,p-3,q-5],'#');
   a('2',[-6,1,6,-2,5,4,p,6,-6,3],'0');
   line(pelvisX-R(3*build),pelvisY-3,pelvisX,pelvisY-1,'0');
   line(pelvisX+1,pelvisY-1,pelvisX+R(3*build),pelvisY-2,'0');
   if(!back)stamp(collar,coreX-6-dx*6.4,coreY-5);
   else{
     if(heavy)stamp(backLarge,x-10,y-8);else stamp(rear,x-7,y-6);
     a('3',[-4,3,0,5,4,3,2,6,0,7,-3,5],'0');
     a('g',[-1,4,1,4,0,6])
   }
 }
 function shoulders(j){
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
   const light=near||face===0||face===4;
   const shoulder=shoulders(j),[ax,ay]=shoulder;
   const active=double||j===lead,xdir=face===2?(near?-1:1):-dy*j;
   const reflected=axial&&xdir>0;
   const roundX=x=>reflected?-R(-x):R(x);
   const elbow=[roundX(ax+xdir*(3.0*build+1.6*recoil+fall*3)-dx*step*j*2.3*scale+dx*(near?-1.1:heavy&&profile?-.92:2)*scale),
     R(ay+(heavy?9.4:8.45)-dy*step*j*.98*scale+.57*recoil+(breath<-.45?.66:0)-4.4*fall*scale)];
   const axis=dx*(.36+.13*step*j)+xdir*.095-.22*dx*recoil+.64*fall*xdir;
   let angle=axis,length=heavy?1.4:1.05;
   if(arc){
     const bones=j===lead?arc:guard;
     const [ux,uy]=project(bones.upper,j),[fx,fy]=project(bones.lower,j);
     const ex=mix(elbow[0],ax+ux,awake),ey=mix(elbow[1],ay+uy,awake);
     elbow[0]=roundX(ex);elbow[1]=R(ey);
     const end=active||axial?12:11;
     const wx=mix(end*length*Math.sin(axis),fx,awake);
     const wy=mix(end*length*Math.cos(axis),fy,awake);
     angle=Math.atan2(wx,wy);
     length=Math.hypot(wx,wy)/end;
   }
   const bent=active&&arc&&u>.13&&u<.91;
   // Keep world joints and strike pins untouched. Paint in the left
   // gauntlet's coordinates and mirror whole texels after scan conversion.
   // This also mirrors the thumb, facets and highlights in a one-arm swing.
   const root=reflected?[-ax,ay]:shoulder;
   const hinge=reflected?[-elbow[0],elbow[1]]:elbow;
   reflectArm=reflected;
   joint(root,hinge,3.3,2.2,bent?'2':light?'1':'0',bent?'4':light?'3':'2',axial?1:j);
   const flip=!axial&&side>0;
   const armor=light?null:{'4':'3','3':'2','2':'1','1':'0'};
   const high=bent&&rise>.32;
   const plate=high?(heavy?capRaisedHeavy:capRaised):(heavy?capLarge:capSmall);
   stamp(plate,root[0]+(flip?1:-1)*Math.floor(plate[0].length/2),ay-Math.floor(plate.length/2),flip,armor);
   if(high){
     // Leave the highlighted upper-arm plate visible between joint caps.
     const ux=hinge[0]-root[0],uy=hinge[1]-ay;
     line(root[0]+.43*ux,ay+.43*uy,root[0]+.79*ux,ay+.79*uy,'4')
   }
   ink=forearmInk;
   gauntlet(hinge,reflected?-angle:angle,length,axial||near,light,active);
   reflectArm=false;ink=C
 }
 function gauntlet([ex,ey],angle,length,near,light,active){
   // In a head-on view, the fist may eclipse the elbow. Draw the end
   // face of the gauntlet rather than turning a flat strip through 180°.
   if(arc&&back&&length<.42*scale){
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
   const len=near||double&&u>.095&&u<.93?10:9;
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
   if(active&&arc&&(double?u>.105&&u<.894:u>.19&&u<.84)){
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
   const eyeX=heavy?[-6,-4,-2]:[-4,-3,-2];
   stamp((heavy?largeEyes:eyes)[face],cx+eyeX[face],cy-(heavy?5:3),false,
     lit?{i:'h',u:'r',j:'w',v:'u',m:'z',p:'z'}:iris?{u:'j',j:'y'}:null)
 }
 const spine=local(topX,topY,scale);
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
 leg(-1);leg(1);
 if(back)mask();
 ridge();
 // When facing the camera both gauntlets pass in front of the core.
 const behind=arc&&face===4&&u>.104&&u<.913;
 const close=arc&&u>.113&&u<.931;
 const paired=axial&&(double||!close);
 if(!paired||behind)arm(-1);
 if(behind)arm(1);
 chest();
 if(back){
   if(!behind){if(paired)arm(-1);arm(1)}
   else{
     const [x,y]=shoulders(1);
     const plate=heavy?capLarge:capSmall;
     if(paired){
       const left=-x-Math.floor(plate[0].length/2),row=y-Math.floor(plate.length/2);
       stamp(plate,left,row);stamp(plate,-R(left),row,true)
     }else stamp(plate,x+Math.floor(plate[0].length/2),y-Math.floor(plate.length/2),true)
   }
 }else{
   if(!close){if(paired)arm(-1);arm(1)}
   if(face>0){
     const r=local(coreX-6*scale,coreY-1,scale);
     r('4',[-3,-1,0,-5,2,-3,5,2,2,7,-1,6,-3,3],'0');
     r('6',[-3,-1,-1,-3,0,-2,1,-4,3,3,-2,1]);
     r('7',[-2,-1,0,-3,1,0,-2,0]);
     r('5',[-2,1,2,2,1,5]);
   }
   mask();
   if(close){if(paired)arm(-1);arm(1)}
 }
 const rgba=new Uint8ClampedArray(W*H*4);
 const light=cap(sun)*.17,hitFlash=cap(flash)*.85;
 for(let i=0;i<pix.length;i++){
   const c=pix[i]; if(!c)continue;
   let x=i%W-O,y=(i/W|0)-B;
   if(dying&&u>.45){
     const keep=1-ease((u-.45)/.53);
     const hash=(((x*71+y*113+x*y*17)%37+37)%37)/37;
     if(hash>keep)continue
   }
   const blink=c>>24?hitFlash*.25:hitFlash;
   const r=(c>>16)&255,g=(c>>8)&255,b=c&255;
   const k=(g<36?.19:g>155?.34:1)*light*(c>>24?1-power:1);
   rgba[4*i]=mix(r+(r+22)*k,255,blink);
   rgba[4*i+1]=mix(g+(g+19)*k,253,blink);
   rgba[4*i+2]=mix(b+(b+19)*k,235,blink);
   rgba[4*i+3]=255
 }
 if(power)glow(rgba,W,H,power,pix);
 return rgba
}
function draw(g,x,y,d=4,act='idle',phase=0,sun=0,flash=0,variant='plain'){
 const pixels=raster(d,act,phase,sun,flash,variant);
 ctx.putImageData(new ImageData(pixels,W,H),0,0);
 g.save();g.imageSmoothingEnabled=false;
 g.translate(R(x),R(y));g.drawImage(tile,-O*S,-B*S,W*S,H*S);g.restore();
}
return {kind:'ethereal',hammer,charge,glow,get form(){return form},setForm,W,H,O,B,ready,raster,draw};
})();
