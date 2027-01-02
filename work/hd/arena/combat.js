const $=s=>document.getElementById(s);
const game=$('game'),stage=$('stage');
const g=game.getContext('2d');
const TAU=Math.PI*2,mod=(n,m)=>((n%m)+m)%m,cap=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>cap(t)**2*(3-2*cap(t));
const dir=(x,y)=>mod(Math.round(Math.atan2(y,x)*4/Math.PI),8),vx=d=>Math.cos(d*Math.PI/4),vy=d=>Math.sin(d*Math.PI/4);
const names=['直剑','双匕','弯刀'],angles=['东','东南','南','西南','西','西北','北','东北'],actions=['待机','跑动','转身','连招'],compareNames=['拖剑转身','双匕前冲','蓄力下劈'];
const fstarts=[400,503,870],fcounts=[66,50,82];

let mode=0,weapon=0,inspect=3,facing=4,bones=false,zoom=0,paused=false,auto=false,speed=1,autoTime=0,clock=0,index=0;
let mainFrame,cam=[0,0,1],nowKey=0,fxOn=true;
const keys=new Set(),foe=[700,341],hero={x:605,y:341,d:0,head:0,aim:0,turn:0,act:'idle',time:0,combo:0,comboTimer:0,held:false,queue:0,run:0,drag:0};
let hitAt=-10,hitDir=0,lastWeapon=0,hits=0,streak=0,attacks=[],numbers=[];
const point=(x,y,d,act='idle',u=0,move=0,extra={})=>({x,y,d,head:d,act,u,move,weapon,...extra});
function shadow(c,x,y,k=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.fillStyle='#21171b';
 for(let i=0;i<3;i++){
  c.globalAlpha=(i===0?.34:i===1?.26:.18)*k;
  for(let v=-4;v<=4;v++){
   let w=[12,11,9,6,3][Math.abs(v)]-i*2;
   if(w>0)c.fillRect(-w*3+v*2,v*3-1,6*w,3)
  }
 }
 c.restore()
}
function directionPad(){
 let x=+!!(keys.has('KeyD')||keys.has('ArrowRight'))-!!(keys.has('KeyA')||keys.has('ArrowLeft'));
 let y=+!!(keys.has('KeyS')||keys.has('ArrowDown'))-!!(keys.has('KeyW')||keys.has('ArrowUp'));
 return joy??(x||y?dir(x,y):null)
}

