// node motion-qa.mjs [rise|fire|stride|run|cross|dash]
// Run the arena's actual pose solver and recoil timeline without a browser.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {Box3,Matrix4,Ray,Triangle,Vector3} from 'three';
import {model} from './project.mjs';
import {solve} from './arena.mjs';
const {root,head,hips,chest,arms,legs}=model;
const [right,left]=arms,eps=1e-7;
const raw=readFileSync(new URL('../pose.js',import.meta.url),'utf8');
const timeline=JSON.parse(raw.match(/const billyImpulse\s*=\s*(\[[^;]+\]);/)[1].replace(/(?<!\d)\./g,'0.'));
function pulse(t){
 const j=timeline.findIndex(p=>p[0]>=t);
 if(j<0)return timeline.at(-1);
 if(j===0)return timeline[0];
 const a=timeline[j-1],b=timeline[j];
 return a.map((v,k)=>v+(b[k]-v)*(t-a[0])/(b[0]-a[0]));
}
const vec=()=>new Vector3();
const ray=new Ray(),hit=vec(),nearest=vec(),onRay=vec();
const vertices=t=>[t.a,t.b,t.c];

// A true intersection includes non-coplanar edge/face piercing. The remaining
// nearest feature pairs are vertex/face or edge/edge (includes coplanar hits).
function triangleDistanceSq(a,b){
 let best=Infinity;
 for(const [from,to] of [[a,b],[b,a]]){
   const pts=vertices(from),other=vertices(to);
   for(let i=0;i<3;i++){
     const start=pts[i],end=pts[(i+1)%3];
     best=Math.min(best,to.closestPointToPoint(start,nearest).distanceToSquared(start));
     ray.origin.copy(start);
     const length=ray.direction.subVectors(end,start).lengthSq();
     if(length<eps*eps)continue;
     ray.direction.normalize();
     if(ray.intersectTriangle(to.a,to.b,to.c,false,hit)&&hit.distanceToSquared(start)<=length+eps*eps)return 0;
     if(from===a)for(let j=0;j<3;j++){
       const d=ray.distanceSqToSegment(other[j],other[(j+1)%3],onRay);
       // If closest beyond endpoint, the vertex/face tests cover that case.
       if(d<best&&onRay.distanceToSquared(start)<=length+eps*eps)best=Math.max(0,d);
     }
   }
 }
 return best;
}
function gather(nodes){
 const list=[];
 for(const node of nodes)node.traverse(m=>{if(m.isMesh)list.push(m)});
 assert(list.length>0);
 return list;
}

