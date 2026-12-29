 function nearest(x,fine=false){
   const raw=(x-12)*last()/(strip.clientWidth-24);
   return limit(fine?tick(raw):Math.round(raw),0,last());
 }
 function hitKey(x,y){
   if(base)return;
   const row=hasSource()&&Math.abs(y-37)<10?'source':Math.abs(y-(strip.clientHeight-16))<11?'offset':null;
   if(!row)return;
   const keys=row==='source'?originals():edits();
   let best=null,radius=7;
   for(const [i,k] of keys.entries()){
     const dx=Math.abs(rulerX(k.f)-x);
     if(dx<radius){best={row,i,k};radius=dx}
   }
   return best;
 }
 strip.onpointerdown=e=>{
   if(e.button!==0||sliding)return;
   pause();const [x,y]=coords(e),depth=depthHit(x,y);
   if(depth){
     bladeHand=depth.j;mark=-1;go(depth.time);surface.focus({preventScroll:true});return;
   }
   const hit=hitKey(x,y);
   strip.setPointerCapture(e.pointerId);
   sliding={x,id:e.pointerId};
   if(hit){
     layer=hit.row;f=hit.k.f;
     if(!fixed(hit.k)){
       const [left,right]=bounds(hit.i);
       Object.assign(sliding,{index:hit.i,start:f,left,right});
     }else sliding.pinned=true;
   }else f=nearest(x,e.altKey);
   render();
 };
 strip.onpointermove=e=>{
   const [x,y]=coords(e);
   if(!sliding){
     const depth=depthHit(x,y);
     if(depth){strip.style.cursor='pointer';strip.title=depth.title;return}
     const k=hitKey(x,y);
     strip.style.cursor=k?'grab':'ew-resize';
     strip.title=k?(k.row==='source'?'原始':'修正')+'关键帧 · '+k.k.f+' 帧':'拖动预览，按住 Alt 精细定位';
     return;
   }
   const a=sliding;if(a.id!==e.pointerId||a.pinned)return;
   let dest=nearest(x,e.altKey);
   if(a.index!=null){
     if(!a.changed&&Math.abs(x-a.x)<2)return;
     const delta=(x-a.x)*last()/(strip.clientWidth-24);
     const low=Math.ceil(a.left),high=Math.floor(a.right);
     dest=e.altKey||low>high?limit(tick(a.start+delta),a.left,a.right):
       limit(Math.round(a.start+delta),low,high);
     if(dest===f)return;
     if(!a.changed){remember();a.changed=true}
     ownTrack()[a.index].f=dest;strip.style.cursor='grabbing';
   }
   f=dest;render();
 };
 strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=()=>{
   if(!sliding)return;
   sliding=null;strip.style.cursor='ew-resize';write();
 };