// The camera, world footpoint, and aim point all use the source video's pixel grid.
let cursor=null;
const walkSpeed=[266,208],turnBy=(a,b)=>mod(b-a+4,8)-4,attackHeld=()=>!PlayerGuard.held()&&(hero.held||keys.has('KeyJ'));
const pace={max:100,cost:20,drain:16,recovery:28,wait:.65,speed:1.5,burst:.19};
function stopSprint(a,reset=false){
 a.rushArmed=false;a.sprinting=false;
 if(reset)a.sprintBlend=0;
}
function spendStamina(a,cost){
 a.stamina=Math.max(0,a.stamina-cost);
 a.cooldown=pace.wait;
 if(a.stamina<1e-7){
   a.stamina=0;stopSprint(a);a.tired=.34
 }
}
function stepStamina(a,dt){
 const resting=Math.max(0,dt-a.cooldown);
 a.cooldown=Math.max(0,a.cooldown-dt);
 a.tired=Math.max(0,a.tired-dt);
 if(resting>0&&!a.guard?.active&&!a.sprinting&&a.act!=='dash'){
   a.stamina=Math.min(pace.max,a.stamina+pace.recovery*resting)
 }
 a.afterCost=Math.max(a.stamina,a.afterCost-dt*80);
}
function pointerFacing(a){
 if(a===hero&&AttackStick.aim)return AttackStick.aim.d;
 const focus=lockedEnemy();
 if(focus)return dir(focus.x-a.x,(focus.y-a.y)/.78);
 if(!cursor)return joy??a.aim;
 const x=cam[0]+cursor[0]/cam[2]-a.x,y=cam[1]+cursor[1]/cam[2]-a.y+46;
 if(x*x+y*y<49)return a.aim;
 let exact=Math.atan2(y,x)*4/Math.PI;
 return Math.abs(turnBy(a.aim,exact))<.545?a.aim:dir(x,y)
}
function impact(t,d,w,no=1,double=false){
 hitAt=t;hitDir=d;lastWeapon=w;hits+=double?2:1;streak=clock+1;
 for(let i=0;i<(double?2:1);i++)numbers.push({t,d,w,x:foe[0]+((no+i)%3-1)*20,y:foe[1]-101-i*13,amt:w===2?4:w===1?1:2});
 sound(w===2?'crush':w===1?'glint':cold?'slash':clip?.kind==='thrust'?'pierce':'hit')
}
function clearHits(){Turf.reset();hitAt=-12;streak=0;hits=0;numbers=[]}
function refreshPose(a){
 Object.assign(a,{guard:PlayerGuard.initial(),riposte:null,stepBeat:0,bearing:a.d,head:a.d,aim:a.d,travel:a.d,stride:0,settle:-1,turn:0,
  entry:null,exchange:-1,preWeapon:null,run:0,lastRun:-2,turnFrom:a.d,turnedAt:-2,drag:0,mask:0,
  time:0,act:'idle',move:0,frame:0,queue:false,evade:null,carry:null,held:false,
  stamina:pace.max,afterCost:pace.max,cooldown:0,tired:0,rushArmed:false,sprinting:false,
  sprintBlend:0,dashThrough:false})
}
refreshPose(hero);
function faceStep(a,dt){
 let delta=turnBy(a.bearing,a.aim);
 if(Math.abs(delta+4)<.0001&&a.d===0)delta=4;
 const step=Math.sign(delta)*Math.min(Math.abs(delta),dt*(20+6.5*Math.abs(delta)));
 a.bearing=mod(a.bearing+step,8);
 a.d=mod(Math.round(a.bearing),8);
 a.head=mod(Math.round(a.bearing+cap(turnBy(a.bearing,a.aim),-.46,.46)),8);
 a.drag=cap(a.drag*Math.exp(-dt*15)+step*11,-32,32)
}
function freePose(a){
 const dash=a.act==='dash',run=a.stride>.01||dash;
 let data={head:a.head,bearing:a.bearing,travel:a.travel,drag:a.drag,settle:a.settle,stepWeight:dash?1:a.stride,sprint:dash?0:a.sprintBlend};
 if(a.riposte?.phase==='rush')data.burst={tick:11.4*a.riposte.time/a.riposte.duration,flow:false,leg:vx(a.d)<0?-1:1,origin:0};
 if(a.exchange>=0&&a.exchange<.15){
   data.exchange=a.exchange/.15;if(data.exchange<.5)data.weapon=a.preWeapon;
 }
 return point(a.x,a.y,a.d,run?'run':'idle',a.run,0,data)
}
function playerPose(a){
 if(a.act!=='attack')return freePose(a);
 let p=Hero.sampleStroke(weapon,a.move,a.frame,a.strike,a.mask,a.entry);
 const left=a.attack.frames-a.frame,span=a.move===2?12:9;
 // Start looking for the next target while the hand is still arresting its swing.
 if(left<span&&(a.aim!==a.strike||a.stride>.01||a.carry)){
   let q=freePose(a),k=ease(1-left/span);
   if(!a.carry)a.carry=Hero.snap(p);
   const old=a.carry;
   q.previous=old.pair;q.carryMix=k;q.entry=old;
   q.bearing=old.bearing+turnBy(old.bearing,a.aim)*k;
   q.d=mod(Math.round(q.bearing),8);
   q.head=mod(Math.round(old.head+turnBy(old.head,a.aim)*ease((1-left/span)*1.55)),8);
   q.phase='收刀';q.move=a.move;
   return q
 }
 return {...p,x:a.x,y:a.y,travel:a.travel,gaitPhase:a.run,stepWeight:a.stride}
}
function manual(reset=false){
 if(auto||reset){
   const p=!reset&&mainFrame||point(605,341,0);
   Object.assign(hero,{x:p.x,y:p.y,d:p.d});refreshPose(hero);
   mainFrame=freePose(hero);auto=false;clearHits();refresh()
 }
}
function launch(d,m=0,entry=null){
 let a=hero,seq=Hero.stages[weapon][m];
 if(!entry)entry=Hero.snap({...playerPose(a),t:clock});
 // A reversal into a very short thrust needs a plant before accelerating.
 const plant=Math.max(0,Math.ceil(Math.abs(turnBy(entry.bearing,d))*1.6)-Math.min(seq.entry,seq.contacts[0][0]));
 entry.plant=plant;
 PlayerGuard.launch(a);
 // Snapshot the running wrists before interrupting the faster gait.
 a.sprinting=false;a.sprintBlend=0;
 Object.assign(a,{strike:d,aim:d,move:m,act:'attack',entry,attack:seq,frame:-plant,contactsDone:new Set(),lastCut:null,
  plant,time:0,settle:-1,exchange:-1,mask:0,queue:false,carry:null,evade:null,drag:0})
}
function tryAttack(){
 manual();if(paused)return;
 if(hero.act==='attack'||hero.act==='dash'){hero.queue=true;return}
 launch(pointerFacing(hero))
}
function beginDash(d){
 const a=hero;
 a.evade=null;
 if(a.stamina+1e-7<pace.cost){a.tired=.24;return false}
 Object.assign(a,{act:'dash',stride:1,travel:d,time:0,settle:-1,exchange:-1,queue:false,carry:null,
   sprinting:false,sprintBlend:0,rushArmed:true,dashThrough:directionPad()!==null&&a.stamina>pace.cost});
 PlayerGuard.drop(a);a.riposte=null;
 spendStamina(a,pace.cost);
 sound('dash');return true
}
function dash(){
 if(paused||mode)return;
 manual();const a=hero;
 if(a.act==='dash')return;
 if(a.stamina+1e-7<pace.cost){a.tired=.24;return}
 const d=directionPad()??pointerFacing(a);
 if(a.act==='attack'){
   a.evade=d;a.queue=false;return
 }
 beginDash(d)
}
function bound(a){
 const ex=a.x-foe[0],ey=(a.y-foe[1])/.74,l=Math.hypot(ex,ey);
 if(l<=.01){a.x=foe[0]-vx(a.d)*55;a.y=foe[1]-vy(a.d)*40.7}
 else if(l<55){a.x=foe[0]+ex/l*55;a.y=foe[1]+ey/l*40.7}
}
function footwork(a,md,dt,k=1,sprint=0){
 if(md!==null){
   const beat=(a.stepBeat||0)+dt*k*mix(1,pace.speed,sprint)*walkSpeed[0]/46;
   if(beat>=1)sound('step',a.x,[1.08,1,.84][weapon],sprint?.92:k<.5?.47:.73);
   a.stepBeat=beat%1;
   a.travel=md;a.stride=cap(a.stride+dt*13,0,k);
   const travel=dt*k*mix(1,pace.speed,sprint);
   a.x+=travel*vx(md)*walkSpeed[0];a.y+=travel*vy(md)*walkSpeed[1]
 }else a.stride=cap(a.stride-dt*11);
 a.run=mod(a.run+dt*(2.36+.7*a.stride)*cap(a.stride*2)*(1+.33*sprint),1)
}
// The two lateral limits meet at one corner on either side of the blade.
// Collision and the range overlay use these same unprojected dimensions.
function meleeBounds(shape,range,big,stoneRadius=0){
 const base=shape===1?35:shape===3?61:49,extra=stoneRadius||(big?6:0);
 const start=stoneRadius||13,spread=1.35,slope=.06;
 const reach=range+(stoneRadius||(big?11:0));
 const halfAt=f=>Math.min(start+spread*f,base+f*slope+extra);
 return {reach,corner:(base+extra-start)/(spread-slope),halfAt,
   contains(f,lat,round){
     if(f<=0||Math.abs(lat)>=halfAt(f))return false;
     return round?f*f+lat*lat<reach*reach:f<reach
   },
   // At the end of Manato's straight flank, R sin(a) = base + extra + slope R cos(a).
   arcAngle:()=>Math.atan(slope)+Math.asin((base+extra)/(reach*Math.hypot(1,slope)))
 }
}
function advanceStrike(a,md,dt){
 const seq=a.attack,prev=a.frame,dir0=a.strike;
 let next=Math.min(seq.frames,prev+dt*60);
 if(Math.abs(next-Math.round(next))<1e-7)next=Math.round(next);
 const boundary=seq.contacts.find(([h])=>prev<h&&next>h);
 if(boundary){
   const until=(boundary[0]-prev)/60;
   advanceStrike(a,md,until);
   advanceStrike(a,md,dt-until);
   return
 }
 a.frame=next;
 const lastHit=seq.contacts.at(-1)[0],left=seq.frames-next;
 const locked=seq.contacts.some(([t,hold],i)=>next>=t&&next<t+hold&&(a.mask&(1<<i)));
 let grip=cap(Math.min(...seq.contacts.map(([t])=>Math.abs(next-t)))/5);
 let k=locked?0:mix(.13+.34*grip,1,ease((11-left)/10));
 if(a.move===2&&left<13)k=mix(k,1,ease((13-left)/12));
 footwork(a,md,dt,k);
 // Recoil beats move the root with the wrist. Advance the pose clock through the same hit hold.
 let dx=Hero.driveAt(seq,Hero.braced(seq,next,a.mask))-Hero.driveAt(seq,Hero.braced(seq,prev,a.mask));
 if(a.riposte?.phase==='strike')dx=0;
 a.x+=vx(dir0)*dx;a.y+=vy(dir0)*dx*.78;bound(a);
 a.aim=pointerFacing(a);
 seq.contacts.forEach(([t,,shape,range],i)=>{
   const draw=windFrame(seq,i,config,a.riposte?.rate);
   if(startEdit<draw&&nextEdit>=draw)weaponAir(seq,i,weapon,a.x);
   if(!(prev<t&&next>=t))return;
   disturb(a.x,a.y,dir0,weapon,seq,i);
   if(Duel.ended)return;
   // Record the exact pose and target centres before recoil or a broken
   // pillar changes the scene. A miss has a contact frame too.
   if(seq.heavy)a.lastCut={x:a.x,y:a.y,d:dir0,i,t,targets:[],
     stones:Quarry.solids.filter(p=>p.hp&&p.height)};
   for(const target of Duel.targets()){
     const {x,y}=EtherMoves.delta(a,target),fwd=x*vx(dir0)+y*vy(dir0),lat=y*vx(dir0)-x*vy(dir0);
     const big=(target.form??Rival.form)==='heavy';
     const box=meleeBounds(shape,range,big);
     const hit=box.contains(fwd,lat,seq.heavy)&&
       !(target.lift>64)&&!Quarry.obstructed(a,target);
     if(seq.heavy)a.lastCut.targets.push({x:target.x,y:target.y,big,hit});
     const key=i*4+target.slot+1;
     if(!hit||a.contactsDone?.has(key))continue;
     a.contactsDone?.add(key);a.mask|=1<<i;
     impact(clock,dir0,weapon,hits,seq.kind==='flurry'&&t===30,undefined,target,i)
   }
   Quarry.slash(a,dir0,range,shape,weapon)
 });
 a.d=a.bearing=a.head=a.strike;
 if(a.evade!==null&&(next>=lastHit+3||seq.contacts.some(([t,hold],i)=>next>=t+hold+1&&i+1<seq.contacts.length&&next<seq.contacts[i+1][0]-4))&&beginDash(a.evade))return;
 const chaining=a.queue||attackHeld();
 if(chaining&&next>=seq.link&&a.move<2){
   const entry=Hero.snap(playerPose(a)),extra=prev<seq.link?next-seq.link:0;
   launch(a.aim,a.move+1,entry);
   if(extra>1e-5)advanceStrike(a,md,extra/60);
   return
 }
 if(next>=seq.frames){
   a.time=0;a.act=md===null?'idle':'run';a.d=a.head=a.bearing=a.carry?a.aim:a.strike;
   a.entry=a.carry=null;a.move=0;
   if(chaining)launch(a.aim)
 }
}
function stepOne(dt){
 const a=hero,md=directionPad();
 // Shift is a single impulse. After the burst, movement (not the key)
 // maintains the sprint. One full stop disarms it until the next tap.
 if(md===null&&a.act!=='dash')stopSprint(a);
 stepStamina(a,dt);
 a.aim=pointerFacing(a);a.time+=dt;
 if(Riposte.step(a,dt)||PlayerGuard.step(a,dt,md))return;
 if(a.exchange>=0){a.exchange+=dt;if(a.exchange>=.15)a.exchange=-1}
 if(a.act==='attack'){advanceStrike(a,md,dt);return}
 if(a.act==='dash'){
    let s=t=>{const u=cap(t/pace.burst);return mix(1-(1-u)**2.4,u,a.dashThrough?.55:0)};
    let k=s(a.time)-s(a.time-dt);
    a.x+=vx(a.travel)*k*107;a.y+=vy(a.travel)*k*83;
    a.run=mod(a.run+dt*4,1);a.stride=1;
    bound(a);a.aim=pointerFacing(a);faceStep(a,dt);
    if(a.time>=pace.burst-1e-8){
      a.act=md===null?'idle':'run';
      if(md===null)stopSprint(a);
      if(a.queue||attackHeld())launch(a.aim);
      else a.sprinting=a.rushArmed&&md!==null&&a.stamina>0
    }
    return
 }
 const was=a.d,moving=a.act==='run';
 a.sprinting=a.rushArmed&&md!==null&&a.stamina>0;
 const fast=a.sprinting?Math.min(1,a.stamina/(dt*pace.drain)):0;
 a.sprintBlend=cap(a.sprintBlend+dt*(a.sprinting?8:-10));
 footwork(a,md,dt,1,fast);
 if(fast)spendStamina(a,dt*pace.drain*fast);
 bound(a);a.aim=pointerFacing(a);faceStep(a,dt);
 if(weapon===0&&was===4&&a.d!==4&&moving){a.turnFrom=was;a.turnedAt=clock}
 if(md!==null){
   a.act='run';a.settle=-1;a.lastRun=clock
 }else{
   a.act='idle';
   if(a.d===7&&a.aim===7&&weapon===0){
     if(a.settle<0&&a.turnFrom===4&&clock-a.turnedAt<.2&&clock-a.lastRun<.18){a.settle=0;a.lastRun=-2;a.turnedAt=-2}
     if(a.settle>=0){
       a.settle+=60*dt;
       a.drag=interp([[0,0],[2,0],[4,-10],[6,-26],[8,-34],[10,4],[13,35],[15,41],[18,0]],a.settle);
       if(a.settle>18)a.settle=-1
     }
   }else a.settle=-1
 }
 if(attackHeld())launch(a.aim)
}
function stepPlayer(dt){
 // Never skip a contact between slow display frames.
 while(dt>1e-8){
   let step=Math.min(dt,1/60);
   if(hero.act==='dash'&&hero.time<pace.burst-1e-8)step=Math.min(step,pace.burst-hero.time);
   stepOne(step);dt-=step;
   if(hero.guard.cut)PlayerGuard.afterContact(hero)
 }
 return playerPose(hero)
}

