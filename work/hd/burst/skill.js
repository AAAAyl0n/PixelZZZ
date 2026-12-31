// Render at screen resolution. Use the actor's simulation clock so pause,
// playback speed, recovery and the actual input gate always agree.
const DashSkill=(()=>{
 const button=$('rush'),arc=$('dashArc'),seconds=$('dashSeconds');
 const ring=button.querySelector('.evade circle');
 const pointer=matchMedia('(pointer:coarse)');
 const key=()=>{button.querySelector('.dashKey').textContent=pointer.matches?'闪步':'Shift'};
 key();pointer.addEventListener('change',key);
 let lastTick=-1,lastArc=-1,disabled;
 function show(visible){
   if(button.hidden===visible)button.hidden=!visible;
 }
 function paint(a){
   const left=a.dashCooldown,remaining=left>0?Math.max(1,Math.ceil(left*10-1e-7)):0;
   const progress=Math.round(1000*left/pace.dashCD);
   if(progress!==lastArc){
     lastArc=progress;ring.setAttribute('stroke-dashoffset',String(progress/10));arc.setAttribute('stroke-dashoffset',String(progress/10));
   }
   if(lastTick!==remaining){
     lastTick=remaining;
     const label=remaining?(remaining/10).toFixed(1):'';
     seconds.textContent=label;
     button.classList.toggle('cooling',remaining>0);
     button.setAttribute('aria-label',remaining?'闪步，冷却剩余 '+label+' 秒':'闪步，就绪');
   }
   const locked=left>0||paused||Duel.ended||Duel.stunned;
   if(disabled!==locked){
     disabled=locked;button.setAttribute('aria-disabled',String(locked));
   }
 }
 return {show,paint};
})();