const solid=n=>n.children.filter(child=>child.isMesh);
const body=[...solid(hips),...solid(chest),root.getObjectByName('Scarf'),...legs.map(l=>l.leg)];
const pairs=[];
function check(label,a,b){
 pairs.push({label,a:gather(a),b:gather(b),min:Infinity});
}
check('gun vs gun',[right.gun],[left.gun]);
const armParts=({shoulder,elbow,hand})=>[...solid(shoulder),...solid(elbow),...solid(hand)];
check('arm vs arm',armParts(right),armParts(left));
const sockets=[];
for(const [i,{gun,elbow,shoulder,wrist,hand}] of arms.entries()){
 const side=i?'L':'R',other=arms[1-i];
 const sleeve=solid(elbow).filter(n=>!n.name.startsWith('Glove.'));
 check(side+' gun vs head',[gun],[head]);
 check(side+' gun vs body',[gun],body);
 check(side+' gun vs upper arm',[gun],solid(shoulder));
 // The black glove at the wrist intentionally touches the grip.
 check(side+' gun vs sleeve',[gun],sleeve);
 check(side+' gun vs opposite arm',[gun],armParts(other));
 check(side+' hand vs cuff',solid(hand),sleeve);
 // The thumb rests on the static red trim on the side. Include the barrel,
 // lower rail, front sight and trigger guard, but don't count that contact.
 const slide=solid(gun).filter(n=>n.position.y>1.85&&Math.abs(n.position.x)<.1);
 check(side+' slide vs fingers',slide,solid(hand));
 check(side+' arm vs head',armParts(arms[i]),[head]);
 check(side+' forearm + hand vs body',[...solid(elbow),...solid(hand)],body);
 const grip=root.getObjectByName('Handle.'+side);
 assert.equal(hand.parent,wrist);
 assert.equal(gun.parent,hand);
 assert.equal(grip.parent,gun);
 const muzzle=solid(gun).reduce((a,b)=>a.position.y>b.position.y?a:b);
 assert(muzzle.position.y>10,'Expected a muzzle cap on the +Y end of '+gun.name);
 // Compare to rest as well as the other breathing frames.
 const local=child=>new Matrix4().copy(wrist.matrixWorld).invert().multiply(child.matrixWorld);
 const fixed=[grip,...solid(hand)].map(child=>({child,expected:local(child)}));
 sockets.push({gun,hand,grip,local,fixed,muzzle,side});
}
for(const leg of legs)check('scarf vs '+leg.leg.name,[model.scarf],[leg.leg]);
check('scarf vs belt',[model.scarf],solid(hips));
check('R vs L boot',[legs[0].ankle],[legs[1].ankle]);
function boxDistSq(a,b){
 const x=Math.max(0,a.min.x-b.max.x,b.min.x-a.max.x);
 const y=Math.max(0,a.min.y-b.max.y,b.min.y-a.max.y);
 const z=Math.max(0,a.min.z-b.max.z,b.min.z-a.max.z);
 return x*x+y*y+z*z;
}
const meshes=new Map();
for(const {a,b} of pairs)for(const m of [...a,...b]){
 if(meshes.has(m))continue;
 const {index,attributes:{position}}=m.geometry;
 const pts=Array.from({length:position.count},(_,i)=>vec().fromBufferAttribute(position,i));
 const world=pts.map(()=>vec()),faces=[];
 for(let i=0;i<(index?.count??pts.length);i+=3){
   const t=new Triangle(...[0,1,2].map(j=>world[index?index.getX(i+j):i+j]));
   faces.push({t,box:new Box3()});
 }
 meshes.set(m,{pts,world,faces,box:new Box3()});
}

