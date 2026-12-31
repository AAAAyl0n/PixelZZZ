import * as T from 'three';
const V=(...p)=>new T.Vector3(...p),rad=Math.PI/180,up=V(0,1,0);
const ink=0x171622,carbon=0x272635,coal=0x333241,slate=0x454558,grey=0x70728a,
      steel=0xa6aec2,ice=0xdbe1eb,ruby=0x8c1d2e,red=0xd83037,bright=0xf44940,
      gold=0xffbb43,ivory=0xfff8ec,ash=0xc1b4b2,white=0xf0ece8;
const mats=new Map();
function material(c){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.75,metalness:.08,side:T.DoubleSide,flatShading:true}));
 return mats.get(c);
}
function group(p,n,at=[0,0,0]){
 const a=new T.Group();a.name=n;a.position.set(...at);if(p)p.add(a);return a;
}
function geo(p,g,c,at,rot,n){
 const a=new T.Mesh(g,material(c));
 a.name=n||p.name+'_'+p.children.length;a.position.set(...at);
 if(rot)a.rotation.set(...rot.map(v=>v*rad));p.add(a);return a;
}
const box=(p,c,at,size,r,n)=>geo(p,new T.BoxGeometry(...size),c,at,r,n);
function oval(p,c,at,scale,r,detail=10){
 const a=geo(p,new T.SphereGeometry(1,detail,Math.max(5,detail>>1)),c,at,r);
 a.scale.set(...scale);return a;
}
function rod(p,c,a,b,r1,r2=r1,n=8){
 const v=V(...b).sub(V(...a));
 const obj=geo(p,new T.CylinderGeometry(r2,r1,v.length(),n),c,V(...a).lerp(V(...b),.5).toArray());
 obj.quaternion.setFromUnitVectors(up,v.normalize());return obj;
}
function facet(p,c,verts,index,name){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.setIndex(index);
 g.computeVertexNormals();return geo(p,g,c,[0,0,0],null,name);
}
// Rows of elliptical sections in local Y. Offsets sweep rigid, sculpted
// pieces, such as the hair tufts, back from the character's forehead.
function loft(p,c,rows,n=10,offset=0){
 const verts=[],faces=[];
 for(let j=0;j<rows.length;j++){
   const [y,rx,rz,z=0,x=0]=rows[j];
   for(let i=0;i<n;i++){
     const a=(i+offset)*Math.PI*2/n;
     verts.push([x+rx*Math.sin(a),y,z+rz*Math.cos(a)]);
     const l=j*n+i,h=j*n+(i+1)%n;
     if(j>0)faces.push(l-n,h-n,l,l,h-n,h);
   }
 }
 const last=(rows.length-1)*n;
 for(let i=2;i<n;i++)faces.push(0,i,i-1,last,last+i-1,last+i);
 return facet(p,c,verts,faces);
}
function armor(p,c,line){
 const v=[...line,...line.map(([x,y,z])=>[x,y,z-.14])],k=line.length,idx=[];
 for(let i=1;i<k-1;i++)idx.push(0,i,i+1,k,k+i+1,k+i);
 for(let i=0;i<k;i++){const t=(i+1)%k;idx.push(i,t,k+i,k+i,t,k+t)}
 return facet(p,c,v,idx);
}
function headPart(parent){
 const h=group(parent,'Head',[0,10.18,.52]);
 loft(h,ink,[[.04,1.2,1.35,1.75],[1.95,3.6,3.45,.62],[4.5,5.12,4.5],[7.6,5.08,4.28],[10,3,2.7]],12);
 // Faceted mask. A central ridge separates the two inset yellow lenses.
 for(const s of [-1,1]){
   const face=(c,v)=>armor(h,c,v.map(([x,y,z])=>[s*x,y,z]));
   face(s<0?coal:carbon,[[0,4.4,5.36],[4.1,6,3.02],[3.42,8.26,3.11],[0,10.1,4.66]]);
   face(s<0?slate:coal,[[0,4.41,5.41],[.79,6.07,5.1],[0,10.09,4.73]]);
   face(s<0?coal:carbon,[[0,.31,3.69],[.12,3.95,5.24],[3.85,4.56,3.21],[2.76,1.79,3.1]]);
   face(0xee9824,[[.5,4.19,5.28],[3.72,4.83,3.65],[3.94,5.88,3.4],[1.28,5.02,5.04]]);
   face(0xfff06b,[[.59,4.23,5.37],[2.87,4.75,4.25],[3.88,5.79,3.53],[1.41,5.05,5.09]]);
   face(steel,[[0,9.79,4.76],[3.52,7.32,3.76],[4.61,8.6,2.64],[3.58,9.58,3.19],[0,10.59,4.5]]);
   rod(h,steel,[s*.45,.62,3.65],[s*3.5,3.34,3.39],.28,.35,5);
   rod(h,grey,[s*3.5,3.34,3.39],[s*4.14,5.77,2.84],.42,.26,5);
   const disk=(c,x,r,w)=>rod(h,c,[(x-w)*s,5.15,.03],[x*s,5.15,.03],r,r,12);
   disk(ink,5.42,2.37,1.03);disk(steel,5.61,2.04,.25);disk(red,5.88,1.71,.32);
   disk(ruby,5.97,1.09,.16);disk(carbon,6.06,.86,.12);
   box(h,steel,[s*5.43,7.02,.88],[.74,1.85,.76],[16,0,s*7]);
 }
 box(h,steel,[0,.67,3.84],[.76,1.15,.53],[16,0,0]);
 // Large tufts taper individually so the profile stays spiky in all views.
 loft(h,ash,[[4.2,3.93,3.18,-1.62],[6,5.73,4.47,-1.19],[9.62,5.84,4.69,-1.02],[12.81,4.4,3.22,-1.48],[14.5,1.37,1.88,-1.9]],12);
 function tuft(x,z,y,w,height,lean,sweep,c){
   const a=group(h,'Tuft'+h.children.length,[x,y,z]);
   loft(a,c,[[0,w*.60,w*.47],[height*.26,w,w*.84,sweep*.15,lean*.15],
    [height*.62,w*.67,w*.65,sweep*.45,lean*.45],[height,.07,.07,sweep,lean]],6);
 }
 for(const s of [-1,1]){
   tuft(s*3.92,-2.21,4.75,1.92,5.09,s*2.91,-3.76,0xc2b8b8);
   tuft(s*4.5,-1.76,6.46,1.83,6.55,s*2.94,-2.96,0xe5dbd3);
   tuft(s*3.7,-.13,7.38,2.42,7.39,s*2.58,-2.31,white);
   tuft(s*4.41,1.54,7.06,1.49,4.45,s*2.68,-1.4,0xe9ded7);
   tuft(s*2.37,-3.9,6.48,2.4,7.46,s*1.79,-2.6,0xd7ccc5);
   tuft(s*2.01,2.07,8.37,2.65,6.66,s*1.54,-2.3,ivory);
 }
 tuft(-.58,-.41,9.25,3.69,8.54,-1.28,-1.84,ivory);
 tuft(.7,-2.07,8.6,3.1,7.76,1.56,-2.95,white);
 tuft(.29,2.28,9.67,2.44,6.65,.31,-1.04,0xfffdf6);
 tuft(0,-4.1,5.15,2.64,6.44,-.31,-2.51,0xcfc3c1);
 return h;
}
const bootWidth=.91;
export const soleHalfWidth=4.13*bootWidth/2;
const chestSection=[.839,.826];
function boots(root,s){
 const side=s<0?'R':'L',leg=group(root,'Hip.'+side,[s*2.04,11.25,0]);
 const kneeAt=[s*.8,-4.77,1.09-s*.42];
 const knee=group(leg,'Knee.'+side,kneeAt);
 const ankle=group(knee,'Ankle.'+side,[s*.92,-4.48,-.99-s*.91]);
 const thigh=rod(leg,carbon,[0,0,0],kneeAt,2.29,1.83,9);
 const shin=rod(knee,ink,[0,.16,0],ankle.position.toArray(),1.97,1.65);
 oval(knee,carbon,[0,0,0],[1.91,1.72,1.86]);
 if(s<0){
   for(const y of [2.48,3.45])rod(knee,slate,[.13,y,-.52],[.13,y+.47,-.6],2.08);
   oval(knee,0x838398,[0,.26,1.47],[1.48,1.27,.78],[-9,0,0],8);
   for(const d of [-1,1])box(knee,ink,[d*.6,.32,2.15],[.59,.58,.31]);
   box(knee,grey,[0,-.81,1.88],[1.43,.51,.64]);
 }
 ankle.rotation.y=s*.18;
 box(ankle,ink,[0,-1.56,.83],[4.13,.84,6.26]);
 box(ankle,steel,[0,-1.04,.96],[4.15,.52,6.1]);
 oval(ankle,coal,[0,-.55,1.14],[2.03,1.14,2.88],null,10);
 rod(ankle,carbon,[0,-.54,0],[0,1.4,0],2.02,1.94,9);
 box(ankle,ruby,[0,.76,1.76],[2.92,.9,.56],[12,0,0]);
 box(ankle,ice,[0,.89,2.05],[1.34,.43,.11]);
 box(ankle,red,[0,.07,-1.88],[1.96,.64,.32]);
 return {leg,knee,ankle,thigh,shin};
}
function pistol(hand,side){
 const gun=group(hand,'Pistol.'+side);
 gun.scale.y=.84;
 box(gun,ink,[0,0,0],[1.51,1.8,4.31],[-5,0,0],'Handle.'+side);
 box(gun,slate,[0,.16,2.02],[1.75,2.12,.53],[-5,0,0]);
 box(gun,carbon,[0,.8,-1.56],[2.06,3.25,2.71]);
 box(gun,ink,[0,6.63,-1.74],[1.9,9.08,2.64]);
 box(gun,0x59596b,[0,6.73,-2.04],[2.04,8.67,1.68]);
 box(gun,0x66677a,[0,6.38,-2.83],[1.67,9.21,.41]);
 box(gun,slate,[0,6.28,-.41],[1.54,8.92,.24]);
 box(gun,red,[0,2.59,-.31],[1.31,1.41,.34]);
 box(gun,ink,[0,10.19,-3.12],[.65,.95,.54]);
 rod(gun,grey,[0,11.13,-1.59],[0,11.4,-1.59],.73);
 rod(gun,ink,[0,11.4,-1.59],[0,11.43,-1.59],.46);
 for(const s of [-1,1]){
   box(gun,steel,[s*1.04,7.42,-2.48],[.09,6.31,.54]);
   box(gun,bright,[s*1.05,2.72,-1.91],[.16,1.84,1.58]);
   for(let i=0;i<3;i++)box(gun,slate,[s*1.04,4.36+.51*i,-1.7],[.13,.22,1.67],[-16,0,0]);
 }
 box(gun,ruby,[0,2,-3.01],[1.48,1.65,.16]);
 // Trigger guard in the same rigid socket as the back strap.
 rod(gun,ink,[0,.38,1.09],[0,1.74,1.21],.23);
 rod(gun,ink,[0,1.74,1.21],[0,2.24,-.88],.23);
 return gun;
}
function arm(p,s){
 const side=s<0?'R':'L',right=s<0;
 const shoulder=group(p,'Shoulder.'+side,[s*5.27,right?8.28:8.15,.12]);
 const elbow=group(shoulder,'Elbow.'+side,[0,-5.52,0]);
 const wrist=group(elbow,'Wrist.'+side,[0,-5.33,0]);
 const hand=group(wrist,'Palm.'+side,[0,1.05,.04]);
 oval(shoulder,red,[0,-.49,0],[2.55,2.47,2.64],null,10);
 loft(shoulder,red,[[-5.67,1.89,1.84],[-4.64,2.08,2.08],[-3.17,1.92,1.96],[-1.05,2.38,2.46]],9);
 oval(elbow,ruby,[0,0,0],[1.95,1.84,1.94]);
 loft(elbow,bright,[[-2.65,1.53,1.54],[-2.38,1.88,1.8],[-1.61,2.04,1.96],[.13,1.94,1.99]],9);
 rod(elbow,ivory,[0,-2.72,0],[0,-1.92,0],1.42,1.96,9);
 rod(elbow,coal,[0,-5.65,0],[0,-2.66,0],1.26,1.36,9).name='Glove.'+side;
 if(!right){
   for(const y of [-1.79,-2.88])rod(shoulder,white,[0,y,0],[0,y+.65,0],y< -2?2.18:2.4,y< -2?2.29:2.45,10);
 }
 const gun=pistol(hand,side);
 // A fist around the grip, not a flat disk on the end of the forearm.
 oval(hand,carbon,[s*.84,-.21,.01],[.91,1.47,1.68]);
 box(hand,0x898ba4,[s*1.57,-.16,.16],[.39,1.52,2.09],[-9,0,0]);
 for(let k=0;k<3;k++){
   const z=-.54+.8*k;
   rod(hand,k===0?steel:grey,[s*1.17,.74,z],[-s*.84,1.02,z],.49,.43,7);
   rod(hand,coal,[-s*.84,1.02,z],[-s*1.17,.08,z],.44,.34,7);
 }
 rod(hand,grey,[s*.87,.54,-.91],[s*1.06,1.85,-.91],.45,.38);
 rod(hand,slate,[-s*1.17,-.8,-.14],[-s*1.24,.36,-1.07],.54,.43);
 box(hand,red,[s*1.81,.09,-.41],[.22,.57,1.18]);
 return {shoulder,elbow,wrist,hand,gun};
}
function torso(root){
 const hips=group(root,'Hips',[0,11.81,0]);
 loft(hips,coal,[[-2.65,3.86,2.72],[-.41,4.64,2.93],[.98,4.27,2.86]],10);
 loft(hips,ink,[[-.67,4.78,3.16],[.74,4.84,3.13]],12);
 box(hips,steel,[0,.08,3.08],[2.55,1.42,.45]);
 box(hips,carbon,[0,.08,3.41],[1.7,.74,.26]);
 for(const s of [-1,1]){
  box(hips,grey,[s*2.52,.15,2.76],[.53,1.51,.53],[0,s*23,0]);
  box(hips,slate,[s*4.33,-.27,.76],[1.07,1.93,2.21]);
 }
 const p=group(hips,'Chest',[0,.38,0]);
 loft(p,ink,[[0,3.41,2.59],[4.72,4.58,3.22],[7.27,5.55,3.54],[9.14,4.34,2.88]],12);
 loft(p,steel,[[.12,2.71,1.34,1.74],[3.09,3.04,1.78,1.75],[5.27,4.21,1.61,1.83]],10);
 for(let i=0;i<3;i++)for(const s of [-1,1]){
  box(p,i>0?ice:steel,[s*(1.13+i*.13),1.19+1.28*i,3.14+.15*i],[2.07+i*.21,1.11,.47],[1,10*s,8*s]);
 }
 loft(p,red,[[1.47,4.37,2.14,-1.25],[2.32,4.79,2.26,-1.43],[6.86,5.74,2.62,-1.41],[8.62,5.41,2.74,-1.16],[9.43,3.68,2.61,-1.26]],11);
 loft(p,ruby,[[1.12,4.38,2.19,-1.33],[1.92,4.69,2.31,-1.41]],11);
 for(const s of [-1,1]){
   const face=(c,v)=>armor(p,c,v.map(([x,y,z])=>[x*s,y,z]));
   face(red,[[2.43,1.89,3.15],[4.85,1.43,1.06],[5.39,8.88,1.65],[2.77,9.17,2.87],[3.53,5.51,3.25]]);
   face(carbon,[[0,4.22,4],[3.58,5.56,3.43],[3.12,8.27,3.12],[0,7.59,4.24]]);
   rod(p,steel,[s*2.51,1.93,3.22],[s*3.57,5.81,3.57],.16);
   oval(p,steel,[s*4.49,8.45,2.36],[.52,.47,.29]);
   box(p,bright,[s*3.52,8.64,.77],[1.67,3.38,4.31],[12,0,s*32]);
 }
 box(p,gold,[0,4.8,4.25],[1.58,1.58,.54],[0,0,45]);
 box(p,ink,[0,4.8,4.56],[.83,.83,.34],[0,0,45]);
 box(p,gold,[4.23,6.94,2.87],[1.03,1.09,.48],[0,32,40]);
 // Graphic on the jacket back and two separate tails of the neck wrap.
 box(p,ruby,[0,5.51,-3.94],[4.01,3.33,.32],[0,0,7]);
 for(const s of [-1,1])box(p,white,[s*.86,5.68,-4.19],[1.7,.71,.17],[0,0,s*30]);
 loft(p,0xba132d,[[8.26,3.38,3.15,.21],[9.04,4.38,3.87],[10.14,4.18,3.6],[10.49,3.46,3.11]],12);
 rod(p,ink,[0,9,0],[0,11.24,0],2.1);
 oval(p,bright,[-2.18,9.17,-3.39],[1.74,1.37,1.54]);
 const scarf=group(p,'Scarf',[-2.07,9.29,-3.73]);
 loft(scarf,0xd82133,[[-14.24,1.79,.69,-2.8,-.84],[-11.21,2.12,.82,-2.73,-.68],[-6.61,2.03,.86,-1.59,.03],[-3.16,1.94,.72,-1.05,-.25],[0,1.37,.54,0,0]],6);
 box(scarf,gold,[-.7,-11.31,-3.29],[3.72,.65,.52],[0,0,-5]);
 box(scarf,white,[-.71,-12.09,-3.29],[3.44,.26,.48],[0,0,-5]);
 box(scarf,ruby,[1.72,-4.81,-.74],[2.38,9.87,.58],[8,0,18]);
 return {p,hips,scarf};
}
// Solve the two rigid segments in chest coordinates. The elbow stays on the
// outside of the shoulder line. Both palms inherit the *same* world sight axis.
export function raiseGuns(chest,arms,options){
 const inv=chest.quaternion.clone().invert();
 const down=V(0,-1,0);
 const wristQ=inv.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));
 for(const [i,{shoulder,elbow,wrist}] of arms.entries()){
   const s=i?1:-1;
   const a=elbow.position.length(),b=wrist.position.length();
   const goal=V(s*(options.span??6.28),9.31+(options.lift??0),10.47-s*.31).applyQuaternion(inv);
   if(options.pulses){
      const own=options.pulses[i],other=options.pulses[1-i];
      // Retract along the sight line and lift the firing wrist. The support
      // hand compensates for the turning chest, maintaining a level bore.
      goal.add(V(s*own[5]*.28,own[2]*.066+.18*other[6],-.68*own[3]+.32*other[5]).applyQuaternion(inv));
   }
   const dir=goal.clone().sub(shoulder.position);
   const d=Math.min(dir.length(),a+b-.26);
   dir.normalize();
   const along=(a*a-b*b+d*d)/(2*d);
   const pole=V(s*.47,-1,0);
   pole.addScaledVector(dir,-pole.dot(dir)).normalize();
   const upper=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(a*a-along*along));
   const lower=dir.clone().multiplyScalar(d).sub(upper);
   shoulder.quaternion.setFromUnitVectors(down,upper.normalize());
   const absLower=new T.Quaternion().setFromUnitVectors(down,lower.normalize());
   elbow.quaternion.copy(shoulder.quaternion).invert().multiply(absLower);
   wrist.quaternion.copy(absLower).invert().multiply(wristQ);
 }
}
export function makeModel(){
 const root=group(null,'Billy'),{p,hips,scarf}=torso(root);
 const head=headPart(p),arms=[arm(p,-1),arm(p,1)],legs=[boots(root,-1),boots(root,1)];
 // Shape only the local mesh around each joint. The long leg cylinders
 // already taper along the hip–knee and knee–ankle axes. Scaling their
 // parent groups would pull the joints apart and shorten the stride.
 function crossSection(parent,obj){
   if(parent===hips)return [.756,.834];
   if(parent===p)return chestSection;
   if(legs.some(l=>l.ankle===parent))return [bootWidth,1];
   // Cylinders point along local Y. Scale only their radii so both
   // ends stay centred on the joint axes.
   if(legs.some(l=>obj===l.thigh||obj===l.shin))return [.815,.815,true];
   if(legs.some(l=>l.leg===parent||l.knee===parent))return [.804,.81];
   return arms.some(a=>a.shoulder===parent)?[.81,.81]:[.85,.85];
 }
 const parts=[hips,p,...legs.flatMap(({leg,knee,ankle})=>[leg,knee,ankle]),
    ...arms.flatMap(({shoulder,elbow})=>[shoulder,elbow])].flatMap(parent=>
   parent.children.filter(obj=>obj.isMesh).map(obj=>({obj,scale:obj.scale.clone(),pos:obj.position.clone(),section:crossSection(parent,obj)})));
 function pose(o={},time=0){
   const aiming=!!o.aim,slim=o.slim??aiming;
   root.scale.setScalar(slim?.919:1);
   head.scale.setScalar(slim?1/.919:1);
   // The knot follows the shallower jacket without shrinking the scarf.
   hips.rotation.y=0;
   scarf.position.set(-2.07*(slim?chestSection[0]:1),9.29,-3.73*(slim?chestSection[1]:1));
   for(const {obj,scale,pos,section} of parts){
     obj.scale.copy(scale); obj.position.copy(pos);
     if(slim){
       const [width,depth,axial]=section;
       obj.scale.x*=width;obj.scale.z*=depth;
       if(!axial){obj.position.x*=width;obj.position.z*=depth}
     }
   }
   for(const [i,{leg,knee,ankle}] of legs.entries()){
     const s=i?1:-1;
     arms[i].shoulder.position.x=s*(slim?4.91:5.27);
     // Keep the original slide length when scaling down the character.
     arms[i].gun.scale.y=.84/root.scale.y;
     leg.position.x=s*(slim?1.94:2.04);
     leg.rotation.set(0,0,0);knee.rotation.set(0,0,0);ankle.rotation.set(0,s*.18,0);
     if(aiming){
       // Keep both feet planted with the right foot half a step ahead.
       const stride=V(s*2.04,-8.85,-s*2.18+.4);
       const reach=stride.length(),dir=stride.normalize(),a=knee.position.length(),b=ankle.position.length();
       const pole=V(s*.43,0,1);
       pole.addScaledVector(dir,-pole.dot(dir)).normalize();
       const along=(a*a-b*b+reach*reach)/(2*reach);
       const upper=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(a*a-along*along));
       const lower=dir.clone().multiplyScalar(reach).sub(upper);
       leg.quaternion.setFromUnitVectors(knee.position.clone().normalize(),upper.normalize());
       const shin=new T.Quaternion().setFromUnitVectors(ankle.position.clone().normalize(),lower.normalize());
       knee.quaternion.copy(leg.quaternion).invert().multiply(shin);
       ankle.quaternion.copy(shin).invert().multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),s*.235));
     }
   }
   hips.position.y=aiming?11.41:11.81;
   for(const {leg} of legs)leg.position.y=aiming?10.85:11.25;
   const wave=Math.sin(time*2.67);
   p.rotation.set(-.012+.015*wave,-.048,-.014+.007*wave);
   p.position.y=.38+.17*wave;
   head.rotation.set(.033-.01*wave,.048,.009);
   scarf.rotation.set(.06+.032*Math.sin(time*2.67-.66),.046,.016+.026*Math.sin(2.67*time-1.31));
   if(aiming){
      p.rotation.set(.125+.007*wave,.078,.007);
      p.position.y=.19+.096*wave;
      head.rotation.set(-.079,-.078,-.007);
      scarf.rotation.x=.144+.02*Math.sin(time*2.67-.66);
      raiseGuns(p,arms,o);
      root.updateMatrixWorld(true);return;
   }
   for(const [i,{shoulder,elbow,wrist}] of arms.entries()){
     const raised=i===0;
     const swing=raised?(o.swing??39):15;
     const spread=raised?(o.spread??41):21;
     const fold=raised?(o.fold??102):45;
     shoulder.rotation.set((raised?-swing:swing)*rad,0,(raised?-spread:spread)*rad,'ZXY');
     const lower=new T.Quaternion().setFromEuler(new T.Euler((raised?-swing-fold:swing-fold)*rad,0,(raised?12:14)*rad,'ZXY'));
     elbow.quaternion.copy(shoulder.quaternion).invert().multiply(lower);
     const spin=(raised?o.pitch??5:154)*rad;
     const palm=new T.Quaternion().setFromEuler(new T.Euler(spin,0,(raised?3:-4)*rad,'ZXY'));
     wrist.quaternion.copy(lower).invert().multiply(palm);
   }
   root.updateMatrixWorld(true);
 }
 pose();return {root,arms,legs,head,scarf,hips,chest:p,pose};
}

