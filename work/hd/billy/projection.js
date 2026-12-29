// Aimed pistols lie in the ground plane, including during recoil. The art
// uses a higher viewpoint on boots than on the upper body. Work with
// ONE orthographic camera for both guns, including the up/down shots.
const barrelDepth=.565, barrelHeight=Math.sqrt(1-barrelDepth*barrelDepth);
function billyProject(direction,pitch){
 const ax=Math.cos(direction),ay=Math.sin(direction)/barrelDepth;
 const inv=1/Math.hypot(ax,ay);
 const x=ax*inv*Math.cos(pitch);
 const y=ay*inv*Math.cos(pitch)*barrelDepth-Math.sin(pitch)*barrelHeight;
 const z=ay*inv*Math.cos(pitch)*barrelHeight+Math.sin(pitch)*barrelDepth;
 const projection=Math.max(.001,Math.hypot(x,y));
 return {axis:[x/projection,y/projection],depth:z,projection};
}
// A sub-pixel change of yaw must never turn the grip upside down.
// Paint the slide, grip, end cap and front sight on one native grid.
// A repainted / resized gun still uses the artist's own full sprite.
const billyStock={};
for(const id of Object.keys(Parts))if(id.startsWith('b_')&&Parts[id].v)billyStock[id]=Parts[id].v.slice();
const billyBodyIds=Object.keys(billyStock).filter(id=>!/^b_(front|side|three|back|turn)$/.test(id));
billyLook.edited=()=>billyBodyIds.some(id=>!billyOriginal(id));
function billyOriginal(id){
 const a=Parts[id],b=billyStock[id];
 return !a.customSize&&a.v.length===b.length&&b.every((c,i)=>a.v[i]===c);
}
// Connect the same snapped joints used for the grip. A short projected
// forearm still has a rolled cuff, rather than a compressed 7-row sprite.
function billySleeve(id,from,to,capSide){
 if(!billyOriginal(id))return null;
 const cuff=id==='b_glove';
 const dx=Math.round(to[0])-Math.round(from[0]),dy=Math.round(to[1])-Math.round(from[1])+(cuff?1:0);
 const len=Math.max(.01,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len;
 const x0=Math.min(0,dx)-3,y0=Math.min(0,dy)-3,w=Math.abs(dx)+7,h=Math.abs(dy)+7;
 const v=new Uint32Array(w*h),ink=0x181622;
 const band=Math.max(.3,len-3.49);
 for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
   const along=x*ux+y*uy,t=clamp(along,0,len);
   const a=x-t*ux,b=y-t*uy;
   const distance=a*a+b*b;
   if(distance>(cuff?5.44:6.29))continue;
   const shade=b+.34*a;
   let c=ink;
   if(distance<(cuff?2.20:2.54)){
     if(!cuff){
       c=shade>.86?0x822132:shade<-.5?0xf55b45:0xd83b37;
       if(along>len*.65)c=shade<-.8?0xd83b37:0xa42832;
       if(!capSide&&along<1.25&&shade<-.56)c=0xff9067;
       if(along>1.5&&along<2.53&&shade>.2)c=0x99202d;
     }else if(along<band-.6){
       c=shade>.42?0xa42832:shade<-.55?0xf55b45:0xd83b37;
     }else if(along<band+1.27){
       c=shade>.63?0x929aa8:shade<-.36?0xfffbf4:0xd5d9df;
     }else{
       c=shade<-.6?0x777787:shade>.3?0x282632:0x43414e;
     }
   }else if(cuff&&along<-.25)c=0x75202b;
   else if(cuff&&along>band-.54&&along<band+1.12&&shade<-.4)c=0x98a4b0;
   v[(y-y0)*w+x-x0]=c;
 }
 return {w,h,v,p:[-x0,-y0]};
}
function billySlide(gun,hand,back,slide){
 if(!billyOriginal('b_gun'))return null;
 // Quantise the local vector once, independent of the sub-pixel position
 // of each wrist. Rounding world endpoints separately can split the rails.
 const snap=n=>Math.sign(n)*Math.round(Math.abs(n)*gun.length);
 const dx=snap(gun.axis[0]),dy=snap(gun.axis[1]);
 const right=Math.abs(dx)<=1?(hand?-1:1):Math.sign(dx),pitch=gun.spatialZ;
 const side=Math.abs(dx)>Math.abs(dy),distance=Math.max(1,Math.abs(dx),Math.abs(dy));
 const x0=Math.min(-4,dx-3),y0=Math.min(-4,dy-3);
 const w=Math.max(5,dx+4)-x0,h=Math.max(6,dy+4)-y0;
 const v=new Uint32Array(w*h),color=(a,b,col)=>{v[(b-y0)*w+(a-x0)]=col};
 const ink=0x181622,dark=0x282632,steel=back?0x474653:0x5d5d6b,
   grey=back?0x858797:0xa4a8b6,silver=back?0xbbc3cf:0xe0e4e2,red=0xe44836;
 // Palm and magazine. The pistol butt always sits below the index finger.
 for(let i=-2;i<=1;i++){
   color(i*right,1,i===0?0xd83834:ink);
   color(i*right,2,i===-1?grey:i===0?dark:ink);
   color(i*right,3,ink);
 }
 color(-right,1,steel);color(0,2,0x484650);
 // Long axis rasterised once per row/column. Keep the top rail continuous
 // on steep diagonals instead of losing it to nearest-neighbour rotation.
 const spine=(i,t,c)=>{
   const a=Math.round(i*dx/distance),b=Math.round(i*dy/distance);
   color(a+(side?0:t),b+(side?t:0),c);
 };
 const receiver=Math.min(3,Math.round(distance*.26));
 const rear=-1-Math.round(slide*1.1);
 for(let i=rear;i<=distance;i++){
   const cap=i===rear||i===distance;
   // At 45 degrees the staircase already consumes some of the width.
   // Keep a full spine of light steel between its two dark outlines.
   const edge=side?1:(dx===0?hand?1:-1:dx*dy>0?-1:1);
   spine(i,-edge,ink);spine(i,edge,ink);spine(i,-2*edge,ink);
   spine(i,0,cap?ink:i<receiver?(i===0?red:0x862831):i===receiver?ink:steel);
   if(side&&!cap)spine(i,-1,i===receiver?0x81818a:i<receiver?0x434150:grey);
   if(!side&&!cap)spine(i,-edge,i<receiver?0x777783:i===distance-1?silver:grey);
   if(!side&&pitch>.66&&i>0&&i<distance-1)spine(i,0,i===1?0xbd3834:steel);
 }
 if(distance>=5){
   if(side){
     spine(distance-2,-3,ink);spine(distance-1,-3,ink);
     spine(distance-2,-2,steel);spine(distance-1,-1,silver);
     spine(rear+1,-2,0x802332);
   }else{
     spine(0,1,red);spine(0,2,ink);
   }
 }
 if(pitch>.48){
   // Looking into the muzzle. The darker bore is surrounded by a
   // square metal lip, so a head-on shot reads differently from a heel.
   const near=pitch>.72;
   for(let i=-1;i<=1;i++){
     color(dx+i,dy-1,i?grey:silver);color(dx+i,dy,i?steel:ink);
     color(dx+i,dy+1,ink);
   }
   if(near){
     for(const j of [-1,1]){
       color(dx+2*j,dy-1,ink);color(dx+2*j,dy,ink);
       color(dx+j,dy,j===-1?silver:grey);
       color(dx+2*j,dy+1,ink);color(dx+j,dy+1,steel);
     }
     color(dx,dy-2,ink);color(dx,dy-1,silver);
     color(dx,dy,0x100e1c);color(dx,dy+1,grey);color(dx,dy+2,ink);
   }
 }else if(pitch<-.44){
   // Looking over the hammer: top bevel and a tiny red rear sight.
   color(0,1,red);color(-1,0,grey);color(1,0,grey);
 }
 return {w,h,p:[-x0,-y0],v};
}
// Shear individual jacket rows between the waist and the shoulder line.
// No resampling of insignia, buckle or collar on breathing frames.
function billyCoat(id,neck,hip,turn,flip){
 const {p,w,h,v}=Parts[id];
 if(Parts[id].customSize)return;
 const lean=Math.round(neck[0])-Math.round(hip[0]);
 const shear=Math.round(turn);
 if(!lean&&!shear)return;
 const edge=Math.abs(lean)+Math.abs(shear),stride=w+edge*2;
 const out=new Uint32Array(stride*h);
 for(let y=0;y<h;y++){
   const ratio=1-y/(h-1);
   const shift=Math.round((ratio*lean+shear*Math.sin(Math.PI*ratio))*flip);
   for(let x=0;x<w;x++)out[y*stride+edge+x+shift]=v[y*w+x];
 }
 return {v:out,w:stride,h,p:[p[0]+edge,p[1]]};
}
