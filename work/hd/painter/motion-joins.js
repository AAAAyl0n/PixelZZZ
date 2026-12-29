 // Match the earliest queued attack in the arena. The predecessor's link
 // belongs to its own timeline; only the incoming blend is on this one.
 let joinPreview=true,chainPlaying=false;
 const neighbour=step=>(strike(m)+step+Hero.stages[w].length)%Hero.stages[w].length;
 const numberOf=i=>String(i+1).padStart(2,'0');
 const joined=()=>m===0?fromLast:joinPreview;
 const takeLabel=()=>fromLast?numberOf(Hero.stages[w].length-1)+' 接入':'站姿起手';
 const joinLead=()=>Math.min((m===0&&fromLast?seq().loopEntry:null)??seq().entry,seq().contacts[0][0]);
 const standEntry=i=>Hero.snap({act:'idle',d:i,head:i,bearing:i,weapon:w,u:0,t:0});
 function linkPose(j,i,entry=null){
   const at=studio.clip(Hero.stages[w][j],i,j===0&&fromLast).link;
   return Hero.snap(studio.play(w,j,at,i,entry));
 }
 function joinEntry(i){
   if(!attacking())return null;
   if(m===0&&!fromLast)return standEntry(i);
   if(!joined())return null;
   // Remember which 01 is feeding 02, including its retimed link.
   const j=neighbour(-1);
   const prior=j===0&&fromLast?linkPose(Hero.stages[w].length-1,i):null;
   return linkPose(j,i,prior);
 }
 function joinSample(i,t){
   return studio.play(w,strike(m),t,i,joinEntry(i));
 }
 function paintJoins(c,xp,h){
   const left=xp(0),y=h-4;
   c.save();
   {
     const end=xp(joinLead());
     const ink=joined()?'#1283bf':'#8897b1';
     c.fillStyle=joined()?'#249ee520':'#7584a610';
     c.fillRect(left,20,end-left,y-20);
     line(c,left,20,left,y,ink,1.4);
     c.setLineDash([3,3]);line(c,end,20,end,y,ink,1.4);c.setLineDash([]);
     line(c,left,y,end,y,ink,2);
     c.fillStyle=ink;c.fillRect(left-2,y-2,4,4);c.fillRect(end-2,y-2,4,4);
   }
   {
     const x=xp(seq().link),ink='#9457d7',right=xp(last());
     c.fillStyle='#9457d714';c.fillRect(x,20,right-x,y-20);
     if(right-x>58){
       c.fillStyle='#8550ba';c.textAlign='right';c.font='10px "Microsoft YaHei UI"';
       c.fillText('停手收刀',right-3,29);
     }
     line(c,x,19,x,y,ink,1.8);
     c.fillStyle=ink;c.beginPath();c.moveTo(x,19);c.lineTo(x+7,23);c.lineTo(x,27);c.fill();
   }
   c.restore();
 }
 function jumpJoin(index,frame){
   pause();m=slot(index);mark=-1;
   if(original()&&frame>preset().at(-1).f)layer='offset';
   go(frame);surface.focus({preventScroll:true});
 }
 const joinBack=button('joins','',()=>jumpJoin(neighbour(-1),clipFor(Hero.stages[w][neighbour(-1)]).link));
 const joinStart=button('joins','',()=>jumpJoin(strike(m),0));
 const joinEnd=button('joins','',()=>jumpJoin(strike(m),joinLead()));
 const joinOut=button('joins','',()=>jumpJoin(strike(m),seq().link));
 const joinNext=button('joins','',()=>{
   joinPreview=true;
   const next=neighbour(1);
   if(next===0)fromLast=true;
   jumpJoin(next,0);
 });
 function chooseTake(loop){
   if(m!==0)return;
   fromLast=loop;base=false;mark=-1;
   invalidate();go(0);surface.focus({preventScroll:true});
 }
 $('solo').onclick=()=>chooseTake(false);
 $('fromLast').onclick=()=>chooseTake(true);
 const toggleJoin=button('joins','连招预览',()=>{
   pause();joinPreview=!joinPreview;invalidate();render();
 });
 joinBack.id='mJoinBack';joinStart.id='mJoinStart';joinEnd.id='mJoinEnd';
 joinOut.id='mJoinOut';joinNext.id='mJoinNext';toggleJoin.id='mJoinPreview';
 function showJoins(){
   $('openers').hidden=m!==0||guns();
   if(!melee())return;
   const back=neighbour(-1),next=neighbour(1),prev=clipFor(Hero.stages[w][back]);
   const label=(b,text,title)=>{
     if(b.textContent!==text)b.textContent=text;
     b.title=title;b.setAttribute('aria-label',title);
   };
   const lead=joinLead(),link=seq().link,stand=m===0&&!fromLast;
   toggleJoin.hidden=m===0;
   joinBack.hidden=stand;
   if(m===0){
     label($('fromLast'),numberOf(back)+' 接入','编辑从 '+numberOf(back)+' 连到 01 的动作，和站姿起手分开保存');
     on('solo',!fromLast);on('fromLast',fromLast);
     $('solo').classList.toggle('changed',changedAction(seq().kind));
     $('fromLast').classList.toggle('changed',changedAction(studio.takeKey(seq().kind,true)));
     if(!base&&!playing&&!original()&&f===0){
       $('tip').textContent=(stand?'第 0 帧沿用站姿':'第 0 帧衔接 '+numberOf(back))+'，按 → 编辑后续帧';
     }
   }
   label(joinBack,'上段 '+numberOf(back)+' · '+prev.link,'跳到'+name(back)+'第 '+prev.link+' 帧，查看接招姿势');
   label(joinStart,stand?'站姿 · 0':'→ 0',stand?'回到第 0 帧，从站姿起手':'跳到本段第 0 帧，开始接入');
   label(joinEnd,'–'+lead+' 帧','跳到本段第 '+lead+' 帧，完成接入');
   label(toggleJoin,'连招预览',joinPreview?'当前从上段接入，点击改为从站姿起手':'当前从站姿起手，点击接入上段姿势');
   on('joinPreview',joinPreview);
   label(joinOut,link+' 帧','跳到本段第 '+link+' 帧，继续攻击接'+name(next)+'，停手则收刀');
   label(joinNext,'→ 下段 '+numberOf(next),'跳到'+name(next)+'第 0 帧，接入本段姿势');
   if(base)return;
   if(stand&&f<lead)$('phase').textContent='起手 · '+f+' / '+lead;
   if(joined()&&f<lead)$('phase').textContent='接入 '+numberOf(back)+' · '+f+' / '+lead;
   if(f===link)$('phase').textContent='续攻接 '+numberOf(next)+' · 停手收刀';
   else if(f>link&&f<last())$('phase').textContent='收刀';
 }
