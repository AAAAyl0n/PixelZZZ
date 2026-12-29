 // Source keys are copied only on first edit. Selecting a dot, scrubbing
 // and comparing the bundled animation never create saved changes.
 const tick=x=>Math.round(100*x)/100;
 const fixed=k=>original()&&k&&(k.f===0||k.f===preset().at(-1).f);
 const options=[['source','body'],['steel','steel'],['counter','counter'],['steps','stepsTrack']];
 function switchLayer(target,channel=part){
   pause();base=false;invalidate();part=channel;layer=target;mark=-1;
   if(original())f=Math.min(f,preset().at(-1).f);
   render();surface.focus({preventScroll:true});
 }
 for(const key of ['source','baseMark'])$(key).onclick=()=>switchLayer('source');
 for(const key of ['offset','editMark'])$(key).onclick=()=>switchLayer('offset');
 for(const [lane,id] of options)$(id).onclick=()=>switchLayer('source',lane);
 $('delete').onclick=()=>{
   if(!enabled()||!here()||fixed(here()))return;
   remember();const list=ownTrack();list.splice(list.findIndex(k=>k.f===f),1);render();
 };
 $('resetTrack').onclick=()=>{
   pause();remember();delete cur()[original()?rawKey():scope()];
   render();message('已还原本轨道，其他轨道保持原样');
 };
 const preceding=()=>track().filter(k=>k.f<f).at(-1);
 const following=()=>track().find(k=>k.f>f);
 $('before').onclick=()=>go(preceding()?.f??0);
 $('after').onclick=()=>go(following()?.f??last());
 function bounds(i){
   const a=track(),end=melee()?duration()-.01:last();
   return [a[i-1]?tick(a[i-1].f+.01):melee()?.01:0,a[i+1]?tick(a[i+1].f-.01):end];
 }
 $('frame').onchange=()=>{
   const k=here(),value=$('frame').valueAsNumber;
   if(k&&enabled()&&!fixed(k)&&Number.isFinite(value)){
     const i=track().indexOf(k),[l,r]=bounds(i),dest=limit(tick(value),l,r);
     if(dest!==f){remember();ownTrack()[i].f=f=dest;render()}
   }
   $('frame').value=f;
 };
 $('frame').onkeydown=e=>{if(e.key==='Escape')$('frame').value=f};
 function segmentKey(){
   return here()||preceding()||(!melee()?track().at(-1):null);
 }
 function editSegment(){
   const k=segmentKey();
   if(!k)return keyAt();
   const i=track().indexOf(k);return ownTrack()[i];
 }
 const curveDefault=[.32,.06,.62,.95];
 $('ease').onchange=()=>{
   if($('ease').disabled)return;
   remember();
   const k=editSegment();k.e=+$('ease').value;
   if(k.e===3)k.c??=curveDefault.slice();else delete k.c;
   render();
 };
 const updateCurve=createMotionCurve($('curve'),{
   start(){remember()},
   change(value){const k=editSegment();k.e=3;k.c=value;dirty=true;render()},
   end(){write()}
 });
 const clipKind=()=>original()?who+'/'+seq().kind+'/'+partKey():guns()?'guns':'offset';
 const canPaste=()=>clip&&clip.kind===clipKind();
 $('copy').onclick=()=>{
   clip={kind:clipKind(),v:live(),data:original()?nativeAt(track(),f):null,
     depth:poseNow.drawn===false?[]:(w===1?[0,1]:[0]).map(j=>currentDepth(j)??sharedDepth(j)??'auto')};
   message(original()?'已复制本轨道的原始姿势':'已复制本轨道的姿势偏移');render();
 };
 $('paste').onclick=()=>{
   if(enabled()&&canPaste()){
     remember();const k=keyAt();k.v=clip.v.map((n,i)=>n*sign(i));
     if(clip.data)k.data=clip.data.slice();
     if(editableDepth())clip.depth.forEach((mode,j)=>{if(!j||w===1)setDepth(j,mode)});
     render();
   }
 };
 // Each model stores its native channels in a different order.
 function channels(){
   if(partKey()==='counter')return ['手腕前伸','手腕外展','手腕下移','手肘前伸','手肘外展','手肘下移'];
   if(partKey()==='steel')return seq().kind==='vault'?
     ['主手伸距','手腕方位 °','手腕高度','刃方位 °','刃俯仰 °','副手外展','副手高度']:
     ['主手伸距','手腕高度','刃俯仰 °','手腕方位 °','刃方位 °','侧向距离'];
   if(partKey()==='steps')return ['前脚步幅','前脚抬高','前膝弯曲','前脚角 °','后脚步幅','后脚抬高','后膝弯曲','后脚角 °'];
   const body=['重心升降','身体前倾','头部升降'];
   if(who==='manato')return [...body,null,null,null,null,'转身格数'];
   return [...body,'主手伸距','主手高度','刃俯仰 °','副手伸距','转身格数','副手高度',
      ...(who==='silver'?['刃方位 °','主手侧移','副手侧移']:['副刃角 °','翻腕'])];
 }
 let rawSignature='',rawFields=[];
 function showNative(locked){
   const signature=clipKind();
   if(signature!==rawSignature){
     rawSignature=signature;rawFields=[];$('raw').replaceChildren();
     const count=preset()[0].data.length;
     for(const [i,title] of channels().slice(0,count).entries()){
       if(!title)continue;
       const el=document.createElement('label'),input=document.createElement('input');
       input.type='number';input.step=.1;input.id='mRaw'+i;
       const max=title.endsWith('°')?2160:title==='转身格数'?24:64;
       input.min=-max;input.max=max;
       input.oninput=()=>{
         if(!enabled()||!Number.isFinite(input.valueAsNumber))return;
         if(!input.dataset.open){remember();input.dataset.open='1'}
         const k=keyAt();k.data[i]=limit(input.valueAsNumber,-max,max);
         if(who==='manato'&&partKey()==='source'&&i===7)k.data[5]=38*k.data[7];
         dirty=true;render();
       };
       input.onblur=()=>{delete input.dataset.open;if(original())input.value=tick(nativeAt(track(),f)[i])};
       el.append(title,input);$('raw').append(el);rawFields.push({i,input});
     }
   }
   const values=nativeAt(base?preset():track(),f);
   for(const {i,input} of rawFields){
     input.disabled=locked;
     if(root.activeElement!==input)input.value=tick(values[i]);
   }
 }
 function showTracks(k,locked){
   const raw=original(),end=raw?preset().at(-1).f:last(),from=segmentKey(),next=following();
   on('source',raw);on('offset',!raw);on('baseMark',raw);on('editMark',!raw);
   $('source').disabled=$('baseMark').disabled=!hasSource();
   $('parts').hidden=!raw||who!=='manato';
   $('scopeTitle').textContent=shared?'编辑范围':'仅改 · '+labels[d];
   $('directionScope').classList.toggle('local',!shared);
   $('insert').title='在右侧复制一帧，'+(shared?'共用时间轴':'仅'+labels[d])+'顺延一帧 (Insert)';
   $('counter').hidden=!defaults[who][kname()]?.counter;
   for(const [name,id] of options)on(id,partKey()===name);
   $('rawBox').hidden=!raw;
   $('channelTitle').textContent=raw?'帧内关节微调':'姿势偏移';
   $('resetTrack').disabled=base||!cur()[raw?rawKey():scope()]?.length;
   if(raw){
     $('scope').textContent=!shared?(cur()[rawKey()]?'只改'+labels[d]+'。还原本轨道可重新跟随共用帧。':'从共用帧开始，仅修改'+labels[d]+'。'):
       end<last()?'八向共用 · 第 '+end+' 帧后'+(partKey()==='counter'?'左手自然放下。':'自动回肩。'):'共用轨道 · 已单独修改的方向保留独立帧。';
     if(!base&&!playing)$('tip').textContent=f>end?'已进入收剑段，切换叠加修正可微调':fixed(k)?'首尾时间固定，可调整相邻段的姿势和曲线':'拖动圆点调时间  ·  [ ] 跳转关键帧  ·  Delete 删除';
     showNative(locked);
   }
   $('before').disabled=!preceding();$('after').disabled=!next;
   $('frame').disabled=locked||!k||fixed(k);
   if(root.activeElement!==$('frame'))$('frame').value=f;
   const [l,r]=k&&!fixed(k)?bounds(track().indexOf(k)):[f,f];
   $('frame').min=l;$('frame').max=r;
   const a=from?.f??f,b=next?.f??(melee()?end:track()[0]?.f??duration());
   $('segment').textContent=melee()&&a>=end?'结束帧':firing()&&!from?'循环':a+' → '+b;
   $('native').hidden=!(raw&&who==='manato');
   const lockCurve=playing||base||(melee()&&a>=end)||(!from&&locked);
   $('ease').disabled=lockCurve;$('ease').value=String(from?.e??0);
   updateCurve(from?.e===3?from.c:null,lockCurve);
 }
