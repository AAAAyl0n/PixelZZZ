const $=id=>document.getElementById(id),clone=x=>JSON.parse(JSON.stringify(x)),limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const defaultParts=clone(Parts),weapons=['直剑','双匕','弯刀'],labels=['东','东南','南','西南','西','西北','北','东北'];
// The rig resolves its action tables against Parts.front.variant. Keep both
// schemas so an open file is checked against its own character, not the UI.
const schemas=(()=>{
 const initial=Parts.front.variant,out={};
 try{
   for(const kind of ['classic','silver']){
     Parts.front.variant=kind;out[kind]=clone(Hero.stages.slice(0,kind==='silver'?1:3))
   }
 }finally{if(initial===undefined)delete Parts.front.variant;else Parts.front.variant=initial}
 return out
})();
let otherMotion={};
const silverNames=['反手横斩','正手突刺','落雷斩'];
const weaponLabel=()=>variant()==='silver'?'单手剑':weapons[w];
const moveLabel=i=>variant()==='silver'?silverNames[i]:Hero.stages[w][i].name;
const seriesNames=['待机','移动','疾跑'],colors=['#ff9715','#00b89e','#9256f4'],fmt=n=>String(n).padStart(2,'0');
function glyphLabel(id,glyph,text){
 const el=$(id),v=glyph+'|'+text;if(el.dataset.glyph===v)return;
 el.dataset.glyph=v;el.setAttribute('aria-label',text);el.title=el.title||text;
 el.innerHTML=uiGlyph(glyph)+'<span>'+text+'</span>';
}
for(const [id,name,txt] of [['undo','undo','撤销'],['redo','redo','重做'],['help','help','使用说明'],['open','open','打开工程'],['save','save','保存工程'],['export','export','导出'],['tryFight','play','战斗试玩'],['prev','back','上一帧'],['next','next','下一帧'],['del','trash','删帧'],['copy','duplicate','复制偏移'],['paste','paste','粘贴偏移'],['ghost','layers','洋葱皮'],['base','compare','原动作']])glyphLabel(id,name,txt);
const compact=xs=>xs.filter(Boolean).join(' · '),sides=[0,2,3,5,7,8,10,12],num=(z)=>Math.round(z*10)/10;
let w=0,m=0,d=0,f=18,shared=true,playing=false,base=false,showBones=true,ghost=false,zoom=0,mark=-1;
let poseNow,points=[],rulerX,unit,ox,oy,grabbing=null,sliding=null,clip=null,curSkin='棕发剑士',popTimer,counter=0;
const seq=()=>Hero.stages[w][m],kname=()=>seq()?.kind,cur=()=>StudioMotion.data[kname()]||{},scope=()=>shared?'all':String(d);
const duration=()=>m<3?seq().frames:m===3?60:20,hz=()=>m===5?80:60,last=()=>duration()-(m>=3?1:0);
const track=()=>cur()[scope()]||[],here=()=>track().find(r=>r.f===f);
const enabled=()=>!base&&m<3&&f>0&&f<duration()&&!playing,sign=i=>shared&&sides.includes(i)?StudioMotion.side(d):1;
const offsets=()=>StudioMotion.sample(track(),f,duration()).slice(),live=()=>offsets().map((x,i)=>num(x*sign(i)));
const names=['主腕','主刃角','主肘','副腕','副刃角','副肘','髋部','颈部'],ids=[0,2,3,5,7,8,10,12];
const rot=i=>i===2||i===7,range=i=>rot(i)?540:i>9?5:i%5>=3?4:14;
function tell(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(popTimer);popTimer=setTimeout(()=>$('toast').classList.remove('show'),3400)}
function btn(box,title,fn){const b=document.createElement('button');b.textContent=title;b.onclick=fn;$(box).append(b);return b}
const on=(id,yes)=>$(id).classList.toggle('on',yes);
const head=$('headIcon').getContext('2d'),thumbs=[];
weapons.forEach((t,i)=>btn('weapons',t,()=>{if(variant()==='silver')return;pause();w=i;if(m===5&&w!==1)m=4;choose(m)}));
for(let i=0;i<3;i++)btn('moves','',()=>choose(i));
seriesNames.forEach((t,i)=>btn('preview',t,()=>choose(i+3)));
for(const i of [5,6,7,4,-1,0,3,2,1]){
 if(i===-1){const el=document.createElement('div');el.id='face';el.className='center';$('dirs').append(el);continue}
 const b=btn('dirs','',()=>{pause();d=i;mark=-1;render()});
 b.title=labels[i];b.innerHTML='<canvas width="64" height="58"></canvas><span>'+labels[i]+'</span>';thumbs[i]=b;
}
$('controls').innerHTML='<div class="rowHead"><span>控制点</span><span>X / °</span><span>Y</span></div>';
const rows={},fields={};
for(let j=0;j<ids.length;j++){
 const i=ids[j],el=document.createElement('div');
 el.className='c'+(i>=10?2:i>=5?1:0);el.innerHTML='<label for="v'+i+'">'+names[j]+'</label>';
 for(const a of rot(i)?[i]:[i,i+1]){
   const inp=document.createElement('input');inp.type='number';inp.min=-range(a);inp.max=range(a);inp.id='v'+a;inp.step=.1;
   inp.setAttribute('aria-label',names[j]+(rot(a)?'':a===i?' X':' Y'));
   inp.onfocus=()=>{mark=i;draw()};inp.oninput=()=>{
    if(!enabled()||!Number.isFinite(inp.valueAsNumber))return;
    if(!inp.dataset.open){remember();inp.dataset.open='1'}
    const k=keyAt();k.v[a]=num(limit(inp.valueAsNumber,-range(a),range(a))*sign(a));render();
   };
   inp.onblur=()=>{delete inp.dataset.open;inp.value=live()[a]};
   inp.onkeydown=e=>{if(e.key==='Enter')inp.blur()};
   el.append(inp);fields[a]=inp;
 }
 if(rot(i)){const span=document.createElement('small');span.textContent='度';el.append(span)}
 $('controls').append(el);rows[i]=el;
}
function choose(which){pause();m=which;f=m<3?seq().contacts[0][0]:0;mark=-1;base=false;render()}
function keyAt(){
 const s=StudioMotion.data[kname()]??={};
 let list=s[scope()]??=[],k=here();
 if(!k){k={f,v:offsets(),e:list.filter(r=>r.f<f).at(-1)?.e||0};list.push(k);list.sort((a,b)=>a.f-b.f)}
 return k
}
function getPatch(){let delta={};for(let id in defaultParts){if(Parts[id].v.some((v,i)=>v!==defaultParts[id].v[i]))delta[id]=Parts[id].v}return delta}
function project(){return {version:'Meadow-v1',swordRevision:2,motion:StudioMotion.data,otherMotion,weapon:w,action:m,frame:f,facing:d,common:shared,skin:curSkin,variant:variant(),parts:getPatch()}}
function variant(){return Parts.front.variant==='silver'?'silver':'classic'}
function sourcePixels(id){return (variant()==='silver'?bundle.silver[id]:null)??defaultParts[id].v}
function alignSelection(reselect=false){
 if(variant()==='silver'){
   if(w!==0&&m<3)reselect=true;
   w=0
 }
 if(m===5&&w!==1&&variant()!=='silver')m=4;
 f=reselect&&m<3?seq().contacts[0][0]:limit(f,0,last());
 mark=-1;counter=f;base=false
}
function switchMotion(kind){
 const changed=kind!==variant();
 if(changed)[StudioMotion.data,otherMotion]=[otherMotion,StudioMotion.data];
 Parts.front.variant=kind;
 alignSelection(changed);
}
function setSkin(kind){
 remember();pause();switchMotion(kind==='silver'?'silver':'classic');
 for(const id in defaultParts)Parts[id].v=sourcePixels(id).slice();
 curSkin=variant()==='silver'?'安比':'棕发剑士';
 delete $('skinName').dataset.ver;render()
}
$('skinChoice').onchange=()=>setSkin($('skinChoice').value);
let undo=[],redo=[];
function remember(){undo.push(clone(project()));if(undo.length>80)undo.shift();redo=[]}
function restore(s){
 pause();base=false;mark=-1;w=s.weapon;m=s.action;d=s.facing;f=s.frame;shared=s.common;StudioMotion.data=s.motion;
 otherMotion=s.otherMotion??{};
 curSkin=s.variant==='silver'&&s.skin==='银发剑士'?'安比':s.skin;Parts.front.variant=s.variant==='silver'?'silver':'classic';alignSelection();
 delete $('skinName').dataset.ver;for(const id in defaultParts)Parts[id].v=(s.parts[id]??defaultParts[id].v).slice();
 render()
}
function back(a,b){if(!a.length)return;b.push(clone(project()));restore(a.pop())}
$('undo').onclick=()=>back(undo,redo);$('redo').onclick=()=>back(redo,undo);
$('shared').onclick=()=>{pause();shared=true;render()};$('local').onclick=()=>{pause();shared=false;render()};
$('key').onclick=()=>{if(enabled()&&!here()){remember();keyAt();render()}};
$('del').onclick=()=>{if(enabled()&&here()){remember();track().splice(track().indexOf(here()),1);render()}};
$('curve').onchange=()=>{if(!enabled())return;remember();keyAt().e=+$('curve').value;render()};
$('copy').onclick=()=>{clip=live();tell('已复制当前轨道的姿势偏移');render()};
$('paste').onclick=()=>{if(enabled()&&clip){remember();keyAt().v=clip.map((n,i)=>n*sign(i));render()}};
$('plain').onclick=()=>{if(m>=3)return;pause();base=false;remember();const o=StudioMotion.data[kname()]??={};o.plain=!o.plain;render()};
$('resetSkin').onclick=()=>setSkin(variant());
$('base').onclick=()=>{base=!base;render()};
$('bones').onclick=()=>{showBones=!showBones;render()};
$('ghost').onclick=()=>{ghost=!ghost;render()};
$('plus').onclick=()=>{zoom=limit(unit+1,3,30);render()};$('minus').onclick=()=>{zoom=limit(unit-1,3,30);render()};
$('zoom').ondblclick=()=>{zoom=0;render()};
function pause(){playing=false;counter=f}
function go(x){pause();f=limit(Math.round(x),0,last());render()}
$('prev').onclick=()=>go(f-1);$('next').onclick=()=>go(f+1);
$('play').onclick=()=>{if(playing)pause();else{if(f===last())f=0;playing=true;counter=f;stamp=performance.now()}render()};
window.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!document.querySelector('dialog[open]')&&!grabbing&&!sliding){
   e.preventDefault();if(!e.repeat){document.activeElement?.blur();$('tryFight').click()}return
 }
 if(e.target.matches('input,select')||document.querySelector('dialog[open]')||grabbing||sliding)return;
 const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
   if(['s','z','y'].includes(k)){e.preventDefault();$(k==='s'?'save':k==='y'||e.shiftKey?'redo':'undo').click()}
   return
 }
 const cmd={arrowleft:'prev',arrowright:'next',k:'key',' ':'play',delete:'del',b:'bones'}[k];
 if(cmd){e.preventDefault();$(cmd).click()}
});
let stamp=0;
function loop(t){if(playing){counter=(counter+Math.min(.08,(t-stamp)/1000)*hz()*+$('speed').value)%(last()+1);let n=Math.floor(counter);if(f!==n){f=n;render()}}stamp=t;requestAnimationFrame(loop)}
function sample(i=d,t=f){
 if(m<3)return Hero.sampleStroke(w,m,t,i,0);
 return {d:i,head:i,travel:i,weapon:w,t:t/60,u:m===3?0:t/20,act:m===3?'idle':'run',sprint:m===5?1:0}
}
function canvas(id){
 const el=$(id),W=el.clientWidth,H=el.clientHeight,px=devicePixelRatio||1;
 if(el.width!==Math.round(W*px)||el.height!==Math.round(H*px)){el.width=Math.round(W*px);el.height=Math.round(H*px)}
 const c=el.getContext('2d');c.setTransform(px,0,0,px,0,0);c.clearRect(0,0,W,H);
 return [c,W,H]
}
function line(c,x,y,u,v,color,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function plot(c,a,b,color,width){
 line(c,ox+a[0]*unit,oy+a[1]*unit,ox+b[0]*unit,oy+b[1]*unit,color,width)
}
function draw(){
 const [c,W,H]=canvas('scene');
 const withTrail=w<=1&&m<3&&!showBones&&!ghost;
 unit=zoom||limit(Math.floor(Math.min((W-14)/(withTrail?68:56),(H-46)/(withTrail?61:39))),withTrail?2:4,19);
 ox=Math.round(W*.5);oy=Math.round(H*.5+unit*13);$('zoom').textContent=unit+'×';
 c.fillStyle='#161a3006';
 for(let x=ox%(unit*4)-unit*4;x<W;x+=unit*4)for(let y=oy%(unit*4)-unit*4;y<H;y+=unit*4){
   c.fillRect(x,y,unit*2,unit*2);c.fillRect(x+unit*2,y+unit*2,unit*2,unit*2)
 }
 if(unit>=7){
  for(let x=ox%unit;x<W;x+=unit)line(c,x+.5,0,x+.5,H,'#37497408');
  for(let y=oy%unit;y<H;y+=unit)line(c,0,y+.5,W,y+.5,'#37497408');
 }
 const guideX=ox+(variant()==='silver'&&d===2?unit*.5:0);
 line(c,0,oy+.5,W,oy+.5,'#36436a35');line(c,Math.floor(guideX)+.5,0,Math.floor(guideX)+.5,H,'#36436a20');
 c.fillStyle='#2830511e';c.beginPath();c.ellipse(guideX,oy,11*unit,1.8*unit,0,0,Math.PI*2);c.fill();
 if(ghost)for(let delta of [-2,2])if(f+delta>=0&&f+delta<=last()){
   c.globalAlpha=.20;Hero.draw(c,ox,oy,sample(d,f+delta),unit)
 }
 c.globalAlpha=1;
 const p=sample(),effects=!showBones&&!ghost&&w<=1;
 if(effects)Hero.volt(c,ox,oy,p,unit,false);
 poseNow=Hero.draw(c,ox,oy,p,unit);
 if(effects)Hero.volt(c,ox,oy,p,unit,true);
 const bone=name=>poseNow.bones.find(a=>a[2]===name)?.[1];
 points=[];
 for(let j=0;j<2;j++){
   const a=bone('forearm'+(j+1)),e=bone('upperArm'+(j+1)),row=poseNow.pair[j];
   if((j===0||w===1)&&poseNow.drawn!==false)points.push({i:j*5+2,pos:[a[0]+row[2],a[1]+row[3]],root:a});
   if(j!==1||poseNow.two<.997)points.push({i:j*5,pos:a});
   points.push({i:j*5+3,pos:e})
 }
 points.push({i:10,pos:bone('root')},{i:12,pos:bone('neck')});
 if(showBones){
  for(const [a,b,k] of poseNow.bones){
    if(!/^(forearm|upperArm|spine|neck|shoulder|root|haft|edge)/.test(k))continue;
    const color=/2$/.test(k)?colors[1]:/1$/.test(k)?colors[0]:k==='edge'?(w===1&&a[0]===poseNow.pair[1][0]&&a[1]===poseNow.pair[1][1]?colors[1]:colors[0]):colors[2];
    plot(c,a,b,'#ffffffb3',3.6);plot(c,a,b,color,1.5);
  }
  for(const v of points){
   const x=ox+v.pos[0]*unit,y=oy+v.pos[1]*unit,col=colors[v.i>=10?2:v.i>=5?1:0];
   const r=mark===v.i?6.3:4.7;
   c.lineWidth=2.1;c.fillStyle=mark===v.i?col:'#fff';c.strokeStyle=col;
   c.beginPath();if(rot(v.i)){c.moveTo(x,y-r-2);c.lineTo(x+r+2,y);c.lineTo(x,y+r+2);c.lineTo(x-r-2,y);c.closePath()}else c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke()
  }
 }
 $('phase').textContent=base?'原动作':m>=3?'换装预览':f===0||f===duration()?'站姿':seq().contacts.some(h=>h[0]===f)?'接触帧':cur().plain?'站姿起稿':p.phase;
 for(let i=0;i<8;i++){
   const ctx=thumbs[i].querySelector('canvas').getContext('2d');ctx.clearRect(0,0,64,58);
   Hero.draw(ctx,32,40,sample(i,f),1.16);
   thumbs[i].classList.toggle('on',d===i)
 }
 head.clearRect(0,0,58,54);Hero.draw(head,29,variant()==='silver'?83:79,{weapon:0,d:2},3);
}
function timeline(){
 const [c,W,H]=canvas('ruler'),n=last(),xp=i=>12+(W-24)*i/n;
 rulerX=xp;const y=H-21;
 c.fillStyle='#f8f8fa';c.fillRect(0,0,W,H);
 c.font='11px Segoe UI';c.textAlign='center';
 for(let i=0;i<=n;i++){
   const x=Math.round(xp(i))+.5,isBig=i%5===0;
   line(c,x,isBig?20:27,x,H-3,isBig?'#dedee4':'#ebebee');
   if(i===n||isBig&&i<n-1){c.fillStyle='#70737c';c.fillText(i,x,14)}
 }
 line(c,11,y,W-11,y,'#d1d3d9');
 if(m<3){
   if(!cur().plain||base)for(let [t] of Hero.clips[kname()]){
     c.fillStyle='#9295a3';c.beginPath();c.arc(xp(t),34,2.45,0,Math.PI*2);c.fill()
   }
   for(const [t] of seq().contacts){
     const x=xp(t);line(c,x,23,x,H-3,'#fe9d6373',1.5);
     c.fillStyle='#ff8027';c.beginPath();c.moveTo(x-5,21);c.lineTo(x+5,21);c.lineTo(x,29);c.fill()
   }
   if(seq().link<n)line(c,xp(seq().link),19,xp(seq().link),H-3,'#a06de5',1.8);
   if(!base)for(const r of track()){
     c.save();c.translate(xp(r.f),y);c.rotate(Math.PI/4);c.fillStyle=r.f===f?'#1775f6':'#00b59a';c.fillRect(-4.5,-4.5,9,9);c.restore()
   }
 }
 const x=xp(f);line(c,x,19,x,H-2,'#1874ef',1.5);c.fillStyle='#1874ef';c.fillRect(x-3.5,H-7,7,6)
}
function render(){
 const single=variant()==='silver',preview=m>=3;let label=preview?seriesNames[m-3]:moveLabel(m);
 const locked=!enabled();
 const key=here(),delta=live();
 const real=StudioMotion.data;
 if(base)StudioMotion.data={};
 try{draw();timeline()}finally{StudioMotion.data=real}
 $('frameTitle').textContent=weaponLabel()+'  /  '+label;
 $('clock').textContent=hz()+' 帧 / 秒';$('face').textContent=labels[d];
 $('time').textContent=fmt(f)+' / '+fmt(last());
 glyphLabel('play',playing?'pause':'play',playing?'暂停':'播放');
 $('key').disabled=locked||!!key;$('del').disabled=locked||!key;
 glyphLabel('key','key',key&&!base?'已打帧':'加关键帧');
 $('curve').disabled=locked;$('curve').value=String(key?.e??track().filter(r=>r.f<f).at(-1)?.e??0);
 $('copy').disabled=preview||base;$('paste').disabled=locked||!clip;
 $('plain').disabled=preview||base;$('plain').textContent=cur().plain?'恢复原动作底稿':'从站姿起稿';
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 $('plus').disabled=unit===30;$('minus').disabled=unit===3;
 $('offsetFlag').textContent=preview?'仅预览':base?'查看原动作':track().length+' 个关键帧';
 $('scopeNote').textContent=shared?'左右侧镜像同步。正背面可再单独修正。':'仅调整朝'+labels[d]+'的姿势，叠加在共用轨道上。';
 $('tip').textContent=preview?'换装预览  ·  选择攻击段开始 K 帧':base?'正在查看原动作  ·  再点一次返回':playing?'空格暂停  ·  ← → 逐帧检查':locked?'首尾帧固定，选择中间帧编辑':showBones?'拖圆点调关节，拖菱形转刀  ·  K 加关键帧':'按 B 显示可拖动的骨架';
 $('rule').textContent=poseNow.two>.997?'双手合握，副腕跟随刀柄。可调主腕、刃角和双肘。':w===1?'双腕自动避让。金色为角色右手，青色为左手。':'改动时自动打帧。向右、向下为正，刀尖绕手腕旋转。';
 $('kind').textContent=preview?'':kname();
 $('notes').textContent=preview?'在左侧核对各个方向的轮廓和接缝。':compact(['第 '+seq().contacts.map(x=>x[0]).join('、')+' 帧接触',seq().link<duration()?'第 '+seq().link+' 帧接招':'末段收刀']);
 $('clipCount').textContent=single?'01 / 01':'0'+(w+1)+' / 03';
 on('shared',shared);on('local',!shared);on('bones',showBones);on('base',base);on('ghost',ghost);on('plain',cur().plain);
 for(let i=0;i<3;i++){
   const item=$('weapons').children[i];
   item.hidden=item.disabled=single&&i>0;item.classList.toggle('on',w===i);
   if(i===0&&item.textContent!==(single?'单手剑':weapons[0]))item.textContent=single?'单手剑':weapons[0];
   const action=Hero.stages[w][i],button=$('moves').children[i],info=StudioMotion.data[action.kind];
   const has=info&&(info.plain||Object.values(info).some(r=>r?.length));
   const html='<b><span>0'+(i+1)+'</span>'+moveLabel(i)+(has?' ·':'')+'</b><small>'+action.frames+' f</small>';
   if(button.innerHTML!==html)button.innerHTML=html;
   button.classList.toggle('on',m===i);$('preview').children[i].classList.toggle('on',m===i+3);
 }
 $('preview').children[2].hidden=!single&&w!==1;
 for(const i of ids){rows[i].classList.toggle('selected',mark===i);rows[i].style.display=i===7&&w!==1?'none':''}
 for(let i=0;i<14;i++){
   const el=fields[i];el.disabled=locked||i===2&&poseNow.drawn===false||i===7&&w!==1||poseNow.two>.997&&(i===5||i===6);
   if(document.activeElement!==el)el.value=base?0:delta[i];
   el.classList.toggle('changed',!base&&!!delta[i])
 }
 $('skinName').textContent=curSkin;$('skinChoice').value=variant();
 if($('skinName').dataset.ver!==curSkin){
  $('skinName').dataset.ver=curSkin;
  const count=Object.keys(defaultParts).filter(id=>Parts[id].v.some((v,i)=>v!==sourcePixels(id)[i])).length;$('skinCount').textContent=count?'改动 '+count+' 个部件':'124 个部件';$('resetSkin').hidden=!count;
  $('skinName').hidden=!count;
 }
}
function coords(e){const r=e.currentTarget.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function hit(x,y){
 let best=null,r=12;
 for(const p of points){let dist=Math.hypot(x-ox-p.pos[0]*unit,y-oy-p.pos[1]*unit);if(dist<r){best=p;r=dist}}
 return best
}
const scene=$('scene'),strip=$('ruler');
scene.onpointerdown=e=>{
 if(!enabled()||!showBones||e.button!==0)return;
 const [x,y]=coords(e),p=hit(x,y);if(!p)return;
 mark=p.i;scene.setPointerCapture(e.pointerId);
 grabbing={p,x,y,init:offsets(),changed:false,angle:p.root?Math.atan2(y-oy-p.root[1]*unit,x-ox-p.root[0]*unit):0,total:0};
 render()
};
scene.onpointermove=e=>{
 const [x,y]=coords(e);
 if(!grabbing){scene.style.cursor=enabled()&&showBones&&hit(x,y)?'grab':'default';return}
 const g=grabbing,i=g.p.i;
 if(!g.changed){if(Math.hypot(x-g.x,y-g.y)<1)return;remember();g.changed=true}
 const k=keyAt(),set=(a,b)=>k.v[a]=num(limit(g.init[a]+b*sign(a),-range(a),range(a)));
 if(rot(i)){
   const a=Math.atan2(y-oy-g.p.root[1]*unit,x-ox-g.p.root[0]*unit);
   g.total+=Math.atan2(Math.sin(a-g.angle),Math.cos(a-g.angle))*180/Math.PI;g.angle=a;set(i,g.total)
 }else{set(i,(x-g.x)/unit);set(i+1,(y-g.y)/unit)}
 scene.style.cursor='grabbing';render()
};
scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=()=>{grabbing=null};
function nearest(x){return limit(Math.round((x-12)*last()/(strip.clientWidth-24)),0,last())}
strip.onpointerdown=e=>{
 if(e.button!==0)return;
 pause();const [x,y]=coords(e);let ind=track().findIndex(k=>Math.abs(rulerX(k.f)-x)<7&&Math.abs(y-(strip.clientHeight-21))<10);
 if(base||m>=3)ind=-1;
 sliding=ind===-1?{}:{k:track()[ind],left:(track()[ind-1]?.f??0)+1,right:(track()[ind+1]?.f??duration())-1};
 strip.setPointerCapture(e.pointerId);f=sliding.k?.f??nearest(x);render()
};
strip.onpointermove=e=>{
 if(!sliding)return;
 let dest=nearest(coords(e)[0]),a=sliding;
 if(a.k){
   dest=limit(dest,a.left,a.right);
   if(dest!==a.k.f&&!a.changed){remember();a.changed=true}
   a.k.f=dest;
 }
 f=dest;render()
};
strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=()=>{sliding=null};
$('help').onclick=()=>{pause();render();$('helpBox').showModal()};
$('export').onclick=()=>{pause();base=false;render();$('spec').textContent='每格 84 × 68，8 行 × '+duration()+' 列，'+hz()+' 帧 / 秒';$('exportBox').showModal()};
for(const b of document.querySelectorAll('.close'))b.onclick=()=>b.parentNode.close();
function check(x,why='工程格式不正确'){if(!x)throw Error(why)}
const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
function validateMotion(motion,kind){
 check(motion&&typeof motion==='object'&&!Array.isArray(motion));
 const data={};
 for(const [key,config] of Object.entries(motion)){
   const s=schemas[kind].flat().find(x=>x.kind===key);check(!!s);const cfg={};data[key]=cfg;
   for(const [k,v] of Object.entries(config)){
     if(k==='plain'){check(typeof v==='boolean');cfg.plain=v;continue}
     check((k==='all'||/^[0-7]$/.test(k))&&Array.isArray(v)&&v.length<s.frames);let prev=0;
     cfg[k]=v.map(r=>{
       check(valid(r.f,s.frames)&&r.f>prev&&valid(r.e,3)&&Array.isArray(r.v)&&r.v.length===14&&r.v.every((z,i)=>Number.isFinite(z)&&Math.abs(z)<=range(i)));
       prev=r.f;return {f:r.f,e:r.e,v:r.v.slice()}
     })
   }
 }
 return data
}
// Older projects used the classic durations for both costumes. Keep every
// original track on the classic character. Duplicate the sword slots into
// the new character, compressing only tracks beyond a shorter end point.
function migrateSword(data){
 const result={};
 schemas.classic[0].forEach((before,i)=>{
   if(!data[before.kind])return;
   const after=schemas.silver[0][i],out=clone(data[before.kind]);
   for(const [side,rows] of Object.entries(out)){
     if(side==='plain'||!rows.length||rows.at(-1).f<after.frames)continue;
     // Even a dense track stays strictly ordered. Preserve the complete
     // original in the other character if there are more keys than ticks.
     const max=after.frames-1;
     const fit=rows.length<=max?rows:Array.from({length:max},(_,j)=>rows[Math.round(j*(rows.length-1)/(max-1))]);
     let prev=0;
     fit.forEach((r,j)=>{r.f=limit(Math.round(r.f*after.frames/before.frames),prev+1,max-fit.length+j+1);prev=r.f});
     out[side]=fit
   }
   result[after.kind]=out
 });
 return result
}
// Match the complete original 9×4 silver collar. Even a single edited
// pixel means it belongs to the imported skin and must stay untouched.
const oldSilverNape=[
 0,0,0x151624,0x292937,0x63922b,0xa8dc2e,0xa8dc2e,0x63922b,0x151624,
 0,0,0x151624,0x63922b,0xa8dc2e,0xa8dc2e,0x63922b,0x292937,0,
 0,0,0,0x151624,0x292937,0x63922b,0x414052,0x151624,0,
 0,0,0,0,0x151624,0x151624,0,0,0
];
// Lossless signatures of the previous default silver components. Match every
// texel, including transparent padding, before migrating JSON and PNG imports.
const priorSilverColors=[0,0x151624,0xf5f6fa,0xfffeff,0x292937,0xe5e9f1,0x414052,0xc7d1de,0xffe2c7,0xfac5a5,0x97a9ba,0x191724,0xffffff,0x34202b,0xffebcf,0xc5ef49,0xd4751d,0x708094,0xa8dc2e,0xc8f64d,0xececf2,0xd88c74,0xff7733,0x353342,0x686579];
const evenFrontCells={
 front:'0000011110000000001123321100000014253352410000161233332161000115333333511000152335533251001723357753327101725758857527101455bb88bb554101417cdeedc714101f17cgeegc71f10117a9eeee9a711001ah198891ha100001101111011000',
 bodyF:'001ijji10001ijjjji101jij44jij11i1kkkk1i1014kkkk410014l88l41001114m11100000000000',
 skirtFront:'0016n4446m4100016o1n614644100010001100010000000000000000000000000000000000000000000000000000000000'
};
const priorSilverCells={
 front:'0000011111000000001122332110000014253333241000161233333316100115333333251100152335233225101723357553325711725789a75325711455bb889bb57111415cdeeedc74411f17cgeeegc71f1111a99eee99ah1101ah1988891ha10001101111101100',
 threeRight:'000001111110000000011523332110000016452333332100014452333333521001152233335325100152233552323251175223375823257114455235788775a116415755bb889b7114417559cdee9d511ff17558cgee8g5101417a89eeeee9710011ha199eee91000001110111111000',
 nape:'001111100014444410146444641011111110',
 shoulderSE:'01ijji10001iijjjj1001jijj44j101ii1kkkk101i44kkk1001444l8810001114m11000000000000'
};
// Both extra columns are in unused PNG gutters. Legacy JSON stores its
// rectangles without those columns, so add transparent padding row by row.
function alignLegacySlot(id,v){
 const left=id==='bodyA';
 if(!left&&id!=='bodyF')return v;
 const width=left?9:10;
 if(!Array.isArray(v)||v.length!==width*8)return v;
 const rows=[];
 for(let i=0;i<8;i++){
   if(left)rows.push(0);
   rows.push(...v.slice(i*width,(i+1)*width));
   if(!left)rows.push(0)
 }
 return rows
}
function migrateSilverNape(parts,kind){
 if(kind==='silver')for(const [id,reference] of [...Object.entries(priorSilverCells),...Object.entries(evenFrontCells)]){
   const v=parts[id],old=alignLegacySlot(id,Array.from(reference,a=>priorSilverColors[parseInt(a,36)]));
   if(v?.length===old.length&&v.every((c,i)=>c===old[i])){
     parts[id]=bundle.silver[id].slice()
   }
 }
 if(kind==='silver')for(const [id,old] of bundle.silverHistory){
   const v=parts[id];
   if(v?.length===old.length&&v.every((c,i)=>c===old[i]))parts[id]=bundle.silver[id].slice()
 }
 if(kind==='silver')for(const id of ['tail','holdTail']){
   const pixels=parts[id];
   if(pixels?.length===bundle.silver[id].length&&pixels.every(c=>c===0))parts[id]=bundle.silver[id].slice()
 }
 const v=parts.nape;
 if(kind==='silver'&&v?.length===oldSilverNape.length&&oldSilverNape.every((c,i)=>c===v[i])){
   parts.nape=bundle.silver.nape.slice()
 }
}
function validate(o){
 check(o?.version==='Meadow-v1'&&valid(o.weapon,3)&&valid(o.action,6)&&valid(o.facing,8)&&typeof o.common==='boolean'&&typeof o.skin==='string');
 const kind=o.variant==='silver'?'silver':'classic',legacy=o.swordRevision!==2;
 const source=legacy?'classic':kind;
 check(o.action!==5||o.weapon===1||kind==='silver');
 const clips=schemas[source][o.weapon];
 check(!!clips&&valid(o.frame,[...clips.map(x=>x.frames+1),60,20,20][o.action]));
 const data=validateMotion(o.motion,source);
 if(legacy&&kind==='silver'){
   for(const id of ['legsF','legsE','legsB','legsN','legsW','stepA','stepB'])o.parts[id]??=bundle.silver[id].slice();
   o.otherMotion=data;o.motion=migrateSword(data);
   if(o.action<3){
     const before=clips[o.action],after=schemas.silver[0][o.action];
     if(o.weapon)o.frame=after.contacts[0][0];
     else if(o.frame>=after.frames)o.frame=Math.round(o.frame*after.frames/before.frames)
   }
   o.weapon=0
 }else{
   o.motion=data;o.otherMotion=validateMotion(o.otherMotion??{},kind==='classic'?'silver':'classic')
 }
 for(const [id,raw] of Object.entries(o.parts)){
   const v=alignLegacySlot(id,raw);
   check(Object.hasOwn(defaultParts,id)&&Array.isArray(v)&&v.length===defaultParts[id].v.length&&v.every(x=>valid(x,16777216)),'工程的拆件数据不匹配')
   o.parts[id]=v
 }
 migrateSilverNape(o.parts,kind);
 return o
}
function download(data,name,type='application/octet-stream'){
 const blob=data instanceof Blob?data:new Blob([data],{type}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000);
 if($('exportBox').open)$('exportBox').close();
 tell('已生成 '+name)
}
function png(c,name){c.toBlob(b=>{if(b)download(b,name);else tell('导出失败，请重试')},'image/png')}
$('save').onclick=()=>download(JSON.stringify(project()),'Project-PixelZ-动作工程.json','application/json');
$('open').onclick=()=>$('openFile').click();
$('openFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{check(file.size<3e6,'文件过大，请选工坊保存的 JSON 工程');let o=validate(JSON.parse(await file.text()));remember();restore(o);tell('工程已打开，可撤销回到之前的状态')}
 catch(err){tell('打开失败，'+err.message)}
};
function create(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function atlas(original){
 const c=create(132,357),ctx=c.getContext('2d'),tile=ctx.createImageData(132,357);
 for(const [id,entry] of Object.entries(bundle.map)){
   const [x,y,b]=entry.rect;
   (original?sourcePixels(id):Parts[id].v).forEach((p,j)=>{
     if(!p)return;const off=4*((y+Math.floor(j/b))*132+x+j%b);
     tile.data.set([p>>16,(p>>8)&255,p&255,255],off)
   })
 }
 ctx.putImageData(tile,0,0);png(c,original?'parts.png':'parts-edited.png')
}
$('getPNG').onclick=()=>atlas(true);$('atlasOut').onclick=()=>atlas(false);
$('loadPNG').onclick=()=>$('skinFile').click();
$('skinFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 let img;
 try{
   check(file.type==='image/png'&&file.size<2000000,'请选择小于 2 MB 的 PNG');
   img=await createImageBitmap(file,{colorSpaceConversion:'none'});
   check(img.width===132&&img.height===357,'请使用 132 × 357 的完整部件图');
   const ctx=create(132,357).getContext('2d');ctx.drawImage(img,0,0);
   const raw=ctx.getImageData(0,0,132,357).data,parts={};let count=0,black=0;
   for(const [id,entry] of Object.entries(bundle.map)){
     const [x,y,b,h]=entry.rect;
     parts[id]=Array.from({length:b*h},(_,j)=>{
       const xx=x+j%b,yy=y+Math.floor(j/b),i=4*(yy*132+xx),alpha=raw[i+3];if(!alpha)return 0;
       check(alpha===255,'发现半透明像素 ('+xx+', '+yy+')，请关闭抗锯齿');
       raw[i+3]=0;count++;const rgb=(raw[i]<<16)|(raw[i+1]<<8)|raw[i+2];if(!rgb)black++;return rgb||1
     })
   }
   for(let i=0;i<raw.length;i+=4)if(raw[i+3])throw Error('像素超出部件框 ('+(i/4%132)+', '+Math.floor(i/528)+')');
   check(count>0,'部件图为空');remember();pause();
   const socks=['skirtNear','skirtToward','skirtReach','skirtFold'];
   if(variant()==='silver'&&parts.front.some((c,j)=>c!==defaultParts.front.v[j])){
     for(const id of ['legsF','legsE','legsB','legsN','legsW','stepA','stepB']){
       if(parts[id].every((c,j)=>c===defaultParts[id].v[j]))parts[id]=bundle.silver[id].slice()
     }
   }
   if(socks.every(id=>parts[id].every((c,j)=>c===bundle.silver[id][j])))switchMotion('silver');
   else if(socks.every(id=>parts[id].every((c,j)=>c===defaultParts[id].v[j])))switchMotion('classic');
   migrateSilverNape(parts,variant());
   for(const id in parts)Parts[id].v=parts[id];
   curSkin=file.name.replace(/\.png$/i,'');$('skinName').dataset.ver='~';render();
   tell('已载入 '+Object.keys(getPatch()).length+' 个改动部件'+(black?'，纯黑已转为 #000001':''))
 }catch(err){tell('导入失败，'+err.message)}finally{img?.close()}
};
function compile(shell){
 const rig=bundle.rig.replace('data: {},',()=> 'data: '+JSON.stringify(StudioMotion.data)+',');
 return shell.replace('@@PARTS@@',()=>JSON.stringify(Parts)).replace('@@RIG@@',()=>rig)
}
let cachedGame;
async function gameSource(){
 if(!cachedGame){
   const bytes=Uint8Array.from(atob(bundle.game),x=>x.charCodeAt(0));
   const text=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
   check(text.includes('@@RIG@@')&&text.includes('@@PARTS@@'),'游戏模板不完整');
   cachedGame=text
 }
 return compile(cachedGame)
}
$('gameOut').onclick=async()=>{
 try{
   download(await gameSource(),'Project-PixelZ-自制动作.html','text/html;charset=utf-8')
 }catch(err){$('exportBox').close();tell('请在新版 Chrome 或 Edge 导出试玩。'+err.message)}
};
$('codeOut').onclick=()=>download(compile(bundle.kitShell),'hero.js','text/javascript;charset=utf-8');
$('sheetOut').onclick=()=>{
 const n=duration(),c=create(n*84,8*68),ctx=c.getContext('2d');
 for(let i=0;i<8;i++)for(let j=0;j<n;j++){
   const {rgba}=Hero.raster(sample(i,j));ctx.putImageData(new ImageData(rgba,84,68),j*84,i*68)
 }
 png(c,weaponLabel()+'-'+(m<3?moveLabel(m):seriesNames[m-3])+'-八向.png')
};
const resize=new ResizeObserver(()=>render());resize.observe($('stage'));resize.observe(strip);
// Open the active silver design at rest, with its jacket unobscured.
m=3;d=2;f=0;showBones=false;switchMotion('silver');curSkin='安比';
for(const id in defaultParts)Parts[id].v=sourcePixels(id).slice();
render();requestAnimationFrame(loop);
