'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
module.exports=function install(source){
 let html=require('./hud.cjs')(source);
 function sub(a,b){
   const i=html.indexOf(a);
   if(i<0)throw Error('Missing hook '+a);
   html=html.slice(0,i)+b+html.slice(i+a.length);
 }
 sub('const Hero=(()=>{', 'const isManato=()=>Parts.front.variant==="manato";\nObject.assign(Parts,'+JSON.stringify(require('./parts.cjs'))+');\nconst Hero=(()=>{');
 sub('const pose=({d=4',[read('rhythm.js'),read('footwork.js'),read('brush.js'),read('greatsword.js'),read('vault.js'),read('motion.js'),'const pose=({d=4'].join('\n'));
 sub('return a[0].link+a[1].link+a[2].frames','return a.reduce((n,s,i)=>n+(i===a.length-1?s.frames:s.link),0)');
 for(const obj of ['stages','stages','Hero.stages'])sub('for(let m=0;m<3;m++){','for(let m=0;m<'+obj+'[w].length;m++){');
 sub('if(f<s.link||m===2)','if(f<s.link||m===stages[w].length-1)');
 // A finisher has a distinct branch before its recovery. A one-shot
 // preview still follows the full motion to the last frame.
 for(const [name,length,link] of [['落雷斩',62,49],['斩挑',39,28],['疾刺回旋',77,65],['回旋连斩',72,55]]){
   sub("'"+name+"',"+length+",","'"+name+"',"+link+",");
 }
 sub("const link=act==='attack'&&move>0&&entry?.act", "const link=act==='attack'&&entry?.act");
 sub('const s=stages[w][m];dist+=driveAt(s,Math.min(f,s.link));if(f<s.link)break;f-=s.link',
   'const s=stages[w][m],span=m===stages[w].length-1?s.frames:s.link;dist+=driveAt(s,Math.min(f,span));if(f<span)break;f-=span');
 sub('for(let k=0;k<seq.link;k++){','const span=m===Hero.stages[w].length-1?seq.frames:seq.link;\n     for(let k=0;k<span;k++){');
 sub('if(chaining&&next>=seq.link&&a.move<2){','if(chaining&&next>=seq.link){');
 sub('launch(a.aim,a.move+1,entry);','launch(a.aim,(a.move+1)%Hero.stages[weapon].length,entry);');
 sub('const lead=Math.min(seq.entry,seq.contacts[0][0]),plant=',"const lead=Math.min(entry?.landing&&seq.loopEntry||seq.entry,seq.contacts[0][0]),plant=");
 sub('a.move===2?12:9;', 'a.move===Hero.stages[weapon].length-1?12:9;');
 sub('if(a.move===2&&left<13)','if(a.move===Hero.stages[weapon].length-1&&left<13)');
 sub('function driveAt(seq,t){','function driveAt(seq,t){if(seq.heavy)return heavySample(seq.drive,t)[1];');
 sub('function braced(seq,f,mask){','function braced(seq,f,mask){if(seq.heavy)return heavyTime(seq,f,mask);');
 sub('const row=step(book[mode],f);','const row=(manato?heavySample:step)(book[mode],f);');
 sub('const windup=attack&&mode===','const windup=!manato&&attack&&mode===');
 sub('slam=attack&&mode===','slam=!manato&&attack&&mode===');
 sub('hdir=mod8(Math.round(head+look));',`if(manato){
     const anticipate=heavySample(book[mode],f+.85)[8];
     look=s*anticipate*(mode==='vault'?.76-.47*smooth((f-29)/9):mode==='sweep'?.63:.46);
     x+=dx*lean*.33;
   }
   hdir=mod8(Math.round(head+look));`);
 sub("if(mode==='sweep'&&f>25&&f<47)", "if(!manato&&mode==='sweep'&&f>25&&f<47)");
 sub('if(weapon===2){\n     // The blade stays','if(!manato&&weapon===2){\n     // The blade stays');
 sub('if(sideStrike&&weapon===2){','if(!manato&&sideStrike&&weapon===2){');
 sub(`const [join,lock,release,free]=[[2,8,43,52],[0,5,30,41],[0,4,55,67]][move];
     two=Math.max(held,smooth((f-join)/(lock-join)))*smooth((free-f)/(free-release));`,
   `const grasp=manato?[null,[0,7,30,41],[0,5,19,29],null][move]:[[2,8,43,52],[0,5,30,41],[0,4,55,67]][move];
     if(grasp){
       const [join,lock,release,free]=grasp;
       two=Math.max(held,smooth((f-join)/(lock-join)))*smooth((free-f)/(free-release));
     }`);
 sub('footwork(a,md,dt,k);',`if(seq.kind==='vault')k*=1-ease((next-5)/6)*ease((50-next)/10);
 if(seq.heavy&&seq.kind==='sweep'&&next>seq.link)k=mix(k,1,ease((next-seq.link)/8));
 footwork(a,md,dt,k);`);
 sub('if(next>=seq.frames){\n   a.time=0;',`if(next>=seq.frames||seq.heavy&&seq.kind==='sweep'&&md!==null&&next>=seq.link+8){
   a.time=0;`);
 sub("if(a.evade!==null&&(next>=lastHit+3", "if(a.evade!==null&&(seq.kind!=='vault'||next>=37)&&(next>=lastHit+3");
 sub("shadow(g,p.x,p.y,Duel.playerFade);",`const loft=p.act==='attack'&&isManato()&&p.move===3?ease(((p.poseF??p.frame)-10)/10)*ease((37-(p.poseF??p.frame))/12):(p.guard?.loft||0);
 shadow(g,p.x,p.y,Duel.playerFade*(1-.42*loft),1-.23*loft);`);
 sub('const put=(z,id,at,flip=1,r=0,sx=1,sy=1)=>layers.push({z,id,at,flip,r,sx,sy});',
   'const put=(z,id,at,flip=1,r=0,sx=1,sy=1,pixels=null,curve=0,napeCut=null)=>layers.push({z,id,at,flip,r,sx,sy,pixels,curve,napeCut});');
 sub('for(let {at,id,r,sx,sy,flip,frontArm,wrist} of result.layers){', `let napeMask=null;
 for(let {at,id,r,sx,sy,flip,frontArm,napeCut,wrist,pixels,curve} of result.layers){
  if(napeCut!=null)napeMask=new Uint8Array(W*H);
  const maskedHead=napeMask&&(id==='m_north'||id==='m_back'||id==='m_profileRight'||id==='m_threeRight');`);
 // Mark only opaque steel in the transformed sprite. No extra blade layer,
 // and the grip, guard, pixel picker and edited hair retain their own depth.
 sub('let col=v[yy*w+xx];if(col){',`let col=v[yy*w+xx];
    if(col&&napeMask){
      if(maskedHead&&napeMask[j*W+i])continue;
      const visible=napeCut!=null&&xx>=napeCut;
      napeMask[j*W+i]=visible?1:0;
    }
    if(col){`);
 sub('let {w,h,v,p:[cx,cy]}=Parts[id],x=O+', 'let {w,h,v,p:[cx,cy]}=pixels||Parts[id],x=O+');
 sub('Math.max(h-cy,cy)*sy));\n  for(let j=Math.max(0,y-radius)', 'Math.max(h-cy,cy)*sy+Math.abs(curve||0)));\n  for(let j=Math.max(0,y-radius)');
 sub('if(xx<0||xx>=w||yy<0||yy>=h)continue;\n    if(stamp',`if(curve){
      // Inverse sample the bent blade in its own coordinate system.
      // The first four cells (grip and crossguard) never deform.
      const u=clamp(((c*vx+s*vy)*flip/sx-4)/20);
      const sag=curve*u*u*(.52+.48*u);
      const thickness=sy*(1+.035*Math.abs(curve)*4*u*(1-u));
      yy=Math.floor((c*vy-s*vx-sag)/thickness+cy+tie);
    }
    if(xx<0||xx>=w||yy<0||yy>=h)continue;
    if(stamp`);
 sub('const silver=hasSilver(),seq=', 'const manato=isManato()&&weapon===2,silver=hasSilver(),seq=');
 sub('const cycle=run?walkingCycle(u,sprint):null;', 'const cycle=run?(manato?manatoCycle:walkingCycle)(u,sprint):null;');
 sub('if(incoming>0){\n   torso=', `if(manato){
   if(run){
     const {fast,spring,roll,swish}=cycle;
     y=-10+stride*(.78+.18*fast-(1.08+1.25*fast)*spring);
     x=stride*(roll*dy*.77+swish*gaitX*.19);
     lean=gaitX*stride*(1.04+1.43*fast-.12*swish);
   }else y-=4;
 }
 if(incoming>0){
   torso=`);
 sub('if(incoming){neck[0]',`if(manato){
   if(run){
     // Keep a level gaze. Absorb foot contact in the legs and the shoulder
     // girdle, retaining hit reactions and the existing attack blend below.
     const {fast,spring}=cycle;
     const push=shock?shock.x*stagger:0;
     chest[0]=x*.46+tilt*.67+stride*dy*Math.sin(beat-.32)*.46;
     chest[1]=-15.45+stride*(.41-.76*spring+fast*(.4-1.25*spring))+ (shock?.drop||0);
     neck[0]=gaitX*stride*2.24*fast+1.74*push;
     neck[1]=-18+stride*fast*(.8-1.25*spring)+(shock?.drop||0)+clamp(nod*.53,-.94,1.08);
   }else{
     chest[1]=y-5.45+breathing;
     neck[1]=y-8+breathing+clamp(nod*.53+lean*dy*.22,-.94,1.08);
     neck[0]=x+tilt*.8;
   }
 }
 if(incoming){neck[0]`);
 sub("const native=v===0", "if(!manato){\n const native=v===0");
 sub("const silverSword=silver&&weapon===0;", "}\n const silverSword=silver&&weapon===0;");
 sub("let dock=null,rail=null,railDepth=0,spineBearing=torso;","let dock=null,rail=null,railDepth=0,spineBearing=torso;\n if(!manato){");
 sub("function arm(index,from,hand", "}\n function arm(index,from,hand");
 // Keep both sets of keys in the same hand space. A first cut lifts from
 // the shoulder. The wrist does not dip to the old low sabre guard first.
 sub("let attackWeight=0;",`if(manato){
   pair=manatoRest(bearing,chest,run,beat,stride,gaitX,gaitY,sprint,t);
   rest[0]=pair[0].slice();rest[1]=pair[1].slice()
 }
 let attackWeight=0;`);
 sub("attackWeight=start*finish;",`if(manato){
     if(mode==='vault')shot=vaultPair(d,f,chest,rest);
     else{
       shot[0]=manatoCut(d,move,f,chest);
       shot[1]=mode==='cleave'?counterHand(d,f,twist,chest,rest[1]):rest[1].slice();
     }
     if(mode==='cleave'&&f<13&&!entry?.landing){
       const target=manatoRest(d,chest,false,0,0,0,0,0,t)[0];
       shot[0]=turnWrist(target,shot[0],smooth(f/13));
       shot[0][5]=1-smooth(f/11)
     }
     // In the right-rear view the weight stays on the near shoulder
     // through the wind-up. The elbow unfolds when the hilt rises.
     if(mode==='cleave'&&d===7&&f<28)shot[0][5]=1-smooth((f-21)/7);
   }
   attackWeight=start*finish;`);
 sub('if(last!=null&&previous&&carryMix<1){',`if(manato){
     const home=clamp(rest[0][2]/4,-1,1);
     edgeRoll=attack?manatoRoll(d,move,f,home):home;
   }
   if(last!=null&&previous&&carryMix<1){`);
 sub("if(previous&&carryMix<1){\n   const k=smooth(carryMix);",`if(manato&&attack){
   const release=seq.recover;
   if(f>release)pair[0]=returnGreatsword(d,move,release,f,seq,rest,entry);
 }
 if(previous&&carryMix<1){
   const k=smooth(carryMix);`);
 sub('const linked=two>0;', 'const linked=two>0||manato;');
 sub("carryMix=1,travel=d,frame,poseF,pulse=0,entry=null,shock=null","carryMix=1,travel=d,frame,poseF,pulse=0,entry=null,shock=null,pivot=0,plume=null,rawRelease=false");
 sub('travel:a.travel,drag:a.drag,settle:', 'travel:a.travel,pivot:a.pivot||0,plume:a.plume,drag:a.drag,settle:');
 sub('turnFrom:a.d,turnedAt:-2,drag:0','turnFrom:a.d,turnedAt:-2,drag:0,pivot:0,plume:null');
 sub("return {volt,voltHit,pixelDamage,stages","return {manatoRate,updateBrush,volt,voltHit,pixelDamage,stages");
 sub("dt*(2.36+.7*a.stride)*cap(a.stride*2)*(1+.33*sprint)",
   "dt*cap(a.stride*2)*(isManato()||isSilverHero()?(isManato()?Hero.manatoRate:Hero.silverRate)(sprint)*(.77+.23*a.stride):(2.36+.7*a.stride)*(1+.33*sprint))");
 sub("const inSprintLab=()=>", "const moveFps=()=>Math.round(20*(isManato()?Hero.manatoRate:Hero.silverRate)(inSprintLab()?1:0));\nconst inSprintLab=()=>");
 sub("dt*(inSprintLab()?80:60)", "dt*((isManato()||isSilverHero())&&mode===1&&inspect===1?moveFps():inSprintLab()?80:60)");
 sub("inSprintLab()?'每格 1 像素  ·  80 帧 / 秒'", "(isManato()||isSilverHero())&&inspect===1?'每格 1 像素  ·  '+moveFps()+' 帧 / 秒':inSprintLab()?'每格 1 像素  ·  80 帧 / 秒'");
 sub(' a.frame=next;\n const lastHit=',` if(isManato()&&dt>0){
   Hero.updateBrush(a,dt,0);
   a.pivot*=Math.exp(-dt*24)
 }
 a.frame=next;
 const lastHit=`);
 sub('a.drag=cap(a.drag*Math.exp(-dt*15)+step*11,-32,32)',`if(isManato()&&dt>0){
   const rate=cap(step/(dt*21),-1,1);
   Hero.updateBrush(a,dt,rate);
   a.pivot=rate?rate:a.pivot*Math.exp(-dt*24);
   if(Math.abs(a.pivot)<.02)a.pivot=0
 }
 a.drag=cap(a.drag*Math.exp(-dt*15)+step*11,-32,32)`);
 sub("bearing,drag:9*Math.sin((frame-4)*Math.PI/6)", "bearing,pivot:Math.sin(Math.PI*cap((local-4)/8)),drag:9*Math.sin((frame-4)*Math.PI/6)");
 sub('if(linked){\n   const [main,rear]=pair;',`if(manato){
   manatoFrame({put,bone,pair,hip,chest,neck,head:hdir,torso,tilt,run,stride,beat,gaitX,gaitY,sprint,attack,mode,f,dx,dy,twist,tail,t,turn,edgeRoll,two,entry,incoming,bearing,pivot,drag,settle,move,d,at,plume})
 }else if(linked){
   const [main,rear]=pair;`);
 sub('const isHigh=raised&&aboveGrass.has(id);',"const isHigh=raised&&(aboveGrass.has(id)||['m_sabre','m_edgeOn','m_haft','m_cord','m_glove','m_grip','m_wrap','m_sleeve'].includes(id));");
 sub('sun=(opts.sun||0)*(hasSilver()?.48:1)', 'sun=(opts.sun||0)*(isManato()?.57:hasSilver()?.48:1)');
 sub('function raster(opts){',read("wake.js")+'\nfunction raster(opts){');
 sub('return {...result,rgba,raised}', 'manatoWake(opts,result,rgba,raised);\n return {...result,rgba,raised}');
 sub('if(p.weapon<=1)return Hero.volt(c,p.x','if(isManato())return;\n if(p.weapon<=1)return Hero.volt(c,p.x');
 sub('grassMask:true},3.4,bones)', 'grassMask:true,showEdge:fxOn},3.4,bones)');
 sub('Hero.draw(g,0,0,p,3.4,bones);actionFx','Hero.draw(g,0,0,{...p,showEdge:fxOn},3.4,bones);actionFx');
 sub('dt*(20+6.5*Math.abs(delta))','dt*(isManato()?21:20+6.5*Math.abs(delta))');
 sub('const single=isSilverHero();',"const single=isSilverHero()||isManato();");
 sub("names[0]=single?'单手剑':'直剑';","names[0]=isSilverHero()?'单手剑':'直剑'; names[2]=isManato()?'大剑':'弯刀';");
 sub("(single?'，单手剑':'，数字键切换武器')","(isManato()?'，大剑':single?'，单手剑':'，数字键切换武器')");
 sub('single&&i!==0;','single&&i!==(isManato()?2:0);');
 sub('if(!i){\n      el.childNodes[1].nodeValue=names[0];','if(i!==1){\n      el.childNodes[1].nodeValue=names[i];');
 sub("el.title=single?'安比 · 单手剑':'切换直剑';","el.title=single?(isManato()?'狛野真斗 · 大剑':'安比 · 单手剑'):'切换'+names[i];");
 sub("let ids=['blade','dirk','sabre'];","let ids=['blade','dirk',isManato()?'m_sabre':'sabre'];");
 sub('scale=k===1?1.9:1.5','scale=k===1?1.9:k===2&&isManato()?1.21:1.5');
 sub('if(isSilverHero())return;','if(isSilverHero()||isManato())return;');
 sub('if(asAuto)weapon=0','if(asAuto)weapon=isManato()?2:0');
 sub('if(v===2&&isSilverHero())','if(v===2&&(isSilverHero()||isManato()))');
 sub("(isSilverHero()?'':'<span><kbd>1", "((isSilverHero()||isManato())?'':'<span><kbd>1");
 sub('const period=isSilverHero()?','const period=isSilverHero()||isManato()?');
 sub('if(isSilverHero())return silverDemo(t);','if(isSilverHero()||isManato())return silverDemo(t);');
 sub('if(isSilverHero())return silverCues(from,to);','if(isSilverHero()||isManato())return silverCues(from,to);');
 const demo=html.slice(html.indexOf('function silverPass()'),html.indexOf('const isSilverHero='));
 sub(demo,demo.replace('function silverPass(){','function silverPass(){const w=isManato()?2:0;')
   .replace('function silverDemo(t){','function silverDemo(t){const w=isManato()?2:0;')
   .replace('function silverCues(from,to){','function silverCues(from,to){const w=isManato()?2:0;')
   .replaceAll('comboLen(0)','comboLen(w)').replaceAll('runPose(0,','runPose(w,')
   .replace('const x=sequence(0,Math.min(total,elapsed)).x;', 'const base=sequence(w,Math.min(total,elapsed)).x,x=w===2?1400-base:base;')
   .replace('{weapon:0}','{weapon:w}').replace('Hero.series(0,','Hero.series(w,')
   .replace('Hero.stages[0]','Hero.stages[w]').replace('pass?4:0,0,hits','pass?4:0,w,hits'));
 sub("if(inspect===3)p.y=isSilverHero()?374:381;", "if(isManato()){Z=inspect===3?8:10;p.y=inspect===3?392:440}else if(inspect===3)p.y=isSilverHero()?374:381;");
 sub("const inSprintLab=()=>mode===1&&(weapon===1||isSilverHero())","const inSprintLab=()=>mode===1&&(weapon===1||isSilverHero()||isManato())");
 sub("if(i===1&&(weapon===1||isSilverHero()))","if(i===1&&(weapon===1||isSilverHero()||isManato()))");
 // Keep the original assets and data slots available for old projects.
 // Only this roster is presented in the arena and the two editor views.
 sub("function select(silver){\n   if(!isSilverHero())previousWeapon=weapon;",`const roster=Object.freeze(['manato','silver']);
 function select(choice){
   const silver=choice===true||choice==='silver',manato=choice==='manato';
   if(!isSilverHero()&&!isManato())previousWeapon=weapon;`);
 sub("Parts.front.variant=silver?'silver':'classic';", "Parts.front.variant=manato?'manato':silver?'silver':'classic';");
 sub('weapon=silver?0:previousWeapon;', 'weapon=manato?2:silver?0:previousWeapon;');
 sub('if(silver&&mode===2){mode=1;', 'if((silver||manato)&&mode===2){mode=0;');
 sub('<button data-mode="1">动作拆解</button>', '<button data-mode="1" hidden disabled>动作拆解</button>');
 sub("const title=silver?'安比':'棕发剑士';","const title=manato?'狛野真斗':silver?'安比':'棕发剑士';");
 sub('Hero.draw(face,16,silver?55:53,{weapon:0,d:2},2);',`icon.width=icon.height=32;
   if(manato){
     const head=Parts.m_front;
     head.v.forEach((color,i)=>{
       if(!color)return;
       face.fillStyle='#'+color.toString(16).padStart(6,'0');
       face.fillRect((i%head.w)*2+1,Math.floor(i/head.w)*2,2,2)
     })
   }else Hero.draw(face,16,silver?55:53,{weapon:0,d:2},2);`);
 sub("const change=()=>select(Parts.front.variant!=='silver');","const change=()=>select(roster[(roster.indexOf(Parts.front.variant)+1)%roster.length]);");
 sub('select(true);zoom=1;', `const preferred=new URLSearchParams(location.search).get('hero');
 select(roster.includes(preferred)?preferred:'silver');`);
 html=require('../battle-frame.cjs')(html);
 html=require('../painter/install.cjs')(html);
 sub('return {blades,nativeRoll,','return {tilt,blades,nativeRoll,');
 sub('const tilt=(run?lean:lean*dx)',"const tilt=entry?.landing&&mode==='cleave'&&incoming?mix(lean*dx,entry.landing.tilt,incoming):(run?lean:lean*dx)");
 sub('const a=pose(p);return {',`const a=pose(p);
 const landing=isManato()&&p.act==='attack'&&p.move===3?{
   tilt:a.tilt,brush:a.bones.filter(q=>/^tail[123]$/.test(q[2])).map(q=>q[1]),
   legs:a.bones.filter(q=>q[2]==='thigh').map(([root,knee])=>({
     root,knee,foot:a.bones.find(q=>q[2]==='shin'&&q[0]===knee)?.[1]
   })).sort((a,b)=>a.root[0]-b.root[0])}:null;
 return {landing,bladeFlex:a.blades[0]?.flex||0,`);
 return require('../billy/install.cjs')(require('../burst/build.cjs')(html));
};
if(require.main===module){
 const html=module.exports(require('../silver/pack.cjs').buildBase());
 new Function(html.split('<script>')[1].split('</script>')[0]);
 fs.writeFileSync(path.join(__dirname,'test.html'),html);
}
