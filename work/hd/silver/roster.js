const Wardrobe=(()=>{
 const lime=/*PALETTE*/;
 const brown=Object.fromEntries(Object.keys(lime).map(k=>[k,Parts[k].v]));
 const b=$('identity'),icon=b.querySelector('canvas'),face=icon.getContext('2d');
 let previousWeapon=0;
 function select(silver){
   if(!isSilverHero())previousWeapon=weapon;
   const skin=silver?lime:brown;
   for(const [k,v] of Object.entries(skin))Parts[k].v=v;
   Parts.front.variant=silver?'silver':'classic';
   weapon=silver?0:previousWeapon;
   demoCache.length=0;
   autoTime=index=0;inspectSprint=false;
   if(silver&&mode===2){mode=1;inspect=3;speed=1;paused=false}
   // Drop the old attack, queued exchange, and both carried wrists together.
   if(ready){
     clearInputs();clearHits();cursor=null;hero.attack=null;
     refreshPose(hero);mainFrame=freePose(hero);
   }
   const title=silver?'安比':'棕发剑士';
   b.querySelector('span').textContent=title;
   b.setAttribute('aria-label',title+'，切换角色 C');
   face.clearRect(0,0,32,32);
   Hero.draw(face,16,silver?55:53,{weapon:0,d:2},2);
   for(const [j,canvas] of [...document.querySelectorAll('#weapons canvas')].entries())weaponIcon(canvas,j);
   if(ready){refresh();update(0)}
 }
 const change=()=>select(Parts.front.variant!=='silver');
 b.onclick=()=>{
   if(window.pixelPainting){
     const next=roster[(roster.indexOf(Parts.front.variant)+1)%roster.length];
     $('members').querySelector('[data-hero="'+next+'"]').click();
   }else{change();game.focus({preventScroll:true})}
 };
 window.addEventListener('keydown',e=>{
  if(e.code==='KeyC'&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();change()}
 });
 select(true);zoom=1;
 Object.assign(hero,{d:0,x:605,y:341});refreshPose(hero);
 return {select}
})();
