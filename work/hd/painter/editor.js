// In-game pixel editor. The same mutable arrays are used by the game and the editor.
const host=document.createElement('div');
host.id='pixelStudio';host.hidden=true;
const shell=document.querySelector('main'),rail=document.getElementById('rail');
shell.append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML=/*VIEW*/;
const el=id=>root.getElementById(id), all=sel=>[...root.querySelectorAll(sel)];
el('chevron').innerHTML=uiGlyph('right');
function studioHeader(){
 const view=host.classList.contains('animating')?'motion':'paint';
 shell.dataset.studio=view;
 const button=document.getElementById(view+'Open');
 el('viewName').textContent=button.textContent;
 el('viewIcon').innerHTML=button.querySelector('i').innerHTML;
 refreshView();
}
const icons={
 motion:'M8 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM20 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM14 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM8 5.5l8 2M17 10l-4 7',
 resize:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M5 19 19 5',
 close:'M6 6l12 12M6 18 18 6',
 undo:'M9 4 4 9l5 5M4 9h10a6 6 0 0 1 0 12h-3',
 redo:'m15 4 5 5-5 5m5-5H10a6 6 0 0 0 0 12h3',
 pen:'M4 16 3 21l5-1L21 7l-4-4zM14 6l4 4',
 erase:'M4 16a2 2 0 0 1 0-3l10-10 7 7L10 21H9zM9 8l7 7M10 21h11',
 bucket:'m3 13 9-9 8 8-9 9H10zM5 2l7 7M4 13h15m1 3q-4 5 0 5t0-5',
 pick:'m15 10 5-5a2 2 0 1 0-3-3l-5 5m-3-2 10 10M16 12l-8 8H4v-4l8-8M4 20l-1 1',
 line:'M7 17 17 7M3 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 select:'M3 7V3h4m4 0h2m4 0h4v4m0 4v2m0 4v4h-4m-4 0h-2m-4 0H3v-4m0-4v-2',
 grid:'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
 axis:'M12 2v20M6 8H3v8h3M18 8h3v8h-3',mirror:'M12 2v3m0 4v6m0 4v3M8 5v14H2zm8 0v14h6z',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',down:'m6 9 6 6 6-6',play:'M5 3v18l15-9z',
 upfile:'M12 15V3M7 8l5-5 5 5M4 14v6h16v-6',downfile:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 pic:'M3 4h18v16H3zM4 18l7-7 4 4 3-3 3 3M7 8h1',
 compare:'M12 2v20M8 5H3v14h5m8 0h5V5h-5',
 restore:'M3 10a9 9 0 1 1 1.5 7M3 4v6h6',bg:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M12 2v20M15 6v12m3-10v8'
};
for(const i of all('[data-g]')){
 i.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i.dataset.g]+'"/></svg>';
 const b=i.closest('button');if(b?.title)b.setAttribute('aria-label',b.title);
}
const partSlots=prefix=>Object.fromEntries(Object.entries(Parts).filter(([k])=>k.startsWith(prefix)).map(([k,p])=>[k,p.v]));
const db={billy:partSlots('b_'),manato:partSlots('m_'),silver:Wardrobe.silver,classic:Wardrobe.classic};
const base=JSON.parse(JSON.stringify(db));
// Geometry is character-specific too: the silver and brown outfits share slot names.
const source=Object.fromEntries(Object.entries(Parts).map(([k,{w,h,p}])=>[k,{w,h,p:p.slice()}]));
const shapes=Object.fromEntries(Object.entries(db).map(([v,map])=>[v,Object.fromEntries(Object.keys(map).map(k=>[k,source[k]]))]));
const sameShape=(a,b)=>a.w===b.w&&a.h===b.h&&a.p[0]===b.p[0]&&a.p[1]===b.p[1];
const maxSize=32;
function bindShape(v,k){
 const shape=shapes[v][k];
 Object.assign(Parts[k],shape,{customSize:!sameShape(shape,source[k])});
}
Wardrobe.bindShapes(bindShape);
const storageKey='project-pixelz.sprites.v1', BLACK=0x1000000;
const board=el('board'),view=el('view'),preview=el('preview'),heroNames={billy:'比利',manato:'狛野真斗',silver:'安比',classic:'棕发剑士'};
const dirLabels=['正右','右下','正面','左下','正左','左上','背面','右上'],dirOrder=[4,3,2,1,0,7,6,5];
const partsByDir=new Map(),minmax=(n,a,b)=>Math.max(a,Math.min(n,b));
const libraries={hero:{hist:[],future:[]},scene:{hist:[],future:[],id:'maple-gold'}};
let {hist,future}=libraries.hero;
const hex=c=>(c&0xffffff).toString(16).padStart(6,'0').toUpperCase(),color=c=>'#'+hex(c);
const different=(a,b)=>a.length!==b.length||a.some((c,i)=>c!==b[i]);
const changed=(v,k)=>!sameShape(shapes[v][k],source[k])||different(db[v][k],base[v][k]);
let who='manato',dir=1,id='m_threeRight',brush='pen',ink=0xda3742,grid=true,axis=false,mirror=false,filter='pose',action='idle',bg=0;
let zoomBy=0,cell=1,hover=null,box=null,stroke=null,comparing=false,timer=0,lastPose,lastScale,frame,clockStart=0;
let pausedBefore=false,saved=true,saveNote='',started=false;
/*SCENERY*/
const part=()=>isScene()?source[id]:Parts[id],current=()=>db[who][id],original=()=>base[who][id];
const mirrorDir=d=>(12-d)%8;
function getHead(d,hero=who){
 if(hero==='billy')return ['b_side','b_three','b_front','b_three','b_side','b_turn','b_back','b_turn'][d];
 return hero==='manato'?['m_profileRight','m_threeRight','m_front','m_angle','m_profile','m_backLeft','m_north','m_back'][d]:
  ['profile','threeRight','front','angle','profile','back','north','back'][d];
}
const isHead=()=>getHead(dir)===id;
const reflect=(d,v=who)=>v==='billy'?d>=3&&d<=5:v!=='manato'&&(d===0||d===5);
const flipped=()=>isHead()&&reflect(dir);
const indexAt=(x,y)=>y*part().w+(flipped()?part().w-1-x:x);
const link=()=>isHead()&&getHead(mirrorDir(dir))!==id?getHead(mirrorDir(dir)):null;
// The 3D model uses only the head atlas. Keep all outfit data in db so
// imports, exports and local saves still include the optional pixel outfit.
const billy3D=()=>who==='billy'&&billyLook.reference;
const billyHeads=new Set(dirOrder.map(d=>getHead(d,'billy')));
const editable=k=>Object.hasOwn(db[who],k)&&(billy3D()?billyHeads.has(k):
 !['m_brush','m_brushEnd','m_sneaker','m_shoe','m_heel'].includes(k));
