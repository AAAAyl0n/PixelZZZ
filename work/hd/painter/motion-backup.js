 // A normal motion save stays in the original localStorage key. History
 // and import recovery are separate, bounded IndexedDB records. The small
 // historyId stored with the pose prevents attaching an unrelated undo stack
 // after switching versions, clearing site data or opening another file.
 const maxSteps=80,maxHistory=8_000_000,maxPose=5_250_000;
 let historyDirty=false,historyNotice='',loadingBackup=false;
 function trimHistory(a,b){
   let bytes=[...a,...b].reduce((sum,x)=>sum+x.length,0);
   while(a.length+b.length>maxSteps||bytes>maxHistory){
     const list=a.length>b.length?a:b;
     bytes-=list.shift().length;
   }
 }
 function reportHistory(){
   const info=$('history');
   const text='可撤销 '+stack.length+' 步 · 可重做 '+redo.length+' 步'+(historyNotice?' · '+historyNotice:'');
   if(info.textContent!==text)info.textContent=text;
   info.classList.toggle('warn',!!historyNotice);
 }
 function setBusy(busy){
   loadingBackup=busy;
   host.inert=rail.inert=busy;
 }
 const space=location.protocol==='file:'?location.pathname:'arena';
 const keyFor=id=>space+'/stack/'+id[0];
 const beforeKey=id=>space+'/before/'+id[0];
 const nextHistoryId=(old=historyId)=>(old[0]==='a'?'b':'a')+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 const database=new Promise(resolve=>{
   let req;
   try{req=indexedDB.open(storeKey+'.history',1)}catch{resolve(null);return}
   req.onupgradeneeded=()=>req.result.createObjectStore('records');
   req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result)};
   req.onerror=req.onblocked=()=>resolve(null);
 });
 async function records(readKeys,updates){
   const db=await database;
   if(!db)throw Error('浏览器无法保存撤销记录');
   return new Promise((resolve,reject)=>{
     const tx=db.transaction('records',updates?'readwrite':'readonly'),store=tx.objectStore('records');
     const reads=readKeys.map(k=>store.get(k));
     if(updates)for(const [key,value] of updates)store.put(value,key);
     tx.oncomplete=()=>resolve(reads.map(r=>r.result));
     tx.onabort=()=>reject(Error('无法写入历史，请检查浏览器存储空间'));
   });
 }
 const historyRecord=(id,undo=stack,again=redo)=>({id,undo:undo.slice(),redo:again.slice()});
 function storeHistory(id){
   // One write per undo step. Dragging a handle changes the current pose
   // many times, but its undo snapshot stays identical throughout.
   historyNotice='保存中';
   records([],[[keyFor(id),historyRecord(id)]]).then(()=>{if(id===historyId){historyNotice='';reportHistory()}},
     ()=>{if(id===historyId){historyNotice='历史仅本次有效，请导出备份';reportHistory()}});
 }
 function checkCurrent(){
   if(unreadable)throw Error('原存档无法读取，未覆盖');
   if(localStorage.getItem(storeKey)!==savedData)throw Error('其他页面已修改，请先导出备份再刷新');
 }
 const storageWarning=e=>e.name==='Error'?e.message:'保存失败，请导出动作备份';
 function storeMotion(sets,id,before=beforeId){
   checkCurrent();
   const data=JSON.stringify({...sets,openings:1,historyId:id,beforeId:before});
   localStorage.setItem(storeKey,data);
   savedData=data;historyId=id;beforeId=before;savedNote='动作已存本机';
 }
 function checkedState(data,sets){
   const {who:v,w:j,m:move,d:face,f:at,shared:common,layer,part,fromLast,joinPreview}=data;
   const count=typeof v==='string'&&Object.hasOwn(table,v)&&valid(j,3)&&counts[v][j];
   if(!count||!valid(move,Math.max(3,count)+loops.length)||strike(move)>=count||
      !valid(face,8)||!Number.isFinite(at)||at<0||at>=1024||typeof common!=='boolean')
     throw Error('请选择有效的动作工程 JSON');
   if(!Wardrobe.roster.includes(v))return snapshot(sets);
   return {sets,who:v,w:j,m:move,d:face,f:at,shared:common,part:lanes.includes(part)?part:'source',
     layer:layer==='source'?'source':'offset',fromLast:fromLast===true,joinPreview:joinPreview!==false};
 }
 function checkedSnapshot(s,legacy=false){
   if(!s?.sets||typeof s.sets!=='object'||Array.isArray(s.sets)||
      !Object.keys(table).some(v=>Object.hasOwn(s.sets,v))||
      Object.keys(s.sets).some(v=>!Object.hasOwn(table,v)||!s.sets[v]))throw Error('动作数据不完整');
   return checkedState(s,checkedSets(s.sets,legacy));
 }
 function checkedHistory(h,internal=false){
   if(!h||(!internal&&h.version!==1)||!Array.isArray(h.undo)||!Array.isArray(h.redo)||
      h.undo.length+h.redo.length>maxSteps)throw Error('撤销记录无效');
   let remaining=maxHistory;
   const check=row=>{
     const s=JSON.stringify(checkedSnapshot(internal?JSON.parse(row):row));
     if((remaining-=s.length)<0||s.length>maxPose)throw Error('撤销记录过大');
     return s;
   };
   return {undo:h.undo.map(check),redo:h.redo.map(check)};
 }
 function useHistory(h){
   stack.splice(0,stack.length,...h.undo);redo.splice(0,redo.length,...h.redo);
   historyDirty=false;historyNotice='';
 }
 async function openHistory(){
   const id=historyId;
   if(!id){reportHistory();return}
   setBusy(true);
   try{
     const [h]=await records([keyFor(id)]);
     $('recover').hidden=!beforeId;
     if(id===historyId){
       if(h?.id!==id)throw Error('历史与当前动作不匹配');
       useHistory(checkedHistory(h,true));
     }
   }catch{
     historyNotice='上次的撤销记录未载入';
   }finally{
     setBusy(false);
     reportHistory();render();
   }
 }
 function backup(){
   const values=Object.values(studio.sets);
   const scopedTracks=values.some(store=>Object.entries(store).some(([k,c])=>k.includes('@')||Object.keys(c).some(t=>t.includes('@'))));
   const hasDepth=values.some(store=>Object.values(store).some(c=>Object.keys(c).some(t=>t.startsWith('depth'))));
   const branched=values.some(store=>Object.keys(store).some(k=>/_loop(@[0-7])?$/.test(k)));
   // Older editors still read the same top-level project, ignoring history.
   return {format:'Project-PixelZ/Motion',version:branched?7:hasDepth?6:scopedTracks?5:4,openings:1,...snapshot(),
     history:{version:1,undo:stack.map(s=>JSON.parse(s)),redo:redo.map(s=>JSON.parse(s))}};
 }
 const hasMotion=sets=>Object.values(sets).some(store=>Object.values(store).some(cfg=>Object.keys(cfg).length));
 function parseBackup(data){
   let state,h;
   if(data.version==='Meadow-v1'){
     const v=data.variant==='silver'?'silver':'classic',sets=clone(studio.sets);
     sets[v]=validate(v,data.motion);
     if(data.otherMotion&&Object.keys(data.otherMotion).length){
       const other=v==='silver'?'classic':'silver';sets[other]=validate(other,data.otherMotion);
     }
     if(!Object.values(sets[v]).some(edited)&&!Object.keys(data.otherMotion||{}).length)throw Error('文件中没有动作修改');
     state=checkedState({who:v,w:data.weapon,m:data.action,d:data.facing,f:data.frame,shared:data.common!==false},sets);
   }else if(data.format==='Project-PixelZ/Motion'&&[1,2,3,4,5,6,7].includes(data.version)){
     state=checkedSnapshot(data,data.version<7&&data.openings!==1);
     if(Object.hasOwn(data,'history'))h=checkedHistory(data.history);
   }else throw Error('请选择动作备份或旧版动作工程 JSON');
   if(JSON.stringify(state).length>maxPose)throw Error('动作工程过大');
   if(!hasMotion(state.sets)&&!h?.undo.length&&!h?.redo.length)throw Error('文件中没有动作修改或历史记录');
   return {state,h};
 }
 async function installBackup(data,recovering){
   const {state,h}=parseBackup(data);
   const conflict=hasMotion(studio.sets)||stack.length||redo.length;
   const action=recovering?'恢复导入前的工程':'导入动作备份';
   if(conflict&&!confirm(action+'会替换本机动作'+(h?'和撤销、重做记录':'')+'。\n'+
       (h?'备份中可撤销 '+h.undo.length+' 步，可重做 '+h.redo.length+' 步。\n':'旧版文件将作为一次新操作加入撤销记录，清空重做记录。\n')+
       '将保留替换前的工程和历史，仅保留最近一次。继续吗？'))return;
   checkCurrent();
   // Preserve the old undoable import behaviour of files without history.
   const next=h||{undo:[...stack,JSON.stringify(snapshot(studio.sets))],redo:[]};
   trimHistory(next.undo,next.redo);
   // Commit to the inactive slot first. A quota error must not change the
   // active project, its undo stack or the live combat pose.
   const id=nextHistoryId(),writes=[[keyFor(id),historyRecord(id,next.undo,next.redo)]];
   // Recovery rotates independently: ordinary edits alternate history slots
   // but must leave the last successful pre-import backup untouched.
   const before=conflict?nextHistoryId(beforeId):beforeId;
   if(conflict)writes.push([beforeKey(before),{id:before,project:backup()}]);
   await records([],writes);
   storeMotion(state.sets,id,before);
   if(conflict)$('recover').hidden=false;
   useHistory(next);dirty=false;invalidate();restore(state);
   message((recovering?'已恢复':'已导入')+'动作 · 可撤销 '+stack.length+' 步 · 可重做 '+redo.length+' 步');
 }
 async function loadBackup(file){
   if(loadingBackup||grabbing||sliding)return;
   pause();setBusy(true);
   try{
     if(file&&file.size>maxPose+maxHistory+4096)throw Error('动作备份过大');
     if(file)await installBackup(JSON.parse(await file.text()),false);
     else{
       const [saved]=await records([beforeKey(beforeId)]);
       if(saved?.id!==beforeId)throw Error('未找到对应的导入前备份');
       await installBackup(saved.project,true);
     }
   }catch(err){message(err instanceof TypeError||err instanceof SyntaxError?'无法识别动作备份':storageWarning(err))}
   finally{setBusy(false);render()}
 }
 $('save').onclick=()=>{
   if(loadingBackup)return;
   const data=backup();
   saveBlob(new Blob([JSON.stringify(data)],{type:'application/json'}),'Project-PixelZ-骨骼动作.json');
 };
 $('import').onclick=()=>{$('file').value='';$('file').click()};
 $('file').onchange=e=>{const file=e.target.files[0];if(file)loadBackup(file)};
 $('recover').onclick=()=>loadBackup(null);
 const historyReady=openHistory();
