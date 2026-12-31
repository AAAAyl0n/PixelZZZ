// Practice creates a fresh target on each query. Live enemies keep their
// object identity, even when a new wave reuses a slot.
let focusUnit=null,lockTimer=null,lockPointer=null;
const lockButton=document.getElementById('targetLock'),lockMark=document.getElementById('targetMark');
// Ease framing changes around the player. Aim switches immediately;
// player movement, slam framing and shake retain their normal timing.
// Use the simulation clock, since aiming can query the view several times
// in one frame. A second switch starts from the current blend.
const lockPan={
 at:-Infinity,duration:.24,from:0,current:0,fromY:0,currentY:0,
 select(unit){
   if(focusUnit===unit)return;
   focusUnit=unit;this.reframe(.24)
 },
 reframe(duration){
   this.from=this.current;this.fromY=this.currentY;
   this.at=clock;this.duration=duration
 },
 reset(){this.at=-Infinity;this.current=this.currentY=0},
 offset(goal){
   const t=(clock-this.at)/this.duration;
   this.current=t>=1?goal:mix(this.from,goal,ease(t));
   return this.current
 },
 height(goal){
   const t=(clock-this.at)/this.duration;
   this.currentY=t>=1?goal:mix(this.fromY,goal,ease(t));
   return this.currentY
 }
};
function releaseLock(){
 clearTimeout(lockTimer);lockPointer=null;
 lockPan.select(null);lockMark.hidden=true;lockButton.setAttribute('aria-pressed','false')
}
function lockedEnemy(){
 if(!focusUnit)return null;
 if(mode||auto||Duel.ended){releaseLock();return null}
 const units=Duel.targets();
 if(focusUnit.slot===-1&&!Duel.active())return units[0];
 if(!units.includes(focusUnit)){releaseLock();return null}
 return focusUnit
}
function cycleTarget(){
 if(mode||paused||Duel.ended)return;
 manual();
 const units=Duel.targets();
 if(!units.length)return releaseLock();
 const i=units.indexOf(focusUnit);
 const distance=v=>Math.hypot(v.x-hero.x,(v.y-hero.y)/.78);
 lockPan.select(i<0?units.reduce((a,b)=>distance(a)<=distance(b)?a:b):units[(i+1)%units.length]);
 cursor=null;
 lockButton.setAttribute('aria-pressed','true')
}
function paintLock(){
 const v=lockedEnemy();
 if(!v)return;
 const [l,t,k]=cam;
 lockMark.hidden=false;
 lockMark.style.left=cap((v.x-l)*k/game.width*100,2,98)+'%';
 lockMark.style.top=cap((v.y-(v.lift||0)-(v.form==='heavy'?154:118)-t)*k/game.height*100,4,96)+'%'
}
lockButton.oncontextmenu=e=>e.preventDefault();
lockButton.onpointerdown=e=>{
 e.preventDefault();
 if(lockPointer!==null)return;
 lockPointer=e.pointerId;lockButton.setPointerCapture(lockPointer);
 lockTimer=setTimeout(releaseLock,500)
};
lockButton.onpointerup=e=>{
 if(e.pointerId!==lockPointer)return;
 clearTimeout(lockTimer);lockPointer=null;cycleTarget()
};
lockButton.onpointercancel=lockButton.onlostpointercapture=e=>{
 if(e.pointerId===lockPointer){clearTimeout(lockTimer);lockPointer=null}
};
lockButton.onclick=e=>{if(e.detail===0)cycleTarget()};
