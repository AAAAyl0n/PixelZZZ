// Practice creates a fresh target on each query. Live enemies keep their
// object identity, even when a new wave reuses a slot.
let focusUnit=null,lockTimer=null,lockPointer=null;
const lockButton=document.getElementById('targetLock'),lockMark=document.getElementById('targetMark');
function releaseLock(){
 clearTimeout(lockTimer);lockPointer=null;
 focusUnit=null;lockMark.hidden=true;lockButton.setAttribute('aria-pressed','false')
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
 focusUnit=i<0?units.reduce((a,b)=>distance(a)<=distance(b)?a:b):units[(i+1)%units.length];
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