function message(msg){
 el('toast').textContent=msg;el('toast').hidden=false;clearTimeout(timer);
 timer=setTimeout(()=>el('toast').hidden=true,2300);
}
function status(){
 el('state').textContent=!saved?'仅本次有效':saveNote||'已保存在本机';
 el('state').title=saved?'修改自动保存在当前浏览器，换设备请导出修改记录':'浏览器不允许存储，请通过文件菜单导出修改记录';
 el('state').classList.toggle('warn',!saved||!!saveNote);
}
function pack(forStorage=false){
 if(isScene())return scenes.pack();
 const edits=[];
 for(const v of Object.keys(heroNames))for(const [k,arr] of Object.entries(db[v])){
   const shape=shapes[v][k],resized=!sameShape(shape,source[k]);
   const pixels=[];arr.forEach((c,i)=>{if(c!==(resized?0:base[v][k][i]))pixels.push([i,c])});
   // An empty delta in a local save means the user restored a built-in edit.
   if(resized||pixels.length||(forStorage&&projectParts.has(v+'/'+k)))edits.push({hero:v,id:k,w:shape.w,h:shape.h,p:resized?shape.p:undefined,pixels});
 }
 return {format:'Project-PixelZ/Pixels',version:edits.some(e=>e.p)?2:1,edits};
}
function unpack(data){
 if(isScene())return scenes.unpack(data);
 if(data?.format!=='Project-PixelZ/Pixels'||![1,2].includes(data.version)||!Array.isArray(data.edits)||data.edits.length>450)throw Error('请选择画板导出的 JSON');
 return data.edits.map(({hero:v,id:k,w,h,p,pixels})=>{
   if(typeof v!=='string'||typeof k!=='string'||!Object.hasOwn(heroNames,v)||!Object.hasOwn(db[v],k)||![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=maxSize)||!Array.isArray(pixels)||pixels.length>w*h)throw Error('部件版本或尺寸不一致');
   const resized=data.version===2&&p!==undefined;
   if(resized?(!Array.isArray(p)||p.length!==2||!p.every(n=>Number.isInteger(n)&&Math.abs(n)<=maxSize*2)):(source[k].w!==w||source[k].h!==h))throw Error('文件中的部件尺寸或锚点不匹配');
   const shape=resized?{w,h,p}:source[k],arr=resized?Array(w*h).fill(0):base[v][k].slice();
   for(const [i,c] of pixels){
     if(!Number.isInteger(i)||i<0||i>=w*h||!Number.isInteger(c)||c<0||c>BLACK)throw Error('无效的像素数据');
     arr[i]=c;
   }
   return {v,k,arr,shape};
 });
}
function persist(){
 try{localStorage.setItem(isScene()?scenes.storage:storageKey,JSON.stringify(pack(true)));saved=true;saveNote=''}
 catch{saved=false}
 status();
}
function assign(v,k,arr,shape){
 if(v==='scene'){
   for(let i=0;i<arr.length;i++)db.scene[k][i]=arr[i];
   return
 }
 db[v][k].splice(0,db[v][k].length,...arr);
 if(shape){
   shapes[v][k]=shape;
   if(Parts[k].v===db[v][k])bindShape(v,k);
 }
 if(k==='m_bootSide')Parts[k].editedProfile=changed(v,k);
 if(v==='silver')Parts[k].editedSilver=changed(v,k);
}
// Both sets of edits are relative to the original art. Local edits win per part.
const projectParts=new Set();
for(const {v,k,arr,shape} of unpack(/*PROJECT_PIXELS*/null)){
 projectParts.add(v+'/'+k);
 assign(v,k,arr,shape);
}
try{
 const str=localStorage.getItem(storageKey);
 if(str)for(const {v,k,arr,shape} of unpack(JSON.parse(str)))assign(v,k,arr,shape);
}catch(e){if(e.name==='SecurityError'||e.name==='QuotaExceededError')saved=false;else saveNote='存档不兼容'}
libraries.scene.saved=true;libraries.scene.saveNote='';
try{scenes.restore()}catch(e){
 if(e.name==='SecurityError'||e.name==='QuotaExceededError')libraries.scene.saved=false;
 else libraries.scene.saveNote='场景存档不兼容'
}
Wardrobe.redrawIcons();
status();
function before(refs=[[who,id]]){
 return {who,dir,id,parts:refs.map(([v,k])=>({v,k,old:db[v][k].slice(),oldShape:shapes[v][k]}))};
}
function updateAfter(record){
 if(isScene())for(const p of record.parts)scenes.apply(p.k);
 if(record.parts.some(p=>!sameShape(p.oldShape,p.nextShape))){
   box=hover=null;zoomBy=0;layout();
 }
 persist();syncArt();
}
function commit(record){
 Parts.m_bootSide.editedProfile=changed('manato','m_bootSide');
 for(const {v,k} of record.parts)if(v==='silver')Parts[k].editedSilver=changed(v,k);
 record.parts=record.parts.filter(p=>!sameShape(p.oldShape,shapes[p.v][p.k])||different(p.old,db[p.v][p.k]));
 if(!record.parts.length){redraw();return}
 for(const p of record.parts){p.next=db[p.v][p.k].slice();p.nextShape=shapes[p.v][p.k]}
 hist.push(record);if(hist.length>160)hist.shift();future.length=0;
 updateAfter(record);
}
function historyBack(redo=false){
 if(stroke||comparing)return;
 const record=(redo?future:hist).pop();if(!record)return;
 for(const p of record.parts)assign(p.v,p.k,redo?p.next:p.old,redo?p.nextShape:p.oldShape);
 (redo?hist:future).push(record);
 if(who!==record.who||id!==record.id||dir!==record.dir)choose(record.who,record.dir,record.id);
 box=null;updateAfter(record);
}
function saveBlob(blob,filename){
 const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=filename;a.click();
 setTimeout(()=>URL.revokeObjectURL(href),30000);
}
function outPNG(){
 const {w,h}=part(),c=document.createElement('canvas');c.width=w;c.height=h;
 if(isScene())c.getContext('2d').drawImage(scenes.image(id,current()),0,0);
 else paintPixels(c.getContext('2d'),current(),w,h,1,0,0,flipped());
 const name=isScene()?scenes.entries.get(id).name:heroNames[who]+'-'+pixelPartInfo(who,id).name;
 c.toBlob(b=>saveBlob(b,name+'.png'),'image/png');
}
let readPNG=false;
async function loadFile(file){
 if(!file)return;
 if(file.size>(isScene()?12000000:4000000))throw Error('文件过大');
 const target=who,key=id;
 if(!readPNG){
  const data=JSON.parse(await file.text());
  if(who!==target||stroke)return;
  const patches=unpack(data);
  if(!patches.length)return message('文件没有修改记录');
  const rec=before(patches.map(p=>[p.v,p.k]));
  for(const p of patches)assign(p.v,p.k,p.arr,p.shape);
  commit(rec);message('已载入 '+patches.length+(isScene()?' 件素材':' 个部件')+'，可撤销');return;
 }
 const {w,h}=part(),bitmap=await createImageBitmap(file);
 if(who!==target||id!==key||stroke){bitmap.close();return}
 if(bitmap.width!==w||bitmap.height!==h){bitmap.close();throw Error('需要 '+w+' × '+h+' 像素的 PNG')}
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');g.drawImage(bitmap,0,0);bitmap.close();
 const buf=g.getImageData(0,0,w,h).data,rec=before();
 if(isScene()){
   assign(who,id,scenes.decode(buf));commit(rec);message('已导入素材，可撤销');return
 }
 for(let i=0;i<w*h;i++){
  const j=i*4;current()[indexAt(i%w,Math.floor(i/w))]=buf[j+3]<128?0:((buf[j]<<16|buf[j+1]<<8|buf[j+2])||BLACK);
 }
 commit(rec);message('已导入部件，可撤销');
}
function pickFile(png){
 readPNG=png;const input=el('inputFile');input.value='';input.accept=png?'image/png':'.json';input.click();
}
el('inputFile').onchange=e=>loadFile(e.target.files[0]).catch(e=>message(e instanceof SyntaxError?'文件格式错误':e.message));
el('pngSave').onclick=outPNG;
el('pngRead').onclick=()=>pickFile(true);
el('projectRead').onclick=()=>pickFile(false);
el('projectSave').onclick=()=>saveBlob(new Blob([JSON.stringify(pack())],{type:'application/json'}),isScene()?'Project-PixelZ-场景素材.json':'Project-PixelZ-像素修改.json');
function fileMenu(visible){
 el('menu').hidden=!visible;
 el('file').setAttribute('aria-expanded',String(visible));
}
el('file').onclick=()=>fileMenu(el('menu').hidden);
root.addEventListener('click',e=>{if(!el('file').contains(e.target))fileMenu(false)});
rail.addEventListener('click',()=>fileMenu(false));
el('resetAll').onclick=()=>{
 const scope=isScene()?'全部场景素材':heroNames[who]+'的'+(billy3D()?'所有朝向的头部':'全部部件');
 if(!confirm('还原'+scope+'？可以用撤销恢复。'))return;
 const keys=isScene()?[...scenes.edits.keys()]:billy3D()?[...billyHeads]:Object.keys(db[who]);
 const rec=before(keys.map(k=>[who,k]));
 for(const {v,k} of rec.parts)assign(v,k,base[v][k],source[k]);
 commit(rec);
};
el('restore').onclick=()=>{const rec=before();assign(who,id,original(),source[id]);box=null;commit(rec)};
el('undo').onclick=()=>historyBack();
el('redo').onclick=()=>historyBack(true);

