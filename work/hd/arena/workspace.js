// Keep the controls mounted across refreshes so focus and hover stay put.
Object.assign(uiGlyphPaths,{
 roof:'M3 21h18M5 21V8h7v13M12 12h7v9M8 8V3m0 9h1m-1 4h1m6 0h1',
 waves:'M2 6q2 3 5 0t5 0 5 0 5 0M2 12q2 3 5 0t5 0 5 0 5 0M2 18q2 3 5 0t5 0 5 0 5 0',
 leaf:'M4 16C1 6 13 5 20 3c1 11-2 17-11 16l-3-1M3 21l12-12m-6 6 5 .2',
 swap:'M3 8h18l-4-4M21 16H3l4 4',
 records:'M4 4h11a3 3 0 0 1 3 3v13H6a2 2 0 0 1-2-2Zm0 14a2 2 0 0 1 2-2h12M9 8l4 4m0-4-4 4M18 7h2v11',
 panel:'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM9 4v16m7-11-3 3 3 3',
 gamepad:'M7 5h10c3 0 3.8 3.8 4.7 10.8.5 4.3-2.6 4.9-4.7 2l-1.8-2.4H8.8L7 17.8c-2.1 2.9-5.2 2.3-4.7-2C3.2 8.8 4 5 7 5ZM6 10.3h4m-2-2v4m7-1h.5m2-2h.5',
 motion:'M8 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm13 4a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm-9 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM8 5.7l8 2.5m1 2.7-5.7 6',
 pencil:'M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M9 15l1-4 8-8a2.2 2.2 0 0 1 3 3l-8 8Z',
 right:'m9 6 6 6-6 6',close:'M6 6l12 12M6 18 18 6',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v4m0 12v4M2 12h4m12 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 quarry:'M3 5h18v4H3zM5 19h14v3H5zM6 9v10M18 9v10M10 9v10M14 9v10M6 2h12v3',
 repeat:'m15 2 4 4-4 4m4-4H8a5 5 0 0 0-5 5m6 11-4-4 4-4m-4 4h11a5 5 0 0 0 5-5',
 keyboard:'M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
 shrink:'M9 3v6H3m12-6v6h6m-6 12v-6h6M9 21v-6H3'
});
function refreshView(){
 const current=document.querySelector('main').dataset.studio;
 const page=current?$(current+'Open'):document.querySelector('#views button[data-mode="'+mode+'"]');
 for(const button of $('views').querySelectorAll('button')){
   button.classList.toggle('on',button===page);
   if(button===page)button.setAttribute('aria-current','page');
   else button.removeAttribute('aria-current');
 }
}
function refreshWorkspace(){
 refreshView();
 Duel.control();
 for(const b of document.querySelectorAll('#members button')){
   b.setAttribute('aria-pressed',String(b.dataset.hero===Parts.front.variant))
 }
 $('strikeHint').textContent=isBilly()?'连射':'连击';
 const active=$('etherealTools').querySelector('[aria-pressed=true] span');
 $('sessionName').textContent=mode?'动作拆解':auto?'自动演示':active.textContent;
 const zoomText=[1,1.65,2.6][zoom]+'×',rateText=speed+'×';
 $('distance').querySelector('b').textContent=zoomText;
 $('rate').querySelector('b').textContent=rateText;
 $('distance').setAttribute('aria-label','切换视距，当前 '+zoomText);
 $('rate').setAttribute('aria-label','切换速度，当前 '+rateText);
 $('pauseGame').setAttribute('aria-label',paused?'继续':'暂停');
 $('pauseGame').innerHTML=uiGlyph(paused?'play':'pause')+'<span>'+(paused?'继续':'暂停')+'</span>';
 $('demo').setAttribute('aria-pressed',String(auto));
 $('demo').innerHTML=uiGlyph(auto?'gamepad':'play')+'<span>'+(auto?'接管角色':'自动演示')+'</span>';
 $('playback').hidden=!!mode;
 $('tools').hidden=!mode;
}
(()=>{
 const main=document.querySelector('main'),fold=$('fold'),help=$('shortcuts');
 for(const i of main.querySelectorAll('[data-icon]'))i.innerHTML=uiGlyph(i.dataset.icon);
 const compact=matchMedia('(max-width: 1040px), (max-height: 570px)');
 function collapse(value){
   main.classList.toggle('folded',value);
   fold.title=value?'展开侧栏':'收起侧栏';
   fold.setAttribute('aria-label',fold.title);
   fold.setAttribute('aria-expanded',String(!value))
 }
 collapse(compact.matches);
 compact.onchange=e=>collapse(e.matches);
 fold.onclick=()=>collapse(!main.classList.contains('folded'));
 Biomes.mount();
 $('distance').onclick=()=>{zoom=(zoom+1)%3;refresh()};
 $('rate').onclick=cycleSpeed;
 $('pauseGame').onclick=toggle;
 $('resetGame').onclick=()=>restart(false);
 $('demo').onclick=()=>{if(auto){manual();paused=false;refresh()}else restart()};
 document.addEventListener('fullscreenchange',()=>{
   const full=!!document.fullscreenElement,b=$('full');
   b.title=(full?'退出全屏':'全屏')+' (F)';
   b.setAttribute('aria-label',b.title);
   b.innerHTML=uiGlyph(full?'shrink':'full')
 });
 let resume=false;
 $('keysHelp').onclick=()=>{
   clearInputs();resume=!paused;
   if(resume)toggle();
   help.showModal()
 };
 $('dismiss').onclick=()=>help.close();
 help.onclose=()=>{if(resume&&paused)toggle()};
 help.onclick=e=>{
   if(e.target!==help)return;
   const r=help.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)help.close()
 };
 window.addEventListener('keydown',e=>{
   if(window.pixelPainting||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.code==='KeyH'){
     e.preventDefault();e.stopImmediatePropagation();
     if(!e.repeat){if(help.open)help.close();else $('keysHelp').click()}
   }else if(help.open)e.stopImmediatePropagation()
 },true)
})();
