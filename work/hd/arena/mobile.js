;(()=>{
 const phone=matchMedia('(pointer:coarse) and (max-width:600px), (pointer:coarse) and (max-height:600px)');
 if(!phone.matches)return;
 const portrait=matchMedia('(orientation:portrait)'),prompt=$('phoneStart'),leave=$('leaveArena');
 const root=document.documentElement;
 function layout(){
   $('phoneTitle').textContent=portrait.matches?'请横屏进入全屏模式':'横屏已就绪';
   $('enterArena').hidden=portrait.matches;
   if(!portrait.matches&&root.classList.contains('playingWide'))prompt.close();
   if(portrait.matches&&root.classList.contains('playingWide')&&!prompt.open)prompt.showModal();
 }
 function reset(){
   root.classList.remove('playingWide');
   leave.hidden=true;
   prompt.close();
   clearInputs()
 }
 leave.onclick=()=>{
   reset();
   if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 };
 $('skipArena').onclick=leave.onclick;
 prompt.oncancel=e=>{e.preventDefault();leave.click()};
 const normalFull=$('full').onclick;
 $('full').onclick=()=>{
   if(mode||document.fullscreenElement)return normalFull();
   if(portrait.matches)prompt.showModal();
   else $('enterArena').click()
 };
 $('enterArena').onclick=()=>{
   prompt.close();
   root.classList.add('playingWide');
   leave.hidden=false;
   // Keep the viewport layout when the browser lacks element fullscreen.
   root.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{})
 };
 document.addEventListener('fullscreenchange',()=>{
   if(!document.fullscreenElement&&root.classList.contains('playingWide'))reset()
 });
 portrait.addEventListener('change',layout);
 layout();
 prompt.showModal()
})();
