// The panel lives inside the pixel board's shadow root. All thumbnail,
// onion-skin and gameplay draws use the same active Parts and Hero objects.
const motion=(()=>{
 const $=name=>el('m'+name[0].toUpperCase()+name.slice(1));
 const studio=StudioMotion,storeKey='project-pixelz.motions.v1';
 const panel=el('motionPanel'),surface=el('mScene');
 const colors=['#e9890e','#08a993','#8051e6'],labels=dirLabels;
 const names=['主腕','主肘','副腕','副肘','髋部','颈部'],ids=[0,3,5,8,10,12];
 const loadout=['直剑','双匕','弯刀'],moves=['站立','走路','疾跑'];
 const rot=studio.isHeading,stretch=i=>i===14||i===16;
 const range=i=>i>=18?1080:rot(i)?180:stretch(i)?80:i>=14?12:i>9?5:i%5>=3?4:14;
 const low=i=>stretch(i)?-60:-range(i);
 const limit=minmax,num=x=>Math.round(x*10)/10,clone=structuredClone;
 const editValue=(i,v)=>num(rot(i)?studio.wrap(v):limit(v,low(i),range(i)));
 // Older local saves and motion files allowed direction offsets up to
 // 540 degrees. Accept those values before expand() folds them into range.
 const validChannel=(x,i)=>Number.isFinite(x)&&(rot(i)?Math.abs(x)<=540:x>=low(i)&&x<=range(i));
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
 const signs=studio.mirrored;
 // Version 1 projects use slots 3, 4 and 5 for idle, walk and sprint.
 // Append further strikes after those slots, retaining every old key.
 const loops=['idle','walk','sprint'];
 const slot=i=>i<3?i:i+loops.length;
 const strike=i=>i<3?i:i>=3+loops.length?i-loops.length:-1;
 const table={},counts={},defaults={},lanes=['source','steel','steps','counter'];
 const previous=Parts.front.variant;
 try{
   for(const v of Object.keys(heroNames)){
     Parts.front.variant=v;const spec=table[v]={};counts[v]={};defaults[v]={};
     for(const j of v==='classic'?[0,1,2]:[v==='silver'?0:v==='billy'?1:2]){
       counts[v][j]=Hero.stages[j].length;
       for(const s of Hero.stages[j]){
         spec[s.kind]=[s.frames,s.kind==='fire'];
         if(s.kind==='fire')continue;
         const item=defaults[v][s.kind]={};
         for(const lane of lanes){
           const src=Hero.sourceKeys(s.kind,lane);
           if(src)item[lane]=src.map(([f,...data])=>({f,data,e:v==='manato'?4:0,v:studio.blank.slice()}));
         }
         if(s.kind===Hero.stages[j][0].kind){
           const joined=studio.takeKey(s.kind,true);
           spec[joined]=spec[s.kind];
           defaults[v][joined]=item; // immutable presets, copied on first edit
         }
       }
       for(const [i,key] of loops.entries())spec[key+j]=[i?20:60,true];
     }
   }
 }finally{Parts.front.variant=previous}
 function validate(v,data,legacy=true){
   const check=test=>{if(!test)throw Error('动作格式或帧数不匹配')};
   check(data&&typeof data==='object'&&!Array.isArray(data)&&Object.hasOwn(table,v));
   const out={};
   for(const [storage,config] of Object.entries(data)){
     const key=storage.replace(/@[0-7]$/,'');
     check(Object.hasOwn(table[v],key)&&config&&typeof config==='object'&&!Array.isArray(config));
     const [count,loop]=table[v][key],obj=out[storage]={};
     if(Object.hasOwn(config,'holds')){
       const a=config.holds;
       check(Array.isArray(a)&&a.length<=(key==='fire'?0:512)&&a.every((at,i)=>Number.isFinite(at)&&at>=0&&at<=count+i-(loop?1:.01)));
       obj.holds=a.slice();
     }
     const n=count+(obj.holds?.length||0);
     for(const [track,list] of Object.entries(config)){
       if(track==='holds')continue;
       const lane=track.replace(/@[0-7]$/,'');
       if(lane==='plain'){check(!loop&&typeof list==='boolean');obj[track]=list;continue}
       if(lane==='depth'){
         check(Array.isArray(list)&&list.length<=n+1);
         let prev=-1;
         obj[track]=list.map(k=>{
           check(k&&valid(k.f,n+(loop?0:1))&&k.f>prev);
           const row={f:prev=k.f};
           for(const hand of ['main','off'])if(Object.hasOwn(k,hand)){
             check(['auto','front','behindHead','behindBody'].includes(k[hand]));
             row[hand]=k[hand];
           }
           check(row.main||row.off);return row;
         });
         continue;
       }
       const src=lanes.includes(lane)&&defaults[v][key]?.[lane];
       const end=src&&studio.project(obj,src.at(-1).f);
       check((!!src||track==='all'||/^[0-7]$/.test(track))&&Array.isArray(list)&&list.length<=1500);
       if(src)check(list.length>=2&&list[0].f===0&&list.at(-1).f===end);
       let last=loop||src?-1:0;
       obj[track]=list.map(k=>{
         check(k&&Number.isFinite(k.f)&&k.f>=0&&k.f<=(src?end:loop?n-1:n-.01)+1e-6&&k.f-last>.0099&&valid(k.e,src&&v==='manato'?5:4)&&Array.isArray(k.v)&&[14,18,20].includes(k.v.length)&&k.v.every(validChannel));
         const key={f:k.f,e:k.e,v:studio.expand(k.v)};
         if(k.generated!=null){
           check(Number.isInteger(k.generated)&&k.generated>=1&&k.generated<=obj.holds?.length);
           key.generated=k.generated;
         }
         if(src){
           check(Array.isArray(k.data)&&k.data.length===src[0].data.length&&k.data.every(x=>Number.isFinite(x)&&Math.abs(x)<=2160));
           key.data=k.data.slice();
         }
         if(k.e===3){
           check(Array.isArray(k.c)&&k.c.length===4&&k.c.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
           key.c=k.c.slice();
         }
         last=k.f;return key;
       });
       if(src)check(!obj[track][0].generated&&!obj[track].at(-1).generated);
     }
   }
   // Before the two takes were split both openers read the same tracks.
   // Copy once, including independent direction clocks and their layers.
   if(legacy)for(const [storage,cfg] of Object.entries(out)){
     const kind=storage.replace(/@[0-7]$/,''),joined=studio.takeKey(kind,true);
     if(Object.hasOwn(table[v],joined))out[joined+storage.slice(kind.length)]??=clone(cfg);
   }
   return out;
 }
 function checkedSets(input,legacy=input.openings!==1){
   return Object.fromEntries(Object.keys(table).map(v=>[v,validate(v,input[v]||{},legacy)]));
 }
 let savedNote='动作已存本机',savedData=null,historyId='',beforeId='',unreadable=false;
 try{
   savedData=localStorage.getItem(storeKey);
   if(savedData!==null){
     const data=JSON.parse(savedData);
     if(!data||typeof data!=='object'||Array.isArray(data)||
        (Object.keys(data).length&&!Object.keys(table).some(v=>Object.hasOwn(data,v))))throw Error('动作数据不完整');
     studio.sets=checkedSets(data);
     if(typeof data.historyId==='string')historyId=data.historyId;
     if(typeof data.beforeId==='string')beforeId=data.beforeId;
   }
 }catch{savedNote='动作未载入';unreadable=true}
 let w=weapon,m=0,d=dir,f=0,shared=true,playing=false,base=false,showBones=true,ghost=false,zoom=0,mark=-1;
 const scopeKey=storeKey+'.scope';
 try{shared=localStorage.getItem(scopeKey)!=='local'}catch{}
 function rememberScope(){try{localStorage.setItem(scopeKey,shared?'all':'local')}catch{}}
 let poseNow,points=[],rulerX,unit,ox,oy,grabbing=null,sliding=null,clip=null,counter=0,stamp=0,dirty=false;
 let active=false,bound=null,request=0;
 const stack=[],redo=[],fields={},rows={},thumbs=[];
 let fromLast=false;
 const attacking=()=>strike(m)>=0;
 const guns=()=>who==='billy',firing=()=>guns()&&attacking(),melee=()=>!guns()&&attacking();
 const clipFor=(s,i=d)=>studio.clip(s,shared?null:i,fromLast&&s.kind===Hero.stages[w][0].kind);
 const seq=()=>clipFor(Hero.stages[w][strike(m)]);
 const kname=()=>attacking()?studio.takeKey(seq().kind,m===0&&fromLast):loops[m-3]+w;
 const library=()=>studio.sets[who],scope=()=>shared?'all':String(d);
 const scoped=(name,i=d)=>name+'@'+i,sourceName=name=>shared?name:scoped(name);
 const currentName=()=>!shared&&library()[scoped(kname())]?scoped(kname()):kname();
 const cur=()=>library()[currentName()]||{},ownAction=()=>library()[currentName()]??={};
 const plain=()=>cur()[sourceName('plain')]??cur().plain;
 const duration=()=>attacking()?seq().frames:(m===3?60:20)+(cur().holds?.length||0),last=()=>duration()-(melee()?0:1);
 const hz=()=>attacking()||m===3?60:guns()||who==='manato'?Hero.manatoRate(+(m===5))*20:who==='silver'?Hero.silverRate(+(m===5))*20:m===5?80:60;
 let layer='offset',part='source';
 const hasSource=()=>melee()&&!plain();
 const original=()=>layer==='source'&&hasSource();
 const partKey=()=>defaults[who][kname()]?.[part]?part:'source';
 const preset=()=>timedPreset(defaults[who][kname()]?.[partKey()]);
 const rawKey=()=>sourceName(partKey());
 const originals=()=>base?preset():cur()[rawKey()]||cur()[partKey()]||preset();
 const edits=()=>cur()[scope()]||[];
 const track=()=>original()?originals():edits(),here=()=>track().find(k=>k.f===f);
 const enabled=()=>!base&&!playing&&(original()?f<=preset().at(-1).f:!melee()||f>0&&f<duration());
 const sign=i=>(original()||shared)&&signs.has(i)?studio.side(d):1;
 const channelAt=(list,time,n,source)=>studio.evaluate(cur(),list,time,(keys,t,end)=>source?
   Hero.sourceJoints(keys,t):melee()?studio.sample(keys,t,end).slice():studio.loop({[d]:keys},d,t,end).slice(),n);
 const nativeAt=(list,time)=>studio.evaluate(cur(),list,time,Hero.sourceValue,duration());
 const offsets=()=>channelAt(track(),f,duration(),original());
 const live=()=>offsets().map((v,i)=>num(v*sign(i)));
 const on=(name,yes)=>{$(name).classList.toggle('on',!!yes);$(name).setAttribute('aria-pressed',String(!!yes))};
 const name=i=>guns()?'交替射击':who==='silver'?['反手横斩','正手突刺','落雷斩'][i]:Hero.stages[w][i].name;
 const called=()=>guns()?'双枪':who==='manato'?'大剑':who==='silver'?'单手剑':loadout[w];
 const edited=v=>!!v&&Object.values(v).some(t=>t===true||t?.length);
 const localEdits=(key,i)=>!!(library()[scoped(key,i)]||library()[key]?.[i]?.length||
   [...lanes,'plain','depth'].some(lane=>library()[key]?.[scoped(lane,i)]!=null));
 const changedAction=key=>edited(library()[key])||thumbs.some((_,i)=>!!library()[scoped(key,i)]);
 function button(box,title,fn){
   const b=document.createElement('button');b.textContent=title;b.onclick=fn;$(box).append(b);return b;
 }
 function snapshot(sets=clone(studio.sets)){return {sets,who,w,m,d,f,shared,part,layer,fromLast,joinPreview}}
 function remember(){
   stack.push(JSON.stringify(snapshot(studio.sets)));redo.length=0;trimHistory(stack,redo);
   historyDirty=dirty=true;
 }
 function invalidate(){Hero.invalidatePose();demoCache.length=0}
 function write(){
   if(!dirty)return;
   dirty=false;invalidate();
   try{
     const next=historyDirty?nextHistoryId():historyId;
     storeMotion(studio.sets,next);
     if(historyDirty){historyDirty=false;storeHistory(next)}
   }catch(err){savedNote=storageWarning(err)}
 }
 function restore(s){
   pause();base=false;mark=-1;studio.sets=s.sets;
   if(who!==s.who)choose(s.who,s.d);
   if(s.who==='classic'&&weapon!==s.w)changeWeapon(s.w);
   fromLast=!guns()&&s.fromLast===true;joinPreview=s.joinPreview!==false;
   w=weapon;bound=who;m=s.m;d=dir=s.d;shared=s.shared;rememberScope();f=limit(s.f,0,last());
   layer=s.layer==='source'?'source':'offset';part=lanes.includes(s.part)?s.part:'source';
   weaponMenu();render();
 }
 function history(a,b){
   if(!a.length||grabbing||sliding||loadingBackup)return;
   b.push(JSON.stringify(snapshot(studio.sets)));
   const previous=JSON.parse(a.pop());
   trimHistory(b,a);historyDirty=dirty=true;
   restore(previous);
 }
 function ownTrack(inserting=false){
   const section=ownAction();
   const keys=original()?(section[rawKey()]??=clone(originals())):(section[scope()]??=[]);
   if(!inserting&&section.holds?.length){
     for(const k of keys)delete k.generated;
     studio.originals.delete(keys);
   }
   return keys;
 }
 function keyAt(){
   const list=ownTrack();
   let k=here();
   if(!k){
     const prev=list.filter(r=>r.f<f).at(-1);
     k={f,v:offsets(),e:prev?.e??0};
     if(k.e===3)k.c=prev.c.slice();
     if(original())k.data=Hero.sourceValue(list,f);
     list.push(k);list.sort((a,b)=>a.f-b.f);
   }
   return k;
 }
 const firstPose=()=>attacking()?Math.round(seq().contacts[0][0]):0;
 function select(which){
   pause();m=which;if(m===0)fromLast=false;
   f=firstPose();mark=-1;base=false;render();
 }
 function weaponMenu(){
   const count=Hero.stages[w].length;
   if($('moves').children.length!==count){
     $('moves').replaceChildren();
     for(let i=0;i<count;i++)button('moves','',()=>select(slot(i)));
   }
   $('weapon').replaceChildren();
   for(const j of who==='classic'?[0,1,2]:[weapon]){
     const o=document.createElement('option');o.value=j;o.textContent=who==='classic'?loadout[j]:called();$('weapon').append(o);
   }
   $('weapon').value=weapon;$('weapon').disabled=who!=='classic';
 }
 $('weapon').onchange=()=>{changeWeapon(+$('weapon').value);sync()};
 for(const [i,label] of moves.entries())button('steps',label,()=>select(i+3));
 for(const i of [5,6,7,4,-1,0,3,2,1]){
   if(i<0){const cross=document.createElement('div');cross.textContent='⌖';$('directions').append(cross);continue}
   const b=button('directions','',()=>{pause();d=dir=i;mark=-1;f=Math.min(f,last());render()});
   b.title=labels[i];b.dataset.facing=i;b.innerHTML='<canvas width="76" height="76"></canvas><span>'+labels[i]+'</span>';thumbs[i]=b;
 }
 ids.forEach((i,j)=>{
   const line=document.createElement('div');line.className='mLine';
   line.style.setProperty('--point',colors[i>=10?2:i>=5?1:0]);
   line.innerHTML='<label for="mV'+i+'">'+names[j]+'</label>';
   for(const a of rot(i)?[i]:[i,i+1]){
     const input=document.createElement('input');input.type='number';input.min=-range(a);input.max=range(a);input.step=.1;input.id='mV'+a;
     input.setAttribute('aria-label',names[j]+(rot(a)?'':i===a?' X':' Y'));
     input.onfocus=()=>{mark=i;draw()};
     input.oninput=()=>{
       if(!enabled()||!Number.isFinite(input.valueAsNumber))return;
       if(!input.dataset.open){remember();input.dataset.open='1'}
       keyAt().v[a]=editValue(a,input.valueAsNumber*sign(a));dirty=true;render();
     };
     input.onblur=()=>{delete input.dataset.open;input.value=live()[a]};
     line.append(input);fields[a]=input;
   }
   if(rot(i)){const degrees=document.createElement('small');degrees.textContent='度';line.append(degrees)}
   $('fields').append(line);rows[i]=line;
 });
 $('undo').onclick=()=>history(stack,redo);$('redo').onclick=()=>history(redo,stack);
 function chooseScope(all){
   pause();mark=-1;shared=all;rememberScope();base=false;f=Math.min(f,last());invalidate();render();
 }
 $('all').onclick=()=>chooseScope(true);$('local').onclick=()=>chooseScope(false);
 $('key').onclick=()=>{if(enabled()&&!here()){remember();keyAt();render()}};
 /*TRACKS*/
 /*WEAPON*/
 /*INSERT*/
 $('plain').onclick=()=>{if(!melee())return;pause();base=false;remember();ownAction()[sourceName('plain')]=!plain();render()};
 $('reset').onclick=()=>{
   pause();remember();
   const name=kname(),store=library();
   if(shared){
     delete store[name];for(let i=0;i<8;i++)delete store[scoped(name,i)];
   }else{
     delete store[scoped(name)];
     if(store[name]){
       delete store[name][d];
       for(const lane of [...lanes,'plain','depth'])delete store[name][scoped(lane)];
     }
   }
   base=false;f=Math.min(f,last());render();
   message(m===0&&!guns()?'已还原'+takeLabel()+(shared?'':' · '+labels[d])+'，另一套起手未改动':shared?'已还原当前动作，可撤销':'已还原'+labels[d]+'，其余方向保持原样');
 };
 $('original').onclick=()=>{base=!base;invalidate();render();invalidate()};
 $('bones').onclick=()=>{showBones=!showBones;render()};$('ghost').onclick=()=>{ghost=!ghost;render()};
 $('plus').onclick=()=>{zoom=limit(unit+1,2,28);render()};$('minus').onclick=()=>{zoom=limit(unit-1,2,28);render()};
 $('zoom').onclick=()=>{zoom=0;render()};
 function pause(){playing=false;chainPlaying=false;counter=f;cancelAnimationFrame(request)}
 function go(x){pause();f=limit(tick(x),0,last());render()}
 const shots=['右枪','左枪'].map((label,j)=>button('shots',label,()=>{
   bladeHand=j;mark=j*5+2;go(seq().contacts[j][0]);surface.focus({preventScroll:true});
 }));
 $('prev').onclick=()=>go(f-1);$('next').onclick=()=>go(f+1);
 function playMotion(chain){
   const stop=playing&&(!chain||chainPlaying);
   pause();
   if(!stop){
     chainPlaying=chain;
     if(chain){
       joinPreview=true;
       f=Math.min(f,seq().link);
     }else if(f===last())f=0;
     playing=true;counter=f;stamp=performance.now();request=requestAnimationFrame(loop);
   }
   render();
 }
 $('play').onclick=()=>playMotion(false);
 $('chain').onclick=()=>{if(melee())playMotion(true)};
 function loop(t){
   if(!active||host.hidden||!playing)return;
   counter+=Math.min(.08,(t-stamp)/1000)*hz()*+$('speed').value;
   const old=m;
   if(chainPlaying&&melee()){
     while(counter>=seq().link){
       counter-=seq().link;m=slot(neighbour(1));mark=-1;
       if(m===0)fromLast=true;
     }
   }else counter%=last()+1;
   const n=Math.floor(counter);if(f!==n||old!==m){f=n;render()}
   stamp=t;request=requestAnimationFrame(loop);
 }
 function sample(i=d,t=f){
   if(firing())return gunFrame(i,t);
   if(attacking())return joinSample(i,t);
   return {d:i,head:i,travel:i,weapon:w,t:t/hz(),u:m===3?0:t/duration(),act:m===3?'idle':'run',sprint:m===5?1:0};
 }
 /*CANVAS*/
 /*JOINS*/
 function draw(){
   const [c,W,H]=canvas('scene');
   if(!W||!H)return;
   // Reserve the complete airborne frame and keep a fixed ground origin.
   // Animated joints and pointer hit tests share this transform.
   // A linked preview shares one ground line and magnification across
   // the landing and the next wind-up, even while stepping by hand.
   const high=attacking(),flight=high&&(seq().kind==='vault'||who==='manato'&&(m===0||joinPreview));
   const unitH=guns()?48:flight?Hero.H:high?(who==='manato'?65:58):who==='manato'?43:37;
   const unitW=guns()?56:flight?Hero.W:high?76:who==='manato'?45:38;
   unit=zoom||limit(Math.floor(Math.min((W-18)/unitW,(H-68)/unitH)),2,20);
   const baseline=guns()?16:flight?Hero.B-Hero.H*.5:high?13:who==='manato'?16:13;
   ox=Math.round(W*.5);oy=Math.round(H*.5+unit*baseline);$('zoom').textContent=unit+'×';
   if(unit>=5){
     for(let x=ox%unit;x<W;x+=unit)line(c,x+.5,0,x+.5,H,'#2634520d');
     for(let y=oy%unit;y<H;y+=unit)line(c,0,y+.5,W,y+.5,'#2634520d');
   }
   const guide=ox+(who==='silver'&&d===2?unit*.5:0);
   line(c,0,oy+.5,W,oy+.5,'#36436a35');line(c,Math.floor(guide)+.5,0,Math.floor(guide)+.5,H,'#36436a20');
   c.fillStyle='#2830511e';c.beginPath();c.ellipse(guide,oy,10*unit,1.8*unit,0,0,Math.PI*2);c.fill();
   if(ghost)for(let delta of [-2,2]){
     const n=melee()?f+delta:(f+delta+duration())%duration();
     if(n>=0&&n<=last()){c.globalAlpha=.19;Hero.draw(c,ox,oy,sample(d,n),unit)}
   }
   c.globalAlpha=1;
   const p=sample(),effects=melee()&&!showBones&&!ghost;
   if(effects&&w<=1)Hero.volt(c,ox,oy,p,unit,false);
   poseNow=Hero.draw(c,ox,oy,{...p,showEdge:effects},unit);
   if(effects&&w<=1)Hero.volt(c,ox,oy,p,unit,true);
   const bone=name=>poseNow.bones.find(a=>a[2]===name)?.[1];
   points=[];
   for(let j=0;j<2;j++){
     const a=bone('forearm'+(j+1)),e=bone('upperArm'+(j+1)),row=poseNow.pair[j];
     if(!a||!e)continue;
     const blade=poseNow.blades[j];
     if(blade&&poseNow.drawn!==false){
       points.push({i:j*5+2,pos:blade.tip,root:blade.root,j,blade});
       if(!guns()&&blade.length*blade.scale*unit>46)points.push({i:15+j*2,pos:bladePoint(blade,.64),j,blade});
     }
     if(j!==1||poseNow.two<.997)points.push({i:j*5,pos:a,j});
     points.push({i:j*5+3,pos:e,j});
   }
   points.push({i:10,pos:bone('root')},{i:12,pos:bone('neck')});
   if(showBones){
     for(const [a,b,k] of poseNow.bones){
       if(!/^(forearm|upperArm|spine|neck|shoulder|root|haft|edge|thigh|shin|pelvis)/.test(k))continue;
       const color=/^(thigh|shin|pelvis)/.test(k)?'#7784a0':/2$/.test(k)?colors[1]:/1$/.test(k)?colors[0]:
         k==='edge'?(w===1&&a[0]===poseNow.pair[1][0]&&a[1]===poseNow.pair[1][1]?colors[1]:colors[0]):colors[2];
       const blade=k==='edge'&&poseNow.blades.find(item=>item.root===a);
       if(blade&&!guns())plotBlade(c,blade,color);
       else{plot(c,a,b,'#ffffffba',3.5);plot(c,a,b,color,1.6)}
     }
     // Fixed shoulder pivots: smaller solid dots, separate from the
     // hollow draggable elbow/wrist handles. Use the live arm roots.
     if(guns())for(let j=0;j<2;j++){
       const shoulder=bone('shoulder'+(j+1));
       if(!shoulder)continue;
       const x=ox+shoulder[0]*unit,y=oy+shoulder[1]*unit;
       c.beginPath();c.arc(x,y,Math.min(3.1,unit*.29),0,2*Math.PI);
       c.fillStyle=colors[j];c.fill();
       c.strokeStyle='#fff';c.lineWidth=1;c.stroke();
     }
     for(const v of points){
       const x=ox+v.pos[0]*unit,y=oy+v.pos[1]*unit,col=colors[v.j??(v.i>=10?2:v.i>=5?1:0)];
       const r=mark===v.i?6:4.3;
       c.lineWidth=2;c.fillStyle=mark===v.i?col:'#fff';c.strokeStyle=col;
       c.beginPath();
       if(rot(v.i)){c.moveTo(x,y-r-2);c.lineTo(x+r+2,y);c.lineTo(x,y+r+2);c.lineTo(x-r-2,y);c.closePath()}
       else if(v.i>=14)c.rect(x-r,y-r,r*2,r*2);
       else c.arc(x,y,r,0,Math.PI*2);
       c.fill();c.stroke();
     }
   }
   $('phase').textContent=base?'原动作':!high?'循环':guns()?gunPhase():f===0||f===duration()?'站姿':seq().contacts.some(h=>h[0]===f)?'接触帧':plain()?'站姿起稿':p.phase;
   for(let i=0;i<8;i++){
     const ctx=thumbs[i].querySelector('canvas').getContext('2d');ctx.clearRect(0,0,76,76);
     // Keep the figure large enough to read at a glance without cropping
     // the raised blade. Feet stay level across all eight thumbnails.
     if(guns())Hero.draw(ctx,38,60,sample(i),1.30);
     else if(high&&who==='manato')Hero.draw(ctx,38,57,sample(i),1.10);
     else Hero.draw(ctx,38,high?55:65,sample(i),high?1.32:1.68);
     thumbs[i].classList.toggle('on',d===i);
     const own=localEdits(kname(),i);
     thumbs[i].classList.toggle('custom',own);
     thumbs[i].title=labels[i]+(own?' · 有独立修改':'');
   }
 }
 function gunPhase(){
   const left=seq().contacts[1][0],hand=f<left?'右枪':'左枪',t=f<left?f:f-left;
   return hand+(t<1?'开火':t<4?'后坐':'回稳');
 }
 function timeline(){
   const [c,W,H]=canvas('ruler'),n=last(),xp=i=>12+(W-24)*i/n;
   rulerX=xp;const y=H-16;
   c.font='11px Segoe UI';c.textAlign='center';
   const step=(W-24)/n<5?10:5;
   for(let i=0;i<=n;i++){
     const x=Math.round(xp(i))+.5,isBig=i%step===0;
     line(c,x,isBig?20:27,x,H-3,isBig?'#dedee4':'#ebebee');
     if(i===n||isBig&&i<n-2){c.fillStyle='#70737c';c.fillText(i,x,14)}
   }
   line(c,11,y,W-11,y,original()?'#d1d3d9':'#9cdacf');
   if(!base)paintInserts(c,xp,H);
   if(attacking()){
     for(const [t] of seq().contacts){
       const x=xp(t);line(c,x,23,x,H-3,'#fe9d6373',1.5);
       c.fillStyle='#ff8027';c.beginPath();c.moveTo(x-5,21);c.lineTo(x+5,21);c.lineTo(x,29);c.fill();
     }
     if(melee())paintJoins(c,xp,H);
     if(melee()&&(!plain()||base)){
       const keys=originals();line(c,12,37,xp(keys.at(-1).f),37,'#ccd3df');
       for(const k of keys){
         const selected=!base&&original()&&k.f===f;
         c.fillStyle=selected?'#1775f6':original()?'#576989':'#909aaa';
         c.beginPath();c.arc(xp(k.f),37,selected?5.6:original()?4:3.4,0,Math.PI*2);c.fill();
         c.strokeStyle='#fff';c.lineWidth=1;c.stroke();
       }
     }
   }
   if(!base)for(const r of edits()){
     c.save();c.translate(xp(r.f),y);c.rotate(Math.PI/4);c.fillStyle=r.f===f&&!original()?'#1775f6':'#00b59a';c.fillRect(-4.5,-4.5,9,9);c.restore();
   }
   paintDepth(c,xp);
   const x=xp(f);line(c,x,19,x,H-2,'#1874ef',1.5);c.fillStyle='#1874ef';c.fillRect(x-3.5,H-7,7,6);
 }
 function render(){
   if(!active||host.hidden||panel.hidden)return;
   if(grabbing?.changed||sliding?.changed)dirty=true;
   write();studio.bypass=base;studio.sharedPreview=shared;
   try{draw()}finally{studio.bypass=false;studio.sharedPreview=false}
   timeline();
   if(!poseNow)return;
   el('state').textContent=savedNote;el('state').classList.toggle('warn',savedNote!=='动作已存本机');
   el('state').title='换设备请导出动作备份，包含当前动作和可用的撤销、重做记录。像素部件请单独导出。';
   reportHistory();
   $('name').textContent=called()+'  /  '+(attacking()?name(strike(m)):moves[m-3]);
   $('face').textContent=labels[d];
   const k=here(),locked=!enabled(),v=live(),fmt=x=>String(x).padStart(2,'0');
   $('time').textContent=fmt(f)+' / '+fmt(last());$('clock').textContent=Math.round(hz())+' 帧 / 秒';
   $('play').textContent=playing?'暂停':'播放';
   $('play').title=playing?'暂停 (空格)':melee()?'单段播放，保留收刀 (空格)':'循环播放 (空格)';
   on('chain',chainPlaying);$('chain').textContent=chainPlaying?'连播中':'连播';
   $('insert').hidden=firing();$('insert').disabled=!canInsert();
   $('key').disabled=locked||!!k;$('delete').disabled=locked||!k||fixed(k);$('key').textContent=k&&!base?'已打帧':'加关键帧';
   $('copy').disabled=base;$('paste').disabled=locked||!canPaste();
   $('plain').hidden=!melee();$('plain').disabled=base;$('plain').textContent=plain()?'恢复原动作底稿':'从站姿起稿';
   $('reset').disabled=!(shared?changedAction(kname()):localEdits(kname(),d))||base;
   $('reset').textContent=m===0&&!guns()?'还原'+takeLabel()+' · '+(shared?'全部方向':labels[d]):
     shared?'还原动作（全部方向）':'还原当前方向 · '+labels[d];
   $('undo').disabled=!stack.length;$('redo').disabled=!redo.length;
   $('plus').disabled=unit===28;$('minus').disabled=unit===2;
   $('count').textContent=base?'查看原动作':track().length+' 个关键帧';
   $('scope').textContent=shared?'左右镜像同步，正背面可单独修正。':'只调整'+labels[d]+'，叠加在共用轨道上。';
   const pointer=guns()?'枪口':'剑尖';
   surface.setAttribute('aria-label','拖动关节或'+pointer+'调整姿势');
   $('tip').textContent=base?'正在对比原动作':playing?'空格暂停  ·  ← → 逐帧检查':locked?'首尾固定，选择中间帧编辑':showBones?(hasSource()?'点灰色圆点编辑原始帧  ·  K 添加修正帧':'拖动关节或'+pointer+'  ·  K 加关键帧  ·  空格播放'):'按 B 显示骨架';
   $('rule').textContent=guns()?'主手为右手，副手为左手。拖动枪口调指向，按住 Shift 拖动调长度。':poseNow.two>.997?'双手合握，副腕跟随刀柄。可调主腕、刃角和双肘。':poseNow.drawn===false?'剑在鞘内，出鞘后可以调整刃角。':'拖动或输入数值自动打帧。向右、向下为正，剑尖绕手腕旋转。';
   on('all',shared);on('local',!shared);on('bones',showBones);on('original',base);on('ghost',ghost);
   for(const item of all('#motionPanel .attacks'))item.hidden=!melee();
   $('shots').hidden=!firing();
   if(firing())shots.forEach((b,j)=>{
     const at=seq().contacts[j][0],title=(j?'左枪':'右枪')+' · '+fmt(at);
     if(b.textContent!==title)b.textContent=title;
     b.classList.toggle('on',f===at);
   });
   showTracks(k,locked);showJoins();showBlade(v,locked);
   for(const [i,a] of Hero.stages[w].entries()){
     const b=$('moves').children[i];
     const html='<span>0'+(i+1)+'</span>'+name(i)+'<small>'+clipFor(a).frames+' f</small>';
     if(b.innerHTML!==html)b.innerHTML=html;
     b.classList.toggle('on',m===slot(i));b.classList.toggle('changed',changedAction(a.kind)||i===0&&changedAction(studio.takeKey(a.kind,true)));
   }
   for(const [i,key] of loops.entries()){
     const l=$('steps').children[i];
     l.classList.toggle('on',m===i+3);l.classList.toggle('changed',changedAction(key+w));
   }
   for(const i of ids){rows[i].classList.toggle('selected',mark===i);rows[i].hidden=i===7&&w!==1}
   for(let i=0;i<14;i++){
     if(rot(i))continue;
     const input=fields[i];input.disabled=locked||i===2&&poseNow.drawn===false||i===7&&w!==1||poseNow.two>.997&&(i===5||i===6);
     if(root.activeElement!==input)input.value=base?0:v[i];
     input.classList.toggle('changed',!base&&!!v[i]);
   }
 }
 /*POINTER*/
 /*BACKUP*/
 function sync(){
   if(!active)return;
   pause();base=false;mark=-1;
   const changed=bound!==who||w!==weapon;
   w=weapon;d=dir;bound=who;
   if(strike(m)>=Hero.stages[w].length)m=0;
   if(changed){fromLast=false;f=firstPose()}
   weaponMenu();render();
 }
 for(const btn of all('#heros button'))btn.addEventListener('click',sync);
 function switchTo(next){
   if(next===active)return;
   finish();compare(false);el('menu').hidden=true;pause();active=next;
   host.classList.toggle('animating',active);
   panel.hidden=!active;el('showMotion').classList.toggle('on',active);el('showArt').classList.toggle('on',!active);
   el('toGame').lastChild.nodeValue=active?'应用到战斗':'回到战斗';
   if(active){sync();surface.focus({preventScroll:true})}
   else{
     base=false;invalidate();
     const part=id===getHead(dir)||!Object.hasOwn(db[who],id)||!visibleParts(dir).has(id)?null:id;
     choose(who,d,part);status();layout();previewDraw();board.focus({preventScroll:true});
   }
 }
 el('showMotion').onclick=()=>switchTo(true);
 el('showArt').onclick=()=>switchTo(false);
 function toBattle(){
   const move=strike(m);
   const hand=firing()&&f>=seq().contacts[1][0]?1:0;
   closeStudio(true);
   if(move>=0&&!Duel.ended){
     if(guns())return BillyFire.preview(d,hand);
     Object.assign(hero,{d,head:d,aim:d,bearing:d});refreshPose(hero);
     launch(d,move,joinEntry(d));update(0);
   }
 }
 function keydown(e){
   if(loadingBackup){e.preventDefault();return}
   if(updateCurve.keydown(e))return;
   if(dialKey(e)||dialDrag)return;
   const key=e.code,ctrl=e.ctrlKey||e.metaKey,tag=root.activeElement?.tagName;
   if(ctrl&&key==='Enter'){e.preventDefault();if(!e.repeat)toBattle();return}
   if(ctrl&&key==='KeyS'){e.preventDefault();if(!e.repeat)$('save').click();return}
   if(tag==='INPUT'||tag==='SELECT'){
     if(key==='Escape'&&root.activeElement===$('frame'))$('frame').value=f;
     if(key==='Escape'||key==='Enter'){root.activeElement.blur();surface.focus({preventScroll:true})}
     return;
   }
   if(key==='Tab')return;
   if(key==='Escape'){if(playing){pause();render()}else closeStudio(false);return}
   if(grabbing||sliding)return;
   const target=ctrl?{KeyZ:e.shiftKey?'redo':'undo',KeyY:'redo'}[key]:
     {Space:'play',KeyB:'bones',ArrowLeft:'prev',ArrowRight:'next',BracketLeft:'before',BracketRight:'after',KeyK:'key',Insert:'insert',Delete:'delete',Backspace:'delete'}[key];
   if(target){e.preventDefault();if(!e.repeat||key.startsWith('Arrow'))$(target).click()}
 }
 const resize=new ResizeObserver(()=>render());resize.observe(surface);resize.observe(strip);
 return {get active(){return active},sync,keydown,toBattle,leave(){
   pause();write();base=false;invalidate();grabbing=sliding=null;
 }};
})();
