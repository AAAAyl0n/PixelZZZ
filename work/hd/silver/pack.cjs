const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),out=path.join(root,'../../outputs');
const read=id=>fs.readFileSync(path.join(root,id),'utf8');
const lower=require('./lower.cjs'),{base}=require('./slots.cjs'),delta={};
for(const data of [require('./upper.cjs'),require('./steel.cjs'),require('./head.cjs'),lower.parts]){
 for(const [name,p] of Object.entries(data)){
   assert(!Object.hasOwn(delta,name),name);
   const {w,h,p:anchor}=base[name];
   assert.deepEqual([p.w,p.h,p.p,p.v.length],[w,h,anchor,w*h],name);
   assert(p.v.every(t=>Number.isInteger(t)&&t>=0&&t<=0xffffff));
   delta[name]=p.v
 }
}
function inject(rig){
 const sub=(old,s)=>{assert.equal(rig.split(old).length,2,old);rig=rig.replace(old,()=>s)};
 sub('const last=book[kind].at(-1)[0];','const last=keySet[kind].at(-1)[0];');
 sub('contacts,drive,ref)=>{','contacts,drive,ref,keySet=book)=>{');
 // Shoulder and hip recoil are applied in pose space so the hand and
 // weapon keep their original constraints during a pressure hit.
 sub("poseF,pulse=0,entry=null})=>{","poseF,pulse=0,entry=null,shock=null})=>{");
 sub(' const tilt=run?lean:lean*dx;',` const stagger=shock?shock.weight:0;
 if(shock){
   y+=shock.drop;
   x+=shock.x*stagger*.62;
   nod+=shock.y*stagger*.72;
   drag-=shock.x*stagger*11
 }
 const tilt=(run?lean:lean*dx)+(shock?shock.x*stagger*1.62:0);`);
 const sword=read('silver/stroke.js');
 sub('const guards=[',`const hasSilver=()=>Parts.front.variant==='silver';
${sword}
${read('silver/carry.js')}
// The blade rests behind the wrist in a low guard. The tip follows the
// viewing angle across the front, along the flank and behind the body.
const lowGuard=[
 [-5,-6,-15,4,1],[-6,-6,-11,4,.94],[-6,-6,-9,4,.98],
 [-2,-6,13,3,-.26],[4,-6,15,4,-1],[6,-7,12,4,-.48],
 [5,-7,-15,2,.87],[1,-6,-13,3,.88]
];
const lowFree=[
 [2,-6,0,0,-1],[6,-6,0,0,-.35],[6,-6,0,0,.95],[0,-6,0,0,.9],
 [-2,-6,0,0,1],[-5,-6,0,0,1],[-5,-6,0,0,.85],[-1,-6,0,0,-1]
];
const guards=[`);
 sub('const base=[orbit(guards[w],bearing),orbit(w===1?leftGuard:freeGuard,bearing)];',`const low=hasSilver()&&w===0;
 const base=[orbit(low?lowGuard:guards[w],bearing),orbit(w===1?leftGuard:low?lowFree:freeGuard,bearing)];`);
 sub('function skirtLayer(',read('silver/stride.js')+'\n'+lower.source+'\nfunction skirtLayer(');
 sub('runPhase:p.u||0,travel:', 'runPhase:p.u||0,sprint:p.sprint??0,travel:');
 sub('const seq=stages[weapon][move],mode=seq.kind;',`const silver=hasSilver(),seq=stages[weapon][move],mode=seq.kind;`);
 sub('if(incoming>0){\n   torso=',`if(silver){
   y-=1;
   if(run)lean=gaitX*stride*(1.48+1.35*sprint);
 }
 if(incoming>0){
   torso=`);
 sub("   bone(hip,knee,'thigh');bone(knee,foot,'shin');","   if(!silver){bone(hip,knee,'thigh');bone(knee,foot,'shin')}");
 sub(' skirtLayer({put,hip,d:feetD,', ' (silver?silverSkirtLayer:skirtLayer)({put,bone,hip,baseD,entry,carryMix,sprint,d:feetD,');
 // Dampen the gait sway above the waist only. Keep the hip and foot
 // paths intact and apply editor offsets without attenuating them.
 const sway='sin*.75*stride*(.65+.35*Math.abs(gaitY))';
 sub('   x='+sway+';', '   x=gaitSway;');
 sub(' if(run){\n   y-=stride*fly', ' const gaitSway='+sway+';\n if(run){\n   y-=stride*fly');
 sub(' if(windup){neck[0]=',` // The yoke rises with the head. The bottom of the jacket stays at the belt.
 const inhale=silver?breathing:0;
 if(silver&&run){
   // Keep her gaze level on a walk. During the faster flight the chest
   // leads the belt, and the head follows only part of the vertical travel.
   const fast=cycle.fast;
   chest[0]=x-gaitSway+tilt*.76;
   chest[1]=-11+stride*fast*(.46-1.19*cycle.spring)+(shock?.drop||0);
   neck[0]=chest[0];
   neck[1]=chest[1]-2
 }else if(silver){
   chest[1]+=inhale;
   neck[1]=y+inhale-6+clamp(nod+lean*dy*.36,-.84,1.38)
 }
 if(windup){neck[0]=`);
 sub("tilt*4,1,1);\n if(hv===1)put(2.8,'nape'", "tilt*4,1,silver&&run?1+(Math.round(y)-Math.round(neck[1])-6)/6:1-inhale/6);\n if(!silver&&hv===1)put(2.8,'nape'");
 // Place the resting 10-column yoke on the same waist as its moving twin.
 sub("put(4,body,[x+tilt*.44,topY]", "put(4,body,[(silver&&run?chest[0]:x+tilt*.44)-(silver&&body==='shoulderSE'?2:0),topY]");
 sub(' if(hv===3||hv===4){\n  const l=',` const silverSword=silver&&weapon===0;
 let dock=null,rail=null,railDepth=0,spineBearing=torso;
 if(silver){
   // The bob has two short, springy ends. Keep the collar underneath
   // the head on the extremes of the attack and breathing cycles.
   const swing=clamp(tail*.47+turn*14,-19,27);
   const fringe=(k,xx,zz)=>{
     const at=[neck[0]+xx,neck[1]-3],r=k*(swing-3);
     put(zz,'tailShort',at,k,r);
     bone(neck,at,'tie');
     bone(at,[at[0]-Math.sin(r*D)*3,at[1]+Math.cos(r*D)*3],'hair')
   };
   // Short charcoal stand collar under the hair, aligned to the spine.
   put(3.24,'nape',[mix(chest[0],neck[0],.6)+2,neck[1]-1]);
   if(hv===2||hv===4){fringe(-1,-4,8.91);fringe(1,hv===2?5:4,8.91)}
   else {fringe(-hs,-hs*4,8.91);if(hv===3)fringe(hs,hs*3,8.91)}
   const sockets=[[-5.7,-4.3],[-4.35,-3.9],[0,-3.5],[4.35,-3.9],[5.7,-4.3],[3.5,-3],[0,-2.5],[-3.5,-3]];
   const spineAngle=attack?(incoming?bearing+twist*(1-incoming):d+twist):bearing;
   const backView=mod8(silverSword&&attack&&incoming?spineAngle:torso+clamp(shortTurn(torso,spineAngle),-.5,.5)),i=Math.floor(backView);
   spineBearing=backView;
   const beltAngle=attack?mod8(spineBearing-twist*.36*smooth((1.75-Math.abs(twist))/.6)):spineBearing;
   rail=backRail(hip,beltAngle,tilt,drag,run,beat,stride,sprint);
   railDepth=Math.sin(beltAngle*Math.PI/4)<-.28?5.56:1.09;
   const [backX,backY]=between(sockets[i],sockets[(i+1)%8],smooth(backView-i));
   const flip=backX<0?-1:1;
   const socket=[chest[0]+backX-1.5*flip,chest[1]+backY];
   put(torso>=5?5.3:1.03,'tailMove',socket,flip,tilt*3)
 }else if(hv===3||hv===4){
  const l=`);
 sub("if(j===0&&weapon!==1&&d===1)special=", "if(j===0&&weapon!==1&&d===1&&!(silver&&weapon===0))special=");
 sub('shoulders:p.weapon===1?', 'drawn:a.drawn,steel:a.steel,shoulders:p.weapon===1||hasSilver()?');
 sub('const profile=v===0,far=z<4,armed=index===1||weapon===1;', 'const profile=v===0,far=z<4,armed=(index===1&&(!silverSword||dock.equipped))||weapon===1;');
 const armLayer='put(z+i*.1,id,base,fitted?bodySign:1,r,1,Math.max(.56,Math.hypot(vx,vy)/4));';
 sub(armLayer,armLayer+`
     if(silverSword&&torso===2)layers[layers.length-1].frontArm=index;`);
 sub('   if(run&&j===1&&weapon!==1){',`   if(silverSword){
      const b=spineBearing*Math.PI/4,c=Math.cos(b),s=Math.sin(b);
      const k=sign;
      // Match the relaxed quarter views, then roll the lead shoulder
      // forward for the one-handed grip, including the return to the belt.
      const reach=attack?(entry?.drawn?1:smooth(f/4))*smooth((seq.frames-f)/5):0;
      // Interpolate the two actual jacket seams. A rounded ellipsoid bulges
      // before the cardinal views when the hands swing out with the sleeves.
      // The far arm in each front quarter tucks behind the chest panel.
      const seam=j?[.9,2.18,4.65,3.18,-.9,-3.17,-3.65,-3.17]
                  :[-.9,-3.18,-3.65,-2.18,.9,3.17,3.65,3.17];
      const i=Math.floor(spineBearing),u=spineBearing-i;
      // Stagger the sleeve edges so both hands don't pop out on the same
      // pixel tick. At an exact direction the authored anchors are unchanged.
      const ease=(j?[-.1,-.6,-.4,.4,.2,0,0,.8-2.4*u]:[0,-.4,.4,-.5,-.7,0,0,.4])[i];
      const rest=mix(seam[i],seam[(i+1)%8],u)+4*u*(1-u)*ease;
      const a=[chest[0]+mix(rest,-k*(s*3.65+c*.9),reach),chest[1]-.9+k*c*.76];
      return incoming&&entry.shoulders?between(a,entry.shoulders[j],incoming*.59):a
   }
   if(run&&j===1&&weapon!==1){`);
 sub(' // The grip is solved after entry',` if(silverSword){
   const drawKey=[8.85,7.65,7.4][move],recoverKey=[23.25,21.1,49.25][move];
   const guide=f<drawKey?drawKey:recoverKey;
   const row=swordPair(step(book[mode],guide),d,shoulder,dx,dy,mode);
   const free=looseArms(shoulder,spineBearing,run,beat,stride,sprint,gaitX,gaitY,t);
   dock=dockCycle({p:pair,free,row,entry,attack,join:previous,rail,poseTime:f,move,seq,sh:shoulder,headDir:hdir,act,carryMix,d,dx,dy,run,angle:spineBearing,turnWrist});
   pair=dock.pair;
   leadWrist(pair,dock,shoulder(0));
   const stored=layRail(put,bone,rail,railDepth,dock);
   if(!dock.equipped)dock.steel=stored;
 }
 // The grip is solved after entry`);
 sub('const armed=j===0||weapon===1,sh=shoulder(j);','const armed=(j===0&&(!silverSword||dock.equipped))||weapon===1,sh=shoulder(j);');
 sub('   if(torso===1&&j===1){','   if(!silverSword&&torso===1&&j===1){');
 sub('   if(nearSide){\n      const w=', '   if(nearSide&&!silverSword){\n      const w=');
 sub('const relaxed=','const relaxed=!silverSword&&');
 sub('   const grip=[Math.round(hx)',`   if(silverSword){
     if(!j&&(dock.equipped||dock.load>.1)){
       const pre=sh.slice();
       liftShoulder(sh,hx,hy,dock.steel||pair[0],dock.load);
       if(!dock.equipped){sh[0]=mix(pre[0],sh[0],dock.load);sh[1]=mix(pre[1],sh[1],dock.load)}
     }
     const vx=hx-sh[0],vy=hy-sh[1],l=Math.hypot(vx,vy);
     if(l>8.75){
       const k=1-8.75/l;
       sh[0]+=vx*k;sh[1]+=vy*k
     }
     if(j===0&&(dock.grabbing||dock.load>.5))depth=torso>=5?7.65:primaryZ>.3?7.18:3.48;
     if(!armed){pair[j]=[Math.round(hx),Math.round(hy),0,0,zdir]}
   }
   const grip=[Math.round(hx)`);
 sub('return {layers:layers.sort(',`return {drawn:silverSword?dock.equipped:true,steel:dock?.steel||pair[0],layers:layers.sort(`);
 // The front jacket and 15-column portrait share a central cell.
 // Correct guides in the displayed result only. Logical attack keys and
 // snap() snapshots still use the unmodified local coordinates.
 sub(' if(hint){',` if(hasSilver()&&(a.bearing===2||a.head===2)){
   const hipFront=a.bearing===2,headFront=a.head===2;
   const centers=new Map();
   const center=p=>centers.set(p,[p[0]+.5,p[1]]);
   for(const [p,q,name] of a.bones){
     if(hipFront&&name==='root'){center(p);center(q)}
     if(hipFront&&name==='spine')center(q);
     if(headFront&&name==='head'){center(p);center(q)}
   }
   a.bones=a.bones.map(([p,q,k])=>[centers.get(p)||p,centers.get(q)||q,k])
 }
 if(hint){`);
 sub('let result=pose(opts),pix=new Uint32Array(W*H),sun=opts.sun||0;', 'let result=pose(opts),pix=new Uint32Array(W*H),sun=(opts.sun||0)*(hasSilver()?.48:1);');
 // Use the same convention as the workbench at 45-degree blade and belt
 // boundaries. Leave the other weapons' original sampling untouched.
 const sample='Math.floor((c*vx+s*vy)*flip/sx+cx),yy=Math.floor((c*vy-s*vx)/sy+cy)';
 if(rig.includes(sample)){
   sub('for(let {at,id,r,sx,sy,flip} of result.layers){','const tie=hasSilver()||(opts.weapon<=1&&opts.act==="attack"&&opts.u>0&&opts.u<1)?1e-9:0;\n for(let {at,id,r,sx,sy,flip} of result.layers){');
   sub(sample,'Math.floor((c*vx+s*vy)*flip/sx+cx+tie),yy=Math.floor((c*vy-s*vx)/sy+cy+tie)')
 }
 // Keep the closure on the lime yoke. Add a row of fabric underneath
 // the tab, leaving the waist and skirt on their original belt pivot.
 const partLine='  let {w,h,v,p:[cx,cy]}=Parts[id],x=O+Math.round(at[0]),y=B+Math.round(at[1]);';
 sub('for(let {at,id,r,sx,sy,flip} of result.layers){','for(let {at,id,r,sx,sy,flip,frontArm} of result.layers){');
 sub(partLine,partLine+`
  if(frontArm){
    // A softer seam separates shell and shirt. Keep the original sleeve
    // silhouette, glove, and any colours painted over the default inks.
    const cuff=id==='cuff';
    v=v.map((color,i)=>{
      const row=Math.floor(i/w),edge=frontArm===1?i%w:w-1-i%w;
      if(cuff?row>1:row===0)return color;
      if(color===0x151624)return edge===0?0x292937:0x454e49;
      if(color===0xa8dc2e||color===0xc8f64d){
        if(cuff&&row===1)return edge===1?0x90bf30:0xa8dc2e;
        return edge===1?0xa8dc2e:0xc8f64d
      }
      return color
    })
  }
  if(sy>1&&hasSilver()&&(id==='bodyF'||id==='bodyA'||id==='shoulderSE')){
    const fabric=v.slice(4*w,5*w),tab=id==='bodyF'?5:id==='bodyA'?3:6;
    if(fabric[tab-1]===fabric[tab+1])fabric[tab]=fabric[tab-1];
    v=[...v.slice(0,5*w),...fabric,...v.slice(5*w)];
    cy++;h++;sy=1
  }`);
 // Direct sun used to lift the silver fringe, sclera and cheek to the
 // same white. Leave the darkest cells alone and roll off the highlights.
 sub("let rgba=new Uint8ClampedArray(W*H*4);",`const faceLine=hasSilver()&&sun>0?B+Math.round(result.neck[1])+1:0;
 let rgba=new Uint8ClampedArray(W*H*4);`);
 sub("r=r+gain*(r*.76+14);",`if(i<faceLine*W){
      const shoulder=clamp((faceLine-Math.floor(i/W))*.5);
      const lightness=clamp((Math.min(r,g,b)-88)/132);
      gain*=1-.92*lightness*shoulder
    }
    r=r+gain*(r*.76+14);`);
 sub('const rearTurn=settle>=0','const rearTurn=!silver&&settle>=0');
 sub('let roll=twist*(weapon===1?-1:s);',`if(silver&&!entry?.drawn){
     const lead=smooth(f/4.8);
     twist*=lead;lean*=lead;nod*=lead;y=-6+q*lead
   }
   let roll=twist*(silver?1:weapon===1?-1:s);`);
 sub("if(!relaxed&&(!turnFrame||settle<3))put(lay+.43,",`if(silverSword){
     const sign=bx<0?-1:1;
     const a=Math.atan2(by,Math.abs(bx))/D*sign;
     put(lay+.43,isFar?'rearGrip':'frontGrip',grip,sign,Math.round(a/30)*30+(dock.reverse>.5?180:0))
   }else if(!relaxed&&(!turnFrame||settle<3))put(lay+.43,`);
 sub('let look=lead;',`let look=lead;
   if(silver){
     const focus=step(book[mode],Math.min(f+1.6,seq.frames))[8];
     look=mode==='riposte'&&f>=16&&f<29?focus:f>=29&&mode==='riposte'?-8+(focus+8)*.37:focus*.36;
   }`);
 sub(' const primaryX=-Math.sin(torso',` if(silver&&weapon===0){
   if(run){
     const bob=Math.sin(beat-.64),drive=stride*smooth((forward+.3)/1.3);
     const reach=4.95+sprint*1.8-.85*bob;
     const side=4.3;
     const ax=dx*(-reach)-dy*side,ay=-7.8+dx*.66-dy*reach*.31-fly*.78-.9*sprint+.72*bob;
     const r=bearing*Math.PI/4;
     // Leave a blade silhouette outside the hair, even coming straight down.
     const pitch=orbit([[-15.7,-1.4],[-14,-3],[-12,-3.2],[14,-3.6],[15.7,-1.5],[14,3],[12,4],[-14,3]],bearing);
     const tipX=pitch[0],tipY=pitch[1]-1.55*sprint+1.15*bob;
     pair[0]=carryBetween(rest[0],[ax,ay,tipX,tipY,dx-.7*dy],drive);
     pair[1][0]+=stride*gaitX*(.8+.9*sprint);
   }else if(!attack&&!previous&&t>0){
     const breath=Math.sin(3.5*t-.31);
     pair[0][1]-=.47*breath;pair[0][3]+=.72*Math.sin(3.5*t-.95);
     pair[1][1]-=.56*Math.sin(3.5*t-.12);
   }
 }
 const primaryX=-Math.sin(torso`);
 sub('if(weapon===0){\n     // Length',`if(silver&&weapon===0){
     shot=swordPair(step(book[mode],f),d,shoulder,dx,dy,mode);
   }else if(weapon===0){
     // Length`);
 sub('if(roll&&Math.abs(dx)<.01&&attack){','if(silver){roll=false}\n   if(roll&&Math.abs(dx)<.01&&attack){');
 sub('const crossFace=weapon===0','const crossFace=!silver&&weapon===0');
 sub('   if(twinPose){\n     // Point each elbow',`   if(silver){
     // Elbows relax down when the hand opens. In a wind-up the pole follows
     // the shoulder, so that the free forearm never bends away from its wrist.
     const lateral=index===1?1:-1;
     const poleX=-primaryZ*.65+primaryX*lateral*.92;
     const poleY=1.1+Math.abs(vx)*.075;
     const amount=clamp((vx*poleY-vy*poleX)/Math.max(l,1),-1,1);
     const curve=clamp((8-l)*.46,.22,2.1)*amount;
     const pumping=run?smooth(stride):0;
     // Fold about a rear-facing elbow pole, even on the return stroke
     // and when backing away. Avoid inverting the arm at the hip.
     const lead=smooth((primaryZ*vx+2.65)/5.4);
     const hinge=primaryZ*mix(.26,.8+1.09*clamp((6-vy)/3.8)+.44*sprint,lead)
         -primaryX*lateral*.72;
     const atRest=mix(lift*.34,hinge,pumping);
     const reach=index===1&&dock?dock.load:0;
     const action=mix(atRest,curve,attackWeight);
     const flex=mix(action,clamp((vx*1.2-vy*poleX)/l,-1,1)*2.28,reach);
     joint=[(from[0]+hand[0])*.5-vy/l*flex,(from[1]+hand[1])*.5+vx/l*flex];
     if(index===1&&silverSword&&(dock.equipped||dock.grabbing))joint=wristHinge(from,hand,joint,dock.steel||pair[0],reach)
   }
   if(twinPose){
     // Point each elbow`);
 sub('return {stages,clips,',read('silver/electric.js')+'\nreturn {volt,voltHit,pixelDamage,stages,clips,silverRate,');
 rig=require('../dance/motion.cjs')(rig);
 rig=require('../tempo/twin.cjs')(rig);
 rig=require('../tempo/gait.cjs')(rig);
 // Plant on the last shown facing, then follow the turning pelvis into the draw.
 sub('hip,cycle,baseD,entry,carryMix,sprint,d:feetD,',
     'hip,cycle,baseD:silver&&runEntry?torso:baseD,entry,carryMix,sprint,d:feetD,');
 return require('../tempo/release.cjs')(rig)
}
function silverParts(){
 const p=JSON.parse(JSON.stringify(base));
 for(const [id,v] of Object.entries(delta))p[id].v=v;
 p.front.variant='silver';return p
}
// Retain the classic weapons' own arcs and timing, sampled on the same sheet.
function classicEffects(src){
 const a=src.indexOf('  // Paint a tapered'),b=src.indexOf('  function arc(');
 const c=src.indexOf('    g.save();',b),d=src.indexOf('    if (stab)',c);
 const e=src.indexOf('    g.restore();',d);
 assert(a>0&&a<b&&b<c&&c<d&&d<e);
 return src.slice(0,a)+`
  let plate;
  const unit=3.4;
  function ribbon(ctx,point,a,b,width,opacity){
    if(opacity<=0||b-a<.01)return;
    ctx.save();ctx.globalAlpha*=opacity;ctx.beginPath();
    const n=Math.ceil((b-a)*132);
    for(let j=0;j<=n;j++){
      const u=j/n,[x,y]=point(a+(b-a)*u);
      const w=Math.max(1,Math.round(width/unit*Math.sin(Math.PI*u)*(.54+.82*u)));
      ctx.rect(Math.round(x/unit-w*.5),Math.round(y/unit-w*.5),w,w)
    }
    ctx.fill();ctx.restore()
  }
`+src.slice(b,c).replace('function arc(g,','function arc(out,')+`
    if(!plate){
      plate=document.createElement('canvas');plate.width=Hero.W;plate.height=Hero.H
    }
    const g=plate.getContext('2d');g.clearRect(0,0,Hero.W,Hero.H);
    g.save();g.translate(Hero.O,Hero.B);g.fillStyle='#fffbe1';
`+src.slice(d,e)+`
    g.restore();
    out.save();out.imageSmoothingEnabled=false;out.translate(Math.round(x),Math.round(y));
    out.drawImage(plate,-Hero.O*unit,-Hero.B*unit,Hero.W*unit,Hero.H*unit);out.restore()
  }
  return {arc}
})();`
}
function theme(page){
 const css=read('silver/roster.css');
 let html=page.replaceAll('草间试剑','Project-PixelZ').replace('</style>',()=>css+'\n</style>');
 html=html.replace(/(<div class="brand">)<svg[\s\S]*?<\/svg>/,(_,start)=>start+require('./brand.cjs'));
 html=html.replace("c.fillStyle='#263127'","c.fillStyle='#f6f6f8'").replace("c.fillStyle='#424e3c55'","c.fillStyle='#1818290b'").replace("c.fillStyle='#85916b66'","c.fillStyle='#25233425'");
 const start=html.indexOf('function drawStamina(a){'),end=html.indexOf('\n}',start);
 assert(start>0&&end>start);
 html=html.slice(0,start)+read('ether/hud.js').replace('/*PORTRAIT*/',fs.readFileSync(path.join(__dirname,'../../../assets/portraits/anby.png'),'base64'))+html.slice(end+2);
 html=html.replace('function btn(text,fn,on=false,title=text){',()=>read('silver/icons.js')+'\nfunction btn(text,fn,on=false,title=text){');
 html=html.replace('b.textContent=text;b.title=title;b.onclick=fn;',`const glyph=text.startsWith('视距')?'zoom':text==='复位'?'replay':text==='暂停'?'pause':text==='自动演示'||text==='继续'?'play':text.endsWith('×')?'speed':'';
 b.innerHTML=(glyph?uiGlyph(glyph):'')+'<span>'+text+'</span>';b.title=title;b.onclick=fn;`);
 const mark=(key,value)=>{assert.equal(html.split(key).length,2,key);html=html.replace(key,()=>value)};
 mark("Object.assign(a,{act:'dash',stride:1",`const exitArms=a.act==='attack'?{...Hero.snap(playerPose(a)),act:'attack',move:a.move}:null;
 if(exitArms){
   // Start the dash from the visible chest turn. faceStep already advances
   // this angle continuously, including on a 180 degree change of aim.
   a.bearing=mod(exitArms.bearing,8);a.d=mod(Math.round(a.bearing),8);a.head=exitArms.head;
 }
 Object.assign(a,{exitArms,act:'dash',stride:1`);
 mark("return point(a.x,a.y,a.d,run?'run':'idle',a.run,0,data)",`if(dash&&a.exitArms&&a.time<1/6){
   data.entry=a.exitArms;
   data.move=a.exitArms.move;data.previous=a.exitArms.pair;
   data.carryMix=cap(a.time*6);
   data.bearing=a.bearing;
   data.head=a.head
 }
 return point(a.x,a.y,a.d,run?'run':'idle',a.run,0,data)`);
 mark('span=a.move===2?12:9;', 'span=isSilverHero()?[14,12,12][a.move]:a.move===2?12:9;');
 // Keep the last turn continuous when the pointer crosses directly
 // behind the fighter. Look into the turn; the weapon follows the ribs.
 mark('if(!a.carry)a.carry=Hero.snap(p);',`if(!a.carry){
     const old=Hero.snap(p);
     a.carry={...old,shown:old.bearing,lastAt:a.frame-1,lastAim:a.aim,arc:turnBy(old.bearing,a.aim)}
   }`);
 mark('q.bearing=old.bearing+turnBy(old.bearing,a.aim)*k;',`old.arc+=turnBy(old.lastAim,a.aim);
   old.lastAim=a.aim;
   const wanted=old.bearing+old.arc*k,limit=Math.max(0,a.frame-old.lastAt)*.65;
   old.shown=mod(old.shown+cap(turnBy(old.shown,wanted),-limit,limit),8);
   old.lastAt=a.frame;
   q.bearing=old.shown;`);
 mark('q.head=mod(Math.round(old.head+turnBy(old.head,a.aim)*ease((1-left/span)*1.55)),8);',
   `const look=turnBy(q.bearing,a.aim);
   q.head=mod(Math.round(q.bearing+cap(look,-.56,.56)*ease(4*k)),8);`);
 mark("a.d=a.head=a.bearing=a.carry?a.aim:a.strike;",`a.bearing=a.carry?.shown??a.strike;
   a.d=a.head=mod(Math.round(a.bearing),8);`);
 mark('const entry=Hero.snap(playerPose(a)),extra=',"const entry={...Hero.snap(playerPose(a)),act:'attack'},extra=");
 mark('cy=cap(p.y-53,H/2,530-H/2)','cy=cap(p.y-(Rival.form===\'heavy\'&&zoom===2?72:isSilverHero()&&zoom===2?45:53),H/2,530-H/2)');
 mark('Z=inspect===3?9:12;', 'Z=inspect===3?(isSilverHero()?8:9):12;');
 mark('Hero.series(w,f,d,-1,Hero.snap(lead(18)))','Hero.series(w,f,d,w<=1?0:-1,Hero.snap(lead(18)))');
 mark('function impact(t,d,w,no=1,double=false){',`let lastColdHit=false;
function impact(t,d,w,no=1,double=false,cold=isSilverHero()&&hero.move===2){
 lastColdHit=cold;`);
 mark('if(inspect===3)p.y=381;', 'if(inspect===3)p.y=isSilverHero()?374:381;');
 mark("if(!fxOn||p.act!=='attack')return;","if(!fxOn||p.act!=='attack')return;\n if(p.weapon<=1)return Hero.volt(c,p.x,p.y,p,3.4,true);");
 mark('const paintA=()=>{const sprite=Hero.draw', 'const paintA=()=>{if(fxOn&&p.weapon<=1)Hero.volt(g,p.x,p.y,p,3.4,false);const sprite=Hero.draw');
 mark('shadow(g,0,0);Hero.draw(g,0,0,p,3.4,bones);','shadow(g,0,0);if(fxOn&&p.weapon<=1)Hero.volt(g,0,0,p,3.4,false);Hero.draw(g,0,0,p,3.4,bones);');
 mark('const sprite=Hero.draw(mg,','if(fxOn&&p.weapon<=1)Hero.volt(mg,p.x,p.y,p,3.4,false);const sprite=Hero.draw(mg,');
 mark(read('fx3.js'),classicEffects(read('fx3.js')));
 mark('Glint.hit(g,tx,ty,hitDir,age/.12);','if(age>=0&&age<.16)Hero.voltHit(g,tx,ty,hitDir,isSilverHero()?age:age*4/3,lastColdHit);');
 mark("g.strokeText('−'+amt,x,k);g.fillText('−'+amt,x,k);","Hero.pixelDamage(g,cap(x,l+18,l+W-18),Math.max(top+26,k),amt);");
 mark("((no+i)%3-1)*20","((no+i)%3-1)*32");
 mark("g.font='bold 19px Consolas, monospace';g.textAlign='center';g.strokeStyle='#442026';g.lineWidth=3;g.fillStyle='#fff3de';",'');
 mark(read('rival/grid-rival.js'),read('ether/crystal.js'));
 mark('p.x<tx?4:0,age<.32?', 'dir(p.x-tx,(p.y-ty)/.78),age<.32?');
 mark('foe[1]-101-i*13',"foe[1]-(Rival.form==='heavy'?156:125)-i*13");
 mark('function shadow(c,x,y,k=1){','function shadow(c,x,y,k=1,width=1){');
 mark("c.translate(Math.round(x),Math.round(y));c.fillStyle='#21171b';","c.translate(Math.round(x),Math.round(y));c.scale(width,1);c.fillStyle='#21171b';");
 mark('fwd<range&&Math.abs(lat)<(shape===1?35:shape===3?61:49)+fwd*.06', "fwd<range+(Rival.form==='heavy'?11:0)&&Math.abs(lat)<(shape===1?35:shape===3?61:49)+fwd*.06+(Rival.form==='heavy'?6:0)");
 mark('function bound(a){',"function bound(a){\n const clearance=Rival.form==='heavy'?66:55;");
 mark('if(l<=.01){a.x=foe[0]-vx(a.d)*55;a.y=foe[1]-vy(a.d)*40.7}','if(l<=.01){a.x=foe[0]-vx(a.d)*clearance;a.y=foe[1]-vy(a.d)*clearance*.74}');
 mark('else if(l<55){a.x=foe[0]+ex/l*55;a.y=foe[1]+ey/l*40.7}', 'else if(l<clearance){a.x=foe[0]+ex/l*clearance;a.y=foe[1]+ey/l*clearance*.74}');
 return require('../ether/duel.cjs')(require('./single.cjs').apply(html))
}
function buildBase(page=require('./template.cjs')()){
 const rig=read('rig.js');assert(page.includes(rig));
 let html=theme(page.replace(read('kit/parts.json'),()=>JSON.stringify(base)).replace(rig,()=>inject(rig)));
 html=html.replace('<button class="icon" id="audio"', '<button id="identity" title="切换角色 C"><canvas width="32" height="32"></canvas><span></span><kbd>C</kbd></button><button class="icon" id="audio"');
 const hook='window.arenaReady=Promise.all([';
 assert(html.includes(hook));
 html=html.replace(hook,()=>read('silver/roster.js').replace('/*PALETTE*/',()=>JSON.stringify(delta))+'\n'+hook);
 return html;
}
function publish(){
 fs.mkdirSync(out,{recursive:true});
 const dst=path.join(out,'草间试剑-三兵器.html');
 // Keep the optional reference viewer confined to the local artist entry.
 const ref=path.join(__dirname,'base.html');
 const html=require('../manato/install.cjs')(buildBase(fs.existsSync(ref)?fs.readFileSync(ref,'utf8'):undefined));
 new Function(html.split('<script>')[1].split('</script>')[0]);
 fs.writeFileSync(dst,html);
 // Both entry points must use the exact same file URL for browser-local pixel edits.
 fs.writeFileSync(path.join(out,'Project-PixelZ-像素画板.html'),
   '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Project-PixelZ · 像素画板</title>'+
   '<a href="./草间试剑-三兵器.html#paint">打开像素画板</a><script>location.replace(document.querySelector("a").href)</script></html>');
}
module.exports={inject,publish,delta,silverParts,theme,buildBase};
if(require.main===module)publish();