function paintPixels(g,values,w,h,z,offX=0,offY=0,flip=false){
 values.forEach((c,i)=>{
   if(!c)return;
   g.fillStyle=color(c);
   g.fillRect(offX+(flip?w-1-i%w:i%w)*z,offY+Math.floor(i/w)*z,z,z);
 });
}
function thumb(c,v,k,flip=false){
 const {w,h}=shapes[v][k],g=c.getContext('2d'),size=c.width,z=Math.max(1,Math.floor(size/Math.max(w,h)));
 g.clearRect(0,0,size,size);
 paintPixels(g,db[v][k],w,h,z,Math.floor((size-w*z)/2),Math.floor((size-h*z)/2),flip);
}
function card(size,txt){
 const b=document.createElement('button'),c=document.createElement('canvas'),s=document.createElement('span');
 c.width=c.height=size;s.textContent=txt;b.append(c,s);return b;
}
function marks(selector,prop,value){
 for(const b of all(selector)){
  const yes=b.dataset[prop]===String(value);b.classList.toggle('on',yes);b.setAttribute('aria-pressed',String(yes));
 }
}
for(const v of Wardrobe.roster){
 const name=heroNames[v];
 el('refHero').add(new Option(name,v));
 const member=card(32,name);
 member.dataset.hero=v;member.title=name;member.setAttribute('aria-label',name);
 const detail=document.createElement('small');
 detail.textContent={billy:'双枪',manato:'大剑',silver:'单手剑'}[v];
 member.append(detail);
 member.onclick=()=>{
   if(host.hidden){
     if(Parts.front.variant!==v)Wardrobe.select(v);
     game.focus({preventScroll:true});
   }else if(v!==who&&!stroke&&!motion.dragging){
     compare(false);choose(v,dir);motion.sync();focusCanvas();
   }
 };
 document.getElementById('members').append(member);
}
for(const d of dirOrder){
 const b=card(48,dirLabels[d]);b.dataset.dir=d;
 b.onclick=()=>choose(who,d);el('dirs').append(b);
}
function rosterHeads(){
 for(const b of document.querySelectorAll('#members button')){
   const v=b.dataset.hero,k=getHead(2,v);
   Wardrobe.drawHeadIcon(b.firstChild,shapes[v][k],db[v][k]);
 }
}
rosterHeads();
function refreshThumbs(){
 if(isScene())return scenes.thumbs();
 rosterHeads();
 for(const b of all('#dirs button'))thumb(b.firstChild,who,getHead(+b.dataset.dir),reflect(+b.dataset.dir));
 for(const b of all('#list button')){
   const k=b.dataset.part;thumb(b.firstChild,who,k,k===getHead(dir)&&reflect(dir));
   b.classList.toggle('edited',changed(who,k));
   b.title=pixelPartInfo(who,k).name+'  '+Parts[k].w+' × '+Parts[k].h;
 }
}
function visibleParts(d){
 if(billy3D())return new Set([getHead(d)]);
 const hash=who+weapon+'-'+d;
 if(!partsByDir.has(hash)){
  const ids=new Set([getHead(d)]);
  for(const l of Hero.pose({d,weapon}).layers)if(editable(l.id))ids.add(l.id);
  partsByDir.set(hash,ids);
 }
 return partsByDir.get(hash);
}
function partList(){
 if(isScene())return scenes.list();
 const list=el('list'),pose=visibleParts(dir);
 delete list.dataset.category;
 const ids=filter==='pose'?[...pose]:Object.keys(db[who]).filter(k=>editable(k)&&(base[who][k].some(Boolean)||pose.has(k)));
 if(!ids.includes(id))ids.unshift(id);
 list.replaceChildren();
 el('partCount').textContent=billy3D()?'3D · 仅头部':ids.length+' 件';
 for(const group of ['头部','身体','手臂','下装','武器','配饰']){
  const keys=ids.filter(k=>pixelPartInfo(who,k).group===group);
  if(!keys.length)continue;
  const name=document.createElement('label');name.textContent=group;list.append(name);
  for(const k of keys){
    const info=pixelPartInfo(who,k);
    const b=card(32,k===getHead(dir)?dirLabels[dir]+' · 头部':info.name);b.dataset.part=k;
    b.title=info.name+'  '+Parts[k].w+' × '+Parts[k].h;
    b.onclick=()=>selectPart(k);list.append(b);
  }
 }
 marks('#filter button','list',filter);
 marks('#list button','part',id);
}
function selectPart(k){
 if(stroke)return;
 const views=dirOrder.filter(n=>getHead(n)===k);
 if(views.length&&!views.includes(dir))return choose(who,views[0]);
 if(!visibleParts(dir).has(k)){
   const found=dirOrder.find(n=>visibleParts(n).has(k));
   if(found!==undefined)return choose(who,found,k);
 }
 choose(who,dir,k);
}
function setHero(v){
 if(Parts.front.variant!==v)Wardrobe.select(v==='billy'||v==='manato'?v:v==='silver');
 who=v;
}
function libraryFor(v){
 const scene=v==='scene',name=scene?'scene':'hero';
 if(scene!==isScene()){
   Object.assign(scene?libraries.hero:libraries.scene,{who,id,ink,saved,saveNote});
   const next=libraries[name];
   hist=next.hist;future=next.future;
   ink=next.ink??((0xff000000|ink)>>>0);
   saved=next.saved;saveNote=next.saveNote;
   status()
 }
 shell.dataset.library=name;
 host.classList.toggle('scenery',scene);
 marks('#librarySwitch button','library',name);
 el('filter').hidden=el('dirs').hidden=el('acts').hidden=scene;
 el('sceneFilter').hidden=el('variants').hidden=el('habitat').hidden=el('opacityRow').hidden=!scene;
 el('scene').hidden=scene&&!scenes.plain;
 el('paneLibrary').textContent=scene?'场景素材':'角色部件';
 el('paletteTitle').textContent=scene?'素材色板':'部件色板';
 el('pngLabel').textContent=scene?'导出当前素材':'导出当前部件';
 el('restore').lastChild.textContent=scene?'还原素材':'还原部件';
 el('restore').title=scene?'还原当前素材，可撤销':'还原当前部件，可撤销';
 el('compare').title='按住查看原图（空格）';
 preview.title=scene?'当前素材预览':'点击角色选取部件';
}
function returnToHero(){
 const v=Parts.front.variant;
 choose(v,dir,libraries.hero.who===v?libraries.hero.id:null)
}
for(const b of all('#librarySwitch button'))b.onclick=()=>{
 if(stroke||motion.active||b.dataset.library===(isScene()?'scene':'hero'))return;
 if(isScene())returnToHero();
 else choose('scene',dir,libraries.scene.id)
};
function choose(v,d,k=null){
 if(stroke)return;
 const oldTop=el('list').scrollTop,keepList=v===who&&d===dir;
 if(comparing)compare(false);
 libraryFor(v);
 if(v==='scene'){
   who=v;id=k||libraries.scene.id;scenes.load(id)
 }else{
   setHero(v);dir=d;id=k&&editable(k)?k:getHead(d)
 }
 el('resetAll').lastChild.textContent=isScene()?'还原全部场景素材':billy3D()?'还原全部头部':'还原当前角色';
 hover=box=null;zoomBy=0;comparing=false;
 el('weaponPick').hidden=v!=='classic';el('weaponPick').selectedIndex=weapon;
 root.querySelector('[data-act="walk"]').hidden=v==='classic';
 root.querySelector('[data-act="attack"]').textContent=v==='billy'?'射击':'攻击';
 if(action==='walk'&&v==='classic')action='run';
 el('currentHero').textContent=isScene()?'场景素材':heroNames[who];
 marks('#dirs button','dir',dir);
 marks('#acts button','act',action);
 partList();syncArt();layout();
 const selected=root.querySelector('#list .on');
 el('list').scrollTop=keepList?oldTop:0;
 if(selected)selected.scrollIntoView({block:'nearest'});
}
for(const b of all('#filter button'))b.onclick=()=>{filter=b.dataset.list;partList();refreshThumbs();el('list').scrollTop=0};
el('weaponPick').onchange=e=>{changeWeapon(e.target.selectedIndex);choose(who,dir)};
function syncArt(){
 const {w,h}=part(),info=isScene()?scenes.entries.get(id):pixelPartInfo(who,id),shared=isHead()&&dir!==mirrorDir(dir)&&!link();
 el('title').textContent=isHead()?'头部 · '+dirLabels[dir]:info.name;
 el('size').textContent=w+' × '+h+' px';
 el('reference').hidden=!isHead();
 for(const option of el('refHero').options)option.hidden=option.value===who;
 if(el('refHero').value===who)el('refHero').value='';
 el('alphaBar').hidden=!el('refHero').value;
 el('undo').disabled=!hist.length;el('redo').disabled=!future.length;
 el('restore').disabled=!changed(who,id);
 const b=el('mirror');
 b.disabled=!link();b.classList.toggle('on',!!link()&&mirror);
 b.lastElementChild.textContent=shared?'两侧共用':'同步另一侧';
 b.title=shared?'左右共用同一部件':link()?'只同步接下来的笔画到'+dirLabels[mirrorDir(dir)]+'，不覆盖其他像素':'仅独立的左右头部可同步';
 refreshThumbs();palette();hint();redraw();previewDraw();
}
function hint(){
 const touch=matchMedia('(pointer:coarse)').matches;
 let tip={pen:touch?'拖动绘制，点吸管取色':'左键绘制　右键擦除　Alt 取色',erase:touch?'拖动擦除':'拖动擦除　Alt 取色',pick:'点击像素取色',line:'拖动绘制直线',bucket:'点击填充连续同色区域',select:box?'拖动或方向键移动　Del 清空　Esc 取消':'框选像素后拖动，或按方向键微调'}[brush];
 if(!isScene()&&!isHead()&&!visibleParts(dir).has(id))tip='动作部件 · '+tip;
 if(isHead()&&el('refHero').value)tip='参考层仅用于对齐，取色来自当前角色';
 el('hint').textContent=tip;
}
function palette(){
 // Keep original swatches available even after painting over the last pixel of a colour.
 const colors=[...new Set([...original(),...current()].filter(Boolean))];
 const light=c=>(c>>16&255)*.3+(c>>8&255)*.55+(c&255)*.15;
 colors.sort((a,b)=>light(a)-light(b));
 el('swatches').replaceChildren();el('count').textContent=colors.length+' 色';
 // Reeds can have hundreds of alpha and light combinations. Show a
 // representative range first, keeping exact RGBA values for picking.
 const more=el('moreSwatches');
 const compact=isScene()&&colors.length>54;
 more.hidden=!compact;
 function swatches(expanded){
   el('swatches').replaceChildren();
   const visible=compact&&!expanded?Array.from({length:36},(_,i)=>colors[Math.round((colors.length-1)*i/35)]):colors;
   for(const c of visible){
     const b=document.createElement('button');b.className='chip';b.dataset.ink=c;
     b.title=color(c)+(isScene()?' · '+opacityLabel(c):'');
     b.setAttribute('aria-label',b.title);b.style.backgroundColor=color(c);
     b.onclick=()=>setInk(c);el('swatches').append(b);
   }
   more.textContent=expanded?'收起色板':'展开全部 '+colors.length+' 色';
   more.setAttribute('aria-expanded',String(expanded));
   updateColor()
 }
 more.onclick=()=>swatches(more.getAttribute('aria-expanded')!=='true');
 swatches(false)
}
const opacityLabel=c=>Math.max(1,Math.round((c>>>24)*100/255))+'%';
function updateColor(){
 el('hex').value=hex(ink);el('well').style.background=color(ink);el('picker').value=color(ink);
 if(isScene()){
   el('opacity').value=ink>>>24;
   el('opacityValue').textContent=opacityLabel(ink)
 }
 marks('.chip','ink',brush==='erase'?0:ink);
 el('clearColor').classList.toggle('on',brush==='erase');
}
function setInk(c){
 if(!c)return tool('erase');
 ink=c;
 if(['pick','erase','select'].includes(brush))tool('pen');updateColor();redraw();
}
function tool(t){
 if(stroke)return;
 brush=t;if(t!=='select')box=null;
 board.dataset.tool=t;marks('[data-tool]','tool',t);updateColor();hint();redraw();
}
for(const b of all('[data-tool]'))b.onclick=()=>tool(b.dataset.tool);
el('clearColor').onclick=()=>tool('erase');
const setRGB=rgb=>setInk(isScene()?((ink&0xff000000)|rgb)>>>0:rgb||BLACK);
el('opacity').oninput=e=>setInk((Number(e.target.value)<<24|ink&0xffffff)>>>0);
el('picker').oninput=e=>setRGB(parseInt(e.target.value.slice(1),16));
el('hex').onchange=e=>{
 const str=e.target.value.trim().replace(/^#/,'');
 if(/^[a-f0-9]{6}$/i.test(str))setRGB(parseInt(str,16));
 else{message('请输入 6 位颜色值');updateColor()}
};
el('hex').onfocus=e=>e.target.select();
function layout(){
 if(host.hidden)return;
 const {w,h}=comparing?source[id]:part();
 const z=Math.max(1,Math.floor(Math.min((view.clientWidth-22)/w,(view.clientHeight-22)/h)));
 const minCell=isScene()?1:2;
 const maxCell=isScene()?Math.min(90,Math.floor(4096/Math.max(w,h))):90;
 // Step by whole pixels at low magnifications so each +/− changes zoom.
 const zoomed=Math.round(z*Math.pow(1.23,zoomBy));
 const sceneZoom=zoomBy>=0?Math.max(z+zoomBy,zoomed):Math.min(z+zoomBy,zoomed);
 cell=minmax(isScene()?sceneZoom:zoomed,minCell,maxCell);
 const W=cell*w,H=cell*h,ratio=isScene()?1:Math.min(2,window.devicePixelRatio||1);
 board.width=Math.round(W*ratio);board.height=Math.round(H*ratio);
 board.style.width=W+'px';board.style.height=H+'px';
 board.getContext('2d').setTransform(board.width/W,0,0,board.height/H,0,0);
 el('fit').textContent=cell+'×';el('plus').disabled=cell>=maxCell||zoomBy>=16;el('minus').disabled=cell<=minCell;
 view.scrollLeft=(view.scrollWidth-view.clientWidth)/2;view.scrollTop=(view.scrollHeight-view.clientHeight)/2;
 redraw();
}
el('refHero').onchange=()=>{el('alphaBar').hidden=!el('refHero').value;hint();redraw()};
el('alpha').oninput=e=>{el('alphaValue').textContent=e.target.value+'%';redraw()};
const checks=document.createElement('canvas');
let checker;
function backgroundPattern(g,size){
 if(checker&&checks.width===2*size)return checker;
 checks.width=checks.height=2*size;
 const c=checks.getContext('2d');
 c.fillStyle='#fff';c.fillRect(0,0,2*size,2*size);
 c.fillStyle='#edf0f5';c.fillRect(0,0,size,size);c.fillRect(size,size,size,size);
 return checker=g.createPattern(checks,'repeat')
}
function redraw(){
 if(host.hidden)return;
 const {w,h}=comparing?source[id]:part(),W=w*cell,H=h*cell,g=board.getContext('2d');
 g.fillStyle=backgroundPattern(g,isScene()?cell*Math.ceil(8/cell):cell);g.fillRect(0,0,W,H);
 if(isScene()){
   g.imageSmoothingEnabled=false;
   g.drawImage(scenes.image(id,comparing?original():current()),0,0,W,H)
 }else paintPixels(g,comparing?original():current(),w,h,cell,0,0,flipped());
 const ref=el('refHero').value;
 if(isHead()&&ref&&!comparing){
   const k=getHead(dir,ref),src=shapes[ref][k],flip=reflect(dir,ref);
   const px=(p,f)=>f?p.w-p.p[0]:p.p[0];
   g.save();g.globalAlpha=Number(el('alpha').value)/100;
   paintPixels(g,db[ref][k],src.w,src.h,cell,(px(part(),flipped())-px(src,flip))*cell,(part().p[1]-src.p[1])*cell,flip);
   g.restore();
 }
 if(grid&&cell>4){
  g.save();g.globalCompositeOperation='difference';g.fillStyle='#ffffff24';
  for(let x=1;x<w;x++)g.fillRect(x*cell,0,1,H);
  for(let y=1;y<h;y++)g.fillRect(0,y*cell,W,1);
  g.restore();
 }
 if(axis){g.fillStyle='#4292ffce';g.fillRect(Math.floor(W/2),0,1,H);g.fillRect(0,Math.floor(H/2),W,1)}
 if(box&&!comparing){
   g.save();g.lineWidth=1.8;g.strokeStyle='white';
   const a=[box.x*cell+1,box.y*cell+1,box.w*cell-2,box.h*cell-2];
   g.strokeRect(...a);g.setLineDash([5,4]);g.strokeStyle='#1268ee';g.strokeRect(...a);g.restore();
 }
 if(hover&&!comparing&&cell>3){
   const x=hover.x*cell,y=hover.y*cell;
   g.strokeStyle='#181921cc';g.strokeRect(x+.5,y+.5,cell-1,cell-1);
   g.strokeStyle='#ffffffdf';g.strokeRect(x+1.5,y+1.5,cell-3,cell-3);
 }
 el('coord').textContent=hover?'X '+(hover.x+1)+'　Y '+(hover.y+1):'';
}
new ResizeObserver(layout).observe(view);
el('plus').onclick=()=>{zoomBy++;layout()};el('minus').onclick=()=>{zoomBy--;layout()};el('fit').onclick=()=>{zoomBy=0;layout()};
el('grid').classList.toggle('on',grid);
el('grid').onclick=()=>{grid=!grid;el('grid').classList.toggle('on',grid);redraw()};
el('axis').onclick=()=>{axis=!axis;el('axis').classList.toggle('on',axis);redraw()};
el('mirror').onclick=()=>{mirror=!mirror;syncArt();message(mirror?'新笔画将同步到'+dirLabels[mirrorDir(dir)]:'已关闭同步')};
function compare(v){
 if(stroke||comparing===v)return;comparing=v;el('compare').classList.toggle('on',v);
 const {w,h}=v?source[id]:part();
 el('size').textContent=(v?'原图  ':'')+w+' × '+h+' px';
 if(part().customSize)layout();else redraw();
 previewDraw();
}
el('compare').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);compare(true)};
el('compare').onlostpointercapture=()=>compare(false);

