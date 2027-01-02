// Orthographic roof model. X is screen-right, Y is ground depth and Z is
// world height. Deck plans store projected edge coordinates. Bake the fixed view once at sprite resolution.
const RoofDeck=(()=>{
 const L=-212,T=-216,W=640,H=700;
 const {min,max,cos,sin,round,floor,abs,ceil}=Math;
 const {depth,rise,at,shadow:cast}=RoofProjection;
 const iron='#30343c',black='#22262f',steel='#565b60',nickel='#898982',edge='#d3c8aa',yellow='#e8a23b';
 const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))};
 function line(g,x,y,X,Y,c,w=1,h=w){
   const n=max(1,ceil(abs(X-x)),ceil(abs(Y-y)));
   for(let i=0;i<=n;i++)rect(g,x+(X-x)*i/n,y+(Y-y)*i/n,w,h,c)
 }
 function sheet(){
   const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
   const g=canvas.getContext('2d',{willReadFrequently:true});
   g.translate(-L,-T);g.imageSmoothingEnabled=false;return g
 }
 function build(props){
   let seed=71281;
   const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
   const rn=n=>floor(n*rand());
   const base=sheet(),floorMap=sheet(),shadow=sheet(),back=sheet(),front=sheet();
   let g=base;
   const box=(...args)=>rect(g,...args),bar=(...args)=>line(g,...args);
   const sh=(x,y,X,Y,w=1,h=w)=>line(shadow,x,y,X,Y,black,w,h);
   // The two projections of a vertical spar land on the same lattice.
   const beam=(x,y,z,X,Y,Z,c,w=1,h=w)=>{
     const a=[x,y/depth,z],b=[X,Y/depth,Z];
     bar(...at(...a),...at(...b),c,w,h);
     sh(...cast(...a),...cast(...b),w,h)
   };
   function stripes(x,y,w,h,down=false){
     box(x,y,w,h,iron);
     for(let j=0;j<h;j++)for(let i=0;i<w;i++)
       if((i+j)%10<5)box(x+i,y+j,1,1,(down?i:j)===0?'#f8c95d':'#d68b2d')
   }
   function conduit(x,y,n){
     for(const [j,c] of [black,'#84624b','#b5875a','#e5b071','#8c684c','#5a4940',iron].entries())box(x,y+j,n,1,c);
     for(let u=x+7;u<x+n-3;u+=28){box(u,y-1,4,9,black);box(u+1,y,2,5,nickel);box(u+1,y,2,1,edge)}
   }
   function vent(x,y,w,h){
     box(x-2,y-2,w+4,h+4,'#9e998a');box(x-2,y-2,w+4,1,edge);
     box(x-1,y-1,w+2,h+2,steel);box(x,y,w,h,black);
     for(let i=2;i<w-1;i+=3)box(x+i,y+1,1,h-1,steel);
     for(let j=4;j<h-1;j+=6)box(x,y+j,w,1,'#44484b');
     for(let i=21;i<w-3;i+=22){box(x+i,y,2,h,'#75746e');box(x+i,y,1,h,nickel)}
     box(x,y+h,w,1,'#bbb5a5')
   }
   // Exposed parapets, ducts, pipes and the storeys beneath the decks.
   function wall(x,y,w,h,n){
     box(x,y,w,h,'#52535a');
     for(let i=x;i<x+w;i+=42){
       const len=min(42,w+x-i);
       box(i,y,len-2,h,['#626164','#56585e','#656365'][rn(3)]);
       box(i,y,2,h,'#777271');box(i+2,y,1,h,'#45494f');
       for(let j=18;j+23<h;j+=35){
         if(len<15)continue;
         box(i+5,y+j,len-10,21,black);box(i+6,y+j+3,len-12,17,'#323943');
         for(let u=i+6;u<i+len-8;u+=8){
           if(rn(8)===1)box(u,y+j+3,min(7,i+len-u-6),15,'#4c5058');
           box(u,y+j+2,1,17,'#676567')
         }
         box(i+4,y+j+20,len-8,1,nickel);box(i+4,y+j+21,len-8,2,iron)
       }
     }
     box(x,y,w,15,'#1d2230ae');box(x,y,w,8,black);
     box(x,y+2,w,2,'#705441');box(x,y+3,w,1,'#aa7351');
     for(let i=2;i<w-2;i+=21){box(x+i,y,4,12,iron);box(x+i+2,y,1,10,steel)}
     if(n)conduit(x+1,y+11,w-2);
     // Disappear into the lower haze before the next block comes into view.
     for(let j=0;j<h;j++){
       box(x,y+j,w,1,'rgba(165,179,183,'+min(.9,.008*j)+')');
       if(j>h*.54){
         g.globalCompositeOperation='destination-out';
         box(x,y+j,w,1,'rgba(0,0,0,'+(j-h*.54)/(.46*h)+')');
         g.globalCompositeOperation='source-over'
       }
     }
   }
   wall(-150,118,142,195,true);wall(0,218,56,162);wall(276,218,68,162,true);wall(56,308,220,162,true);
   for(const [x,y,w,h] of [[-10,-34,74,35],[284,-32,90,34],[-181,9,33,101],[-151,-19,118,27],[344,75,34,72],[275,218,69,27],[276,245,42,54],[-30,195,30,25]]){
     box(x-1,y-1,w+2,h+3,black);box(x,y,w,h,steel);
     vent(x+2,y+2,w-4,h-4);
     box(x,y+h,w,5,iron);box(x,y+h,w,1,nickel)
   }
   // Large, low-contrast concrete castings. Clusters of chipped paint
   // follow their edges, leaving the centre of each slab legible.
   g=floorMap;
   function slab(x,y,w,h,dark){
     const fill=dark?['#777675','#787879','#81807b','#797877']:['#aaa492','#b2ab99','#b7af9c','#afa998','#b6ae9c'];
     box(x,y,w,h,fill[rn(fill.length)]);
     box(x,y,w,1,dark?'#4f5155':'#837d71');box(x,y,1,h,dark?'#525356':'#8d8679');
     box(x+1,y+1,w-1,1,'#ffe8bb47');box(x+w-1,y+1,1,h-1,'#ffefd127');
     for(let i=0;i<8;i++){
       const a=x+rn(w-7),b=y+1+(i%3===0?rn(3):rn(h-2));
       box(a,b,2+rn(6),1+rn(2),rn(2)?'#52494110':'#fff4dd0d')
     }
     if(w<21||h<19)return;
     for(const a of [x+3,x+w-4])for(const b of [y+3,y+h-4]){
       box(a,b,2,1,'#37353759');box(a,b+1,2,1,'#fff4c460')
     }
   }
   function platform(bounds,w,h,dim=false){
     const [x,y,r,b]=bounds;
     for(let v=y;v<b;v+=h)for(let u=x;u<r-3;u+=w)
       slab(u,v,r-u<=w+3?r-u:w,min(h,b-v),dim);
     box(x,y,r-x,3,iron);box(x,y+3,r-x,1,nickel);
     for(const a of [x,r-5]){
       box(a,y,5,b-y,iron);box(a+1,y,3,b-y,steel);box(a+2,y,1,b-y,nickel)
     }
     box(x,b-3,r-x,3,black);box(x,b-4,r-x,1,edge)
   }
   const {main,north,south,west}=RoofPath.rects;
   const tile=(bounds,w,dim)=>platform(bounds,w,round(w*depth),dim);
   tile(main,57);tile(north,55);tile(south,55,true);
   tile(west,48,true);slab(-150,112,36,36,true);
   function track(x,y,len,vertical=false){
     const colors=['#dbccae','#716859','#39393c','#514e49','#917254','#c89c62','#57534e','#413f40','#cabc9f'];
     for(const [i,c] of colors.entries()){
       if(vertical)box(x+i,y,1,len,c);else box(x,y+i,len,1,c)
     }
     for(let i=6;i<len-4;i+=25){
       if(vertical)box(x+1,y+i,7,2,steel);else box(x+i,y+1,2,7,steel)
     }
   }
   // Recessed rails, patch plates and two long service trenches.
   track(5,121,334);track(63,0,121,true);track(276,0,121,true);
   track(86,130,85,true);track(249,130,85,true);
   for(const x of [16,286])for(const y of [10,26])vent(x,y,42,11);
   for(const y of [149,174])vent(282,y,50,17);
   for(let j=0;j<3;j++)vent(-138,34+j*13,43,9);
   for(const x of [76,244])vent(x,-83,27,10);
   for(const x of [69,212])vent(x,279,52,12);
   for(const [x,y,w,h] of [[19,75,32,14],[242,93,29,15],[171,162,39,17],[-70,77,38,16],[86,-48,23,12],[83,257,25,12]]){
     slab(x,y,w,h,true);box(x+1,y+1,w-2,1,edge);box(x,y+h,w,2,'#51494285')
   }
   // Paint in the ground plane. Circles, letters and lane markings all
   // foreshorten with the concrete instead of facing the viewer.
   function paint(x,y,w,h,c='#f9edcd99'){
     box(x,y,w,h,c);
     for(let i=0;i<w*h/19;i++)box(x+rn(w),y+rn(h),rn(3)+1,1,'#afa59099')
   }
   function stencil(x,y,n,k,c){
     const glyphs={0:[14,27,27,27,27,27,14],7:[31,31,3,6,12,12,12],2:[30,3,3,14,24,24,31],H:[17,17,17,31,17,17,17]};
     for(const letter of n){
       glyphs[letter].forEach((row,j)=>{
         for(let i=0;i<5;i++)if(row&(16>>i))paint(x+k*i,y+j*k*depth,k,k*depth,c)
       });
       x+=k*6
     }
   }
   function circle(x,y,r,band,c,gaps=false){
     const h=round(r*depth);
     for(let j=-h;j<=h;j++)for(let i=-r;i<=r;i++){
       const d=i*i+(j/depth)**2;
       if(d>r*r||d<(r-band)**2)continue;
       if(gaps&&(abs(i)<6||abs(j)<3||rn(10)===0))continue;
       box(x+i,y+j,1,1,c)
     }
   }
   function hatch(x,y){
     circle(x,y+1,17,17,'#e1d1a8');
     circle(x,y,17,17,'#504e4b');circle(x,y,15,15,'#827b6e');
     circle(x,y,13,2,'#5b5853');
     for(let i=-8;i<=8;i+=4)box(x+i-1,y-2,2,5,'#474750');
     box(x-9,y+3,18,1,'#a09582')
   }
   // The old helipad and a worn marking around the hoist in the middle.
   circle(174,-56,58,5,'#fff2cfbd');stencil(154,-70,'H',8,'#fff2cfcb');
   circle(174,65,78,4,'#ffefd48c',true);
   circle(174,65,71,1,'#fff1ce73',true);
   for(const x of [91,245])paint(x,64,12,2);
   hatch(301,71);hatch(124,161);hatch(-47,32);
   stencil(16,51,'07',4,'#f9edcbbe');paint(16,68,43,1);paint(16,71,12,1);
   stencil(-82,46,'02',4,'#f3d386a6');
   for(const x of [79,267])for(let y=6;y<120;y+=10)paint(x,y,2,6,'#f5c365b9');
   for(const x of [95,229])for(const y of [13,99]){
     paint(x,y===13?y:y+9,22,1);paint(x===95?x:x+20,y,2,10)
   }
   for(let j=0;j<2;j++)for(let i=-9;i<=9;i++){
     box(174+i,6+floor(abs(i)*.42)+j*5,1,2,'#ffefc8ae');
     box(-89+floor(abs(i)*1.2)+j*9,95+round(i*depth),4,1,'#e6a53e')
   }
   for(const a of [9,330])for(const y of [46,135])stripes(a,y,4,13,true);
   for(const x of [12,291])stripes(x,209,40,4);
   // Box girder returns on either side of each change of elevation.
   // The projecting flange and shadow at the toe reveal the height.
   function riser(x,y,w,h){
     box(x,y,w,h,black);box(x,y+2,w,h-5,iron);
     box(x,y+4,w,h-8,'#47474a');box(x,y+3,w,3,'#39373a');
     box(x,y-2,w,3,steel);box(x,y-2,w,1,edge);
     box(x,y+h-3,w,2,steel);box(x,y+h-3,w,1,nickel);
     for(const i of [x,x+w-6]){
       box(i,y,6,h-1,black);box(i+1,y,4,h-2,steel);box(i+4,y,1,h-3,nickel);
       box(i,y+1,6,2,nickel);box(i,y+h-4,6,2,nickel)
     }
     for(let i=x+8;i<x+w-9;i+=5)box(i,y+7,3,h-13,iron);
     for(let j=0;j<6;j++)rect(shadow,x-j*2,y+h+j,w,1,'rgba(0,0,0,'+(.76-.12*j)+')')
   }
   function ramp([x,y,right,end],deck,panels){
     // Use the collision opening as the surface bounds, including a
     // vertical return on either side of the traversable section.
     const w=right-x,h=end-y;
     riser(deck[0],y,x-deck[0],h);riser(right,y,deck[2]-right,h);
     const panel=(w-16)/panels;
     box(x,y,w,h,black);
     for(const a of [x+1,x+w-7])stripes(a,y,6,h,true);
     const drop=13,run=(h-drop*rise)/depth;
     for(let k=0;k<panels;k++){
       const a=round(x+8+k*panel),n=round(panel)-1;
       box(a,y,n,h,'#696664');box(a,y,2,h,nickel);
       box(a+4,y,n-8,h,'#827e73');
       // North steps, south skid plates. Longitudinal wear on the
       // loading ramp follows the descent all the way to the apron.
       const ribs=deck===south?0:5;
       if(deck===south){
         box(a+2,y,n-4,h,'#b8ac96');
         for(const i of [a+3,a+n-7]){
           box(i,y,4,h,'#5a524b');box(i+1,y,2,h,'#e2a958')
         }
         if(k===1){
           // Continue the direction of travel across the sloping plate.
           // Its forward axis includes the vertical drop as well as depth.
           for(let j=0;j<2;j++)for(let i=-10;i<=10;i++){
             const t=.56+.28*j-abs(i)*.024;
             const [u,v]=at(a+n/2+i,y/depth+t*run,-t*drop);
             box(u,v,1,3,'#fff0c9')
           }
         }else{
           for(const u of [a+9,a+n-17]){
             box(u,y-5,8,h+11,'#332c2b34');
             for(let j=0;j<h+6;j+=4)box(u+1,y-3+j,6,2,'#332c2b38')
           }
         }
         for(let j=0;j<h;j++)box(a,y+j,n,1,'rgba(20,20,32,'+(.30*j/h)+')')
       }
       for(let j=0;j<ribs;j++){
         const t=(j+.35)/ribs,[u,v]=at(a+2,y/depth+t*run,-t*drop);
         box(u,v,n-4,2,'#4f4d4b');box(u,v+2,n-4,1,'#a69b83')
       }
       for(let i=0;i<24;i++)box(a+3+rn(n-6),y+rn(7),1,12,'#c4b18019')
     }
     box(x,y-1,w,1,edge);box(x,y+h,w,3,'#25283a77');
     for(let i=x+6;i<x+w;i+=11)box(i,y+h-1,2,1,nickel)
   }
   ramp(RoofPath.ramps.north,north,4);ramp(RoofPath.ramps.south,south,3);
   const stairWidth=72,stairRise=46,steps=22;
   for(let i=0;i<steps;i++){
     const [x,y]=at(10-6*i,150/depth,stairRise*i/steps);
     const tread=round(stairWidth*depth);
     box(x,y,6,45,black);box(x,y+36,6,5,steel);
     box(x,y+37,6,1,nickel);box(x,y+42,6,1,'#8b6542');
     box(x,y,5,tread,'#86847c');box(x+4,y,1,tread,edge);box(x,y,1,tread,steel);
     for(let j=0;j<5;j++)box(x+1,y+4+j*6,2,4,'#676664');
     for(const j of [0,32])box(x,y+j,5,3,yellow)
   }
   stripes(-145,138,24,4);
   box(16,150,6,36,steel);box(17,150,1,36,edge);
   for(let x=0;x<3;x++)for(let j=-5;j<=5;j++)box(30+x*8+abs(j)*1.6,168+j,4,1,'#ffefc6b3');
   // Cable bundles and a few loose sheets catch the light at the edge.
   function cable(points){
     for(const [dy,c] of [[2,'#382b286e'],[1,black],[0,'#47403b']]){
       let [x,y]=points[0];
       for(const [u,v] of points.slice(1)){bar(x,y+dy,u,v+dy,c);x=u;y=v}
     }
   }
   cable([[331,0],[331,23],[324,29],[317,26],[315,17],[322,16],[326,26],[321,43],[333,63],[341,68]]);
   cable([[-91,8],[-98,27],[-127,44],[-135,60],[-133,66],[-114,71],[-104,69],[-102,63],[-114,59],[-150,70]]);
   cable([[263,307],[258,289],[266,272],[260,261],[252,257],[248,261],[253,266],[275,269]]);
   // Sheet-metal repairs fixed across existing seams. Keep the edges
   // square to the deck, with an occasional folded or missing section.
   function patch(x,y,w,d){
     const h=round(d*depth);
     box(x-2,y+1,w+1,h+1,'#352f3366');
     for(let u=0;u<w;u++){
       const y0=rn(8)===0?1:0;
       const color=['#9e9381','#c2b6a0','#d9ceb5','#b2a58e'][u%4];
       box(x+u,y+y0,1,h-y0-(u>w-5?u-w+5:0),color)
     }
     for(let i of [2,w-3]){box(x+i,y+2,1,1,steel);box(x+i,y+h-5,1,1,steel)}
   }
   patch(15,102,19,13);patch(12,97,23,10);patch(310,112,18,17);
   patch(119,265,27,13);patch(132,260,18,11);patch(-62,82,24,15);
   for(const [x,y] of [[11,134],[295,91],[313,106],[127,179],[-39,20],[72,254],[101,-32]]){
     for(let i=0;i<4;i++){
       const a=x+rn(16),b=y+rn(8);
       box(a-1,b+1,6,3,'#2c2b326b');box(a,b,5,3,rn(2)?'#d8c9a6':'#dbd3c0');box(a+1,b,2,1,nickel)
     }
   }
   // Flaked aggregate, mostly where the machinery is mounted.
   for(const [a,b] of [[62,1],[9,49],[315,63],[266,121],[335,192],[281,211],[-138,78],[63,245],[80,279],[187,0],[22,177]]){
     for(let i=0;i<15;i++){
       const x=a+rn(17)-8,y=b+rn(11)-5,w=rn(5)+1,h=rn(3)+1;
       box(x-1,y+1,w,h,'#2a293b76');box(x,y,w,h,'#837970');box(x+1,y,w,1,'#d0bea4')
     }
   }
   // Guard rails on the near edge are painted after the actors. Mesh,
   // posts and their cast shadows use the same model-space endpoints.
   g=back;
   function rail(x,y,X,Y,high=false){
     const wide=abs(X-x)>abs(Y-y),n=ceil(max(abs(X-x),abs(Y-y)/depth)/28),height=high?41:18,z=round(height*rise);
     if(high&&wide){
       for(let a=x+1;a<X;a++)for(let j=4;j<z;j++){
         if((a+j)%8&&(a-j)%8)continue;
         box(a,y-j,1,1,'#27283795')
       }
       for(let a=x+4;a<X;a+=6)for(let j=0;j<17;j++)
         box(a+4*cos(j*.4),y-z-2+4*sin(j*.4),1,1,'#393438ca')
     }
     for(const level of [9,height]){
       const j=round(level*rise);
       beam(x,y,level,X,Y,level,black,wide?1:2,wide?2:1);
       bar(x,y-j,X,Y-j,j===z?nickel:steel)
     }
     for(let i=0;i<=n;i++){
       const a=round(x+(X-x)*i/n),b=round(y+(Y-y)*i/n);
       box(a-2,b-2,6,4,black);box(a-2,b-2,6,1,nickel);
       beam(a-1,b,0,a-1,b,height+2,black,4,1);
       box(a,b-z-1,2,z,steel);box(a+2,b-z,1,z-1,nickel);
       box(a-1,b-z-1,4,1,edge);
       if(i===0||i===n){box(a-1,b-z+2,4,4,'#af6829');box(a,b-z+2,3,3,yellow)}
     }
   }
   rail(-9,-34,62,-34,true);rail(286,-32,373,-32,true);
   rail(64,-21,64,-92);rail(283,-92,283,-21);
   rail(64,-92,283,-92);rail(0,1,0,144);rail(0,183,0,217);
   rail(343,1,343,217);rail(-149,-19,-34,-19,true);rail(-34,-19,-34,8);
   rail(-149,8,-149,146);rail(-10,8,-10,117);
   rail(-90,118,-10,118);rail(-116,110,16,150);
   rail(56,245,56,307);rail(275,245,275,307);
   for(const x of [64,240])rail(x,-21,x+43,-21);
   for(const x of [56,238])rail(x,217,x+37,217);
   function lamp(x,y,height){
     const h=round(height*rise);
     beam(x,y,0,x,y,height,black,3,1);
     box(x+2,y-h,1,h,nickel);
     box(x-2,y-7,7,7,iron);box(x+3,y-6,2,5,steel);
     box(x-2,y-h-4,7,9,black);box(x-1,y-h-3,5,6,'#bde4e4');box(x,y-h-3,4,5,'#fffceb');
     box(x-2,y-h-7,7,4,steel);box(x-1,y-h-7,6,3,nickel);box(x,y-h-7,5,1,edge)
   }
   for(const [x,y,h] of [[6,-31,66],[283,-90,62],[-147,77,62],[343,111,70],[57,265,49],[64,-90,60]])lamp(x,y,h);
   function mast(x,y,height){
     const h=round(height*rise);
     beam(x-2,y,0,x-2,y,height,iron,5,1);box(x+1,y-h,2,h,nickel);
     box(x-5,y-7,11,8,black);box(x-4,y-7,9,6,steel);stripes(x-4,y-6,9,3);
     for(const z of [h-3,h-10]){
       beam(x-10,y,z/rise,x+10,y,z/rise,iron,1,3);box(x-10,y-z,21,1,nickel);
       for(const a of [x-8,x+7]){
         box(a-1,y-z-4,4,4,black);box(a-1,y-z-3,4,1,'#a8b8af')
       }
     }
   }
   mast(-20,9,91);mast(343,75,87);
   // Wires hang from the service poles to the billboard, not across
   // the fighting lane. Tie a couple of orange insulator sleeves on.
   function wire(x,y,X,Y,sag,light){
     for(let u=x;u<=X;u++){
       const t=(u-x)/(X-x),v=y+(Y-y)*t+4*t*(1-t)*sag;
       const fade=min(1,(u-L)/50,(L+W-u)/50);
       if(fade<=0)continue;
       g.globalAlpha=fade;
       box(u,v,1,1,light?'#534840':'#24232d');
       if((u-x)%39===9)box(u,v-1,3,3,light?'#b97b49':iron)
     }
     g.globalAlpha=1
   }
   wire(-564,-88,-28,-68,66);wire(-564,-81,-28,-62,83,true);wire(-12,-68,6,-84,8);
   wire(308,-75,336,2,16);wire(350,2,940,-165,55);wire(350,9,940,-150,67,true);
   g=front;
   rail(0,217,55,217);rail(277,217,343,217);rail(56,307,275,307);
   rail(-149,146,-116,146);rail(-116,146,16,186);
   // Project the painted silhouettes, including open spaces in the sign
   // tower. Work in rows to keep the distant edges crisp and pixel-sized.
   for(const {sprite,x,y,id} of props){
     const {width:w,height:h}=sprite,d=RoofProps.depth(id);
     // Front rows project from the near edge. The lid recedes in Y
     // instead of adding to the height (especially visible on crates).
     for(let j=0;j<h;j++){
       const z=(h-max(j,d))/rise;
       const [u,v]=cast(x-round(w/2),(y+min(0,j-d))/depth,z);
       shadow.drawImage(sprite,0,j,w,1,u,v,w,1)
     }
     if(id!=='tower'&&id!=='tank')rect(shadow,x-round(w*.46),y-d,round(w*.92),d+1,black)
   }
   // The lattice of a service crane just outside the east wall.
   for(let i=0;i<5;i++){
     const x=358-i*25,y=105+i*10;
     sh(x,y,x-25,y+10,3,2);sh(x,y+23,x-25,y+33,3,3);
     sh(x,y,x-25,y+33,2,1);sh(x,y+23,x-25,y+10,2,1)
   }
   sh(233,155,233,178,4,2);
   // Heavy conduit bank casting across the cable trench.
   for(let i=0;i<3;i++){
     const u=364+i*9;
     sh(u,46,u-106,105,2,1);
     sh(u-106,105,u-114,98,2,2)
   }
   // Bake in broad stains, bounce light and a narrow shaded fringe.
   // Low-frequency values are shared by the sun sampler on the figures.
   const raw=floorMap.getImageData(0,0,W,H),bytes=raw.data;
   const mask=shadow.getImageData(0,0,W,H).data,light=new Uint8Array(W*H);
   const lattice=Float32Array.from({length:128*256},rand);
   function grain(x,y,s){
     const a=x/s,b=y/s,u=a%1,v=b%1,p=(floor(a)&127)+((floor(b)&255)<<7);
     const r=j=>lattice[j%32768];
     return (r(p)*(1-u)+r(p+1)*u)*(1-v)+(r(p+128)*(1-u)+r(p+129)*u)*v-.5
   }
   for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
     const p=k*4;
     if(!bytes[p+3])continue;
     const x=i+L,y=j+T;
     const occlusion=mask[p+3]/255*.82+(mask[p+7]+mask[p-1]+mask[p+3-4*W]+mask[p+3+4*W])*.045/255;
     const tint=grain(i,j,4)*8+grain(i,j,11)*19+grain(i,j,25)*22;
     const cut=tint< -11;
     // A broad gap between the service buildings lets in a warm shaft
     // of sunlight. Dust under the western parapet remains blue-grey.
     const across=x+y*1.7;
     const shaft=.13*sin(across/61)+.12*cos((x+y*1.3)/87);
     const awning=min(1,max(0,(x+1.36*y-335)/11))*min(1,max(0,(y-65)/22));
     const skylight=min(1,max(0,(y+x*.57-121)/26))*min(1,max(0,(207-y-x*.57)/19));
     const sunlit=min(1,max(.08,.74+shaft+.4*(x-130)/310-.29*awning+.30*skylight-.0015*max(0,y-207)));
     const a=sunlit*(1-occlusion*.86);
     light[k]=round(a*255);
     const patina=tint*.90-(cut?6:0)+floor(grain(i,j,2)*5);
     bytes[p]  =bytes[p]  *(.40+.76*a)+patina+4;
     bytes[p+1]=bytes[p+1]*(.49+.60*a)+patina+4;
     bytes[p+2]=bytes[p+2]*(.68+.32*a)+patina+7
   }
   floorMap.putImageData(raw,0,0);
   base.drawImage(floorMap.canvas,L,T);base.drawImage(back.canvas,L,T);
   return {base:base.canvas,front:front.canvas,light}
 }
 return {build,L,T,W,H}
})();
