// This journal counts committed attacks, including attempts cancelled before
// their first active frame. A detached hazard keeps its originating move key.
const EnemyRecords=(()=>{
 const storage='pixelz.enemy.records.v1';
 const fields=['start','cut','hit','block','perfect'];
 const foes={
   normal:['普通以骸','与变体协同进攻，一只正面逼近，另一只寻找侧翼。'],
   jade:['普通以骸变体-1','格挡时始终面向你，挡住攻击会蓄能，放下手臂后仍保留。破盾时，爆风沿你最后一击的方向打向其他以骸。'],
   ram:['普通以骸变体-2','撞碎石柱会眩晕 1.2 秒。撞到同伴会让双方受伤，重型以骸会被大幅削韧。'],
   gravity:['普通以骸变体-3','蓄力时把附近的角色和以骸拉向自己，随后砸向脚下。'],
   heavy:['重型以骸','正面推进，双肩亮起时可能稳身反击或架臂顶开。']
 };
 const notes={
   pulse:['挡住安比 '+EtherPulse.limit(0)+' 刀、真斗 '+EtherPulse.limit(2)+' 刀或比利 '+EtherPulse.limit(1)+' 发子弹时，护甲碎裂，变体会短暂失去防御。','看到「临界」后，让另一只以骸留在最后一击朝向的前半圆内。站在变体正侧方也会被波及，爆风只伤其他敌人。'],
   ram:['随后沿直线冲出，途中不会转弯。','站到石柱前，等它锁定后横向闪开。也可以完美格挡，让它沿你的朝向弹向另一只以骸。'],
   gravity:['外圈标出吸引范围，内圈才是重砸的落点。','向外闪步可以摆脱吸引。蓄力时打断或击杀它，能把其他以骸拉到一起，自己不会被卷入。'],
   jab:['收肘沉肩，拳头从胸前短促送出。','拳路很窄。向侧面挪开，或在拳头送出前退半步。'],
   chase:['压低身体，后脚蓄力。蹬地后沿直线跨步出拳。','别沿拳路后退。看见蹬地就横移，绕到侧背等它刹停。'],
   sweep:['转胯拧肩，手臂向一侧拉开，随后横扫。','退到臂展外，或跟在拳头后面穿过已扫完的区域。'],
   slam:['单臂举过头顶，短暂停顿后加速砸向地面。','举臂时移出落点，等拳头落地后贴近还击。'],
   hammer:['双臂同时抬起，身体后仰，随后向前砸下。','绕到侧背，等双臂落地后再进攻。'],
   cleave:['沉身拧腰，跨步扫过前侧。扫中后可能用另一臂接重砸。','绕到背后，或退出臂展。挨扫后看另一只手，抬起来就准备再防。'],
   backhand:['大横扫后借势抬起另一臂，顺着原朝向砸下。','侧闪离开落点，或稳住格挡。砸完有 1.2 秒可以还手。'],
   stride:['架臂顶开对手后，大步向前，双臂压向前方。','移出正面落点。贴身追砍会引来横扫，直线后退则要提防跳砸。'],
   leap:['屈膝起跳，空中修正落点，身体压低时快速下落。','落点锁定后再横移。避开落点，趁它起身还击。']
 };
 const variants={plain:'基础',spike:'地刺',wave:'冲击波'};
 const choices=id=>id==='hammer'?['plain','spike','wave']:id==='leap'?['plain','wave']:['plain'];
 const facing=['右','右下','下','左下','左','左上','上','右上'];
 const seconds=x=>x.toFixed(2)+' 秒';
 let log={},timer=0,local=true;
 try{
   const saved=JSON.parse(localStorage.getItem(storage));
   if(saved&&typeof saved==='object'&&!Array.isArray(saved))log=saved
 }catch{local=false}
 function save(){
   clearTimeout(timer);timer=0;
   try{localStorage.setItem(storage,JSON.stringify(log))}catch{local=false}
 }
 function count(key,field){
   if(!key)return;
   if(!log[key]||typeof log[key]!=='object')log[key]={};
   const n=log[key][field];log[key][field]=(Number.isSafeInteger(n)?n:0)+1;
   if(!timer)timer=setTimeout(save,300)
 }
 function totals(id,variant){
   return fields.map(field=>(variant?[variant]:choices(id)).reduce((sum,v)=>{
     const n=log[(id==='pulse'?'jadeBurst':id)+'/'+v]?.[field];return sum+(Number.isSafeInteger(n)?n:0)
   },0))
 }
 // Handle E before the editor capture listener, so both workspaces
 // can never be open over the same suspended match.
 addEventListener('keydown',e=>{
   if(e.code!=='KeyE'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||$('enemyRecords').hidden)return;
   e.preventDefault();e.stopImmediatePropagation();$('paintOpen').click()
 },true);
 function boot(){
   const page=$('enemyRecords'),main=document.querySelector('main'),canvas=$('recordCanvas');
   const time=$('recordTime'),play=$('recordPlay'),rate=$('recordRate'),show=$('recordRange');
   const turn=$('recordTurn'),list=$('recordList'),forms=[...$('recordEnemies').children];
   const {moves}=RecordPreview,{profiles}=EtherMoves;
   const variantProfile=id=>({...profiles.normal,moves:[id,...profiles.normal.moves]});
   const roster={...profiles,jade:variantProfile('pulse'),ram:variantProfile('ram'),gravity:variantProfile('gravity')};
   const routes=new Map(Object.keys(foes).map(id=>['#records/'+id,id]));
   const isRoute=()=>location.hash==='#records'||routes.has(location.hash);
   const selected=(b,state)=>b.setAttribute('aria-pressed',String(state));
   const row=(key,val)=>'<div><dt>'+key+'</dt><dd>'+val+'</dd></div>';
   const text=(id,value)=>$(id).textContent=value;
   let form='normal',move='jab',variant='plain',direction=1,t=0,scale=.5,playing=false;
   let priorPause=false,raf=0,last=0,first=true;
   addEventListener('pagehide',()=>{if(timer)save()});
   function draw(){
     if(page.hidden)return;
     const s=moves[move],now=Math.min(t,s.total);
     const phase=now<s.start?'前摇':now<=s.end?'命中判定':'收招';
     const age=now-s.start;
     const hazard=variant==='wave'?age>=HammerField.ring.delay&&age<=HammerField.ring.delay+HammerField.ring.duration:
       variant==='spike'&&HammerField.spikes.some(p=>age>=p.start&&age<=p.start+p.active);
     const tags=$('recordPhases').children;
     for(const b of tags)selected(b,b.dataset.phase===phase);
     const label=$('recordPhase');
     let caption=hazard?variants[variant]:phase;
     if(move==='pulse')caption=now<s.start?'格挡示意':now<=s.end?'爆破':'硬直';
     if(move==='ram'&&now<=s.end)caption=now<s.lock?'蓄力':now<s.start?'方向锁定':'冲撞';
     if(move==='gravity'&&now<s.start)caption=now<s.pullStart?'蓄力':now<s.pullEnd?'吸引':'下砸';
     label.textContent=caption;
     label.style.setProperty('--phase',hazard||phase==='命中判定'?'#ca4322':phase==='前摇'?'#c2872b':'#727581');
     time.value=now;
     text('recordClock',now.toFixed(2)+' / '+s.total.toFixed(2));
     turn.lastElementChild.textContent=facing[direction];
     RecordPreview.draw(canvas,form,move,variant,now,direction,show.checked)
   }
   function animate(ms){
     if(page.hidden||!playing)return;
     if(last)t+=Math.min(.08,(ms-last)/1000)*scale;
     last=ms;
     if(t>moves[move].total+.16)t=0;
     draw();raf=requestAnimationFrame(animate)
   }
   function run(on){
     cancelAnimationFrame(raf);last=0;playing=on;
     play.innerHTML=uiGlyph(on?'pause':'play');
     play.title=on?'暂停':'播放';play.setAttribute('aria-label',play.title);
     if(on)raf=requestAnimationFrame(animate)
   }
   function seek(value){run(false);t=value;draw()}
   function detail(){
     const s=moves[move],more=variant!=='plain',v=EtherImpact.hazards[variant];
     text('recordMove',s.name);
     const tabs=$('recordVariants');tabs.replaceChildren();
     tabs.hidden=choices(move).length===1;
     if(!tabs.hidden)for(const id of choices(move)){
       const b=document.createElement('button');b.dataset.recordVariant=id;
       const n=totals(move,id);
       b.textContent=variants[id];b.title='起手 '+n[0]+' 次，命中 '+n[2]+' 次';
       selected(b,id===variant);b.onclick=()=>{variant=id;t=0;detail();draw()};
       tabs.append(b)
     }
     const span=s.arc?Math.round(s.arc*360/Math.PI)+'°':s.drive>0?s.drive:null;
     let stats=row('伤害',s.damage)+(more?row('次生伤害',v.damage):row('冲击力',s.impact));
     if(move==='pulse')stats+=row('触发 · '+['安比','比利','真斗'][weapon],'格挡 '+EtherPulse.limit()+' 次')+row('距离 / 角度',s.max+' / '+span);
     else if(move==='ram')stats+=row('冲撞距离',s.drive)+row('碰撞半径',s.radius);
     else if(move==='gravity')stats+=row('吸引半径',s.pull)+row('重砸半径',s.radius);
     else stats+=(s.followOnly?row('衔接',s.id==='stride'?'架臂顶开':'大横扫'):row('冷却',seconds(s.cd)))+row(s.arc?'扫角':span?'前移距离':'锁定落点',span||seconds(s.lock));
     $('recordValues').innerHTML=stats;
     const phases=$('recordPhases');phases.replaceChildren();
     const prepare=move==='gravity'?(s.pullStart+s.pullEnd)/2:Math.max(0,s.start-.13);
     const active=move==='pulse'||move==='ram'?s.start+(s.end-s.start)*.6:s.start;
     for(const [id,name,length,at,color] of [
       ['前摇',move==='pulse'?'格挡示意':'前摇',s.start,prepare,'#d09a41'],
       ['命中判定',move==='pulse'?'爆破':move==='ram'?'冲撞':'判定',s.end-s.start,active,'#d55238'],
       ['收招',move==='pulse'?'硬直':'收招',s.recovery,move==='pulse'?s.start+s.recovery*.7:s.end+s.recovery*.42,'#bfc1c8']]){
       const b=document.createElement('button');b.dataset.phase=id;
       b.style.setProperty('--mark',color);b.style.flex=String(.65+length/s.total);
       b.title='定位到 '+seconds(at);b.textContent=name+' '+(length?length.toFixed(2)+'s':'瞬时');
       b.onclick=()=>seek(at);phases.append(b)
     }
     let [tell,tip]=notes[move];
     if(move==='ram')tell='俯身压低肩角，起手 '+seconds(s.lock)+' 后锁定方向，'+tell;
     if(move==='gravity')tell='双臂张开，起手 '+seconds(s.pullStart)+' 后开始吸引，持续到 '+seconds(s.pullEnd)+'。'+tell;
     if(variant==='spike'){
       tell+=' 落地后，地刺沿正前方依次升起。';
       tip='横移避开整条刺线，别顺着地刺延伸的方向后退。'
     }else if(variant==='wave'){
       tell+=s.jump?' 环形冲击波几率为 '+Math.round(s.waveChance*100)+'%，顶开后追击时为 '+Math.round(EtherImpact.relief.waveChance*100)+'%。':' 落地后冲击波向前方扩散。';
       tip=s.jump?'避开落点后迎着波峰闪步，背后也会被波及。':'绕到身后，或迎着波峰闪步。留意落地后的第二段威胁。'
     }
     text('recordTell',tell);text('recordTip',tip);
     time.max=s.total;canvas.setAttribute('aria-label',foes[form][0]+' · '+s.name+(more?' · '+variants[variant]:''))
   }
   function select(id){
     move=id;variant='plain';t=0;last=0;
     for(const b of list.children)selected(b,b.dataset.recordMove===move);
     detail();draw()
   }
   function populate(next){
     const changed=form!==next;form=next;
     const p=roster[form],body=EtherImpact.bodies[form==='heavy'?'heavy':'normal'];
     text('recordTitle',foes[form][0]);text('recordPath',foes[form][0]);text('recordBio',foes[form][1]);
     text('recordNote',form==='jade'?'爆破的起手次数为破盾次数，命中统计被波及的其他以骸。四种基础招式与普通以骸共用记录。':'选择招式查看动作。起手包含被打断的攻击。'+(form==='heavy'?
       '地刺和冲击波计入对应主招。':'普通以骸与变体共用四种基础招式的记录。'));
     $('recordStats').innerHTML=row('生命',p.hp)+row('韧性',body.max)+row('失衡时长',seconds(body.breakTime));
     for(const b of forms)selected(b,b.dataset.recordForm===form);
     list.replaceChildren();
     for(const id of p.moves){
       const b=document.createElement('button');b.dataset.recordMove=id;b.className='recordRow';
       b.innerHTML=[moves[id].name,...totals(id)].map(x=>'<span>'+x+'</span>').join('');
       b.onclick=()=>{select(id);if(canvas.getBoundingClientRect().top<0)canvas.scrollIntoView({block:'center'})};
       list.append(b)
     }
     if(changed)select(p.moves[0]);
     else{
       for(const b of list.children)selected(b,b.dataset.recordMove===move);
       detail();draw()
     }
   }
   function close(){
     if(page.hidden)return;
     run(false);page.hidden=true;window.pixelPainting=false;
     delete main.dataset.studio;
     paused=priorPause;if(soundOn)audioEnable(true);
     refresh();update(0);game.focus({preventScroll:true});
     if(isRoute())try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
   }
   function open(){
     if(!page.hidden)return;
     if(main.dataset.studio)$('arenaOpen').click();
     if(timer)save();
     if(!local)text('recordScope','仅本次浏览 · 存储不可用');
     priorPause=paused;paused=true;
     if(soundOn)audioEnable(true);
     keys.clear();joy=null;releasePointer();PlayerGuard.releaseAll();
     hero.queue=false;hero.evade=null;
     window.pixelPainting=true;main.dataset.studio='records';page.hidden=false;
     refreshView();
     if(first){
       for(const b of forms){
         b.setAttribute('aria-label',b.title);
         RecordPreview.icon(b.firstChild,b.dataset.recordForm)
       }
       form=routes.get(location.hash)||Duel.result.units[0]?.kind||Rival.form;
       move=roster[form].moves[0];first=false
     }
     populate(form);run(!matchMedia('(prefers-reduced-motion: reduce)').matches);
     page.scrollTop=0
   }
   for(const b of forms)b.onclick=()=>{populate(b.dataset.recordForm);page.scrollTop=0};
   $('recordsOpen').onclick=open;$('recordBack').onclick=close;
   $('views').addEventListener('click',e=>{
     const b=e.target.closest('button');
     if(!b||b.id==='recordsOpen'||page.hidden)return;
     close();
     if(b.id==='arenaOpen')e.stopPropagation()
   },true);
   for(const name of ['keydown','keyup'])addEventListener(name,e=>{
     if(page.hidden||e.altKey||e.metaKey||e.ctrlKey)return;
     e.stopImmediatePropagation();
     if(name==='keydown'&&!e.repeat){
       if(e.code==='Escape'){e.preventDefault();close()}
       if(e.code==='Space'&&!e.target.matches?.('input,button')){e.preventDefault();run(!playing)}
     }
   },true);
   time.oninput=()=>seek(+time.value);play.onclick=()=>run(!playing);
   turn.onclick=()=>{direction=mod(direction+1,8);draw()};show.onchange=draw;
   rate.onclick=()=>{scale=scale===.5?1:scale===1?.25:.5;rate.textContent=scale+'×'};
   new ResizeObserver(()=>{if(!page.hidden&&!playing)draw()}).observe(canvas);
   function route(){
     if(!isRoute())return;
     open();
     const next=routes.get(location.hash);
     if(next){
       if(form!==next)populate(next);
       else if(move!==roster[next].moves[0])select(roster[next].moves[0]);
       page.scrollTop=0
     }
   }
   addEventListener('hashchange',route);route()
 }
 return {boot,count}
})();
