;(()=>{
 if(location.protocol==='https:'||location.protocol==='http:'){
   const manifest=document.createElement('link');
   manifest.rel='manifest';manifest.href='./manifest.webmanifest';
   document.head.append(manifest)
 }
 const phone=matchMedia('(pointer:coarse) and (max-width:600px), (pointer:coarse) and (max-height:600px)');
 const mobile=phone.matches;
 const portrait=matchMedia('(orientation:portrait)'),prompt=$('phoneStart'),leave=$('leaveArena');
 const result=$('phoneResult');
 const root=document.documentElement,roster=$('phoneRoster'),soundButton=$('phoneSound');
 const standalone=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
 const iPhone=/iPhone|iPod/.test(navigator.userAgent);
 let choosing=!['#paint','#motion','#records'].includes(location.hash);
 const playing=()=>root.classList.contains('playingWide');
 function enter(){
   prompt.close();
   root.classList.add('playingWide');
   leave.hidden=false;
   if(!standalone&&!document.fullscreenElement)root.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{})
 }
 function layout(){
   if(result.open)return;
   if(portrait.matches){
     clearInputs();
     $('phoneTitle').textContent=playing()&&!choosing?'横屏继续游戏':'横屏开始游戏';
     if(playing()&&!prompt.open)prompt.showModal()
   }else if(prompt.open&&!choosing){
     enter();return
   }else $('phoneTitle').textContent='选择角色';
   prompt.classList.toggle('selecting',!portrait.matches);
   $('homeHint').hidden=!iPhone||standalone||!portrait.matches||playing()
 }
 let challenge='a';
 function chooseMode(id){
   challenge=id;
   for(const button of $('phoneModes').children)button.setAttribute('aria-pressed',String(button.dataset.challenge===id))
 }
 Duel.onChallengeEnd=({simulation,won,wave,total,seconds,kills,pickedUp})=>{
   const id=Parts.front.variant,heavy=simulation==='b';
   const member=$('members').querySelector('[data-hero="'+id+'"]');
   const art=$('resultHero');
   art.dataset.choice=id;
   art.replaceChildren(CombatHUD.portraits[id].cloneNode(),member.querySelector('span').cloneNode(true));
   chooseMode(simulation);
   result.classList.toggle('lost',!won);
   $('resultTitle').textContent=heavy?'重型循环结束':won?'挑战胜利':'挑战失败';
   $('resultMetric').textContent=heavy?'拾取汉堡':'到达波次';
   $('resultWave').textContent=heavy?pickedUp:wave+' / '+total;
   $('resultKills').textContent=kills;
   const pad=n=>String(n).padStart(2,'0');
   $('resultTime').textContent=pad(Math.floor(seconds/60))+':'+pad(seconds%60);
   clearInputs();
   result.showModal()
 };
 $('retryChallenge').onclick=()=>{
   result.close();
   Duel.startChallenge(challenge);
   if(!mobile)return;
   enter();
   layout()
 };
 $('chooseAgain').onclick=()=>{
   result.close();
   soundButton.setAttribute('aria-pressed',String(soundOn));
   $('freePlay').click();
   if(!mobile)return;
   choosing=true;
   layout();
   if(!prompt.open)prompt.showModal()
 };
 result.oncancel=e=>{e.preventDefault();$('chooseAgain').click()};
 // Keep keyboard shortcuts from changing the finished run behind the modal.
 result.onkeydown=e=>e.stopPropagation();
 if(!mobile){
   $('chooseAgain').textContent='返回自由试招';
   return
 }
 chooseMode(new URLSearchParams(location.search).get('duel')==='b'?'b':'a');
 for(const button of $('phoneModes').children)button.onclick=()=>chooseMode(button.dataset.challenge);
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
 $('skipArena').onclick=()=>{choosing=false;leave.click()};
 prompt.oncancel=e=>{e.preventDefault();$('skipArena').click()};
 const normalFull=$('full').onclick;
 $('full').onclick=()=>{
   if(mode||document.fullscreenElement)return normalFull();
   if(portrait.matches)prompt.showModal();
   else enter()
 };
 soundButton.onclick=()=>soundButton.setAttribute('aria-pressed',String(soundButton.getAttribute('aria-pressed')!=='true'));
 window.arenaReady.then(()=>{
   for(const member of $('members').querySelectorAll('[data-hero]')){
     const id=member.dataset.hero,card=document.createElement('button');
     card.dataset.choice=id;
     const image=CombatHUD.portraits[id].cloneNode();
     image.alt='';image.draggable=false;
     card.append(image,member.querySelector('span').cloneNode(true),member.querySelector('small').cloneNode(true));
     card.onclick=()=>{
       if(portrait.matches||!choosing)return;
       choosing=false;
       Wardrobe.select(id);
       Duel.startChallenge(challenge);
       // Unlock audio and fullscreen together in the character tap.
       audioEnable(soundButton.getAttribute('aria-pressed')==='true');
       enter()
     };
     roster.append(card)
   }
 });
 document.addEventListener('fullscreenchange',()=>{
   if(!document.fullscreenElement&&playing()){
     if(choosing||result.open){root.classList.remove('playingWide');leave.hidden=true}
     else reset()
   }
 });
 // Safari may also dispatch non-standard gesture events for two fingers.
 // Leave zoom available outside the game and preserve pointer capture.
 function blockZoom(e){
   if(e.cancelable&&(playing()||prompt.open||result.open||stage.contains(e.target)))e.preventDefault()
 }
 for(const type of ['gesturestart','gesturechange'])document.addEventListener(type,blockZoom,{passive:false});
 stage.addEventListener('touchmove',e=>{if(e.touches.length>1)blockZoom(e)},{passive:false});
 portrait.addEventListener('change',layout);
 layout();
 if(choosing)prompt.showModal()
})();
