const joyEl=$('stick'),buttons=$('tools');
let joy=null,frameId=0,ready=false,prevTime=0,loopId;
function weaponIcon(c,k){
 c.width=c.height=32;let ctx=c.getContext('2d');
 let ids=['blade','dirk','sabre'];
 function drawIcon(x,y,r){
  const p=Parts[ids[k]],scale=k===1?1.9:1.5,ca=Math.cos(r),sn=Math.sin(r);
  for(let i=0;i<32;i++)for(let j=0;j<32;j++){
   let xx=i-x,yy=j-y;
   let u=Math.floor((ca*xx+sn*yy)/scale*(k===1?-1:1)+p.p[0]),v=Math.floor((ca*yy-sn*xx)/scale+p.p[1]);
   if(u>=0&&u<p.w&&v>=0&&v<p.h&&p.v[v*p.w+u]){ctx.fillStyle='#'+p.v[v*p.w+u].toString(16).padStart(6,'0');ctx.fillRect(i,j,1,1)}
  }
 }
 if(k===1){drawIcon(7,20,-.99);drawIcon(16,26,-.99)}else drawIcon(7,25,-Math.PI/4)
}
for(let k=0;k<3;k++){
 let b=document.createElement('button');b.innerHTML='<canvas></canvas>'+names[k]+'<kbd>'+(k+1)+'</kbd>';b.title='切换'+names[k];
 weaponIcon(b.firstChild,k);b.onclick=()=>changeWeapon(k);$('weapons').append(b)
}
function refreshWeapon(){Array.from($('weapons').children).forEach((el,i)=>{el.classList.toggle('on',i===weapon);el.setAttribute('aria-pressed',i===weapon)})}
function changeWeapon(k){
 if(mode===0){
   manual();
   if(k!==weapon){
    hero.preWeapon=weapon;hero.exchange=0;hero.settle=-1;
    if(hero.act==='attack'||hero.act==='dash')hero.act='idle';
    hero.queue=false;hero.evade=hero.entry=hero.carry=null;hero.move=0;hero.stride=0
   }
 }
 if(k!==weapon)inspectSprint=false;weapon=k;index=0;refresh()
}
function toggleSound(){audioEnable(!soundOn)}
function toggle(){paused=!paused;if(paused)AttackStick.reset();if(soundOn)audioEnable(true);refresh()}
function restart(asAuto=true){clearInputs();manual(true);auto=asAuto;autoTime=index=0;paused=false;hero.held=false;clearHits();if(asAuto)weapon=0;refresh()}
function advance(delta){if(!mode)return;paused=true;index=mod(Math.floor(index)+delta,frames());refresh()}
function setMode(v){
 if(v===mode)return;
 mode=v;paused=false;index=0;speed=mode===2?.5:1;
 clearInputs();cursor=null;
 if(v===2)attacksRef=!!refInfo.a306;
 if(mode===0)restart(false);
 refresh()
}
function cycleSpeed(){speed=speed===1?.5:speed===.5?.25:1;refresh()}
function btn(text,fn,on=false,title=text){
 let b=document.createElement('button');b.textContent=text;b.title=title;b.onclick=fn;b.classList.toggle('on',on);buttons.appendChild(b)
}
function refresh(){
 $('stage').dataset.mode=mode;$('stamina').hidden=!!mode||auto;
 refreshWeapon();buttons.replaceChildren();$('title1').hidden=!mode;$('title2').hidden=mode!==2;$('tag').hidden=!mode;
 $('seek').hidden=!mode;
 $('play').textContent=paused?'播放':'暂停';
 refreshWorkspace();
 if(!mode){
  $('hints').innerHTML='<span><kbd>W A S D</kbd> 移动</span><span><kbd>鼠标</kbd> 瞄准</span><span><kbd>左键</kbd> / <kbd>J</kbd> 按住连击</span><span><kbd>Shift</kbd> 闪步后疾跑，停步结束</span><span><kbd>1 – 3</kbd> 换武器</span>'
  $('hints').innerHTML+='<span><kbd>右键</kbd> / <kbd>K</kbd> 按住格挡，迎击瞬间按下可完美格挡</span>';
 }else{
  if(mode===1){
    const pick=(i,fast=false)=>{inspect=i;inspectSprint=fast;index=0;paused=false;refresh()};
    for(let i=0;i<4;i++){
      btn(i===1?'移动':actions[i],()=>pick(i),inspect===i&&!inSprintLab());
      if(i===1&&weapon===1)btn('疾跑',()=>pick(1,true),inSprintLab(),'双匕向前疾跑')
    }
    btn('↻ '+angles[facing],()=>{facing=(facing+1)&7;refresh()},false,'顺时针转 45°')
  }
  if(mode===2){
    if(refInfo.a306)btn(attacksRef?'看转身':'看连招',()=>{attacksRef=!attacksRef;index=0;paused=false;refresh()});
    btn('关键帧 ›',keyStep,false,'暂停在下一处动作变化')
  }
  btn('骨架',()=>{bones=!bones;refresh()},bones,'显示骨架 B');
  btn('刀光',()=>{fxOn=!fxOn;refresh()},fxOn,'基础刀光 V');
  btn(speed+'×',cycleSpeed,speed!==1,'播放速度');
  $('hints').innerHTML='<span><kbd>←</kbd><kbd>→</kbd> 逐帧</span><span><kbd>空格</kbd> 播放 / 暂停</span><span><kbd>B</kbd> 骨架</span>'+(mode===1?'<span><kbd>A</kbd><kbd>D</kbd> 转向</span>':'<span>两侧按录像帧同步</span>');
  if(bones&&weapon===1)$('hints').innerHTML+='<span style="color:#ffbf57">● 右手</span><span style="color:#4eeeff">● 左手</span>';
  $('scrub').max=frames()-1;
  $('title1').textContent=mode===1?names[weapon]+'  /  '+(inSprintLab()?'疾跑':inspect===1?'移动':actions[inspect]):'高清原片';
 }
}
function update(dt){
 fitViewport();
 let p;
 if(!mode){
   if(!paused)clock+=dt;
   if(auto){
    let before=autoTime;
    if(!paused)autoTime+=dt;
    if(autoTime>=reel){autoTime-=reel;before=0;clearHits()}
    if(!paused)cueAuto(before,autoTime);
    p=demo(autoTime)
   }else p=stepPlayer(paused?0:dt);
   mainFrame=p;numbers=numbers.filter(v=>clock-v.t<.7);if(clock>=streak)hits=0;
   field(p);if(!auto)drawStamina(hero);
   paintLock();AttackStick.paint();
   const match=Duel.result;
   const heavyRun=Duel.active()&&match.simulation==='b';
   const waveLabel=heavyRun?'击破 × '+match.heavyKills:Duel.active()&&match.simulation==='a'?'第 '+match.wave+' / '+match.waveCount+' 波':'';
   const waveTag=$('mobileWave');
   if(waveTag.textContent!==waveLabel){
     waveTag.classList.toggle('heavyRun',heavyRun);
     waveTag.hidden=!waveLabel;waveTag.textContent=waveLabel
   }
   const status=paused?'已暂停':hero.act==='dash'?'闪步':hero.sprinting?'疾跑':
     waveLabel;
   const message=hits?status+(status?' · ':'')+hits+' 连击':status;
   if($('state').textContent!==message)$('state').textContent=message;
 }else{
   if(!paused)index=mod(index+dt*(inSprintLab()?80:60),frames());
   let f=Math.floor(index);
   p=mode===1?analyse(f):compare(f);
   $('scrub').value=f;$('readout').textContent=(f+1)+' / '+frames()+' 帧';
   $('tag').textContent=mode===1?angles[p.d]+(p.act==='attack'?'  ·  '+Hero.stages[weapon][p.move].name+'  ·  '+p.phase:''):((f+refStart())/60).toFixed(3)+' s';
   $('state').textContent=mode===1?(inSprintLab()?'每格 1 像素  ·  80 帧 / 秒':'每格 1 像素  ·  60 帧 / 秒'):names[weapon]+'  ·  '+(attacksRef?Hero.stages[weapon][p.move].name+'  ·  '+p.phase:compareNames[weapon])
 }
}
function loop(ms){
 let dt=prevTime?Math.min((ms-prevTime)/1000,.05):0;prevTime=ms;
 if(!window.pixelPainting&&!$('phoneStart').open&&!$('phoneResult').open)update(dt*speed);
 loopId=requestAnimationFrame(loop)
}
document.querySelectorAll('#views button[data-mode]').forEach((b,i)=>b.onclick=()=>setMode(i));
$('scrub').oninput=e=>{index=Number(e.currentTarget.value);paused=true;refresh()};
$('prev').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);$('play').onclick=toggle;
$('audio').onclick=toggleSound;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 let k=e.code;
 if(e.target===$('showRanges')&&k==='Space')return;
 if(k==='KeyT'&&!mode&&!window.pixelPainting&&!document.querySelector('main').dataset.studio){
   if(!e.repeat)$('showRanges').click();
   return
 }
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyJ'].includes(k))e.preventDefault();
 if(mode&&(k==='ArrowLeft'||k==='ArrowRight')){advance(k==='ArrowLeft'?-1:1);return}
 if(e.repeat)return;
 if(k==='ShiftLeft'||k==='ShiftRight'){
   if(!mode)e.preventDefault();
   const down=keys.has('ShiftLeft')||keys.has('ShiftRight');
   keys.add(k);
   if(!mode&&!down)dash();
   return
 }
 keys.add(k);
 if(/^Digit[123]$/.test(k))changeWeapon(+k.slice(-1)-1);
 else if(k==='KeyP'||mode&&k==='Space')toggle();
 else if(k==='KeyM')toggleSound();
 else if(k==='KeyF')$('full').click();
 else if(k==='KeyB'){bones=!bones;refresh()}
 else if(k==='KeyV'){fxOn=!fxOn;refresh()}
 else if(k==='KeyZ'&&!mode){zoom=(zoom+1)%3;refresh()}
 else if(!mode){
  if(k==='KeyR')restart(false);
  else if(k==='KeyJ')tryAttack();
  else if(k==='KeyK'){e.preventDefault();PlayerGuard.press(k)}

  else if(directionPad()!=null)manual()
 }else if(k==='KeyA'||k==='KeyD'){facing=mod(facing+(k==='KeyA'?-1:1),8);refresh()}
});
addEventListener('keyup',e=>{
 keys.delete(e.code);if(e.code==='KeyK')PlayerGuard.release(e.code)
});

