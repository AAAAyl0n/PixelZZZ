 let bladeHand=0;
 const depthHand=j=>j?'off':'main',depthFrame=()=>studio.depthFrame(f);
 const depthKey=(name,frame=depthFrame())=>cur()[name]?.find(k=>k.f===frame);
 const depthName=()=>sourceName('depth');
 const currentDepth=(j=bladeHand)=>depthKey(depthName())?.[depthHand(j)];
 const sharedDepth=j=>depthKey('depth')?.[depthHand(j)];
 const shownDepth=j=>studio.depthTrack(cur(),shared?null:d,depthHand(j));
 const editableDepth=()=>!base&&!playing&&poseNow.drawn!==false;
 const depthLabels={auto:'自动',front:'头前',behindHead:'头后 · 身前',behindBody:'身体后方'};
 const depthShort={front:'头前',behindHead:'头后',behindBody:'身后'};
 const spanLabel=span=>'第 '+span.from+'–'+span.to+' 帧 · 自动沿用'+depthLabels[span.mode];
 function setDepth(j,value){
   const name=depthName(),hand=depthHand(j),time=depthFrame();
   if(value==='inherit'||(value==='auto'&&(shared||!sharedDepth(j))))value=undefined;
   if(value===currentDepth(j))return;
   const cfg=ownAction(),list=cfg[name]??=[];
   let row=depthKey(name);
   if(!value){
     delete row[hand];
     if(!row.main&&!row.off)list.splice(list.indexOf(row),1);
     if(!list.length)delete cfg[name];
     if(!Object.keys(cfg).length)delete library()[currentName()];
   }else{
     if(!row){row={f:time};list.push(row);list.sort((a,b)=>a.f-b.f)}
     row[hand]=value;
   }
 }
 $('depth').onchange=()=>{
   if(!editableDepth())return;
   remember();setDepth(bladeHand,$('depth').value);render();
   surface.focus({preventScroll:true});
 };
 function showDepth(sheathed){
   const field=$('depth'),own=currentDepth(),common=sharedDepth(bladeHand);
   const inherited=!shared&&!!common;
   const inherit=field.options[0];
   inherit.hidden=!inherited;
   if(inherited)inherit.textContent='共用 · '+depthShort[common];
   const point=!base&&!sheathed&&shownDepth(bladeHand)?.[depthFrame()];
   const span=point?.from!=null;
   field.options[1].textContent=span?'自动 · '+depthShort[point.mode]:'自动';
   field.disabled=!editableDepth();
   field.value=base||sheathed?'auto':own??(inherited?'inherit':'auto');
   $('depthRow').classList.toggle('changed',!base&&!sheathed&&!!own&&!span);
   $('depthRow').classList.toggle('linked',span);
   $('depthRow').title=span?spanLabel(point):'前后两帧的手动图层相同时，中间的自动帧沿用该图层。';
   $('depthFrame').textContent=span?point.from+'–'+point.to+' 帧':'第 '+depthFrame()+' 帧';
 }
 function depthHit(x,y){
   if(base||y<46||y>59)return;
   const j=+(w===1&&y>=53),time=nearest(x),point=shownDepth(j)?.[time];
   if(!point||Math.abs(rulerX(time)-x)>7)return;
   const label=point.from!=null?spanLabel(point):'第 '+time+' 帧 · '+depthLabels[point.mode];
   return {j,time,title:(j?'副手':'主手')+' · '+label+(!shared&&!point.local?'（共用）':'')};
 }
 // A short bar between the two key rows is independent of both curves.
 // In the paired weapon view the second row belongs to the off hand.
 function paintDepth(c,xp){
   if(base)return;
   const width=Math.max(3,Math.min(9,xp(1)-xp(0)-1));
   const paint=(j,y)=>{
     const track=shownDepth(j);if(!track)return;
     track.forEach((point,time)=>{
       const muted=!shared&&!point.local;
       if(point.from!=null){
         c.fillStyle=muted?'#ccdef7':'#8bb8f8';
         c.fillRect(xp(time)-width/2,y+1,width,2);
       }else{
         c.fillStyle=muted?'#a9c9f5':'#4788eb';
         c.fillRect(xp(time)-width/2,y,width,4);
       }
     });
   };
   paint(0,48);if(w===1)paint(1,54);
 }
 const weaponIDs=j=>[14+j*2,18+j,15+j*2,2+j*5];
 const bladeRows=[];
 const presets=document.createElement('div');presets.id='mRollStops';
 const dials=document.createElement('div');dials.id='mAngleDials';
 $('bladeFields').append(dials,presets);
 presets.setAttribute('role','group');presets.setAttribute('aria-label','轴向角预设');
 const rollStops=[-180,-90,0,90,180].map(angle=>{
   const button=document.createElement('button');
   button.type='button';button.textContent=angle+'°';button.dataset.roll=angle;
   button.title=angle?'绕剑身长轴转动 '+angle+'°':'恢复原动作的刃面朝向';
   button.onclick=()=>{
     if(!enabled()||!poseNow.drawn)return;
     remember();mark=18+bladeHand;keyAt().v[mark]=angle;render();
   };
   presets.append(button);return button;
 });
 for(const j of [0,1]){
   const [length,roll,bend,heading]=weaponIDs(j);
   for(const [i,label,unitText,tip] of [
     [length,'长度','%','相对当前轨道的原长，100% 保持原长'],
     [bend,'弯曲','px','沿刀身法线弯曲，正负值对应相反方向'],
     [heading,'指向','°','相对原动作的指向，顺时针为正。−180° 和 180° 是同一方向，两帧间沿最短圆弧旋转。'],
     [roll,'轴向角','°','绕剑柄到剑尖的长轴旋转。相对原动作的刃面角度，可连续转动多圈。']
   ]){
     const circular=unitText==='°',title=(j?'副手':'主手')+label;
     const line=document.createElement(circular?'div':'label'),input=document.createElement('input'),suffix=document.createElement('span');
     const slider=circular?null:document.createElement('input');
     const knob=circular?createBladeDial(i,title):null;
     line.title=tip;
     const start=stretch(i)?100:0;
     suffix.textContent=unitText;
     input.type='number';input.id='mV'+i;
     if(knob){
       line.className='mAngle';
       const caption=document.createElement('label'),number=document.createElement('div');
       caption.textContent=label;caption.htmlFor=input.id;
       number.className='mDegrees';number.append(input,suffix);
       line.append(caption,knob.dial,number);dials.append(line);
     }else{
       slider.type='range';line.append(label,slider,input,suffix);
       $('bladeFields').insertBefore(line,dials);
     }
     for(const control of slider?[input,slider]:[input]){
       control.min=low(i)+start;control.max=range(i)+start;
       control.step=control===slider&&i!==15&&i!==17?1:.1;
       control.setAttribute('aria-label',title+(control===slider?'滑块':''));
       control.onfocus=()=>{mark=i;draw()};
       control.oninput=()=>{
         if(control.disabled||!enabled()||!Number.isFinite(control.valueAsNumber))return;
         if(!control.dataset.open){remember();control.dataset.open='1'}
         keyAt().v[i]=editValue(i,(control.valueAsNumber-start)*sign(i));
         dirty=true;render();
       };
       control.onchange=()=>{if(control===slider)delete control.dataset.open};
       control.onblur=()=>{delete control.dataset.open;control.value=num(start+live()[i])};
     }
     bladeRows.push({line,j,i,slider,knob,input,start});
   }
 }
 $('mainBlade').onclick=()=>{bladeHand=0;mark=guns()?2:18;render()};
 $('offBlade').onclick=()=>{bladeHand=1;mark=guns()?7:19;render()};
 $('clearBlade').onclick=()=>{
   if(!editableDepth())return;
   remember();
   const ids=weaponIDs(bladeHand),v=live();
   if(enabled()&&ids.some(i=>v[i])){
     const k=keyAt();for(const i of ids)k.v[i]=0;
   }
   setDepth(bladeHand,'inherit');
   render();
 };
 function showBlade(v,locked){
   if(w!==1)bladeHand=0;
   const sheathed=poseNow.drawn===false;
   for(const button of rollStops){
     const selected=+button.dataset.roll===(base?0:v[18+bladeHand]);
     button.disabled=locked||sheathed||selected;
     button.classList.toggle('on',selected);button.setAttribute('aria-pressed',String(selected));
   }
   $('bladeHands').hidden=w!==1;on('mainBlade',!bladeHand);on('offBlade',bladeHand);
   presets.hidden=guns();dials.classList.toggle('single',guns());
   $('mainBlade').textContent=guns()?'右枪':'主手';
   $('offBlade').textContent=guns()?'左枪':'副手';
   showDepth(sheathed);
   $('clearBlade').disabled=!editableDepth()||(!currentDepth()&&(locked||!weaponIDs(bladeHand).some(i=>v[i])));
   for(const {line,j,i,slider,knob,input,start} of bladeRows){
     line.hidden=j!==bladeHand||guns()&&!rot(i)&&!stretch(i);
     const value=num(start+(base?0:v[i]));
     input.disabled=locked||sheathed||line.hidden;
     if(root.activeElement!==input)input.value=value;
     if(knob)knob.update(value,input.disabled);
     else{slider.disabled=input.disabled;slider.value=value}
     input.classList.toggle('changed',!base&&!!v[i]);
     line.classList.toggle('active',mark===i);
   }
   $('bladeNote').textContent=guns()?'指向相对当前瞄准方向偏转，顺时针为正。':sheathed?'剑在鞘内，出鞘后可编辑。':
     '拖动旋钮，按住 Shift 每 15° 吸附。指向走最短弧，轴向角可连续翻转。';
 }
 function bladePoint(b,u){
   const [c,s]=b.axis,t=limit((24*u-4)/20,0,1);
   const along=b.length*b.scale*u,side=b.flex*t*t*(.52+.48*t)+b.bend*u*u*(.52+.48*u);
   return [b.root[0]+along*c-side*s,b.root[1]+along*s+side*c];
 }
 function plotBlade(c,b,color){
   c.beginPath();c.moveTo(ox+b.root[0]*unit,oy+b.root[1]*unit);
   for(let i=1;i<=16;i++){
     const [x,y]=bladePoint(b,i/16);c.lineTo(ox+x*unit,oy+y*unit);
   }
   c.lineWidth=3.5;c.strokeStyle='#ffffffba';c.stroke();
   c.lineWidth=1.6;c.strokeStyle=color;c.stroke();
 }
