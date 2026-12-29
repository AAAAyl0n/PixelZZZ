 // A direction-specific time edit needs its own duration, contacts and
 // joins. Regular native edits copy only the lane being edited.
 const canInsert=()=>!firing()&&!base&&!playing&&(!attacking()||f<last())&&(cur().holds?.length||0)<512;
 const expandedPresets=new WeakMap();
 function timedPreset(rows){
   if(!rows||!cur().holds?.length)return rows;
   const cfg=cur(),count=cfg.holds.length;
   let cache=expandedPresets.get(cfg);
   if(cache?.count!==count){cache={count,tracks:new Map()};expandedPresets.set(cfg,cache)}
   if(!cache.tracks.has(rows)){
     const list=rows.map(k=>({...k,f:studio.project(cfg,k.f)}));
     const times=new Set(list.map(k=>k.f));
     for(const end of insertEnds(cfg)){
       for(const t of [tick(end-1),end]){
         if(t<=0||t>=list.at(-1).f||times.has(t))continue;
         const old=studio.nativeAt(cfg,t);
         list.splice(-1,0,{f:t,v:studio.blank.slice(),generated:1,
           e:rows[0].e,data:Hero.sourceValue(rows,old)});
         times.add(t);
       }
     }
     cache.tracks.set(rows,list.sort((a,b)=>a.f-b.f));
   }
   return cache.tracks.get(rows);
 }
 function splitAt(list,time,source,n){
   const exact=list.find(k=>k.f===time);
   const prev=list.filter(k=>k.f<time).at(-1)||(!attacking()&&list.at(-1));
   const value=channelAt(list,time,n,source);
   const key=exact?clone(exact):{f:time,v:value.slice(),e:prev?.e??0};
   if(!exact&&key.e===3)key.c=prev.c.slice();
   if(source&&!exact)key.data=nativeAt(list,time);
   key.generated=(cur().holds?.length||0)+1;
   for(const k of list)if(k.f>time)k.f=tick(k.f+1);
   if(!exact&&(source||time>0||!attacking()))list.push(clone(key));
   key.f=tick(time+1);list.push(key);list.sort((a,b)=>a.f-b.f);
 }
 $('insert').onclick=()=>{
   if(!canInsert()||sliding||grabbing)return;
   remember();
   const n=duration();
   if(!shared&&!library()[scoped(kname())]){
     const fork=clone(cur());
     for(let i=0;i<8;i++)if(i!==d){
       delete fork[i];
       for(const lane of [...lanes,'plain','depth'])delete fork[scoped(lane,i)];
     }
     library()[scoped(kname())]=fork;
   }
   const cfg=ownAction();
   if(original()&&f>=preset().at(-1).f)layer='offset';
   ownTrack(true);
   for(const [lane,list] of Object.entries(cfg)){
     const name=lane.replace(/@[0-7]$/,'');
     if(name==='plain'||name==='holds')continue;
     if(name==='depth'){
       const time=studio.depthFrame(f);
       for(let i=list.length-1;i>=0;i--){
         const k=list[i];
         if(k.f>time)k.f++;
         else if(k.f===time)list.splice(i+1,0,{...k,f:time+1});
       }
       continue;
     }
     const source=lanes.includes(name);
     if(source&&f>=list.at(-1).f)continue;
     if(!list.length&&lane!==scope())continue;
     splitAt(list,f,source,n);
   }
   (cfg.holds??=[]).push(f);
   f=tick(f+1);mark=-1;render();surface.focus({preventScroll:true});
   message('已插入第 '+f+' 帧，后续内容顺延 1 帧');
 };
 function insertEnds(cfg){
   return cfg.holds.map((t,j,list)=>{
     let end=tick(t+1);
     for(let k=j+1;k<list.length;k++)if(end>list[k])end=tick(end+1);
     return end;
   });
 }
 function paintInserts(c,xp,h){
   if(!cur().holds?.length)return;
   c.fillStyle='#348ad31a';
   for(const end of insertEnds(cur()))c.fillRect(xp(end-.5),19,Math.max(1,xp(end)-xp(end-1)),h-21);
 }