// Draw once in screen space, independently of the camera and field lighting.
const staminaText=$('stamina');
const arenaWidth=game.width;
let meterWidth=arenaWidth,viewScale=1;
// Match the arena buffer to the actual display pixels so the browser
// doesn't resample the sprite grid after the camera has drawn it.
const fitViewport=(()=>{
 let dirty=true,ratio=0,lastMode;
 const invalidate=()=>{dirty=true};
 new ResizeObserver(invalidate).observe(game);
 window.addEventListener('resize',invalidate);
 return ()=>{
   const dpr=window.devicePixelRatio||1;
   if(!dirty&&ratio===dpr&&mode===lastMode)return;
   const rect=stage.getBoundingClientRect();
   if(!rect.width||!rect.height)return;
   dirty=false;ratio=dpr;lastMode=mode;meterWidth=rect.width;
   // Snap both edges, including fractional sidebar offsets. The motion
   // editor and reference frames keep their original coordinate system.
   const w=mode?1260:Math.max(1,Math.round(rect.right*dpr)-Math.round(rect.left*dpr));
   const h=mode?530:Math.max(1,Math.round(rect.bottom*dpr)-Math.round(rect.top*dpr));
   viewScale=mode?1:(document.documentElement.classList.contains("playingWide")?Math.min(w,h*1.6):w)/arenaWidth;
   if(game.width===w&&game.height===h)return;
   if(cursor){cursor[0]*=w/game.width;cursor[1]*=h/game.height}
   game.width=w;game.height=h
 }
})();
function drawStamina(a){
 const value=cap(a.stamina/pace.max),count=Math.floor(a.stamina+1e-7);
 if(staminaText.value!==count)staminaText.value=count;
 const low=a.stamina<pace.cost,spent=a.tired>0,hot=a.sprinting;
 const scale=meterWidth<580?1.6:meterWidth<790?1.25:1;
 g.save();g.scale(scale,scale);g.translate(scale===1?17:9,scale===1?16:9);
 const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 function panel(x,y,w,h,n,color){
   g.beginPath();g.moveTo(x+n,y);g.lineTo(x+w-n,y);g.lineTo(x+w-n,y+n);g.lineTo(x+w,y+n);
   g.lineTo(x+w,y+h-n);g.lineTo(x+w-n,y+h-n);g.lineTo(x+w-n,y+h);g.lineTo(x+n,y+h);
   g.lineTo(x+n,y+h-n);g.lineTo(x,y+h-n);g.lineTo(x,y+n);g.lineTo(x+n,y+n);g.closePath();
   g.fillStyle=color;g.fill();
 }
 panel(0,2,246,37,4,'#10190c78');
 panel(0,0,246,37,4,spent?'#ffd18b':'#1b2316');
 panel(1,1,244,35,4,spent?'#934928':'#928256');
 panel(2,2,242,33,3,'#1a241a');
 box(7,3,232,1,'#3d442b');
 // Stepped lightning bolt and one section per burst.
 const gold=spent?'#ff9160':hot?'#fff7ab':'#efd284';
 const bolt=[[4,4],[3,4],[2,4],[1,4],[0,8],[3,4],[3,3],[2,3],[2,2],[1,2],[1,1]];
 bolt.forEach(([x,w],i)=>box(11+2*x,8+i*2,w*2,2,i<5?gold:hot?'#fbd669':'#cca352'));
 const left=68,width=134;
 box(left-2,11,width+4,15,'#526040');box(left-1,12,width+2,13,'#0b130e');
 const fill=Math.round(value*width),last=Math.round(a.afterCost/pace.max*width);
 box(left,13,width,11,'#333d2b');
 if(last>fill)box(left+fill,13,last-fill,11,'#e7b55e');
 if(fill){
   const colors=low?['#ffd592','#e99a50','#b95d34']:hot?['#f2ffbd','#b0e669','#679e40']:['#d9f4a4','#97d064','#538b46'];
   box(left,13,fill,11,colors[2]);box(left,13,fill,8,colors[1]);box(left,13,fill,2,colors[0]);
   if(fill>1&&hot)box(left+fill-2,13,2,11,'#ffffce')
 }
 for(let i=1;i<5;i++)box(left+Math.round(i*width/5)-1,13,2,11,'#1b291e');
 g.textBaseline='middle';g.font='600 14px Microsoft Yahei, sans-serif';g.fillStyle='#f2efd7';
 g.fillText('体力',32,19);
 g.textAlign='right';g.font='bold 16px Consolas, monospace';g.fillStyle=low?'#ffbd78':'#f2efd7';
 g.fillText(String(count),235,19);
 g.restore()
}


