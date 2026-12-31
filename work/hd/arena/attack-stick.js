// The right thumb owns its own pointer. A drag overrides target aim without
// changing the camera lock or the movement stick.
const AttackStick=(()=>{
 const pad=$('pad'),thumb=pad.firstElementChild,marker=$('attackBearing');
 let id=null,startX,startY,radius,timer,firing=false,aim=null;
 function fire(){
   clearTimeout(timer);
   if(id===null||firing||paused||mode||Duel.ended)return;
   firing=true;hero.held=true;tryAttack()
 }
 function steer(e){
   if(e.pointerId!==id)return;
   const dx=e.clientX-startX,dy=e.clientY-startY,length=Math.hypot(dx,dy);
   if(length<(aim?5:8)){
     aim=null;thumb.style.transform='';marker.hidden=true;
     return
   }
   const x=dx/length,y=dy/length;
   // Blades use eight ground directions. Pistols use a continuous screen ray.
   const d=dir(x,isBilly()?y:y/EtherMoves.depth);
   aim={x,y,d,angle:isBilly()?Math.atan2(y,x):Math.atan2(vy(d)*EtherMoves.depth,vx(d))};
   const r=Math.min(length,radius);
   thumb.style.transform='translate('+x*r+'px,'+y*r+'px)';
   fire()
 }
 function queued(){
   return hero.queue||hero.guns?.queue>0||hero.resolve?.buffer?.evade===false
 }
 function reset(cancelled=true){
   clearTimeout(timer);
   if(firing)hero.held=false;
   // A cancelled touch must not fire its pending shot at the locked
   // target when the weapon comes up. Leave buffered dodges alone.
   if(cancelled&&(firing||aim)){
     hero.queue=false;
     if(hero.guns)hero.guns.queue=0;
     if(hero.resolve?.buffer?.evade===false)hero.resolve.buffer=null
   }
   id=null;firing=false;
   if(cancelled||!queued())aim=null;
   thumb.style.transform='';pad.classList.remove('pressed');marker.hidden=true
 }
 pad.onpointerdown=e=>{
   if(e.button!==0||id!==null||paused||mode||Duel.ended)return;
   e.preventDefault();manual();cursor=null;
   id=e.pointerId;startX=e.clientX;startY=e.clientY;aim=null;
   radius=pad.getBoundingClientRect().width*.29;
   pad.setPointerCapture(id);pad.classList.add('pressed');
   // A quick flick must steer the first strike. A tap fires on release,
   // while a stationary hold starts automatically after the short grace.
   timer=setTimeout(fire,65)
 };
 pad.onpointermove=steer;
 pad.onpointerup=e=>{
   if(e.pointerId!==id)return;
   if(!firing){steer(e);fire()}
   // A queued shot can leave the muzzle after the thumb is already up.
   reset(false)
 };
 pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===id)reset()};
 pad.oncontextmenu=e=>e.preventDefault();
 function paint(){
   if(!aim)return;
   if(id===null){if(!queued())aim=null;return}
   const [l,t,k]=cam;
   const x=(hero.x-l)*k*meterWidth/game.width;
   const y=(hero.y-54-t)*k*meterWidth/game.width;
   marker.style.transform='translate('+x+'px,'+y+'px) rotate('+aim.angle+'rad)';
   marker.hidden=false
 }
 return {get aim(){return aim},get down(){return id!==null},reset,paint}
})();
