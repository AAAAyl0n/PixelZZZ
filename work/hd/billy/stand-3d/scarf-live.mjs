import {Vector3,Quaternion} from 'three';

// Keep the five cross-sections and the two woven stripes in the same
// depth buffer as the jacket and arms. These buffers have already been
// registered with the pixel renderer, so skin them in place.
const V=()=>new Vector3(),Q=()=>new Quaternion(),down=V().set(0,-1,0);
const limit=(v,m)=>Math.max(-m,Math.min(m,v));
const rings=5;
export function prepareScarf({scarf}){
 if(scarf.userData.drape)return;
 const [cloth,border,stitch,fold]=scarf.children;
 const points=cloth.geometry.attributes.position,n=points.count/rings;
 const seam=Array.from({length:rings},(_,j)=>{
   const start=(rings-1-j)*n;
   const section=Array.from({length:n},(_,k)=>V().fromBufferAttribute(points,start+k));
   const center=section.reduce((v,a)=>v.add(a),V()).divideScalar(n);
   // Reserve two samples in the edge-on profile. A strictly paper-thin
   // section disappears between subpixels when the strip rolls sideways.
   section.forEach(v=>{v.sub(center);v.z*=1.24});
   return {start,section,center,at:V(),q:Q(),dir:V()};
 });
 for(let j=1;j<rings;j++)seam[j].length=seam[j].center.distanceTo(seam[j-1].center);
 // The short, dark fold shares the upper panel, then peels away.
 const second=fold.geometry.attributes.position;
 const source=Array.from({length:second.count},(_,i)=>V().fromBufferAttribute(second,i));
 fold.position.set(0,0,0);fold.quaternion.identity();
 scarf.userData.drape={points,seam,border,stitch,second,source};
 scarf.userData.tip=seam[rings-1].at;
}

const vertex=V(),axis=V(),twist=Q(),gravity=V(),inv=Q();
export function updateScarf({scarf,chest},p){
 const {points,seam,border,stitch,second,source}=scarf.userData.drape;
 scarf.quaternion.identity();
 gravity.copy(down).applyQuaternion(inv.copy(chest.quaternion).invert());
 const {w,sprint,dash,theta,time:t,phase,scarf:lag}=p;
 const s=Math.sin(theta),c=Math.cos(theta),beat=phase*2*Math.PI;
 const pull=w*(.17+.25*sprint)*(1-dash)+.69*dash;
 const flutter=w*(.15+.15*sprint)*(1-.38*dash);
 const recoil=((p.pulses?.[0]?.[6]||0)-(p.pulses?.[1]?.[6]||0))*p.raise;
 const turn=.49*Math.tanh((p.turn||0)/7.5);
 // A backstep brings the heel towards the hanging edge. Guide the last
 // two panels over its swept volume instead of pinning them to the coat.
 const backstep=Math.max(0,-(p.travelX*s+p.travelY*c))*w;
 const heel=backstep*(2.96*sprint*(1-dash)+4.96*dash);
 // Wind is integrated in ground coordinates, then transformed by the
 // current body yaw. Stored poses can be replayed in any order without
 // advancing the springs or sharing history between afterimages.
 for(let j=1;j<rings;j++){
   const a=seam[j-1],b=seam[j],u=j/4;
   const dx=lag?.[15+j]??-p.travelX*pull,dz=lag?.[7+j]??-p.travelY*pull;
   const side=dx*c-dz*s,back=-dz*c-dx*s;
   const yaw=lag?.[11+j]??turn;
   const wave=beat-3.25*u,air=u*(1-.58*w);
   const swish=air*(.136*Math.sin(2.69*t-1.88*u)+.042*Math.sin(4.17*t-3.17*u));
   const billow=air*(.128*Math.sin(2.63*t-2.1*u+.95)+.057*Math.sin(4.54*t-3.46*u));
   // Gravity, the fixed bend at the neck and a travelling fold. The
   // shoulder reacts to a shot first; the hem only follows on recovery.
   const lateral=limit(side*(.91+.53*u)+yaw*(.51+.72*u)+swish
     +flutter*u*.87*Math.sin(wave+.8)-.064+.06*Math.sin(5*u)
     +recoil*(.087-.19*u)+gravity.x*.66,.97);
   const pitch=limit(.055+1.08*(1-u)**3+back*(.93+.64*u)+billow
     +flutter*(.19+.81*u)*(Math.sin(wave)+.35*Math.sin(2*wave+.72))
     +.076*dash-gravity.z*.64,1.32);
   const x=Math.sin(lateral),cos=Math.cos(lateral);
   // Project the cloth outside the jacket. The vertical component alone
   // absorbs contact so the panel's arc length is invariant.
   const stop=j===1 ? 1.57 : j===2 ? 1.93+.24*heel : 2.08+(j===3 ? .69 : 1)*heel;
   const z=Math.min(-cos*Math.sin(pitch),(-stop-a.at.z)/b.length);
   b.dir.set(x,-Math.sqrt(Math.max(0,1-x*x-z*z)),z);
   b.at.copy(a.at).addScaledVector(b.dir,b.length);
 }
 for(let j=0;j<rings;j++){
   const b=seam[j],u=j/4;
   if(!j)axis.copy(seam[1].dir);else axis.copy(b.dir);
   if(j<4)axis.add(seam[j+1].dir).normalize();
   const angle=.19+.16*u*Math.sin(t*2.7-2*u)+u*(.78*flutter*Math.sin(beat-3*u)+.52*(lag?.[11+j]??turn));
   b.q.setFromUnitVectors(down,axis).multiply(twist.setFromAxisAngle(down,angle));
   for(let k=0;k<b.section.length;k++){
     vertex.copy(b.section[k]).applyQuaternion(b.q).add(b.at);
     points.setXYZ(b.start+k,vertex.x,vertex.y,vertex.z);
   }
 }
 // Wrap both trims around the moving section rather than leaving their
 // boxes behind when the end curls. Each end of the short fold follows
 // the corresponding edge, with a slight delay near the free tip.
 for(const trim of [border,stitch]){
   const at=trim===border ? .03 : .226;
   trim.quaternion.copy(seam[3].q).slerp(seam[4].q,at);
   trim.position.copy(seam[3].at).lerp(seam[4].at,at);
   trim.scale.z=4.03;
 }
 for(let k=0;k<source.length;k++){
   const v=source[k],top=v.y>0,b=seam[top?0:2];
   vertex.set(v.x+(top ? .59 : 2.03),0,v.z-.32).applyQuaternion(b.q).add(b.at);
   if(!top)vertex.addScaledVector(seam[3].dir,3.26+.48*Math.sin(beat-2.2)*w);
   second.setXYZ(k,vertex.x,vertex.y,vertex.z);
 }
}
