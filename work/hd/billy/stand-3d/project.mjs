import {Vector3} from 'three';
import {makeModel} from './model.mjs';
import atlas from '../art.cjs';
import turning from './turn-head.cjs';
export const names=['正面','右下','正右','右上','背面','左上','正左','左下'];
export const octant=yaw=>((Math.floor(yaw/45+.5)%8)+8)%8;
export const model=makeModel();
const K=0x191725,rad=Math.PI/180,point=new Vector3(),dot=new Vector3();
const palette=new Set([0xfff06b,0xee9824,0xffbb43]);
const groupID=['Chest','Head','Shoulder.R','Shoulder.L','Pistol.R','Pistol.L','Scarf','Hip.R','Hip.L','Hips'];
const vertices=[],triangles=[],gunVertices=[[],[]];
function visit(mesh,id){
 if(groupID.includes(mesh.name))id=groupID.indexOf(mesh.name);
 if(mesh.isMesh){
   const g=mesh.geometry,offset=vertices.length/3,xyz=g.getAttribute('position'),base=mesh.material.color.getHex();
   const index=g.index?.array??Array.from({length:xyz.count},(_,i)=>i);
   for(let i=0;i<xyz.count;i++){
     if(id===4||id===5)gunVertices[id-4].push(vertices.length);
     vertices.push(0,0,0);
   }
   const slide=(id===4||id===5)&&mesh.position.y>1.85;
   for(let k=0;k<index.length;k+=3)triangles.push([(index[k]+offset)*3,(index[k+1]+offset)*3,(index[k+2]+offset)*3,base,id,slide]);
   mesh.userData.offset=offset*3;
 }
 for(const child of mesh.children)visit(child,id);
}
visit(model.root,0);
const projected=new Float32Array(vertices.length);
let aiming=false, refined=false;
export function setPose(values,time=0){
 model.pose(values,time);
 syncMesh(!!values.aim,values.slim??!!values.aim);
}
export function syncMesh(active,slim){
 aiming=active;refined=slim;
 model.root.traverse(m=>{
  if(!m.isMesh)return;
  const src=m.geometry.attributes.position;
  for(let i=0,j=m.userData.offset;i<src.count;i++,j+=3){
    point.fromBufferAttribute(src,i).applyMatrix4(m.matrixWorld);
    vertices[j]=point.x;vertices[j+1]=point.y;vertices[j+2]=point.z;
  }
 });
}
setPose({});
const shade=(c,v)=>{
 const r=(c>>16)*v,g=((c>>8)&255)*v,b=(c&255)*v;
 return Math.min(255,r+1)<<16|Math.min(255,g+1)<<8|Math.min(255,b+3);
};
// Match the dark cloth, cold metal and white highlights of the roster.
// Shadows are grouped by material, not by the tiny triangles of the mesh.
const ink=0x151624, cloth=0x292937, fold=0x414052,steel=0x708094;
function fabric(base,light,id){
 const lit=light>.22, shadow=light<-.15;
 switch(base){
 case 0xd83037: case 0xd82133:
   if(id===6)return lit?0xe52836:0xb51630;
   return light>.72?0xff6350:lit?0xf23c3c:shadow?0x8b152e:0xb91b30;
 case 0xf44940:return lit?0xff604b:0xe83137;
 case 0xba132d:case 0x8c1d2e:return lit?0xb6192c:0x7a122b;
 case 0xffbb43:return 0xffbc52;
 case 0xfff8ec:case 0xf0ece8:case 0xdbe1eb:return lit?0xfffeff:0xc7d1de;
 case 0xa6aec2:return lit?0xc7d1de:steel;
 case 0x898ba4:case 0x838398:case 0x70728a:return lit?0x97a9ba:0x58596f;
 case 0x171622:return id===7||id===8?(lit?cloth:ink):ink;
 case 0x272635:case 0x333241:case 0x454558:
    if(id===7||id===8)return light>.44?fold:cloth;
    return lit?fold:cloth;
 default:return lit?steel:fold;
 }
}
// A few clean values per material at game resolution, keeping the face atlas intact.
function pixelTone(c,id){
 const r=c>>16,g=(c>>8)&255,b=c&255;
 if(refined&&id!==4&&id!==5)return c;
 if(id===1)return c;
 if(r>2*g&&g<b*1.4&&r>90){
  return r>233?0xf95546:r>201?0xdc3131:r>168?0xb91f31:r>129?0x91172d:0x65162b;
 }
 if(r>190&&g>127&&b<125)return 0xffbd4a;
 if(id===4||id===5){
   return b<58?0x262334:b<84?0x3c3a4a:b<117?0x505169:b<161?0x686e87:0xa5aec2;
 }
 if((id===2||id===3)&&r>180&&g>163&&b>149)return r>218?0xfff6ed:0xccc9cf;
 if(b>=r&&b>=g){
   return b<49?0x211e2b:b<64?0x302d3c:b<77?0x3f3c50:b<99?0x4d4b60:b<134?0x616475:b<175?0x83879c:b<212?0xadb5bf:0xe3e8ed;
 }
 return c;
}
const surface=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
export const size=[38,48];
const cache=new Map();
function buffer(w,h,tag){
 const key=w+'x'+h+tag;
 let b=cache.get(key);
 if(!b){b={depth:new Float32Array(w*h),color:new Uint32Array(w*h),ids:new Int8Array(w*h)};cache.set(key,b)}
 b.depth.fill(-1000);b.color.fill(0);b.ids.fill(-1);return b;
}
// Choose one material per pixel. Thin highlights (sight, cuff, eye) may
// win a close tie, but never bleed into another body part or the background.
function resolve(src,w,h,factor,tag){
 const target=buffer(w,h,tag);
 const row=w*factor;
 for(let y=0,t=0;y<h;y++)for(let x=0;x<w;x++,t++){
   const at=(x+y*row)*factor;
   let coverage=0,best=-1,index=-1;
   for(let v=0;v<factor;v++)for(let u=0;u<factor;u++){
     const n=at+v*row+u,id=src.ids[n];
     if(id<0)continue;
     coverage++;
     const rgb=src.color[n],r=rgb>>16,g=(rgb>>8)&255,b=rgb&255;
     const priority=(r===255&&g>174&&b<140?3.2:
       (id===4||id===5)&&r>146&&g<100?1.86:0);
     const score=priority+(r+g+b)/780-(Math.abs(u-1)+Math.abs(v-1))*.25;
     if(score>best){best=score;index=n}
   }
   if(coverage<4)continue;
   target.color[t]=pixelTone(src.color[index],src.ids[index]);target.ids[t]=src.ids[index];target.depth[t]=src.depth[index];
 }
 return target;
}
// Orthographic projection with a depth test at each sample. The optional
// head atlas only replaces head colour and silhouette. The face still
// takes part in visibility in exactly the same 3D pose as the body.
export function render(yaw,tilt,mode,scale=1,bones=false,live=null){
 const pixel=mode!=='model',hybrid=mode==='mixed';
 const samples=pixel?3:1;
 let z=pixel?samples:scale,w=(aiming?56:size[0])*z,h=size[1]*z,ox=w*.5,oy=h-5*z;
 const a=yaw*rad,b=tilt*rad,C=Math.cos(a),S=Math.sin(a),U=Math.cos(b),V=Math.sin(b);
 const project=(x,y,z0)=>[ox+(x*C+z0*S)*z,oy-(y*U-(z0*C-x*S)*V)*z,(z0*C-x*S)*U+y*V];
 for(let k=0;k<vertices.length;k+=3){
   const x=vertices[k],y=vertices[k+1],d=vertices[k+2],front=d*C-x*S;
   projected[k]=ox+(x*C+d*S)*z;
   projected[k+1]=oy-(y*U-front*V)*z;
   projected[k+2]=front*U+y*V;
 }
 // Align the two sampling lattices at the muzzle. Their projected axes
 // are already parallel; this keeps the pixel staircase in phase as well.
 const muzzles=[];
 if(aiming&&pixel){
   const tips=model.arms.map(({gun})=>project(...point.set(0,11.4,-1.59).applyMatrix4(gun.matrixWorld).toArray()));
   for(const [i,[x,y,d]] of tips.entries()){
     const u=Math.floor(x/z),v=Math.abs(tips[0][1]-tips[1][1])<.36*z
       ?Math.floor((tips[0][1]+tips[1][1])/(2*z)):Math.floor(y/z);
     muzzles.push([u,v,d]);
     const dx=(u+.5)*z-x,dy=(v+.5)*z-y;
     const order=live?.blades?.[i]?.depth;
     for(const k of gunVertices[i]){
       projected[k]+=dx;projected[k+1]+=dy;
       if(order==='front')projected[k+2]+=80;
       if(order==='behindBody')projected[k+2]-=80;
       if(order==='behindHead')projected[k+2]+=40;
     }
   }
 }
 let scene=buffer(w,h,0),face=hybrid?buffer(w,h,1):scene;
 const aligned=aiming&&pixel&&(!live||live.aligned);
 const rail=aligned&&Math.abs(S)>.41;
 for(const [i,j,k,tone,id,slide] of triangles){
   if(rail&&slide)continue;
   const {depth,color,ids}=id===1?face:scene;
   const x=projected[i],y=projected[i+1],d=projected[i+2];
   const ax=projected[j]-x,ay=projected[j+1]-y,az=projected[j+2]-d;
   const bx=projected[k]-x,by=projected[k+1]-y,bz=projected[k+2]-d;
   const det=ax*by-ay*bx;
   if(Math.abs(det)<1e-7)continue;
   const left=Math.max(0,Math.ceil(x+Math.min(0,ax,bx)-.5)),right=Math.min(w-1,Math.floor(x+Math.max(0,ax,bx)-.5));
   const top=Math.max(0,Math.ceil(y+Math.min(0,ay,by)-.5)),bottom=Math.min(h-1,Math.floor(y+Math.max(0,ay,by)-.5));
   if(right<left||bottom<top)continue;
   const nx=z*(ay*bz-az*by)/det,ny=z*(az*bx-ax*bz)/det;
   const light=(-.37*nx-.74*ny+.56)/Math.sqrt(1+nx*nx+ny*ny);
   const coef=pixel?(light>.72?1.1:light>.16?1:light>-.34?.83:.65):.78+.31*light;
   const c=refined&&pixel&&id!==1&&id!==4&&id!==5?fabric(tone,light,id):palette.has(tone)?tone:shade(tone,coef);
   for(let q=top;q<=bottom;q++)for(let p=left;p<=right;p++){
     const f=((p+.5-x)*by-(q+.5-y)*bx)/det,g=(ax*(q+.5-y)-ay*(p+.5-x))/det;
     if(f<-.00001||g<-.00001||f+g>1.00001)continue;
     const at=q*w+p,dep=d+az*f+bz*g;
     if(dep<=depth[at])continue;
     color[at]=c;depth[at]=dep;ids[at]=id;
   }
 }
 if(pixel){
   z=1;w/=samples;h/=samples;ox/=samples;oy/=samples;
   scene=resolve(scene,w,h,samples,2);
   if(hybrid)face=resolve(face,w,h,samples,3);
 }
 const {depth,color,ids}=scene;
 if(hybrid){
   const dir=live?.dir??octant(yaw),half=live?.passing;
   const part=half==null?(live?.parts||atlas)['b_'+['front','three','side','turn','back','turn','side','three'][dir]]:
     turning[(Math.min(half,16-half)-1)/2];
   const mirror=half==null?dir>4:half>8;
   const pos=project(...dot.setFromMatrixPosition(model.head.matrixWorld).toArray());
   const left=Math.round(pos[0])-part.p[0],top=Math.round(pos[1])-part.p[1]+1;
   for(let j=0;j<part.h;j++)for(let i=0;i<part.w;i++){
     const x=left+i,y=top+j;if(x<0||x>=w||y<0||y>=h)continue;
     const c=part.v[j*part.w+(mirror?part.w-i-1:i)];if(!c)continue;
     const t=y*w+x;
     const proxy=face.depth[t]===-1000?pos[2]+(pos[1]-y)*V:face.depth[t];
     if(depth[t]>proxy&&live?.blades?.[ids[t]-4]?.depth!=='behindHead')continue;
     color[t]=c;ids[t]=1;depth[t]=proxy;
   }
 }
 // At this scale a polygonal slide plus two ink contours would fuse the
 // guns. Use the same projected profile and depth along each barrel.
 if(rail){
   const pitch=live?.pitch||0,cp=Math.cos(pitch),sp=Math.sin(pitch);
   const run=Math.abs(S)*cp,sign=Math.sign(S),count=Math.round(run*8.9);
   for(const [i,[x,y,d]] of muzzles.entries()){
     // Widen away from the other barrel. Choose the edge by hand and
     // facing so recoil cannot flip the extra row between frames.
     const upper=i===(sign>0?1:0);
     for(let l=0;l<count;l++){
       const t=l/run, u=x-sign*l,v=y-Math.round(t*(C*V*cp+U*sp));
       const dep=d-t*(C*U*cp-V*sp)+.32;
       const paint=(row,tone)=>{
         const idx=row*w+u;
         if(depth[idx]>dep&&ids[idx]!==i+4)return;
         ids[idx]=i+4;depth[idx]=dep;color[idx]=tone;
       };
       const breech=l===count-1;
       const top=v-(upper?1:0);
       paint(top,breech?0xe33638:l===0?0x535265:l===1?0xadb9ce:0x78879f);
       paint(top+1,breech?0x83172c:l===0?0x353546:0x505169);
       if(l>=count-3||Math.abs(C)>.42)paint(top+2,cloth);
     }
   }
 }
 const can=live?null:surface(w,h),ctx=can?.getContext('2d'),image=ctx?.createImageData(w,h),out=live?new Uint8ClampedArray(w*h*4):image.data;
 const border=refined&&pixel?ink:K;
 const edges=[-w,-1,1,w],r=pixel?1:Math.max(1,Math.round(z*.12));
 for(let i=w;i<w*h-w;i++){
   let c=color[i];
   for(const stride of edges){
     const t=i+stride*r;
     if(!color[t])continue;
     if(hybrid&&ids[t]===1)continue;
     if(!c){c=border;break}
     if(ids[i]!==ids[t]&&depth[t]-depth[i]>2.38){
       if(ids[i]===1&&ids[t]!==4&&ids[t]!==5)continue;
       c=border;break;
     }
   }
   if(c){const u=4*i;out[u]=c>>16;out[u+1]=(c>>8)&255;out[u+2]=c&255;out[u+3]=255}
 }
 if(aligned){
   // Test the winning part at each texel, keeping the glove and head in front.
   for(const [i,[x,y,d]] of muzzles.entries()){
     const mark=(u,v,tone,cap=false)=>{
       const t=v*w+u;
       if(ids[t]!==i+4&&(!cap||depth[t]>d))return;
       out[4*t]=tone>>16;out[4*t+1]=(tone>>8)&255;out[4*t+2]=tone&255;out[4*t+3]=255;
     };
     if(Math.abs(S)<.23&&C>0){
       // Front-on slide, top sight and a dark bore. Keep the silhouette
       // distinct from the two black gloves at native resolution.
       const rise=Math.round(9.5*V);
       for(let k=2;k<=rise;k++){
         mark(x-1,y-k,ink,true);mark(x,y-k,k===rise?0xde3234:0x838fa4,true);mark(x+1,y-k,ink,true);
       }
       for(const [j,row] of ['.###.','#haa#','#a#s#','#sss#','.###.'].entries()){
         for(const [k,c] of [...row].entries())if(c!=='.')
           mark(x+k-2,y+j-2,{'#':ink,h:0xc7d1de,a:0x97a9ba,s:0x53576d}[c],true);
       }
     }else if(rail&&Math.abs(C)<.29){
       // Square off the last texel of the slide rather than ending it in a point.
       mark(x+Math.sign(S),y-1,ink,true);mark(x+Math.sign(S),y+1,ink,true);
     }
   }
 }
 if(live)return {w,h,out,ids};
 ctx.putImageData(image,0,0);
 const result={can,ids,depth};
 if(bones){
    const sk=surface(w*scale/z,h*scale/z),g=sk.getContext('2d');
    g.imageSmoothingEnabled=false;g.drawImage(can,0,0,sk.width,sk.height);
    g.scale(scale/z,scale/z);
    const joint=(obj,local=[0,0,0])=>project(...point.set(...local).applyMatrix4(obj.matrixWorld).toArray()).slice(0,2);
    const segment=(joints,col)=>{
     for(const stroke of ['#1a203b',col]){
       g.beginPath();for(const [x,y] of joints)g.lineTo(x,y);
       g.lineWidth=(stroke===col?.15:.38)*z;g.strokeStyle=stroke;g.stroke();
     }
     for(const [x,y] of joints){
       g.beginPath();g.arc(x,y,.4*z,0,Math.PI*2);g.fillStyle=col;g.fill();
       g.lineWidth=.11*z;g.strokeStyle='#151928';g.stroke();
     }
    };
    segment([joint(model.hips),joint(model.head)],'#b68dff');
    for(const [i,limb] of model.arms.entries()){
      const {shoulder,elbow,wrist,hand,gun}=limb;
      const col=i?'#39ecce':'#ffb33c';
      segment([joint(shoulder),joint(elbow),joint(wrist),joint(hand),joint(gun,[0,1,-1.7]),joint(gun,[0,11.4,-1.7])],col);
      const {leg,knee,ankle}=model.legs[i];
      segment([joint(leg),joint(knee),joint(ankle)],col);
    }
    result.can=sk;
 }
 return result;
}