let mouseId=null,chordAttack=false;
function releasePointer(){chordAttack=false;hero.held=false;mouseId=null}
function clearInputs(){
 AttackStick.reset();releaseLock();
 PlayerGuard.clear();
 keys.clear();joy=null;releasePointer();hero.queue=false;hero.evade=null;
 joyEl.firstElementChild.style.transform='';
 stopSprint(hero,true)
}
addEventListener('blur',clearInputs);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInputs()});
$('rush').onpointerdown=e=>{e.preventDefault();if(e.button===0)dash()};
function track(e){
 const r=stage.getBoundingClientRect();
 cursor=[(e.clientX-r.left)*game.width/r.width,(e.clientY-r.top)*game.height/r.height]
}
game.onpointermove=e=>{
 if(mode||auto||e.pointerType==='touch'&&mouseId!==e.pointerId)return;
 track(e)
};
game.onpointerdown=e=>{
 if(e.button!==0||AttackStick.down)return;
 if(mode){toggle();return}
 manual();track(e);
 if(paused)return;
 mouseId=e.pointerId;game.setPointerCapture(mouseId);hero.held=true;tryAttack()
};
game.onlostpointercapture=game.onpointerup=game.onpointercancel=e=>{
 if(e.pointerId!==mouseId)return;
 if(e.pointerType==='touch')cursor=null;
 releasePointer()
};
// Mouse events also report a second button while the other one is held.
game.addEventListener('mousedown',e=>{
 if(e.button===2&&!mode&&!auto){
   e.preventDefault();track(e);PlayerGuard.press('mouse')
 }else if(e.button===0&&(e.buttons&2)&&!mode&&!paused&&!auto){
   track(e);chordAttack=hero.held=true;tryAttack()
 }
});
addEventListener('mouseup',e=>{
 if(e.button===2)PlayerGuard.release('mouse');
 if(e.button===0&&(chordAttack||e.buttons&2))releasePointer()
});
const brace=$('brace');
brace.onpointerdown=e=>{
 e.preventDefault();if(paused||mode)return;
 manual();brace.setPointerCapture(e.pointerId);PlayerGuard.press(e.pointerId)
};
brace.onlostpointercapture=brace.onpointercancel=brace.onpointerup=e=>PlayerGuard.release(e.pointerId);
game.oncontextmenu=e=>e.preventDefault();

function stick(e){let r=joyEl.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5;joy=Math.hypot(x,y)<6?null:dir(x,y);joyEl.firstElementChild.style.transform=joy==null?'':'translate('+vx(joy)*64+'%,'+vy(joy)*64+'%)'}
joyEl.onpointerdown=e=>{cursor=null;manual();joyEl.setPointerCapture(e.pointerId);stick(e)};
joyEl.onpointermove=e=>{if(joyEl.hasPointerCapture(e.pointerId))stick(e)};
joyEl.onlostpointercapture=()=>{joy=null;joyEl.firstElementChild.style.transform=''};
window.arenaReady=Promise.all([Rival.ready]).then(()=>{refresh();update(0);ready=true;loopId=requestAnimationFrame(loop)});