const reel=13.6,openings=[.58,5.34,9.14];
function comboLen(w){return Hero.seriesFrames(w)/60}
function runPose(w,x,y,travel,bearing,f,weight,lag=0){
 let d=mod(Math.round(bearing),8);
 return point(x,y,d,weight>.01?'run':'idle',mod(f/20,1),0,{
   weapon:w,travel:mod(Math.round(travel),8),bearing,head:mod(Math.round(bearing+lag),8),stepWeight:weight,drag:lag*36
 })
}
function flank(w,t){
 // Feet continue along the old line as the shoulders turn to face the opponent.
 let k=cap(t/.4),x=[606,775,807][w],e=ease(k),r=ease((t-.19)/.21);
 let start=[-2,7,6][w],end=w?4:0;
 return runPose(w,x+(w===0?-11:w===1?14:-26)*(1-e),341+(w===1?-15:13)*(1-e),[7,3,7][w],mix(start,end,r),k*24,Math.sin(k*1.43)*.93,Math.sign(end-start)*.43*Math.sin(r*Math.PI))
}
const demoCache=[];
function sequence(w,t){
 const f=t*60,d=w?4:0,p0=flank(w,.4),total=Hero.seriesFrames(w);
 if(!demoCache[w]){
   const entry=Hero.snap(p0);let dist=[],step=0;
   for(let m=0;m<3;m++){
     const seq=Hero.stages[w][m];
     for(let k=0;k<seq.link;k++){
       dist.push(step);
       const h=f=>Hero.driveAt(seq,Hero.braced(seq,f,-1));
       step=Math.min(Math.abs(p0.x-700)-55,step+h(k+1)-h(k))
     }
   }
   dist.push(step);demoCache[w]={dist,entry}
 }
 const {dist,entry}=demoCache[w],n=cap(f,0,total),i=Math.floor(n),x=p0.x+vx(d)*mix(dist[i],dist[i+1]??dist[i],n-i);
 return f<total?{...Hero.series(w,f,d,-1,entry),x,y:341}:point(x,341,d,'idle',0,0,{weapon:w})
}
function orbit(w,t,a,b){
 const z=cap((t-a)/(b-a)),u=z*z*(3-2*z);
 const start=sequence(w,4).x,end=w?595:789;
 const theta=Math.PI*(w?u:1+u),radius=mix(Math.abs(700-start),Math.abs(end-700),u);
 let x=700+radius*Math.cos(theta),y=341+Math.sin(theta)*(w?61:59);
 // Keep sight of the rival when strafing to the other flank.
 let bearing=(w?4:0)+u*4;
 return runPose(w,x,y,bearing-2,bearing,z*75,ease(z/.125)*ease((1-z)/.105),.35*Math.sin(Math.PI*z))
}
function demo(t){
 const w=t<4.45?0:t<8.45?1:2;
 if(weapon!==w){weapon=w;refreshWeapon()}
 const local=t-openings[w],first=flank(w,0);let p;
 if(local<-.4){
   let x=w===2?sequence(1,4).x:w===0?595:789,z=ease((local+(w?.89:.58))/(w?.49:.18));
   p=runPose(w,mix(x,first.x,z),mix(341,first.y,z),w===1?6:1,mix(w===1?7:w===2?6:0,first.bearing,z),z*16,.52*Math.sin(Math.PI*z))
 }else if(local<0)p=flank(w,local+.4);
 else p=sequence(w,local);
 if(w===0&&t>2.21){
   p=orbit(w,t,2.21,3.81);
   if(t>3.81){
     let z=ease((t-3.81)/.35);
     p=runPose(0,789,341,2,4+3*z,0,0,.44*Math.sin(z*Math.PI));
     if(t>4.16){p.settle=(t-4.16)*60;p.drag=interp([[0,0],[4,-12],[8,-28],[12,14],[15,42],[18,0]],p.settle)}
   }
 }else if(w===1&&t>7.8){
   let z=ease((t-7.8)/.44);
   p=runPose(1,sequence(1,4).x,341,4,4+2*z,0,0,.4*Math.sin(z*Math.PI))
 }else if(w===2&&t>11.68)p=orbit(2,t,11.68,13.25);
 for(let e of [4.45,8.45])if(t>=e-.075&&t<e+.075)p.exchange=cap((t-e+.075)/.15);
 return p
}
function disturb(x,y,d,w,seq,i){
 const shape=seq.contacts[i][2],hand=((i+(seq.kind==='reverse'||seq.kind==='rise'?1:0))&1)?-1:1;
 Turf.slash(x,y,d,w,shape,clock,hand,(seq.kind==='sweep'||seq.kind==='flurry')&&shape===3)
}
function cueAuto(from,to){
 for(let w=0;w<3;w++){
   let start=openings[w];
   for(let seq of Hero.stages[w]){
     for(const [i,[h]] of seq.contacts.entries()){
       const time=start+h/60,draw=start+windFrame(seq,i)/60;
       if(from<draw&&to>=draw)weaponAir(seq,i,w);
       if(from<time&&to>=time){
         const p=sequence(w,time-openings[w]);
         disturb(p.x,p.y,p.d,w,seq,i);
         impact(clock,w?4:0,w,hits,seq.kind==='flurry'&&h===30)
       }
     }
     start+=seq.link/60
   }
 }
}
function actionFx(c,p){
 if(!fxOn||p.act!=='attack')return;
 const seq=Hero.stages[p.weapon][p.move],at=p.frame??p.u*seq.frames;
 for(let [h,hold,shape] of seq.contacts){
    const k=p.weapon===1?5.5:p.weapon===2?9:7.2;
    let u=(at-h)/k+(shape===1?.25:.38);
    if(u>=0&&u<1)Glint.arc(c,p.x,p.y,p.d,p.weapon,p.move,u,shape)
 }
}

