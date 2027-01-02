// Z-up masonry. Profiles are in world units, [elevation, radius, tone].
// Each footing, bevel and broken coping is a solid three-dimensional course.
// The camera and sunlight project the same triangles into two depth maps.
const PillarArt=(()=>{
 const {sin,cos,floor,round,abs,min,max,hypot,PI}=Math;
 const px=3,{depth:view,sx,sy}=FieldProjection;
 // Each course is an octagonal section cut from a square block. Turns
 // and worn corners keep a family resemblance without repeating one asset.
 const designs=[
   {radius:32,height:128,turn:-.58,cut:.115,
    parts:[
     [[[0,27],[10,27],[13,24]]],
     [[[12,23],[15,24],[40,24],[42,23,-.6],[44,24],[87,24],[89,23,-.45]]],
     [[[88,27],[91,28],[108,28],[111,25,.3]]]
    ]},
   {radius:27,height:94,turn:-.36,cut:.168,lean:-.04,
    parts:[
     [[[0,23],[7,23],[10,21]]],
     [[[9,21],[38,21],[40,20,-.6]]],
     [[[39,22],[68,22],[75,19]],[-4,-2,4],1]
    ]},
   {radius:36,height:78,turn:-.76,cut:.16,
    parts:[
     [[[0,30],[7,30],[10,27]]],
     [[[9,26],[38,26],[39,25,-.55]]],
     [[[38,29],[51,29],[55,25]],[2,-2,2],-2]
    ]},
   {radius:30,height:111,turn:-.67,cut:.12,
    parts:[
     [[[0,24],[7,24],[10,21]]],
     [[[9,21],[50,21],[68,21],[69,20,-.52]]],
     [[[68,25],[87,25],[92,22,.32]],[1,-2,1],1]
    ]},
   {radius:34,height:138,turn:-.85,cut:.1,
    parts:[
     [[[0,28],[12,28],[16,25]]],
     [[[15,24],[53,24],[55,23,-.55]]],
     [[[54,24],[92,24],[94,23,-.6]],null,-1],
     [[[93,27],[96,28],[115,28],[119,25,.35]]]
    ]}
 ];
 const dimensions=id=>({radius:designs[id].radius,height:designs[id].height});
 const meshes=[];
 const hash=(x,y,k)=>{
   let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(k,982451653);
   h=Math.imul(h^h>>>13,1274126177);
   return ((h^h>>>16)>>>0)/4294967296
 };
 function model(id){
   if(meshes[id])return meshes[id];
   const design=designs[id],faces=[],centers=[];
   let block=0;
   for(const [profile,fracture,offset=0] of design.parts){
     const n=8;
     const points=Array.from({length:n},(_,i)=>{
       const cut=design.cut*(.6+.85*hash(i,id,block));
       const a=design.turn+floor(i/2)*PI/2+PI/4+(i%2?cut:-cut);
       const d=1/cos(PI/4-cut);
       return [cos(a)*d,sin(a)*d]
     });
     const rings=profile.map(([z,r,tone=0],j)=>points.map(([x,y],i)=>{
       const edge=fracture&&j===profile.length-1;
       const f=hash(i,j,block+73*id);
       const h=edge?x*fracture[0]+y*fracture[1]+(f-.52)*fracture[2]*1.55:0;
       const width=r-(edge&&f>.8?(f-.8)*6:0);
       return [x*width+(design.lean||0)*z+offset,y*width,z+h+(f-.5)*(z?.35:0),tone]
     }));
     // A common interface at adjacent courses leaves no gaps. Triangles
     // on the inside of each wedge become visible when the stone splits.
     for(let j=1;j<rings.length;j++){
       const low=rings[j-1],high=rings[j];
       const z0=profile[j-1][0],z1=profile[j][0];
       const lo=[(design.lean||0)*z0+offset,0,z0],hi=[(design.lean||0)*z1+offset,0,z1];
       const lips=fracture&&j===rings.length-1;
       const cuts=z1-z0>10?4:2;
       for(let k=0;k<cuts;k++){
         const i0=floor(k*n/cuts),i1=floor((k+1)*n/cuts);
         const u=low[floor((i0+i1)/2)],group=centers.length;
         centers.push([u[0]*.54,u[1]*.54,(z0+z1)*.5]);
         const add=(a,b,c,bias,inside=false)=>faces.push({a,b,c,bias,inside,group});
         for(let i=i0;i<i1;i++){
           const a=low[i],b=low[(i+1)%n],c=high[(i+1)%n],d=high[i];
           const tone=(a[3]+d[3])*.45+(i%2===0?.45:0);
           add(a,b,c,tone);add(a,c,d,tone);
           add(hi,d,c,lips?-.08:.14,j!==rings.length-1);
           add(lo,b,a,-.22,true)
         }
         const a=low[i0],b=high[i0],c=low[i1%n],d=high[i1%n];
         add(lo,a,b,-.1,true);add(lo,b,hi,-.1,true);
         add(lo,hi,d,-.1,true);add(lo,d,c,-.1,true)
       }
     }
     block++
   }
   return meshes[id]={faces,centers}
 }
 // The shadow atlas is aligned to the same two-world-unit cells as the
 // grass atlas. Sample once per visible blade at its root, not a decal
 // on top of the screen. Ambient occlusion remains even under tree shade.
 const sw=125,sh=104,ox=48,oy=38;
 function raster(a,b,c,w,h,paint){
   const ab=b[0]-a[0],ac=c[0]-a[0],db=b[1]-a[1],dc=c[1]-a[1],det=ab*dc-ac*db;
   if(abs(det)<.0001)return;
   const x0=max(0,floor(min(a[0],b[0],c[0]))),x1=min(w-1,floor(max(a[0],b[0],c[0])));
   const y0=max(0,floor(min(a[1],b[1],c[1]))),y1=min(h-1,floor(max(a[1],b[1],c[1])));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const dx=x+.5-a[0],dy=y+.5-a[1],v=(dx*dc-dy*ac)/det,t=(dy*ab-dx*db)/det;
     if(v>=-1e-6&&t>=-1e-6&&v+t<=1.000001)paint(y*w+x,v,t)
   }
 }
 function cast(mesh,p){
   if(p.hp&&mesh.mask)return mesh.mask;
   const frame=min(48,floor(p.age*60));
   if(!p.hp&&p.cast?.frame===frame)return p.cast.mask;
   const transforms=p.hp?null:mesh.centers.map((v,i)=>transform(v,i,p));
   const mask=new Uint8Array(sw*sh),soft=new Uint8Array(sw*sh);
   const floorPoint=([x,y,z])=>[ox+(x+sx*z)/2,oy+(y*view+sy*z)/2];
   for(const f of mesh.faces)if(!f.inside){
     const tx=transforms?.[f.group];
     const land=v=>floorPoint(tx?tx(v):v);
     raster(land(f.a),land(f.b),land(f.c),sw,sh,i=>mask[i]=1)
   }
   for(let i=sw;i<mask.length-sw;i++){
     soft[i]=mask[i]*4+mask[i-1]+mask[i+1]+mask[i-sw]+mask[i+sw]
   }
   if(p.hp)mesh.mask=soft;else p.cast={mask:soft,frame};
   return soft
 }
 function shade(pillars,bits,roots,sun,index,l,t,w,h,projected=false){
   for(const p of pillars){
     if(!p.height)continue;
     const x0=round(p.x/2)-ox-l,y0=round(p.y/2)-oy-t;
     if(x0>w||x0+sw<0||y0>h+24||y0+sh<0)continue;
     const mask=cast(model(p.id),p);
     const radius=p.radius*(p.hp?1:.72);
     const rise=p.rise?p.height/p.rise.height:1;
     const contact=p.rise?ease(p.height/20):1;
     for(let y=max(0,y0-25);y<min(y0+sh,h);y++){
       for(let x=max(0,x0);x<min(x0+sw,w);x++){
         const j=x+y*w,root=!projected&&roots[j]?round(y+.37*(roots[j]-y)):y;
         const u=x-x0,v=root-y0;
         if(v<0||v>=sh)continue;
         const dx=(u-ox)*2/radius,dy=(v-oy)*2/(radius*.78);
         const ao=contact*cap(1.23-(dx*dx+dy*dy)*.64);
         const cover=mask[u+v*sw]*rise;
         if(!ao&&!cover)continue;
         if(projected){
           roots[j]=max(roots[j],round(255*max(ao*.32,cover/8)));
           continue
         }
         const sunlit=sun[index(l+x,t+root-6)]/255;
         const k=1-(1-ao*.31)*(1-cover*(.009+.049*sunlit));
         const rgb=bits[j];
         bits[j]=0xff000000|((rgb&255)*(1-k)|0)|(((rgb>>8&255)*(1-.95*k)|0)<<8)|
           (((rgb>>16&255)*(1-.46*k)|0)<<16)
       }
     }
   }
 }
 // Joined surfaces share one z-buffer. During collapse the same wedges
 // rotate about their centres and the previously hidden cut faces appear.
 function transform(center,i,p){
   const [x,y,z]=center,k=p.age,base=hash(i,7,p.id),a=i*2.4+p.id;
   const fixed=z<6,force=32+82*base;
   const up=44+hash(i,2,4)*70,gravity=646;
   const flight=(up+Math.sqrt(up*up+4*gravity*max(0,z-5)))/(2*gravity);
   const t=min(k,flight),bounce=cap((k-flight)/.17);
   const spread=t+bounce*.054;
   const dx=spread*(cos(a)*force+cos(p.angle)*63);
   const dy=spread*(sin(a)*force+sin(p.angle)*63);
   const h=z+up*t-gravity*t*t+sin(bounce*PI)*9;
   const u=spread*(7+3*base),v=spread*(i%2?7:-6);
   const cu=cos(u),su=sin(u),cv=cos(v),sv=sin(v);
   const size=1-.67*ease(k/.58);
   return ([X,Y,Z])=>{
     if(fixed)return [X,Y,Z];
     const b=(Y-y)*cu-(Z-z)*su,c=(Y-y)*su+(Z-z)*cu;
     return [x+dx+size*((X-x)*cv-b*sv),y+dy+size*((X-x)*sv+b*cv),max(0,h+size*c)]
   }
 }

 function normal(a,b,c){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
   const i=y*w-z*v,j=z*u-x*w,k=x*v-y*u,d=hypot(i,j,k)||1;
   return [i/d,j/d,k/d]
 }
 // Broad planes in dusty lilac shade and honey-coloured sun. Surface
 // colour is quantised by plane, without per-pixel grain or dithering.
 const shadeStone=[[75,63,82],[95,81,100],[108,94,109],[120,104,117],[131,116,127],[148,133,140],[168,152,153],[187,171,161]];
 const sunStone=[[111,84,95],[137,106,109],[152,121,116],[164,134,123],[183,154,137],[202,173,146],[222,196,162],[244,218,178]];
 function mineral(id,x,y,z,n,bias,light,damage){
   const [nx,ny,nz]=n,top=designs[id].height-z;
   const facing=nz>.945?5.25:nz>.28?5.42-1.64*nx:nz<-.3?.15:2.47-1.51*nx;
   const base=cap((17-z)/17);
   let tone=round(facing+bias*1.82-.83*base);
   if(nz>.945&&top<28)tone=5;
   // Joined islands of muted lichen, restricted mostly to ledges.
   const patch=sin(.126*x+.09*y+id*2.1)+cos(.213*y-.053*x+.65*id)+
     .44*sin(.26*x+.14*y+id)+.28*sin(.42*y-.28*x);
   const lichen=(nz>.55&&patch>1.14)||(top<25&&patch>1.82&&top<16+2.7*patch)||
     (z<10&&patch>1.38);
   if(damage){
     for(let k=0;k<damage;k++){
       const slope=k%2?1:-1;
       const span=designs[id].height*[.52,.71,.24][k]+slope*x*.51+sin(x*.22+id)*3+sin(x*.36+y*.19)*2.1;
       const line=z-span;
       if(abs(line)<1.55+k*.15||abs(x+sin(z*.23)*3+line*.44-8*(k-1))<1.7&&line>0&&line<19)
         return [72,58,74];
       if(line> -4&&line<0)tone++
     }
   }
   const level=cap(tone,0,7),warm=sunStone[level],cool=shadeStone[level];
   let r=round(mix(cool[0],warm[0],light)),g=round(mix(cool[1],warm[1],light)),b=round(mix(cool[2],warm[2],light));
   // A few broad planes of reflected skylight and a small chip on
   // the lip. Neither depends on the screen's pixel coordinates.
   const edge=abs(nz)<.24&&abs(nx)<.4&&ny>.8;
   const tint=edge?11:nz>.95&&patch< -1.35?-8:
     nz<.24&&z>18&&top>33&&z+.64*x<designs[id].height*.42?-7:0;
   if(lichen){
     r-=24;g-=4;b-=31
   }
   return [r+tint,g+tint,b+tint]
 }
 // Paint against one fixed projection in even light. Keep the original
 // pixels separate from the editable canvas so undo can restore the mesh.
 const width=36,height=64,anchor=52,originals=[],edits=[];
 function frame(id){
   return tile({id,hp:6},0,true).image
 }
 function apply(id,pixels){
   if(pixels.size&&!originals[id])frame(id);
   edits[id]=pixels.size?new Map(pixels):null
 }
 // The difference between the live surface and the neutral sample carries
 // lighting and cracks through the painted layer. Editor colours are ARGB;
 // the canvas buffer stores RGBA bytes in little-endian order.
 function painted(argb,original,live){
   if(!argb)return 0;
   const channel=shift=>cap((argb>>(16-shift)&255)+(live>>shift&255)-(original>>shift&255),0,255);
   return (argb&0xff000000)|channel(0)|(channel(8)<<8)|(channel(16)<<16)
 }
 function tile(p,damage,neutral=false){
   const mesh=model(p.id),fall=!p.hp,w=fall?96:width,h=fall?96:height;
   const cx=w>>1,cy=fall?60:anchor;
   const baseLight=neutral?.5:Turf.light(p.x,p.y);
   const paint=!neutral&&edits[p.id];
   // Original paint coordinates stay in the editor's neutral projection.
   // Transfer those UVs to the lowered roof camera just like the debris.
   const roof=!neutral&&Rooftop.enabled;
   const {depth:angle,sx:dx,sy:dy}=roof?RoofProjection:FieldProjection;
   const depth=([,y,z])=>y+angle*z;
   const uv=(fall||roof)&&paint?new Int16Array(w*h).fill(-1):null;
   const image=document.createElement('canvas');
   image.width=w;image.height=h;
   const c=image.getContext('2d'),raw=c.createImageData(w,h),rgb=new Uint32Array(raw.data.buffer);
   const zbuf=new Float32Array(w*h).fill(-Infinity);
   const transforms=fall?mesh.centers.map((v,i)=>transform(v,i,p)):null;
   const project=([x,y,z])=>[cx+x/px,cy+(angle*y-z)/px];
   for(const f of mesh.faces){
     if(!fall&&f.inside)continue;
     const tx=transforms?.[f.group];
     const a=tx?tx(f.a):f.a,b=tx?tx(f.b):f.b,d=tx?tx(f.c):f.c;
     const n=normal(a,b,d);
     if(n[1]+angle*n[2]<=0)continue;
     raster(project(a),project(b),project(d),w,h,(i,u,v)=>{
       const k=1-u-v,q=depth(a)*k+depth(b)*u+depth(d)*v;
       if(zbuf[i]>q)return;
       zbuf[i]=q;
       const x=a[0]*k+b[0]*u+d[0]*v,y=a[1]*k+b[1]*u+d[1]*v,z=a[2]*k+b[2]*u+d[2]*v;
       const light=neutral?.5:round(6*mix(baseLight,Turf.light(p.x+x+dx*z,p.y+y*angle+dy*z),.37))/6;
       const [r,g,b0]=mineral(p.id,x,y,z,roof?[-n[0],n[1],n[2]]:n,f.bias,light,damage);
       rgb[i]=0xff000000|(b0<<16)|(g<<8)|r;
       if(uv){
         // Follow the original face as the wedge rotates. Freshly exposed
         // interior facets keep their mineral texture.
         const X=f.a[0]*k+f.b[0]*u+f.c[0]*v;
         const Y=f.a[1]*k+f.b[1]*u+f.c[1]*v;
         const Z=f.a[2]*k+f.b[2]*u+f.c[2]*v;
         uv[i]=f.inside?-1:floor(anchor+(view*Y-Z)/px)*width+floor(width/2+X/px)
       }
     })
   }
   // A narrow contact edge under overhangs. Keep sunlit ridges clear.
   for(let i=w;i<rgb.length-w;i++){
     const color=rgb[i];if(!color)continue;
     if(zbuf[i-w]-zbuf[i]>7||!rgb[i+w])
       rgb[i]=0xff000000|((color&0xfefefe)>>1)+((color&0xfcfcfc)>>2)
   }
   if(neutral)originals[p.id]=rgb;
   if(paint){
     const base=originals[p.id];
     if(uv){
       for(let i=0;i<uv.length;i++){
         const j=uv[i];
         if(base[j]&&paint.has(j))rgb[i]=painted(paint.get(j),base[j],rgb[i])
       }
     }else for(const [i,color] of paint)rgb[i]=painted(color,base[i],rgb[i])
   }
   c.putImageData(raw,0,0);
   return {image,cx,cy}
 }
 function draw(g,p){
   const hurt=p.hp?(p.hp===6?0:p.hp>=4?1:p.hp>=2?2:3):0;
   const key=Biomes.current+(p.hp?'live'+hurt:'fall'+min(48,floor(p.age*60)));
   if(!p.art||key!==p.art.key||p.art.x!==p.x||p.art.y!==p.y||p.art.paint!==edits[p.id])
     p.art={...tile(p,hurt),key,x:p.x,y:p.y,paint:edits[p.id]};
   const {image,cx,cy}=p.art;
   const x=round(p.x),y=round(p.y),swipe=(p.flash||0)*sin(p.flash*6);
   g.imageSmoothingEnabled=false;
   // Translate the cached block up through a fixed ground opening. The
   // courses do not stretch and the foreground grass stays at the base.
   const buried=p.rise?p.rise.height-p.height:0;
   if(buried){
     const r=p.radius,lip=r*mix(.46,1,ease(1-buried/20));
     g.save();g.globalAlpha*=ease(p.height/20);
     g.beginPath();g.moveTo(x-2*r,y-p.height-18);g.lineTo(x+2*r,y-p.height-18);
     g.lineTo(x+2*r,y);g.lineTo(x+r,y);g.lineTo(x+.45*r,y+lip);
     g.lineTo(x-.45*r,y+lip);g.lineTo(x-r,y);g.lineTo(x-2*r,y);g.closePath();g.clip()
   }
   g.drawImage(image,x-cx*px+round(swipe*cos(p.angle)*3),y-cy*px+buried+round(swipe*sin(p.angle)*3),image.width*px,image.height*px);
   if(buried){
     g.restore();
     if(fxOn){
       const alpha=g.globalAlpha,t=p.rise.u;
       g.globalAlpha*=sin(t*PI);
       for(let i=0;i<14;i++){
         const a=2.4*i+p.id,r=p.radius+t*(10+i*1.2);
         const size=2+i%3;
         g.fillStyle=i%3?'#efd4a2':'#84604c';
         g.fillRect(round(x+r*cos(a)),round(y+r*(Rooftop.enabled?RoofProjection.depth:view)*sin(a)-(9+i)*4*t*(1-t)),size,size)
       }
       g.globalAlpha=alpha
     }
   }
   if(p.flash>0&&fxOn){
     const alpha=g.globalAlpha;
     for(let i=0;i<12;i++){
       const a=p.angle+i*2.4,t=1-p.flash,r=t*(16+i*2);
       const h=(p.hp?p.height*.41:22)+t*(22+i*3)-t*t*43;
       g.globalAlpha=alpha*p.flash;
       g.fillStyle=i%3?'#efe1ba':'#726b5f';
       g.fillRect(round(x+cos(a)*r),round(y+.6*sin(a)*r-h),i%2?2:4,2)
     }
     g.globalAlpha=alpha
   }
   Turf.foreground(g,p.x,p.y+p.radius*.32)
 }
 return {dimensions,shade,draw,frame,apply}
})();
