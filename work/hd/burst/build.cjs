// Install the selected Shift move in the assembled battle page, after
// the wardrobe, editor and character-specific rigs have been installed.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
module.exports=function installDash(page){
function replace(key,value){
 if(page.split(key).length!==2)throw Error('Expected one match for '+key);
 page=page.replace(key,()=>value);
}
function before(key,value){replace(key,value+'\n'+key)}
function after(key,value){replace(key,key+'\n'+value)}
// Scale both ground axes together without changing the 13-frame action.
const range=1.4;
replace('speed:1.5,burst:.19',`speed:1.5,burst:13/60,burstX:${120*range},burstY:${93*range}`);
// Ability time is independent of the stamina regeneration delay. Charge
// only on launch, never on an input buffered during a sword swing.
replace('cost:20,drain:1.6,recovery:28','dashCD:1.6,drain:3.2,recovery:28');
replace('afterCost:pace.max,cooldown:0','afterCost:pace.max,cooldown:0,dashCooldown:0');
replace('if(a.stamina+1e-7<pace.cost){a.tired=.24;return false}', 'if(a.dashCooldown>0)return false;');
replace("if(a.act==='dash')return;\n if(a.stamina+1e-7<pace.cost){a.tired=.24;return}",
 "if(a.act==='dash'||a.dashCooldown>0)return;");
replace('rushArmed:true,dashThrough:directionPad()!==null&&a.stamina>pace.cost',
 'rushArmed:a.stamina>0,dashThrough:directionPad()!==null&&a.stamina>0');
replace(' spendStamina(a,pace.cost);',' a.dashCooldown=pace.dashCD;');
before(' stepStamina(a,dt);',' if(a.dashCooldown>0)a.dashCooldown=a.dashCooldown<=dt+1e-8?0:a.dashCooldown-dt;');
// A live costume swap refreshes the rig, not the Shift charge.
replace('refreshPose(hero);mainFrame=freePose(hero);',
 'const dashLeft=hero.dashCooldown;refreshPose(hero);hero.dashCooldown=dashLeft;mainFrame=freePose(hero);');
replace('<button id="rush" aria-label="闪步后疾跑">冲</button>',read('skill.html'));
before('</head>','<style>\n'+read('skill.css')+'\n</style>');
before('const CombatHUD=(()=>{',read('skill.js'));
after('CombatHUD.show(!mode&&!auto,Duel.active());',' DashSkill.show(!mode&&!auto);');
before(' CombatHUD.paint(a,Duel.result)',' DashSkill.paint(a);');
after("$('rush').onpointerdown=e=>{e.preventDefault();if(e.button===0)dash()};",
 "$('rush').onclick=e=>{if(e.detail===0)dash()};");
before('function refreshPose(a){',read('trail.js'));
after('function refreshPose(a){',' a.burstClip=null;DashEcho.clear();');
after('hero.preWeapon=weapon;hero.exchange=0;hero.settle=-1;','    hero.burstClip=null;DashEcho.clear();');
replace(" else if(k==='KeyV'){fxOn=!fxOn;refresh()}"," else if(k==='KeyV'){fxOn=!fxOn;if(!fxOn)DashEcho.clear();refresh()}");
before(" Object.assign(a,{exitArms,act:'dash',",` const sx=vx(d),sy=vy(d),c=vx(a.d),s=vy(a.d);
 // Pick the outer leg on a lateral cut. Otherwise let a lifted foot
 // move through first, or make the nearer foot lead from a standstill.
 const across=Math.abs(c*sy-s*sx);
 const leading=across>.62&&Math.abs(sx)>.1?
    Math.sign(sx*(isManato()?1:(isSilverHero()?s:-s)||1)):
    a.stride>.25?(Math.cos((a.run-.16)*Math.PI*2)>0?1:-1):
    (c<-.1?-1:1)*(isSilverHero()?-1:1);
 a.burstClip={leg:leading,origin:a.stride,fast:a.sprintBlend};
 DashEcho.clear();`);
before(" sound('dash');return true"," DashEcho.sample(a);");
replace("let s=t=>{const u=cap(t/pace.burst);return mix(1-(1-u)**2.4,u,a.dashThrough?.55:0)};",`const s=t=>{
      const u=cap(t/pace.burst);
      // Keep the very first input responsive, but give the largest
      // displacement to the push-off instead of the lowered stance.
      const v=u*(1-.5*(1-u)**4);
      return mix(1-(1-v)**2.4,v,a.dashThrough?.55:0)
    };`);
replace('a.x+=vx(a.travel)*k*107;a.y+=vy(a.travel)*k*83;', 'a.x+=vx(a.travel)*k*pace.burstX;a.y+=vy(a.travel)*k*pace.burstY;');
before('    if(a.time>=pace.burst-1e-8){', '    DashEcho.sample(a);');
before('   if(!Duel.ended)stepOne(step);','   DashEcho.advance(step);');
before(" // Snapshot the running wrists before interrupting the faster gait.",' a.burstClip=null;');
before(" return point(a.x,a.y,a.d,run?'run':'idle',a.run,0,data)",` if(a.burstClip&&run&&a.act!=='attack'&&a.time<pace.burst+4.6/60){
   // Stretch only the dash. The interruptible settling motion is unchanged.
   const tick=11.4*Math.min(1,a.time/pace.burst)+60*Math.max(0,a.time-pace.burst);
   const flow=dash?directionPad()!==null&&a.stamina>0:a.act==='run';
   data.burst={tick,flow,leg:a.burstClip.leg,origin:a.burstClip.origin};
   if(dash){
     data.stepWeight=mix(a.burstClip.origin,1,ease(tick/1.6));
     data.sprint=a.burstClip.fast*(1-ease(tick/3));
   }
 }`);
before("      a.act=md===null?'idle':'run';","      if(a.burstClip)a.run=(a.burstClip.leg<0?.5:0)+.37;");
before("const solvePose=({d=4,head=d,weapon=0,",read('pose.js'));
replace("const solvePose=({d=4,head=d,weapon=0,","const solvePose=({burst=null,d=4,head=d,weapon=0,");
before(' const gaitSway=run?',` const skip=burst&&run?skipPose(burst,cycle,manato,silver,forward,cross,gaitX,gaitY):null;`);
before(' if(motionEdit&&!manato){x+=corr[10];y+=corr[11]}',` if(skip){
   const k=skip.blend;
   x=mix(x,skip.drift,k);
   y=mix(y,(manato?-10:silver?-7:-6)+skip.sink,k);
   lean=mix(lean,skip.lean,k);
 }`);
before(' if(incoming){neck[0]=mix(neck[0],entry.neck[0],incoming);',` if(skip){
   const k=skip.blend,reach=skip.lean;
   chest[0]=mix(chest[0],x+reach*.58,k);
   chest[1]=mix(chest[1],y-(manato?5.45:4)+skip.lower*.48,k);
   neck[0]=mix(neck[0],x+reach,k);
   neck[1]=mix(neck[1],y-(manato?8:6)-(v>=3&&!manato?1:0)+skip.lower,k);
   if(manato)plume={...plume,lift:mix(plume?.lift||0,.92*skip.spring+.32*skip.arm,k)};
 }`);
before(' if(incoming)tail=mix(tail,entry.tail,incoming);',` if(skip)tail=mix(tail,forward*(25+25*skip.spring)-cross*20,skip.blend);`);
// A sword that normally hangs at the hip should not whip round on a
// stationary tap. Reach running carry only when continuing the dash.
replace('let pair=carry(weapon,bearing,stride*smooth(run&&weapon!==1?',
  'const carryWeight=skip?mix(burst.origin,burst.flow?1:0,smooth((burst.tick-1)/9)):stride;\n let pair=carry(weapon,bearing,carryWeight*smooth(run&&weapon!==1?');
before(' if(motionEdit&&!manato){\n   StudioMotion.wrists(pair,corr,0);',` if(skip)skipArms(skip,pair,bearing,chest,weapon,manato,silver,dx,dy,incoming);`);
replace('manatoFrame({corr,put,bone,pair,hip,chest,neck,head:hdir,','manatoFrame({burstCycle:skip?.cycle,corr,put,bone,pair,hip,chest,neck,head:hdir,');
replace('function manatoFrame({corr,put,','function manatoFrame({burstCycle,corr,put,');
replace('function manatoLegs({put,bone,segment,','function manatoLegs({burstCycle,put,bone,segment,');
replace(' manatoLegs({put,bone,segment,',' manatoLegs({burstCycle,put,bone,segment,');
replace('cycle=drive?manatoCycle(phase/(2*Math.PI),sprint):null;','cycle=burstCycle||(drive?manatoCycle(phase/(2*Math.PI),sprint):null);');
replace('shadow(g,p.x,p.y,Duel.playerFade*(1-.42*loft),1-.23*loft);',`const gap=p.burst?ease((p.burst.tick-2)/2)*ease((8-p.burst.tick)/2):0;
 shadow(g,p.x,p.y,Duel.playerFade*(1-.42*loft-.21*gap),1-.23*loft-.12*gap);`);
before(' const paintA=()=>{if(fxOn&&p.weapon<=1)'," if(!auto&&fxOn)DashEcho.draw(g,p,Duel.playerFade);");
return page;
};
if(require.main===module){
 const page=require('../manato/install.cjs')(require('../silver/pack.cjs').buildBase());
 new Function(page.split('<script>')[1].split('</script>')[0]);
 fs.writeFileSync(path.join(__dirname,'test.html'),page);
}