function field(p){
 let zoomK=[1,1.65,2.6][zoom],W=1260/zoomK,H=530/zoomK;
 const cx=cap(p.x+(foe[0]-p.x)*.35,W/2,1260-W/2),cy=cap(p.y-53,H/2,530-H/2);
 let l=Math.round(cx-W/2),top=Math.round(cy-H/2),age=clock-hitAt;
 cam=[l,top,zoomK];g.save();g.scale(zoomK,zoomK);
 const strength=[13,8,21][lastWeapon],delay=[.061,.042,.074][lastWeapon];
 const off=strength*(1-Math.pow(1-cap(age/delay),3))*(1-ease((age-delay)/.24));
 const kick=Math.round((1-cap(age/.103))*Math.cos(age*123)*strength*.17);
 const tx=foe[0]+(off+kick)*vx(hitDir),ty=foe[1]+(off+kick)*vy(hitDir)*.78-Math.sin(cap(age/.19)*Math.PI)*(lastWeapon===2?4:2);
 Turf.draw(g,l,top,W,H,clock,[[p.x,p.y,!auto&&hero.act==='dash'],[tx,ty]]);g.translate(-l,-top);
 let light=Turf.light(p.x,p.y);
 shadow(g,p.x,p.y);shadow(g,tx,ty);
 const paintA=()=>{const sprite=Hero.draw(g,p.x,p.y,{...p,t:clock,arena:true,sun:light*.93,grassMask:true},3.4,bones);if(Stream.enabled)Stream.wake(g,p.x,p.y,clock);Turf.foreground(g,p.x,p.y,0,0,sprite?.raised)};
 const paintB=()=>{Rival.draw(g,tx,ty,p.x<tx?4:0,age<.32?'hit':'idle',age<.32?Math.pow(age/.32,.78):mod(clock*.55,1),Turf.light(tx,ty),cap(1-age/.060)*(lastWeapon===1?.57:lastWeapon===2?.76:.68));Turf.foreground(g,tx,ty)};
 if(p.y<ty){paintA();paintB()}else{paintB();paintA()}
 actionFx(g,p);
 if(fxOn){
  Glint.hit(g,tx,ty,hitDir,age/.12);
  for(let {x,y,t,amt} of numbers){
    let u=(clock-t)/.62;if(u>1)continue;g.save();g.globalAlpha=cap((1-u)*3);
    g.font='bold 19px Consolas, monospace';g.textAlign='center';g.strokeStyle='#442026';g.lineWidth=3;g.fillStyle='#fff3de';
    let k=y-24*Math.sin(Math.PI*.71*u)-4;g.strokeText('−'+amt,x,k);g.fillText('−'+amt,x,k);g.restore()
  }
 }
 EtherRanges.sword(g,p);
 g.restore()
}


