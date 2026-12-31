// A pose is a snapshot: no live Three.js nodes or painted pixels are held
// here. The same projected joints drive combat, picking and the editor.
import {soleHalfWidth} from './model.mjs';
import passingHeads from './turn-head.cjs';
const coats=['profile','oblique','chest','oblique','profile','rear3','rear','rear3'];
const heads=['side','three','front','three','side','turn','back','turn'];
const round=Math.round, clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const snap=([x,y])=>[round(x),round(y)];
const delta=(a,b)=>[b[0]-a[0],b[1]-a[1]];
const right=[1,0],down=[0,1];
const forward=(v,d)=>[v[0]/d,v[1]/d];
const across=([x,y])=>[y,-x];
const unit=v=>forward(v,Math.hypot(...v)||1);

export function costume(p,model,project,blades){
 const {head,chest,hips,arms,legs,scarf}=model;
 const hip=project(hips),neck=project(head),spine=project(chest,0,6,0);
 const d=(2-round(p.theta/(Math.PI/4))%8+8)%8,hd=p.headDir??p.d;
 const back=d>=5,side=d===0||d===4,left=d>=3&&d<=5;
 const sign=left?-1:1,flank=side?1:d===2||d===6?0:.72;
 const layers=[];
 function put(z,key,pos,flip=1,x=right,y=down){
   const layer={id:'b_'+key,z,at:snap(pos),x,y,flip};
   layers.push(layer);
   return layer;
 }
 function limb(z,key,start,end,flip){
   const v=delta(snap(start),snap(end)),length=Math.hypot(...v);
   const axis=length?unit(v):down;
   // Foreshortening may hide a joint. Keep the cap wide enough to
   // meet the sleeve even at a full bend.
   put(z,key,start,flip,across(axis),length>=3?forward(v,5):axis.map(n=>n*.56));
 }
 const drape=scarf.userData.drape.seam.map(({at})=>project(scarf,...at.toArray()));
 const ribbon=put(back?23:-24,'scarf',drape[0]);
 ribbon.drape=drape;
 for(const [j,{leg,knee,ankle}] of legs.entries()){
   const top=project(leg),joint=project(knee),foot=project(ankle);
   const z=clamp(foot[2]*.55,-3,3);
   const outer=(j?1:-1)*(back?-1:1);
   limb(z,'leg',top,joint,outer);
   limb(z+.2,'shin',joint,foot,outer);
   const toe=project(ankle,0,0,3.96),heel=project(ankle,0,0,-2.3);
   const shoe=(side||flank&&!back)?'shoe':back?'heel':'boot';
   const tilt=clamp((toe[1]-heel[1]-Math.cos(p.theta)*2)/6,-.55,.55);
   const facing=flank?sign:outer;
   const sole=Math.max(...[-soleHalfWidth,soleHalfWidth].flatMap(x=>[-2.3,3.96].map(t=>project(ankle,x,-1.98,t)[1])));
   put(z+.5,shoe,[foot[0],sole-3-Math.max(0,tilt*4)],facing,[1,tilt*facing]);
   const tailX=(j?1:-1)*Math.cos(p.theta),drift=hip[0]-neck[0]-p.travelX*p.w*2;
   put(back?12:-4,'flap',[hip[0]+3.6*tailX-2*flank*sign,hip[1]-1],tailX>0?-1:1,
     right,[clamp(drift/7,-.7,.7),.88]);
 }
 // Shear the textile along the spine rather than rotating its hem.
 const lean=delta(snap(neck),snap(hip));
 put(10,coats[d],hip,sign,right,[lean[0]/10,clamp(lean[1]/10,.75,1.2)]);
 put(14,d===2||d===1||d===3?'belt':'strap',hip,sign);
 put(18,'wrap',[neck[0],neck[1]],sign,[side?.79:1,0]);
 for(const [j,{shoulder,elbow,hand}] of arms.entries()){
   const a=project(shoulder),b=project(elbow),c=project(hand);
   const near=a[2]+b[2]>spine[2]*2-.5;
   const z=near?26:-16,flip=a[0]<spine[0]?1:-1;
   const wrist=c[2]>spine[2]-.8?32:-10;
   limb(z,'sleeve',a,b,flip);
   put(z+.3,'shoulder',a,flip);
   limb(wrist,'glove',b,c,flip);
   const g=blades[j],gripZ=wrist+1;
   const override={front:62,behindHead:45,behindBody:-6}[g.depth];
   const gunZ=override??(g.behind?-6:38);
   const muzzle=g.tip.map(Math.floor),v=delta(snap(g.bore),muzzle);
   // When a pistol points directly through the camera there is no
   // visible length. Keep the muzzle at the socket instead of losing it.
   if(!v[0]&&!v[1])v[1]=1;
   const up=across(unit(v));
   // The grip lives below the barrel in local sprite coordinates.
   const handSide=(c[0]-g.bore[0])*up[0]+(c[1]-g.bore[1])*up[1]>=0?1:-1;
   const gun=put(gunZ+g.spatialZ*.025,'gun',[muzzle[0]-v[0],muzzle[1]-v[1]],1,forward(v,10),up.map(q=>q*handSide));
   gun.slide=p.raise*p.pulses[j][1];
   put(override??gripZ,'grip',c,flip);
 }
 const face=put(50,heads[hd],[neck[0],neck[1]+1],hd>=3&&hd<=5?-1:1);
 if(p.passing!=null){
   face.alt=passingHeads[(Math.min(p.passing,16-p.passing)-1)/2];
   face.flip=p.passing>8?-1:1;
 }
 layers.sort((a,b)=>a.z-b.z);
 return layers;
}

