// All dimensions are in unprojected x, y, z units. The cabinet, crate,
// cooling equipment and truss are orthographic solids with pixel decals.
// Bake once. The studio paints directly on these same native-size sheets.
const RoofProps=(()=>{
 const cache=new Map();
 const sizes={ac:[54,34,28],box:[26,23,40],cargo:[26,26,26],cone:[11,11,19],
   shard:[37,26,58],tower:[54,32,116],tank:[44,40,56]};
 const depth=id=>Math.round(sizes[id][1]*RoofProjection.depth);
 const [ink,dark,iron,slate,grey,clay,sand,bone,sun]=
   ['#292e39','#3d414a','#555a62','#747675','#949280','#aba690','#c6bda3','#e8d9b8','#fff0cc'];
 const rust='#905339',orange='#c97438',gold='#f3a44d';
 const {round,floor,max,min,abs,sqrt}=Math;
 function make(id){
   if(cache.has(id))return cache.get(id);
   const [W,D,H]=sizes[id],lift=round(H*RoofProjection.rise);
   const frame=document.createElement('canvas');
   frame.width=W;frame.height=lift+depth(id);
   const g=frame.getContext('2d');
   const row=(y,z)=>lift+RoofProjection.at(0,y,z)[1];
   function r(c,x,y,w=1,h=1){g.fillStyle=c;g.fillRect(x,y,w,h)}
   function line(c,x,y,u,v,w=1,h=1){
     const n=max(1,abs(u-x),abs(v-y));
     for(let i=0;i<=n;i++)r(c,round(x+(u-x)*i/n),round(y+(v-y)*i/n),w,h)
   }
   function beam(c,x,y,z,u,v,k,w=1,h=1){line(c,x,row(y,z),u,row(v,k),w,h)}
   function oval(c,x,y,w,h){
     for(let j=-h;j<=h;j++){
       const a=floor((w+.5)*sqrt(1-(j/(h+.5))**2));
       r(c,x-a,y+j,2*a+1)
     }
   }
   function disc(c,x,y,z,a){oval(c,x,row(y,z),a,round(a*RoofProjection.depth))}
   function block(x,y,z,u,v,k,top,front){
     const back=row(y,k),lip=row(v,k);
     r(top,x,back,u-x,lip-back);r(front,x,lip,u-x,row(v,z)-lip)
   }
   // Steel base rails and the tiny stripe of light caught on each fastener.
   function foot(x,y){
     block(x-4,y-6,0,x+4,y,4,slate,dark);
     r(clay,x-3,row(y-5,4),6);r(iron,x-3,row(y-3,4),5,2);
     r(grey,x+3,row(y-4,4),1,3)
   }
   if(id==='ac'){
     for(const x of [7,47])foot(x,D);
     block(0,0,4,W,D,H,clay,iron);
     const lip=row(D,H);
     r(bone,2,1,W-3,lip-2);r(sun,3,1,W-4);r(sun,W-2,2,1,lip-3);
     r(sand,1,3,2,lip-5);r(grey,26,1,1,lip-2);r(sun,27,2,1,lip-4);
     // Recessed top fans. Circular in ground space, including their vanes.
     for(const x of [14,39]){
       const cy=row(17,H);
       disc(sun,x,18,H,11);disc(slate,x,17,H,11);disc(iron,x,17,H,10);disc(ink,x,17,H,9);
       const radius=round(9*RoofProjection.depth);
       for(let j=-radius;j<=radius;j++)for(let i=-9;i<=9;i++){
         const v=j/RoofProjection.depth,d=Math.hypot(i,v);
         if(d<8.8&&Math.sin(Math.atan2(v,i)*5+d*.28)>-.2)r(iron,x+i,cy+j)
       }
       for(const j of [-7,-3,3,7]){
         const a=round(sqrt(81-j*j));
         r(j>0?slate:dark,x-a,cy+round(j*RoofProjection.depth),2*a+1)
       }
       r(slate,x,cy-radius,1,2*radius+1);disc(dark,x,17,H,3);disc(grey,x,17,H,2);r(sand,x,cy-1,2);
       for(const u of [x-10,x+9])for(const y of [3,lip-4]){r(grey,u,y);r(sun,u,y+1)}
     }
     const apron=row(D,6);
     r(sun,1,lip-1,52);r(dark,0,lip,54);r(slate,1,lip+1,52,apron-lip-1);
     for(const x of [3,24])for(let y=lip+2;y<apron-1;y+=2){
       r(dark,x,y,18);r(grey,x,y+1,18);r(clay,x+6,y+1,11);r(sand,x+13,y+1,4)
     }
     r(iron,43,lip+1,1,apron-lip);r(grey,44,lip+1,8,apron-lip-1);r(bone,46,lip+3,5,5);
     r(orange,46,lip+3,5);r(slate,47,lip+6,3);r(dark,46,lip+10,4,2);r('#8ae0cb',48,lip+10,2);
     r(rust,1,lip,3,2);r(grey,3,lip-1,3);r('#996e4c',3,lip+1,2);r(rust,33,apron,4);
     r(dark,1,apron+1,52);r(grey,24,apron,6);r(slate,4,apron,13);
     for(const x of [3,20,25,40,47])r(iron,x,apron-2,2)
   }else if(id==='box'){
     block(2,1,0,24,D,H,grey,dark);
     block(2,4,5,24,D,H-2,sand,slate);
     const t=row(D,H);
     const base=row(D,6);
     r(iron,4,t+3,17,base-t-3);r(grey,5,t+4,15,base-t-5);r(clay,7,t+4,13,base-t-7);
     r(sand,19,t+4,1,base-t-7);r(ink,16,t+13,2,6);r(slate,17,t+14,1,4);
     for(const y of [t+4,base-7]){r(dark,1,y,3,4);r(slate,2,y,2,3)}
     r(dark,7,t+6,11,5);r('#9ce2da',8,t+7,5,2);r('#d74d36',15,t+7,2,2);
     for(let y=0;y<7;y++)r(gold,11-floor(y/2),t+13+y,1+2*floor(y/2));
     r(dark,11,t+14,1,3);r(dark,11,t+18);
     for(let j=0;j<3;j++){r(iron,7,base-8+2*j,11);r(grey,7,base-7+2*j,11)}
     r(rust,5,base-2,3);r(rust,5,base-4,1,2);r(slate,12,base+3,10);
     r(ink,24,t+8,2,base-t-6);r(iron,24,t+10,1,base-t-10);
     block(0,0,37,W,D,H,sand,iron);
     r(bone,2,1,23,t-2);r(sun,2,t-1,23);r(clay,2,1,1,t-3);
     for(let y=3;y<t-2;y+=4){r(sand,5,y-1,16);r(sun,6,y,15);r(clay,5,y+1,15)}
     r(grey,22,t-2,2);r(rust,20,t,3);r(sand,5,t-3,5);r(clay,3,t-3,1,3)
   }else if(id==='cargo'){
     const t=row(D,H);
     block(0,0,0,W,D,H,orange,rust);
     const base=row(D,0),mid=row(D/2,H);
     r('#e39750',1,1,24,t-2);r(gold,5,2,15,mid-2);r('#ffd486',1,t-1,24);
     r(rust,1,mid,24);r(gold,1,mid+1,24);r('#b46032',2,t+2,22,base-t-4);r(orange,6,t+4,14,base-t-9);
     r(rust,6,t+7,14);r('#995435',6,t+15,14);r(gold,7,t+16,10);
     // Straps run over the full depth of the cube and continue down its face.
     for(const x of [2,20]){
       block(x,0,0,x+4,D,H,slate,dark);
       r(clay,x+1,1,3,t-1);r(bone,x+3,1,1,t-2);r(sun,x,t-1,4);
       r(iron,x,t+1,3,base-t-3);r(slate,x+2,t+1,1,base-t-5);
       for(const y of [2,t-5,t+1,base-5]){r(y<t?grey:slate,x,y,4,3);r(y<t?bone:clay,x+2,y+1)}
     }
     r(bone,9,2,7,3);r(rust,10,3,4);
     r(iron,10,t-2,6,8);r(clay,10,t-2,6,2);r(grey,11,t+1,4,3);r(dark,12,t+2,2);
     r(bone,8,t+9,9,5);r(rust,9,t+10,5);r(clay,9,t+12,7);r(iron,16,t+10)
   }else if(id==='cone'){
     block(0,0,0,W,D,2,iron,dark);r(slate,1,row(1,2),9,depth(id)-2);
     disc(dark,5,5,2,4);
     for(let z=2;z<=H;z++){
       const a=1+3*(H-z)/(H-2),band=z>=9&&z<=12;
       for(let x=-round(a);x<=round(a);x++){
         const b=sqrt(max(0,a*a-x*x)),c=x/a;
         const color=band?(c<-.25?clay:c<.4?bone:sun):(c<-.4?rust:c<.3?orange:gold);
         r(color,5+x,row(5-b,z),1,row(5+b,z)-row(5-b,z)+1)
       }
     }
     disc(gold,5,5,H,1);r(dark,5,row(5,H));r(sun,6,row(5,H)-1)
   }else if(id==='shard'){
     // Polygonal prisms lean out from the centre of the fracture. Draw
     // successive horizontal sections upwards, then chip away their tips.
     function spine(x,y,dx,dy,h,w){
       for(let z=0;z<=h;z+=.5){
         const u=z/h,a=min(w,(h-z)*.4),k=round(x+dx*u),v=row(y+dy*u,z);
         for(let i=-floor(a);i<=floor(a);i++){
           const b=round((a-.45*abs(i))*RoofProjection.depth);
           const lit=z>h-2*w;
           const c=lit?(i<0?'#41394f':'#716484'):(i<0?'#2e2b40':'#1c1d28');
           r(c,k+i,v-b,1,b*2+1);
           if(i===floor(a))r(lit?'#967ca6':'#504961',k+i,v,1,b+1)
         }
         if(u>.48&&u<.73)r(u>.58?'#9b66bc':'#c599eb',k+round(a*(.3+.2*Math.sin(u*28))),v+round(a*.7))
       }
     }
     disc('#262433',18,13,0,13);
     spine(14,11,-9,-6,42,3);spine(21,10,11,-6,41,3);spine(17,13,-2,-11,58,6);
     spine(14,16,-12,2,23,3);spine(23,15,11,3,24,3);spine(20,19,5,-6,33,4);
     spine(12,20,-2,-4,28,3);spine(17,22,0,-1,14,3);spine(24,22,5,1,8,2)
   }else if(id==='tower'){
     // Two steel frames, with an open service gantry between them.
     const girder=H-9;
     for(const y of [6,29]){
       const front=y===29;
       for(const x of [10,41]){
         foot(x,y+3);
         block(x-2,y-2,4,x+2,y+2,girder,grey,front?dark:iron);
         beam(front?slate:grey,x+1,y,4,x+1,y,girder)
       }
       for(const z of [7,49,91]){
         if(z<91)for(const x of [11,39]){
           beam(front?dark:iron,x,y,z,50-x,y,z+40,2);
           beam(front?slate:grey,x,y,z,50-x,y,z+40)
         }
         block(8,y-1,z,44,y+2,z+4,front?slate:grey,dark)
       }
       if(!front)for(const x of [8,40]){
         block(x,6,12,x+3,30,16,grey,dark);
         for(const z of [4,48])beam(iron,x+1,6,z+44,x+1,30,z,2)
       }
     }
     block(6,3,girder-4,46,8,girder,grey,dark);block(5,26,girder-5,47,31,girder,sand,iron);
     for(const x of [7,40]){
       block(x,4,girder-3,x+5,31,girder,grey,iron);
       beam(iron,x,6,girder,x,26,girder);
       beam(sand,x+3,5,girder,x+3,28,girder);
       for(const y of [5,27])r(iron,x+1,row(y,girder),2)
     }
     for(const x of [11,40]){
       beam(iron,x,7,girder-2,51-x,27,girder-2,2,2);
       beam(sand,x,7,girder,51-x,27,girder,2)
     }
     beam(bone,6,4,girder,45,4,girder);beam(bone,6,27,girder,46,27,girder);
     r(rust,12,row(26,girder),3);r(grey,34,row(29,girder),5);
     block(39,0,girder,44,5,H,'#f5613a','#ab4233');r('#ffeba2',41,2,2);r('#f5613a',40,4,3);
     const t=row(D,97),base=row(D,34);
     for(let i=0;i<=124;i++){
       const x=i/4;
       r(ink,11+round(x),base+round(x*(31-x)*.032));
       r(ink,11+round(x),base+round(x*(31-x)*.059+x*.32))
     }
     r(rust,8,base,2,15);r(dark,6,base+1,3,10);r(ink,6,base+11,2,5);
     r(dark,38,base+4,6,7);r(slate,39,base+5,4,5);r(orange,39,base+6,4);r(clay,41,base+8);
     for(const z of [32,95])block(0,27,z,W,32,z+4,sand,dark);
     block(3,29,34,51,32,97,grey,iron);r(bone,5,t+1,44,base-t-2);
     // The travel poster is a pixel texture on the vertical front panel.
     g.save();g.translate(0,t-22);
     const teal='#426370',sea='#689197',foam='#9fb1a9',red='#c35534',cream='#f2dfae';
     r(teal,6,24,42,36);r(sea,6,32,42,21);r(foam,6,45,42,9);oval(red,31,40,12,10);
     for(const [x,y,w] of [[9,27,8],[7,28,15],[39,30,9],[23,48,25],[13,46,14],[31,50,11]])r(cream,x,y,w);
     r(teal,6,52,42,5);r(teal,6,47,5,6);r(teal,12,50,5,5);r(teal,41,45,3,9);r(teal,44,49,4,5);
     r(iron,20,39,10,5);r(foam,21,42,5);r(gold,26,42,2);
     oval(dark,25,37,15,4);oval(clay,25,36,15,4);oval(cream,26,35,13,3);
     r(bone,12,36,16,2);r(sun,22,33,12);r(orange,13,37,26);r(rust,14,38,24);
     for(let x=21;x<36;x+=3)r(teal,x,36,2);
     r(teal,9,33,1,3);r(iron,11,36,4,3);r(clay,13,38,4);
     for(let i=0;i<5;i++)r(red,9+i,30+i,2,10-i);
     r(teal,6,54,42,17);r(foam,7,55,34);r(sea,29,57,18);
     // Boarding lane roundel and twin wing motif.
     oval(cream,26,64,5,4);oval(teal,26,64,3,2);r(red,25,63,3,3);
     for(let j=0;j<3;j++){
       r(cream,9+j*2,61+j*2,10-2*j);r(cream,33,61+j*2,11-j*2)
     }
     r(foam,8,72,9);r(foam,19,72,3);r(sea,27,72,14);r(clay,44,72,2);
     for(const [x,y,w,h] of [[5,23,4,3],[6,26,1,4],[47,39,2,5],[44,71,5,3],[5,54,2,4],[10,73,7,2],[16,72,2,1],[34,23,1,4],[38,74,3,1]])r(clay,x,y,w,h);
     for(const x of [5,46]){r(iron,x,23,2,2);r(dark,x,73,2,2)}
     r(rust,3,45,1,12);r(rust,46,25,1,4);r(grey,9,76,32);
     g.restore()
   }else if(id==='tank'){
     for(const y of [5,37]){
       for(const x of [9,35]){
         foot(x,y+3);block(x-2,y-2,3,x+2,y+2,24,grey,iron);
         beam(dark,x,y,3,44-x,y,24,2,2);beam(slate,x+1,y,3,45-x,y,24);
         beam(grey,x+1,y,3,x+1,y,24)
       }
       block(6,y-1,22,38,y+2,25,sand,dark)
     }
     block(0,14,3,4,18,37,grey,iron);beam(clay,2,17,4,2,17,36);
     block(0,14,34,9,18,38,clay,slate);
     // Project the front half of the cylinder, so both retaining hoops
     // follow the same footprint as its top hatch.
     for(let i=-19;i<=19;i++){
       const y=20+sqrt(19.5*19.5-i*i),x=i+22;
       const c=abs(i)===19?iron:i<-17?iron:i<-14?slate:i<-9?grey:i<0?clay:i<8?sand:i<14?bone:i<17?sand:clay;
       const b=row(y,22);r(c,x,row(y,H),1,b-row(y,H));r(dark,x,b);
       for(const z of [26,50]){
         const j=row(y,z);
         r(i<-9?iron:rust,x,j-2,1,3);r(i<-7?slate:i>2?clay:grey,x,j);r(dark,x,j+1)
       }
     }
     disc(grey,22,20,H,19);disc(sun,22,20,H,18);disc(sand,22,20,H,17);
     disc(bone,23,19,H,16);disc(sand,22,20,H,14);disc(bone,23,19,H,13);
     disc(grey,18,21,H,7);disc(iron,21,19,H+2,7);disc(clay,21,19,H+3,6);
     block(18,17,H+3,25,20,H+6,sun,iron);r(slate,20,row(18,H+6),3);
     for(const x of [6,12]){beam(dark,x,33,11,x,33,58,2);beam(sand,x,33,11,x,33,58)}
     for(let z=12;z<59;z+=8)block(6,32,z,14,34,z+2,clay,iron);
     const t=row(39,42);
     r(rust,31,t-2,3,7);r('#9b6743',33,t-1,2,4);r(rust,29,t-3,4,3);
     for(const [j,a] of [0,1,1,2,3,3,2,1].entries())r('#527074',22-a,t+j,2*a+1);
     r(sand,20,t+4,1,2);r(sand,21,t+6);r(clay,15,t+3,14);r(rust,16,t-5,3,4);r('#9b6743',17,t-2,1,3)
   }
   cache.set(id,frame);return frame
 }
 return {make,depth}
})();