let attacksRef=true,inspectSprint=false;
const inSprintLab=()=>mode===1&&weapon===1&&inspect===1&&inspectSprint;
const refStart=()=>attacksRef?Hero.stages[weapon][0].ref:fstarts[weapon];
function frames(){
 return mode===2?(attacksRef?Hero.seriesFrames(weapon):fcounts[weapon]):[100,40,96,30+Hero.seriesFrames(weapon)][inspect]
}
function labPose(w,frame,d){
 const lead=f=>{
   let r=ease((f-11)/9);
   return runPose(w,630,385,d+4,d+4-4*r,f,1-.46*ease((f-14)/4),-.47*Math.sin(Math.PI*r))
 };
 if(frame<18)return lead(frame);
 let f=frame-18;
 if(f>=Hero.seriesFrames(w))return point(630,385,d,'idle',0,0,{weapon:w});
 return {...Hero.series(w,f,d,-1,Hero.snap(lead(18))),x:630,y:385}
}
function refCombo(n){
 let [,cx,cy,ox,oy]=refInfo['a'+n],p=Hero.series(weapon,n-refStart(),4,weapon===2&&n<947?0:-1);
 // In the recording the player turns north as soon as the last sabre cut is released.
 if(weapon===2&&n>=1026){
   const k=cap((n-1026)/5),exit=Hero.snap(Hero.series(2,119,4,-1));
   const bearing=exit.bearing+turnBy(exit.bearing,6)*ease(k),d=mod(Math.round(bearing),8);
   p={...point(0,0,d,'idle',0,2),entry:exit,head:mod(Math.round(exit.head+turnBy(exit.head,6)*ease(k*1.4)),8),
      bearing,previous:k<1?exit.pair:null,carryMix:k,phase:'收刀'}
 }
 const a=Hero.pose(p);
 p.x=Math.round(cx-a.neck[0]*3.4)-ox;
 p.y=Math.round(cy-45+(13-a.neck[1])*3.4)-oy;
 return p
}
function keyStep(){
 let marks;
 if(attacksRef){
   marks=[0];
   for(const seq of Hero.stages[weapon]){
     for(let [h] of seq.contacts){
       let at=seq.ref-refStart()+h;
       marks.push(at-3,at-1,at,at+2)
     }
     marks.push(seq.ref-refStart()+seq.link-1)
   }
   marks.sort((a,b)=>a-b)
 }else marks=[[400,420,422,423,425,426,431,436,440],[515,518,520,526,532,540,547],[888,890,892,894,898,907,918,926,936,940,948]][weapon].map(n=>n-refStart());
 index=marks.find(n=>n>Math.floor(index))??0;paused=true;refresh()
}