function stampRibbon(part,path,plot){
 const {w,h,v,p:[u0,v0]}=part;
 // Each of the four folds follows its own projected section of cloth.
 for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],v2=delta(a,b),d=Math.hypot(...v2);
   const normal=d>.01?across(unit(v2)):right;
   // A resized scarf can extend beyond the original knot and hem.
   const start=j===1?-u0/3.5:0,end=j===4?(w-1-u0)/3.5-3:1;
   if(end<start)continue;
   const steps=Math.ceil(Math.max(4,d*2)*(end-start))+1;
   for(let i=0;i<=steps;i++){
     const f=start+(end-start)*i/steps,col=round(u0+3.5*(j-1+f));
     if(col<0||col>=w)continue;
     for(let k=0;k<h;k++){
       const tone=v[k*w+col];if(!tone)continue;
       const t=(k-v0)*.82;
       plot(round(a[0]+v2[0]*f+normal[0]*t),round(a[1]+v2[1]*f+normal[1]*t),tone);
     }
   }
 }
}

export function paint(layers,parts,{O,B,W,H},pix,raised,pick){
 for(const layer of layers){
   const {id,at:[ox,oy],x:[a,b],y:[c,d],flip}=layer;
   const part=layer.alt||parts[id];
   const high=+(id==='b_scarf'||id==='b_gun'||id==='b_grip'||id==='b_glove'||id==='b_sleeve'||id==='b_shoulder');
   const plot=(x,y,tone)=>{
     x+=O;y+=B;
     if(x<0||x>=W||y<0||y>=H)return;
     const i=y*W+x;
     pix[i]=tone;
     if(raised)raised[i]=high;
     if(pick?.index===i)pick.id=id;
   };
   if(layer.drape){stampRibbon(part,layer.drape,plot);continue}
   const {w,h,p:[cx,cy],v}=part;
   const det=a*d-b*c;
   if(Math.abs(det)<.0001)continue;
   // Inverse sample texel centers. Each live part keeps its own pivot
   // even after a resize. Clip before iterating a large edited sprite.
   const rx=Math.max(Math.abs(cx),Math.abs(w-cx)),ry=Math.max(Math.abs(cy),Math.abs(h-cy));
   const dx=Math.ceil(Math.abs(a)*rx+Math.abs(c)*ry),dy=Math.ceil(Math.abs(b)*rx+Math.abs(d)*ry);
   for(let y=Math.max(-dy,-oy-B);y<=Math.min(dy,H-B-oy-1);y++){
     for(let x=Math.max(-dx,-ox-O);x<=Math.min(dx,W-O-ox-1);x++){
       let u=cx+round((d*x-c*y)/det)*flip;
       const t=cy+round((a*y-b*x)/det);
       if(layer.slide>.5&&t===cy&&u>cx&&u<cx+8)u++;
       if(u<0||t<0||u>=w||t>=h)continue;
       const tone=v[t*w+u];
       if(tone)plot(ox+x,oy+y,tone);
     }
   }
 }
}
