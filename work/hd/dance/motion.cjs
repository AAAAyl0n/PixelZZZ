const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const read=x=>fs.readFileSync(path.join(__dirname,x),'utf8');
module.exports=src=>{
 function sub(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b)}
 function range(a,b,s){
   const i=src.indexOf(a),j=src.indexOf(b,i+1);
   assert(i>=0&&j>i,a);src=src.slice(0,i)+s+src.slice(j)
 }
 range(' cut:[',' jab:[',read('classic.js')+'\n');
 range('function skirtLayer(','const pose=(',read('feet.js')+'\n\n');
 // Keep animation ticks, links and input buffers stable for saved projects.
 // Start the centre of mass earlier than the hand. No abrupt camera kick.
 sub('[[0,0],[7,-5],[14,-12],[16,-6],[18,17],[21,27],[27,25],[32,21]]','[[0,0],[11,-9],[13,-10],[20.8,25],[24,26],[32,21]]');
 sub('[[0,0],[3,-4],[5,16],[7,22],[11,17],[15,10]]','[[0,0],[2,-3],[7.6,22],[10,21],[15,10]]');
 sub('[[0,0],[6,-14],[8,-14],[11,19],[13,23],[16,21],[18,32],[22,34],[30,26],[36,25]]','[[0,0],[5.9,-10],[13,22],[14.7,21],[19.5,33],[22,34],[30,26],[36,25]]');
 sub('const incoming=entry&&','const dancing=weapon===0&&!silver&&attack;\n const incoming=entry&&');
 sub('  if((mask&(1<<i))&&a>=0&&a<t+2.5)z=h+Math.max(0,a-t)*(1+t/2.5)',`  const release=seq.kind==='riposte'&&h===42?7:2.5;
  if((mask&(1<<i))&&a>=0&&a<t+release)z=h+Math.max(0,a-t)*(1+t/release)`);
 sub('   if(weapon===1){\n     // Focus',`   if(dancing){
     // Spot the target through the small moulinet. The head turns just
     // after the shoulders and finds the target again before the hand.
     const trail=step(book[mode],Math.max(0,f-.56))[8]*s;
     look=mode==='thrust'?0:mix(trail,lead,.46)*(.39+.53*smooth((Math.abs(trail)-.9)/.78));
     if(mode==='cut')look*=1-smooth((f-16.4)/1.75);
   }
   if(weapon===1){
     // Focus`);
 sub(' tail+=drag;',` if(dancing){
   const swing=step(book[mode],Math.max(0,f-2.7))[8]-twist;
   const lift=step(book[mode],Math.max(0,f-2))[1]-q;
   tail+=clamp(swing*s*11+lift*4.5,-18,22)*finish;
 }
 tail+=drag;`);
 sub('   let sign=j===0?1:-1;\n   if(silverSword)',`   let sign=j===0?1:-1;
   if(dancing){
     const az=(d+twist*s)*Math.PI/4,st=Math.sin(az),ct=Math.cos(az);
     const sx=-st*3.56-ct*.92,sy=ct*.76;
     return [chest[0]+sign*mix(sx,primaryX*3.65-primaryZ*.9,incoming),
             chest[1]-.90+sign*mix(sy,primaryZ*.76,incoming)]
   }
   if(silverSword)`);
 range('     const swordRigV2={','     for(let j=0;j<2;j++){\n       const sh=shoulder',`     const projection={
       cut:[[0,.74],[1,.8],[2.5,.93],[4.7,1],[6.5,.94],[8,.67],[10,.36],[12,.46],[14,.79],[16,1.04],[18,1.06],[21,.99],[24,.92],[29,.79],[35,.87],[43,1]],
       thrust:[[0,.79],[2,.54],[2.9,.61],[4,.9],[5,1.13],[6,1.08],[8,1],[14,.9],[15,.91],[22,.87],[26,1]],
       riposte:[[0,.91],[3,.94],[6,.88],[9,1],[11,1.07],[13,.84],[15,.73],[17,1.025],[19,1],[22,.96],[26,.81],[29,.91],[31,.88],[34,.57],[37,.91],[39,1]]
     };
     const scale=step(projection[mode],f)[1]*16;
     const X=Math.cos(angle*D),Y=Math.sin(angle*D),ax=Math.abs(dx)<.01;
     const swing=shot[0],offHand=shot[1];
     // Sweep in a tilted plane. An end-on guard still travels around
     // the wrist instead of collapsing into the same vertical stripe.
     let tx=ax?-dy*.29*X+.88*Y:dx*X-s*dy*.62*Y;
     let ty=Y*(1-.22*Math.abs(dy))+dy*.68*X;
     if(ax)ty=Y*.74+dy*.71*X;
     const length=scale/Math.max(1,Math.hypot(tx,ty));
     swing[2]=tx*length;swing[3]=ty*length;
     const flower=mode==='cut'?smooth((f-.3)/2.9)*smooth((10-f)/4):
       mode==='riposte'?smooth((f-26)/2.5)*smooth((36-f)/4):0;
     const pull=mode==='cut'?smooth((f-5)/4)*smooth((16-f)/3):0;
     // Project the crossing wrist a little out of the picture plane.
     // Move the elbow with it so the guard does not fold back on the sleeve.
     swing[0]+=s*flower*.65-dy*(.7*flower+pull*.55);
     swing[1]+=dy*(1.3*flower-.37*pull);
     if(flower>.1)swing[4]=mix(swing[4],1.02,flower);
     if(pull>.42)swing[4]=mix(swing[4],-.84,pull);
     const turn=step(book[mode],Math.max(0,f-.86))[8]*s;
     const r=(d+turn)*Math.PI/4;
     offHand[0]=mix(offHand[0],chest[0]+Math.sin(r)*4.55-dx*1.35,.32);
     offHand[1]-=1.7*flower;
     offHand[4]=-Math.cos(r)+.23*dy;
`);
 sub(' const grip=[Math.round(hx),Math.round(hy)],elbowBend=',` if(dancing&&j===0&&attackWeight>.12){
     liftShoulder(sh,hx,hy,pair[0],attackWeight*.63);
   }
   const grip=[Math.round(hx),Math.round(hy)],elbowBend=`);
 sub('   if(profile&&far&&!armed){',`   if(dancing&&attackWeight>.16){
     const sign=index===1?1:-1;
     const poleX=-dx*.84-dy*sign*.91,poleY=1+dy*.16;
     const pole=clamp((vx*poleY-vy*poleX)/l,-1,1);
     const flex=pole*clamp(Math.sqrt(Math.max(0,15.6-.25*l*l)),.22,2.12);
     let target=[(from[0]+hand[0])*.5-vy*flex/l,(from[1]+hand[1])*.5+vx*flex/l];
     if(index===1)target=wristHinge(from,hand,target,pair[0],.48);
     joint=between(joint,target,smooth((attackWeight-.16)/.65))
   }
   if(profile&&far&&!armed){`);
 sub("mode==='cut'&&f>=3&&f<=16||mode==='riposte'&&(f>=1&&f<10||f>=28&&f<34)","mode==='cut'&&(f>=1.5&&f<=7||f>=14&&f<=17.4)||mode==='riposte'&&(f>=2&&f<10||f>=28&&f<34)");
 // Unwrap the flourish just once. Re-picking a shortest arc at each
 // intermediate wrist pose breaks the spin when facing up or down.
 sub('     return carried\n   })\n }',`     return carried
   })
 }
 if(dancing&&mode==='cut'&&f<6){
   const at=step(book.cut,6)[6]*D,A=Math.cos(at),B=Math.sin(at),axial=Math.abs(dx)<.01;
   const vx=axial?-dy*.29*A+.88*B:dx*A-s*dy*.62*B;
   const vy=axial?B*.74+dy*.71*A:B*(1-.22*Math.abs(dy))+dy*.68*A;
   const end=Math.atan2(vy,vx),guard=guards[0][d],origin=Math.atan2(guard[3],guard[2]);
   const incomingHand=previous?.[0]||guard;
   const start=Math.atan2(incomingHand[3],incomingHand[2]);
   const delta=Math.atan2(Math.sin(start-origin),Math.cos(start-origin));
   const tau=Math.PI*2,arc=((s*(origin-end)%tau)+tau)%tau;
   const beat=step([[0,0],[1,.056],[2,.239],[3,.49],[4,.737],[5,.924],[6,1]],f)[1];
   const spin=end+s*arc*(1-beat)+delta*(1-smooth(f/5.5));
   const radius=mix(Math.hypot(incomingHand[2],incomingHand[3]),16*Math.min(1,Math.hypot(vx,vy)),smooth(f/4.5));
   pair[0][2]=Math.cos(spin)*radius;pair[0][3]=Math.sin(spin)*radius
 }
 if(dancing&&mode==='riposte'&&Math.abs(dx)<.01&&f>30){
   // At the pole the shortest path to guard changes sign. Follow through
   // on the same side of the head all the way to the last resting pose.
   const angle=step(book.riposte,30)[6]*D,X=Math.cos(angle),Y=Math.sin(angle);
   const start=Math.atan2(Y*.74+dy*.71*X,-dy*.29*X+.88*Y);
   const guard=guards[0][d],end=Math.atan2(guard[3],guard[2]);
   const tau=Math.PI*2,arc=((s*(start-end)%tau)+tau)%tau;
   const spin=start-s*arc*step([[30,0],[31,.191],[32,.38],[33,.55],[34,.695],[35,.81],[36,.897],[37,.962],[38,.991],[39,1]],f)[1];
   const radius=Math.hypot(pair[0][2],pair[0][3]);
   pair[0][2]=Math.cos(spin)*radius;pair[0][3]=Math.sin(spin)*radius
 }`);
 // Add the painted blade in the original z slot before lighting and grass.
 sub('put(steelZ,piece,grip,frontSide,r,scalar,weapon===1?.86:len<6?.62:1)',`put(steelZ,piece,grip,frontSide,r,scalar,weapon===1?.86:len<6?.62:1);
     layers[layers.length-1].wrist=j`);
 sub('for(let {at,id,r,sx,sy,flip,frontArm} of result.layers)', 'for(let {at,id,r,sx,sy,flip,frontArm,wrist} of result.layers)');
 sub('const aboveGrass=new Set(',read('../tempo/edges.js')+'\n'+read('steel.js')+'\nconst aboveGrass=new Set(');
 range('// Cubic through the sword', '// A hit is a brief',read('wake.js')+'\n');
 sub('const isHigh=raised&&aboveGrass.has(id);',`const isHigh=raised&&aboveGrass.has(id);
  const stamp=id==='blade'?edgeStamp(opts,result):id==='steelTwin'?knifeStamp(opts,result,wrist):null;`);
 sub('    let col=v[yy*w+xx];if(col)',`    if(stamp&&xx>=stamp.collar)continue;
    let col=v[yy*w+xx];if(col)`);
 sub(' }\n const faceLine=hasSilver()',`  if(stamp)stamp.paint((x,y,c)=>{
    const i=O+x,j=B+y;
    if(i<0||j<0||i>=W||j>=H)return;
    pix[W*j+i]=c;if(raised)raised[W*j+i]=1
  });
 }
 const faceLine=hasSilver()`);
 return src
}