function position(e,clamp=false){
 const r=board.getBoundingClientRect(),{w,h}=part();
 const x=Math.floor((e.clientX-r.left)*w/r.width),y=Math.floor((e.clientY-r.top)*h/r.height);
 if(!clamp&&(x<0||x>=w||y<0||y>=h))return null;
 return {x:minmax(x,0,w-1),y:minmax(y,0,h-1)};
}
function line(a,b,c){
 const n=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),arr=current();
 for(let i=0;i<=n;i++){
  const t=n?i/n:0;
  arr[indexAt(Math.round(a.x+(b.x-a.x)*t),Math.round(a.y+(b.y-a.y)*t))]=c;
 }
}
function fill({x,y},c){
 const {w,h}=part(),arr=current(),target=arr[indexAt(x,y)],stack=[[x,y]];
 if(c===target)return;
 while(stack.length){
   const [a,b]=stack.pop();if(a<0||b<0||a>=w||b>=h)continue;
   const i=indexAt(a,b);if(arr[i]!==target)continue;
   arr[i]=c;stack.push([a-1,b],[a+1,b],[a,b-1],[a,b+1]);
 }
}
function moveBlock(src,b,dx,dy,remove=false){
 const {w,h}=part(),arr=current(),x=minmax(b.x+dx,0,w-b.w),y=minmax(b.y+dy,0,h-b.h);
 assign(who,id,src);
 for(let i=0;i<b.w;i++)for(let j=0;j<b.h;j++)arr[indexAt(b.x+i,b.y+j)]=0;
 if(!remove)for(let i=0;i<b.w;i++)for(let j=0;j<b.h;j++)arr[indexAt(x+i,y+j)]=src[indexAt(b.x+i,b.y+j)];
 box={...b,x,y};
}
function beginEdit(){
 const other=mirror&&link();
 return before(other?[[who,id],[who,other]]:[[who,id]]);
}
function endEdit(rec){
 const [src,dst]=rec.parts;
 if(dst){
  // Mirror only changed pixels in pivot space. The opposite ear cuff and
  // other intentionally different details remain intact.
  const a=part(),b=Parts[dst.k];
  current().forEach((c,i)=>{
   if(c===src.old[i])return;
   const x=b.p[0]+a.p[0]-1-(i%a.w),y=Math.floor(i/a.w)-a.p[1]+b.p[1];
   if(x>=0&&x<b.w&&y>=0&&y<b.h)db[who][dst.k][y*b.w+x]=c;
  });
 }
 commit(rec);
}
function drag(p){
 const {start,last,kind,c,rec,selection}=stroke;
 if(kind==='line'){assign(who,id,rec.parts[0].old);line(start,p,c)}
 if(kind==='pen')line(last,p,c);
 if(kind==='select')box={x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(start.x-p.x)+1,h:Math.abs(start.y-p.y)+1};
 if(kind==='move')moveBlock(rec.parts[0].old,selection,p.x-start.x,p.y-start.y);
 stroke.last=p;hint();redraw();previewDraw();
}
board.onpointerdown=e=>{
 if(stroke||comparing||e.button>2)return;
 const p=position(e);if(!p)return;
 e.preventDefault();board.focus({preventScroll:true});hover=p;
 if(e.button===1||e.altKey||brush==='pick'&&e.button===0){setInk(current()[indexAt(p.x,p.y)]);return}
 const inBox=box&&p.x>=box.x&&p.y>=box.y&&p.x<box.x+box.w&&p.y<box.y+box.h;
 const kind=e.button===2||brush==='erase'?'pen':brush==='select'&&inBox?'move':brush;
 const c=brush==='erase'||e.button===2?0:ink;
 const rec=beginEdit();
 if(kind==='bucket'){fill(p,c);endEdit(rec);return}
 board.setPointerCapture(e.pointerId);
 stroke={pointer:e.pointerId,start:p,last:p,kind,c,selection:box,rec};drag(p);
};
board.onpointermove=e=>{
 if(stroke&&stroke.pointer!==e.pointerId)return;
 hover=position(e,!!stroke);
 if(stroke)drag(hover);else redraw();
};
function finish(cancel=false){
 if(!stroke)return;
 const s=stroke;stroke=null;
 if(cancel){assign(who,id,s.rec.parts[0].old);box=s.selection;redraw();previewDraw()}
 else endEdit(s.rec);
 if(board.hasPointerCapture(s.pointer))board.releasePointerCapture(s.pointer);
}
board.onpointerup=e=>{if(stroke?.pointer===e.pointerId){drag(position(e,true));finish()}};
board.onlostpointercapture=board.onpointercancel=e=>{if(stroke?.pointer===e.pointerId)finish()};
board.onpointerleave=()=>{hover=null;redraw()};
board.oncontextmenu=e=>e.preventDefault();
window.addEventListener('blur',()=>{if(!host.hidden){finish();compare(false)}});
for(const b of all('#acts button'))b.onclick=()=>{
 action=b.dataset.act;marks('#acts button','act',action);clockStart=performance.now();previewDraw();
};
const backgrounds=['#eef1f6','#495433','#303441','#fff'];
el('scene').onclick=()=>{bg=(bg+1)%backgrounds.length;previewDraw()};
function gunFrame(i,f){
 return {act:'attack',d:i,head:i,bearing:i,travel:i,weapon:1,move:0,frame:f,poseF:f,u:f/Hero.stages[1][0].frames,t:f/60};
}
const previewBase=()=>who==='billy'?.84:action==='attack'?.71:who==='manato'?.89:.84;
function previewDraw(){
 if(host.hidden||host.classList.contains('animating'))return;
 if(isScene())return scenes.previewArt();
 const g=preview.getContext('2d'),w=preview.width,h=preview.height;
 const t=(performance.now()-clockStart)/1000;
 const guns=who==='billy',duration=guns?Hero.stages[1][0].frames:Hero.seriesFrames(weapon);
 const sprint=who!=='classic'&&action==='run'?1:0;
 const rate=guns||who==='manato'?Hero.manatoRate(sprint):who==='silver'?Hero.silverRate(sprint):1.95;
 const frame=Math.floor(t*60)%duration;
 const p=action==='attack'?(guns?gunFrame(dir,frame):Hero.series(weapon,frame,dir,0)):
   {weapon,d:dir,act:action==='walk'?'run':action,travel:dir,sprint,t:action==='idle'&&!guns&&who!=='manato'&&!StudioMotion.lookup('idle',weapon)?0:t,u:action==='idle'?0:t*rate%1};
 lastPose=p;
 const extension=Math.max(0,shapes[who][getHead(dir)].p[1]-source[getHead(dir)].p[1]);
 const z=guns?Math.min(w/56,h/(48+extension*1.25)):action==='attack'?Math.min(w/86,h/(72+extension)):Math.min(w/48,h/(43+Math.max(0,extension-2)*1.25));
 lastScale=z;
 const x=Math.round(w*.5),y=Math.round(h*previewBase());
 g.fillStyle=backgrounds[bg];g.fillRect(0,0,w,h);
 g.fillStyle='#18254329';g.beginPath();g.ellipse(x,y,9*z,z*1.65,0,0,Math.PI*2);g.fill();
 if(comparing)withSample(source[id],original(),()=>Hero.draw(g,x,y,p,z));
 else Hero.draw(g,x,y,p,z);
}
function runPreview(){
 if(host.hidden)return;
 if(!isScene()&&(action!=='idle'||who==='manato'||who==='billy'||StudioMotion.lookup('idle',weapon)))previewDraw();
 frame=requestAnimationFrame(runPreview);
}
preview.onclick=e=>{
 if(isScene()||!lastPose||stroke)return;
 const r=preview.getBoundingClientRect(),x=Math.round(.5*preview.width),y=Math.round(preview.height*previewBase());
 const i=Hero.O+Math.floor(((e.clientX-r.left)*preview.width/r.width-x)/lastScale);
 const j=Hero.B+Math.floor(((e.clientY-r.top)*preview.height/r.height-y)/lastScale);
 const pickPart={index:j*Hero.W+i};Hero.raster({...lastPose,pickPart});
 if(pickPart.id&&editable(pickPart.id))selectPart(pickPart.id);
 else if(pickPart.id)message(billy3D()?'要编辑服装，请在演武场点击「双枪」切换到像素版。':'这一部分由动作实时生成');
};
new ResizeObserver(()=>{
 if(host.hidden||!preview.clientWidth)return;
 preview.width=preview.clientWidth*2;preview.height=preview.clientHeight*2;previewDraw();
}).observe(preview);
function showPane(value){
 host.dataset.pane=value;
 marks('#panes button','pane',value);
}
for(const b of all('#panes button'))b.onclick=()=>showPane(b.dataset.pane);
function focusCanvas(){
 (motion.active?el('mScene'):board).focus({preventScroll:true});
}
function openStudio(next=motion.active){
 if(!ready||host.inert)return;
 fileMenu(false);
 showPane('center');
 if(!host.hidden){
   if(next&&isScene()){finish();returnToHero()}
   motion.switchTo(next);focusCanvas();return
 }
 clearInputs();cursor=null;
 pausedBefore=paused;paused=true;if(soundOn)audioEnable(true);
 window.pixelPainting=true;host.hidden=false;
 studioHeader();
 const v=Parts.front.variant;
 const previousPart=started&&who===v?id:null;
 if(!started)dir=1;
 if(isScene()&&!next)choose('scene',dir,id);
 else if(isScene())returnToHero();
 else choose(v,dir,previousPart);
 started=true;
 tool(brush);clockStart=performance.now();runPreview();
 if(next!==motion.active)motion.switchTo(next);
 else if(next)motion.sync();
 focusCanvas();
 if(!saved)message('当前浏览器不支持本机保存，请在文件菜单导出修改记录');
}
function closeStudio(toGame){
 if(host.hidden)return;
 if(motion.active)motion.leave();
 finish();compare(false);fileMenu(false);el('toast').hidden=true;
 host.hidden=true;delete shell.dataset.studio;delete shell.dataset.library;window.pixelPainting=false;cancelAnimationFrame(frame);
 clearInputs();cursor=null;demoCache.length=0;Wardrobe.redrawIcons();rosterHeads();
 if(toGame){
   if(mode!==0)setMode(0);
   if(auto)manual();
   paused=false;
   if(!isScene()&&hero.act!=='attack'&&hero.act!=='dash'){
     Object.assign(hero,{aim:dir,d:dir,bearing:dir,head:dir,drag:0,pivot:0});
     refreshPose(hero);
   }
 }else paused=pausedBefore;
 if(soundOn)audioEnable(true);
 refresh();update(0);game.focus({preventScroll:true});
 if(['#paint','#motion'].includes(location.hash))try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
}
el('toGame').onclick=()=>motion.active?motion.toBattle():closeStudio(true);
document.getElementById('arenaOpen').onclick=()=>host.hidden?setMode(0):closeStudio(false);
document.getElementById('paintOpen').onclick=()=>openStudio(false);
document.getElementById('motionOpen').onclick=()=>openStudio(true);
/*SIZING*/
/*MOTION*/
window.addEventListener('keydown',e=>{
 const cmd=e.ctrlKey||e.metaKey,k=e.code;
 if(host.hidden){
   if(k==='KeyE'&&!e.repeat&&!cmd&&!e.altKey){e.preventDefault();e.stopImmediatePropagation();openStudio()}
   return;
 }
 e.stopImmediatePropagation();
 if(host.inert)return;
 if(k==='Escape'&&!el('menu').hidden){fileMenu(false);el('file').focus();return}
 if(!isScene()&&k==='KeyC'&&!cmd&&!e.altKey&&!sizeDialog.open&&!stroke&&!motion.dragging&&!root.activeElement?.matches('input,select,textarea')){
   e.preventDefault();if(!e.repeat)document.getElementById('identity').click();return;
 }
 if(k==='Space'&&rail.contains(e.target))return;
 if(motion.active){motion.keydown(e);return}
 if(sizeDialog.open){
   if(k==='Enter'&&root.activeElement?.type==='number'){e.preventDefault();el('resizeApply').click()}
   return;
 }
 if(root.activeElement===el('sceneFilter')||root.activeElement===el('opacity')){
   if(k==='Escape'||k==='Enter')board.focus({preventScroll:true});
   if(!cmd)return
 }
 if(root.activeElement===el('hex')){
   if(k==='Enter'||k==='Escape'){if(k==='Escape')updateColor();el('hex').blur();board.focus({preventScroll:true})}
   return;
 }
 if(k==='Tab')return;
 if(k==='Escape'){
   if(stroke)finish(true);
   else if(box){box=null;hint();redraw()}
   else closeStudio(false);
   return;
 }
 if(cmd&&k==='KeyS'){e.preventDefault();el('projectSave').click();return}
 if(cmd&&(k==='KeyZ'||k==='KeyY')){e.preventDefault();historyBack(k==='KeyY'||e.shiftKey);return}
 if(cmd||e.altKey||stroke)return;
 if(k==='Space'){e.preventDefault();compare(true);return}
 if(comparing)return;
 const t={KeyB:'pen',KeyE:'erase',KeyG:'bucket',KeyI:'pick',KeyL:'line',KeyM:'select'}[k];
 if(t)tool(t);
 if(k==='KeyH')el('grid').click();
 if(k==='Equal')el('plus').click();
 if(k==='Minus')el('minus').click();
 if(box&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Backspace'].includes(k)){
   e.preventDefault();const rec=beginEdit();
   moveBlock(rec.parts[0].old,box,+(k==='ArrowRight')-+(k==='ArrowLeft'),+(k==='ArrowDown')-+(k==='ArrowUp'),k==='Delete'||k==='Backspace');
   endEdit(rec);
 }
},true);
window.addEventListener('keyup',e=>{if(!host.hidden){e.stopImmediatePropagation();if(!motion.active&&e.code==='Space')compare(false)}},true);
window.addEventListener('pagehide',()=>finish());
function openLink(){
 const requested=new URLSearchParams(location.search).get('hero');
 const valid=Wardrobe.roster.includes(requested);
 if(valid&&host.hidden&&!isScene())setHero(requested);
 if(location.hash==='#paint'||location.hash==='#motion'){
   openStudio(location.hash==='#motion');
   if(location.hash==='#paint'){
     const query=new URLSearchParams(location.search);
     if(query.get('library')==='scene'){
       const key=query.get('asset');
       choose('scene',dir,scenes.entries.has(key)?key:libraries.scene.id)
     }else if(valid)choose(requested,2)
   }
 }
}
window.addEventListener('hashchange',()=>{if(location.hash)openLink()});
Promise.all([window.arenaReady,motion.historyReady]).then(openLink);