const rad=Math.PI/180;
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x);
// Load the arena's real dash and cross-fade, including both lead legs.
const source=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');
const {skipPose,manatoCycle}=new Function('smooth','clamp','mix',[
 source('manato/rhythm.js').match(/function heavySample[\s\S]+?\n}/)[0],
 source('manato/footwork.js').split('const manatoBoots')[0],
 source('burst/pose.js').match(/const skipKeys[\s\S]+?\n}/)[0],
 'return {skipPose,manatoCycle}'
].join('\n'))(smooth,x=>Math.max(0,Math.min(1,x)),(a,b,t)=>a+(b-a)*t);
// Check foot contact in the same scale as the ground movement. The
// heel carries the weight first, then the toe becomes the pivot.
function checkSupport(){
 for(const sprint of [0,1]){
   const rate=(266+133*sprint)/(3.4*(2.60+.80*sprint));
   const checks=[[-2.3,0,.18],[3.96,.14,sprint?.28:.36]];
   for(const [i,{ankle}] of legs.entries())for(const [z,from,to] of checks){
     let min=Infinity,max=-Infinity;
     for(let j=0;j<=20;j++){
       const t=from+(to-from)*j/20;
       solve({reference:true,d:0,angle:0,w:1,raise:0,sprint,phase:t+.5*i,
         time:0,dash:0,travelX:1,travelY:0,pulses:[pulse(20),pulse(20)]});
       const sole=vec().set(0,-1.98,z).applyMatrix4(ankle.matrixWorld);
       const ground=sole.z+rate*t;
       min=Math.min(min,ground);max=Math.max(max,ground);
       assert(sole.y>=-eps&&sole.y<.15,'Lost foot contact at '+t);
     }
     assert(max-min<.24,'Foot slipped '+(max-min)+' pixels on '+ankle.name);
   }
 }
}
function* cases(label){
 const travel=[0,90,180,270];
 if(label==='rise'){
  for(let degree=0;degree<360;degree+=22.5)
    for(let step=0;step<=40;step++)yield {degree,raise:step/40};
 }else if(label==='fire'){
   for(let degree=0;degree<360;degree+=11.25)
     for(const f of [...timeline.filter(k=>k[0]<8).map(k=>k[0]),7.5])for(const hand of [0,1])
      yield {degree,fire:f+hand*8};
 }else if(label==='stride'){
   for(const degree of [0,60,90,180,240,270])for(const step of travel)
    for(let f=0;f<16;f++)for(const sprint of [0,1])
     yield {degree,fire:f,phase:f/16,step,sprint};
 }else if(label==='run'){
   for(const degree of [0,90,270])for(const step of travel)
    for(const phase of [0,.25,.5,.75])for(let i=0;i<10;i++)
     yield {degree,raise:i/10,phase,step,sprint:1};
 }else if(label==='cross'){
   for(const degree of [0,45,90])for(let step=0;step<360;step+=45)
    for(let f=0;f<18;f++)for(const sprint of [0,1])for(const raise of [0,.3,.65,.87])
      yield {degree,step,phase:f/18,sprint,raise};
 }else if(label==='dash'){
   // Shift from a run. Match burst/pose.js (flow=true) and billy/pose.js.
   for(const degree of [0,90,270])for(const step of travel)
    for(const phase of [0,.25,.5,.75])for(const tick of [1,2,4,7,8,9,10,11]){
      const dash=smooth(tick/1.5)*(1-smooth((tick-9.1)/3.8));
      const tuck=smooth(tick/3.3)*(1-smooth((tick-6.35)/5));
      yield {degree,raise:1-tuck,phase,step,dash,tick,leg:phase<.5?1:-1};
    }
 }else throw Error('Unexpected group: '+label);
}
function measure(label){
 let maxDivergence=0,maxScreenAngle=0,maxDrift=0,maxGripError=0,maxTipError=0,obstruction;
 let minMuzzle=Infinity,minGun=Infinity,minBoot=Infinity,minSpread=Infinity,tests=0,views=0,lowest;
 for(const p of pairs){p.min=Infinity;p.contacts=0}
 for(const frame of cases(label)){
  const {degree,raise=1,fire,phase=0,sprint=0,dash=0,step}=frame;
  const angle=degree*rad,travel=(degree+(step??0))*rad;
  const p={reference:true,d:Math.round(degree/45)%8,angle,raise,w:step!=null?1:0,
    time:views/60,phase,sprint,dash,travelX:Math.cos(travel),travelY:Math.sin(travel),
    pulses:fire==null?[pulse(20),pulse(20)]:[pulse(fire%16),pulse((fire+8)%16)]};
  if(dash)p.skip=skipPose({...frame,flow:true},manatoCycle(phase,sprint),true,false,
    Math.cos(step*rad),Math.sin(step*rad),p.travelX,p.travelY);
  const {blades}=solve(p);
  views++;
  if(raise===1)for(const {axis:[x,y]} of blades)
   maxScreenAngle=Math.max(maxScreenAngle,Math.abs(Math.atan2(y*Math.cos(angle)-x*Math.sin(angle),x*Math.cos(angle)+y*Math.sin(angle)))/rad);
  for(const [obj,{pts,world,faces,box}] of meshes){
    if(obj.parent===model.scarf)pts.forEach((v,i)=>v.fromBufferAttribute(obj.geometry.attributes.position,i));
    pts.forEach((v,i)=>world[i].copy(v).applyMatrix4(obj.matrixWorld));
    box.setFromPoints(world);
    if(obj.parent.name.startsWith('Pistol.')&&box.min.y<minGun){minGun=box.min.y;lowest={frame,name:obj.name}}
    if(obj.parent.name.startsWith('Ankle.'))minBoot=Math.min(minBoot,box.min.y);
    for(const face of faces)face.box.setFromPoints(vertices(face.t));
  }
  const origins=[];
  const [a,b]=sockets.map(({gun,muzzle,grip,hand,fixed,local,side},i)=>{
    maxGripError=Math.max(maxGripError,grip.getWorldPosition(vec()).distanceTo(hand.getWorldPosition(vec())));
    for(const {child,expected} of fixed){
      const actual=local(child);
      actual.elements.forEach((v,j)=>maxDrift=Math.max(maxDrift,Math.abs(v-expected.elements[j])));
    }
    const d=vec().set(0,1,0).transformDirection(gun.matrixWorld);
    const cap=meshes.get(muzzle);
    minMuzzle=Math.min(minMuzzle,cap.box.min.y);
    const origin=muzzle.getWorldPosition(vec());
    const c=Math.cos(p.theta),s=Math.sin(p.theta),t=19*rad;
    const x=origin.x*c+origin.z*s,y=(origin.z*c-origin.x*s)*Math.sin(t)-origin.y*Math.cos(t);
    maxTipError=Math.max(maxTipError,Math.hypot(x-blades[i].tip[0],y-blades[i].tip[1]));
    const front=Math.max(...cap.world.map(p=>p.dot(d)))-origin.dot(d);
    origin.addScaledVector(d,front+eps);
    origins.push(origin);
    if(raise!==1)return d;
    ray.set(origin,d);
    for(const [obj,{box,faces}] of meshes){
      if(obj.parent===gun||!ray.intersectsBox(box))continue;
      if(faces.some(({t})=>ray.intersectTriangle(t.a,t.b,t.c,false,hit))){
        obstruction??={side,frame,object:obj.name};
      }
    }
    return d;
  });
  if(raise===1)minSpread=Math.min(minSpread,origins[0].clone().sub(origins[1]).cross(a).length());
  if(raise===1)maxDivergence=Math.max(maxDivergence,Math.atan2(vec().crossVectors(a,b).length(),a.dot(b))/rad);
  for(const pair of pairs){
    let best=Math.max(eps*eps,pair.min);
    for(const aa of pair.a)for(const bb of pair.b){
      const a=meshes.get(aa),b=meshes.get(bb);
      if(boxDistSq(a.box,b.box)>=best)continue;
      for(const p of a.faces){
        if(boxDistSq(p.box,b.box)>=best)continue;
        for(const q of b.faces){
          if(boxDistSq(p.box,q.box)>=best)continue;
          tests++;
          const dist=triangleDistanceSq(p.t,q.t);
          if(dist<best){
            if(dist<eps*eps&&best>=eps*eps)pair.contacts++;
            best=dist;
            if(best<pair.min)Object.assign(pair,{min:best,frame,closest:aa.name+' / '+bb.name});
          }
        }
      }
    }
  }
 }
 // The aim metrics require a fully raised pose.
 const aim=minSpread===Infinity?{}:{minSpread,maxDivergence,maxScreenAngle,obstruction};
 console.log({label,tests,views,minMuzzle,minGun,lowest,minBoot,...aim,maxDrift,maxGripError,maxTipError});
 const results=pairs.map(({label,min,frame,closest,contacts})=>({label,min:Math.sqrt(min).toFixed(4),contacts,frame:JSON.stringify(frame),closest}));
 console.table(process.argv.length===3?results:results.filter(r=>r.contacts));
 assert([maxDivergence,maxScreenAngle,maxDrift,maxGripError,maxTipError,minMuzzle,minGun,minBoot].every(Number.isFinite));
 // The muzzle cap centre is half a cap thickness ahead of the socket.
 if(pairs.some(p=>!(p.min>=eps*eps))||minGun<=0||minBoot< -eps||maxDivergence>1e-4||maxScreenAngle>1e-4||
    maxTipError>.03||obstruction||maxDrift>=eps||maxGripError>=eps)process.exitCode=1;
}
checkSupport();
for(const label of (process.argv.length>2?process.argv.slice(2):['rise','fire','stride','run','cross','dash']))measure(label);
