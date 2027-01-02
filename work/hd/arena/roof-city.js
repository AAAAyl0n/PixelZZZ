// Service district beneath the playable roof. Roads, building footprints
// and equipment are measured in the same XYZ units as the foreground.
// Bake one orthographic view so adjoining roofs never slide over the street.
const RoofCity=(()=>{
 const {round,floor,abs,max,min,sqrt}=Math;
 const left=-540,top=-440,width=1340,height=1240;
 const spanX=[[-584,170],[-363,116],[-190,145],[12,154],[218,182],[461,127],[636,159]];
 // Leave a wider service aisle behind some blocks. At the low sunward
 // camera angle the taller neighbours hide most of the street below.
 const spanY=[[-1330,180],[-1042,188],[-738,180],[-456,194],[-146,170],
   [164,176],[453,203],[786,181],[1090,200],[1390,186]];
 let city;
 function build(){
   const {at,shadow,depth}=RoofProjection;
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   const g=canvas.getContext('2d');
   const street=at(0,0,-220)[1];
   g.translate(-left,street-top);
   let seed=404;
   const pick=n=>floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
   const ink='#39484e',steel='#68777a',edge='#e0d2b3',ivory='#efe0bc';
   function box(x,y,w,h,c){
     g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))
   }
   // Horizontal and vertical faces share both projected end points.
   function plane(x,y,w,d,z,c){
     const [l,t]=at(x,y,z),[r,b]=at(x+w,y+d,z);
     box(l,t,r-l,b-t,c)
   }
   function wall(x,y,w,z,h,c){
     const [l,t]=at(x,y,z+h),[r,b]=at(x+w,y,z);
     box(l,t,r-l,b-t,c)
   }
   function crate(x,y,w,d,z,h,roof,face){
     plane(x,y,w,d,z+h,roof);
     wall(x,y+d,w,z,h,face);
     plane(x,y,w,1.4,z+h,ivory);plane(x+w-1,y,1,d,z+h,edge);
     wall(x,y+d,w,z+h-1.7,1.7,ink)
   }
   function line([x,y],[u,v],c,w=1){
     const n=max(abs(u-x),abs(v-y),1);
     for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,c)
   }
   // Rasterise a box's shadow on a horizontal receiver in scanlines.
   function cast(x,y,w,d,z,h,c='#24354566'){
     const [l,t]=at(x,y,z),[,b]=at(x,y+d,z);
     const [dx,dy]=shadow(0,0,h);
     if(dy<1)return;
     for(let j=t;j<b+dy;j++){
       const a=round(dx*min(1,(j-t)/dy)),r=round(dx*max(0,(j-b)/dy));
       box(l+a,j,w+r-a,1,c)
     }
   }
   function disk(x,y,z,r,c){
     const [u,v]=at(x,y,z);
     for(let j=-floor(r*depth);j<=r*depth;j++){
       const a=round(sqrt(r*r-j*j/(depth*depth)));
       box(u-a,v+j,2*a+1,1,c)
     }
   }
   function tank(x,y,z){
     const r=15;
     for(const i of [-1,1])for(const j of [-1,1]){
       const u=x+i*10,v=y+j*10;
       const [a,b]=at(u,v,z),[dx,dy]=shadow(0,0,24);
       line([a,b],[a+dx,b+dy],steel,2);
       wall(u,v,2,z,25,ink);line(at(u,v,z),at(x-i*10,v,z+24),steel,2)
     }
     cast(x-r,y-r,r*2,r*2,z,45,'#23384854');
     for(let i=-r;i<=r;i++){
       const v=y+sqrt(r*r-i*i);
       wall(x+i,v,1,z+21,25,i<-8?'#615f57':i<-2?'#8c7662':i<6?'#bc9269':'#d6b481');
       for(const j of [22,40])wall(x+i,v,1,z+j,2,'#5c615d')
     }
     disk(x,y,z+46,r,ink);disk(x,y,z+47,r-1,'#d3bf9d');
     disk(x,y,z+47,7,'#948678');disk(x+1,y-1,z+48,6,edge);
     for(const u of [x-5,x])wall(u,y+r,1,z,47,ink);
     for(let j=4;j<46;j+=5)wall(x-5,y+r,6,z+j,1.6,steel)
   }
   function aerial(x,y,z){
     const apex=at(x,y,z+76),[a,b]=at(x,y,z),[dx,dy]=shadow(0,0,76);
     for(const side of [-1,1]){
       const p=at(x+side*8,y,z);
       line(p,[a+dx,b+dy],'#38474d99',2);
       line(p,apex,side<0?ink:steel,2);
       for(let j=0;j<6;j++){
         const u=7-j;
         line(at(x-side*u,y,z+j*10),at(x+side*(u-1),y,z+j*10+10),steel)
       }
       wall(x+side*7,y,2,z+46,14,ink)
     }
     wall(x,y,1,z+56,34,steel);wall(x-8,y,18,z+54,2,ink)
   }
   function vents(x,y,z,n){
     for(let i=0;i<n;i++,x+=38){
       cast(x,y,31,28,z,13);
       crate(x,y,31,28,z,13,'#bdb9a8',steel);
       disk(x+15,y+14,z+13,12,ivory);disk(x+15,y+14,z+13,11,ink);
       disk(x+15,y+14,z+13,9,steel);disk(x+15,y+14,z+13,6,ink);
       disk(x+15,y+14,z+13,3,'#9da196');
       for(let j=3;j<11;j+=4)wall(x+3,y+28,25,z+j,1.6,ink)
     }
   }
   function lift(x,y,z){
     cast(x,y,46,39,z,31);crate(x,y,46,39,z,31,'#b6af98','#8a8c80');
     wall(x+6,y+39,11,z,22,ink);wall(x+8,y+39,9,z,20,steel);
     wall(x+22,y+39,19,z+12,8,ink);wall(x+33,y+39,1,z+12,8,steel);
     for(let i=0;i<4;i++)plane(x+5,y+5+i*8,35,1.4,z+31,'#847e6f');
     cast(x+28,y+10,11,13,z+31,6);crate(x+28,y+10,11,13,z+31,6,edge,steel)
   }
   function ducts(x,y,z,w,d){
     cast(x,y,w,9,z,6);crate(x,y,w,9,z,6,'#ae9372',steel);
     cast(x+w-9,y,9,d,z,6);crate(x+w-9,y,9,d,z,6,'#bda380',steel);
     for(let i=4;i<w-8;i+=17)plane(x+i,y,2,9,z+6,steel);
     for(let i=14;i<d-3;i+=15)plane(x+w-9,y+i,9,2,z+6,steel)
   }
   function skylight(x,y,z,w,d){
     cast(x,y,w,d,z,6);
     crate(x,y,w,d,z,6,ink,steel);
     const h=d/2;
     for(let j=0;j<2;j++)for(let i=2;i<w-3;i+=10){
       plane(x+i,y+2+j*h,min(9,w-i-2),h-3,z+6,j?'#667f83':'#879fa1')
     }
     plane(x,y+h,w,1.6,z+6,edge)
   }
   function fireEscape(x,y,h){
     for(let z=h-26,n=0;z>4;z-=30,n++){
       const u=x+(n%2?32:2),v=x+(n%2?2:32);
       if(z>30){
         line(at(u,y+5,z),at(v,y+5,z-30),ink,3);
         line(at(u,y+10,z+9),at(v,y+10,z-21),ink);
         for(let i=0;i<10;i++){
           const t=u+i*(v-u)/10;
           plane(t,y+4,4,6,z-i*3,'#929c91')
         }
       }
       crate(x,y,36,10,z-2,2,steel,ink);
       for(let i=x;i<x+36;i+=7)wall(i,y+10,1,z,9,ink);
       wall(x,y+10,36,z+8,1.5,ink)
     }
   }
   // Each block is a solid volume. Keep street-level contrast low and
   // pick out the highest copings and sun-facing machinery in cream.
   function building({x,y,w,d,h,kit}){
     const [a,t]=at(x,y,h),[,b]=at(x,y+d,h),[,s]=at(x,y+d,0);
     const roof=['#b3b1a4','#a2a499','#999e9c','#b4a18c'][kit%4];
     const face=['#81897f','#777f7e','#767779','#857768'][kit%4];
     crate(x,y,w,d,0,h,roof,face);
     const front=y+d;
     for(let z=h-8;z>=19;z-=30){
       wall(x,front,w,z-1,2,'#afa998');
       for(let i=x+6;i<x+w-19;i+=21){
         wall(i,front,15,z-18,16,ink);wall(i+1,front,13,z-17,12,pick(3)?'#526268':steel);
         wall(i+6,front,1,z-17,13,face);wall(i-1,front,17,z-19,2,'#b4b09b')
       }
     }
     for(let i=x+22;i<x+w-7;i+=42){
       wall(i,front,4,0,h,steel);wall(i+3,front,1,0,h,'#aeab98')
     }
     if(kit!==1){
       // Drain lines and uneven floor awnings help separate each storey.
       for(const u of [x+3,x+w-10]){
         wall(u-2,front,6,0,h,'#23333e66');
         wall(u,front,3,0,h,'#afa894');
         for(let z=9;z<h;z+=22)wall(u-1,front,5,z,2,ink)
       }
     }
     for(let i=0;i<w;i++){
       const dy=b+13+round((w-i)*.30);
       if(dy<s)box(a+i,dy,1,s-dy,'#273f4f44')
     }
     if(kit===2)fireEscape(x+12,front,h);
     box(a,b,w,5,'#2b363d6e');
     const fog=g.createLinearGradient(a,b,a,s);
     fog.addColorStop(0,'#b4c9c820');fog.addColorStop(1,'#b4c9c8b8');
     box(a,b,w,s-b,fog);
     for(let i=x+6;i<x+w-5;i+=20)plane(i,y+3,1,d-8,h,'#5b5b592e');
     for(let j=y+4;j<front-5;j+=29)plane(x+4,j,w-8,1.5,h,'#605e5927');
     for(let i=0;i<25;i++)plane(x+10+pick(w-24),y+9+pick(d-19),4+pick(9),2+pick(5),h,'#54503e12');
     // Parapet and inner shadow, then back-to-front roof fixtures.
     crate(x,y,w,4,h,7,edge,steel);
     plane(x+1,y+4,w-1,4,h,'#37404146');
     plane(x+w-9,y+4,6,d-7,h,'#41474550');
     for(const u of [x,x+w-4])crate(u,y,4,d,h,7,edge,steel);
     g.save();g.beginPath();g.rect(a+4,t-90,w-8,b-t+90);g.clip();
     const u=x+14,v=y+15;
     if(kit===0){
       lift(u,v,h);tank(x+w-29,v+22,h);
       ducts(u+21,v+58,h,w-52,d-87);
       vents(u,v+93,h,2)
     }else if(kit===1){
       ducts(u,v,h,w-32,d-31);
       for(let j=0;j<3;j++)skylight(u+3,v+18+j*38,h,w-58,25)
     }else if(kit===2){
       const n=w<126?1:2;
       vents(x+w-6-n*38,v,h,n);aerial(u+13,v+30,h);
       ducts(u,v+48,h,w-34,d-79);lift(u+8,v+79,h);
       if(w>140)skylight(u+61,v+77,h,w-104,38)
     }else if(kit===3){
       lift(x+w-66,v,h);
       skylight(u,v+55,h,w-32,50);
       ducts(u,front-32,h,w-43,16)
     }else{
       ducts(u,v,h,w-37,d-54);
       for(let j=0;j<3;j++)vents(u+4,v+20+j*39,h,w<134?1:2);
       if(w>=138)tank(x+w-42,front-25,h)
     }
     g.restore();
     crate(x,front-4,w,4,h,6,edge,steel);
     // Lower terraces disappear more quickly into the smog.
     box(a,t-4,w,b-t+4,'rgba(185,202,201,'+max(.03,(105-h)*.006)+')')
   }
   function deliveryVan(x,y,c){
     cast(x,y,16,38,0,14);crate(x,y,16,38,0,6,c,ink);
     crate(x,y,16,25,6,8,'#d1c5a9',steel);
     crate(x,y+25,16,12,6,6,c,ink);
     plane(x+1,y+32,14,4,12,ink);
     wall(x+1,y+38,3,3,3,ivory);wall(x+12,y+38,3,3,3,ivory)
   }
   box(left,top-street,width,height,'#7f8886');
   for(const [x,w] of spanX)for(const [y,d] of spanY){
     plane(x-5,y-5,w+10,d+10,0,'#b9b6a7');
     plane(x-3,y-3,w+6,d+6,0,'#a6a799');
     for(let j=0;j<d;j+=18)plane(x-24,y+j,1,10,0,edge);
     for(let i=0;i<w;i+=19)plane(x+i,y-34,10,2,0,edge);
     for(let j=0;j<6;j++){
       plane(x-38+j*5,y-18,3,8,0,'#c8c7b7');
       plane(x-16,y-49+j*6,7,3,0,'#bebda9')
     }
   }
   for(const [x,y] of [[-22,-481],[435,-348],[-222,-64],[410,55],[-32,264],[438,374],[-22,639],[438,-1064]]){
     deliveryVan(x,y,'#b47552');deliveryVan(x,y+52,'#e6ddc1')
   }
   const blocks=[];
   for(const [j,[y,d]] of spanY.entries())for(const [i,[x,w]] of spanX.entries()){
     const kit=(3*i+j*2+pick(2))%5;
     const h=[81,46,108,63,84][kit]+pick(9);
     // Recess selected buildings to leave a loading lane or service yard.
     const lane=w>142&&kit===2?27:0,yard=d>184&&kit===1?30:0;
     const p={x:x+4+lane,y:y+5,w:w-8-lane,d:d-9-yard,h,kit};
     if(lane){
       deliveryVan(x+8,y+39,'#ad7961');
       for(let u=0;u<3;u++)crate(x+8,y+95+u*17,14,14,0,13,'#9d8d72',steel)
     }
     if(yard)for(let u=0;u<3;u++)crate(x+18+u*29,y+d-25,26,14,0,16,'#9c745b',steel);
     blocks.push(p);
     cast(p.x,p.y,p.w,p.d,0,h,'#3d4e5999')
   }
   box(left,top-street,width,height,'#c3d2d16e');
   for(const block of blocks)building(block);
   const haze=g.createLinearGradient(-250,80,365,-226);
   haze.addColorStop(0,'#adc2cc');haze.addColorStop(.49,'#d8e1d9');haze.addColorStop(1,'#fff0cf');
   g.globalAlpha=.47;box(left,top-street,width,height,haze);
   const glow=g.createLinearGradient(0,-590,0,-95);
   glow.addColorStop(0,'#f5f1e8');glow.addColorStop(1,'#e0e6e400');
   g.globalAlpha=.47;box(left,top-street,width,height,glow);
   return canvas
 }
 function draw(ctx,l,t,w,h){
   if(!city)city=build();
   ctx.save();ctx.imageSmoothingEnabled=false;
   ctx.fillStyle='#c5d0cc';ctx.fillRect(floor(l)-1,floor(t)-1,round(w)+4,round(h)+4);
   ctx.drawImage(city,left,top);ctx.restore()
 }
 return {draw}
})();