function analyse(frame){
 let p=point(630,423,facing);
 if(inspect===1)p=point(630,423,facing,'run',frame%20/20,0,{travel:facing,stepWeight:1,sprint:inSprintLab()?1:0});
 if(inspect===2){
   let d=(facing+Math.floor(frame/12))&7,local=frame%12;
   let bearing=d+ease((local-5)/7);
   p=point(630,423,d,'idle',0,0,{head:(d+(local>=7?1:0))&7,bearing,drag:9*Math.sin((frame-4)*Math.PI/6)})
 }
 if(inspect===3)p=labPose(weapon,frame,facing);
 p.t=frame/60;
 let c=g,W=1260,H=530,Z=inspect===3?9:12;
 if(inspect===3)p.y=381;
 c.fillStyle='#263127';c.fillRect(0,0,W,H);
 c.fillStyle='#424e3c55';for(let i=630%Z;i<W;i+=Z)c.fillRect(i,0,1,H);
 for(let j=p.y%Z;j<H;j+=Z)c.fillRect(0,j,W,1);
 c.fillStyle='#85916b66';c.fillRect(0,p.y,W,1);c.fillRect(630,0,1,H);
 c.save();c.translate(p.x,p.y);c.scale(Z/3.4,Z/3.4);
 shadow(g,0,0);Hero.draw(g,0,0,p,3.4,bones);actionFx(g,{...p,x:0,y:0});c.restore();
 return p
}
function traced(n){
 let [,cx,cy,ox,oy]=refInfo[n],d=7,act='idle',u=0,move=0,drag=0,w=n<500?0:n<800?1:2;
 let settle=-1,bearing=null,stepWeight;
 if(w===0){
   if(n<421){d=4;act='run';u=(n-400)/34;drag=-12}
   if(n>=421&&n<437){settle=n-421;drag=interp([[421,0],[425,-5],[427,-24],[429,-31],[430,-12],[432,14],[435,38],[436,42]],n)}
   if(n>=437&&n<442)drag=interp([[437,28],[438,10],[441,0]],n)
 }else if(w===1){
   if(n>=518&&n<520)d=0;
   if(n>=520)d=3;
   if(n>=520&&n<531)drag=interp([[520,-48],[525,-16],[529,4]],n);
   if(n>=532){act='run';u=mod((n-528)/25,1);drag=6;stepWeight=cap((n-530)/5)}
   if(n>=546)d=4;
 }else{
   if(n>=889&&n<=891){d=0;drag=16}
   if(n===892||n===893){d=1;drag=0}
   if(n>=894&&n<898){d=2;drag=n<896?0:12}
   if(n>=898&&n<907){d=3;drag=interp([[898,-37],[900,-21],[904,3]],n)}
   if(n>=907)d=4;
 }
 let p=point(0,0,d,act,u,move,{weapon:w,drag,settle,bearing:bearing??d,stepWeight});
 if(n>=907)p=Hero.series(2,n-907,4,0);
 if(n>=546&&n<560)p=Hero.sampleStroke(1,0,n-546,4,0);

 let a=Hero.pose(p),desiredX=cx,desiredTop=[242,242,241][w];
 if(n<421)desiredTop=cy-46;
 if(n>=421&&n<430)desiredTop=n<426?243:241;
 if(n>=518&&n<554)desiredTop=cy-44;
 if(n>=889&&n<906)desiredTop=241;
 if(n>=906){
   desiredTop=cy-45;
   if(n===937||n===938)desiredTop=266;
   if(n>=925&&n<=934)desiredTop-=3;
   if(n>=946&&n<=948)desiredTop=250;
 }
 let neckX=desiredX+(d===4?1:d===0?-2:0);
 p.x=Math.round(neckX-a.neck[0]*3.4)-ox;
 p.y=Math.round(desiredTop+(13-a.neck[1])*3.4)-oy;
 return p
}
function interp(rows,n){
 for(let i=1;i<rows.length;i++){if(rows[i][0]>=n)return mix(rows[i-1][1],rows[i][1],cap((n-rows[i-1][0])/(rows[i][0]-rows[i-1][0])))}
 return rows.at(-1)[1]
}
const mini=document.createElement('canvas');mini.width=224;mini.height=186;
const mg=mini.getContext('2d');
function compare(frame){
 let n=refStart()+frame,p=attacksRef?refCombo(n):traced(n),[i,cx,cy,ox,oy]=refInfo[attacksRef?'a'+n:n],W=224,H=186;
 g.imageSmoothingEnabled=false;
 g.drawImage(refImage,i%14*W,Math.floor(i/14)*H,W,H,0,0,630,530);
 Turf.draw(mg,ox+67,oy-18,W,H,n/60,[[p.x+ox+67,p.y+oy-18]],false);
 shadow(mg,p.x+3,attacksRef?Math.min(p.y+1,171):160);
 const sprite=Hero.draw(mg,p.x,p.y,{...p,grassMask:true},3.4,bones);Turf.foreground(mg,p.x,p.y,ox+67,oy-18,sprite?.raised);actionFx(mg,p);
 g.drawImage(mini,630,0,630,530);
 g.fillStyle='#e7e4bc8c';g.fillRect(629,0,2,530);
 return p
}
