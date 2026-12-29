// Preview against the active rig without writing to the player's pixels or history.
function withSample(shape,arr,fn){
 const target=part(),{w,h,p,v,customSize}=target;
 Object.assign(target,shape,{v:arr,customSize:!sameShape(shape,source[id])});
 try{return fn()}finally{Object.assign(target,{w,h,p,v,customSize})}
}
const sizeDialog=el('resizeDialog'),widthBox=el('newWidth'),heightBox=el('newHeight');
const anchorNames=['左上','顶部居中','右上','左侧居中','中心','右侧居中','左下','底部居中','右下'];
let anchor=7,sample='part',draft=null;
function resizeCanvas(w,h){
 const src=part(),v=current(),ax=flipped()?2-anchor%3:anchor%3,ay=Math.floor(anchor/3);
 // Bias an odd half-cell toward the same anatomical side in opposite views.
 const offset=(delta,a,invert)=>a===1&&invert?Math.floor(delta/2):Math.round(delta*a/2);
 const dx=offset(w-src.w,ax,isHead()&&[0,1,7].includes(dir)),dy=offset(h-src.h,ay,false);
 const p=[src.p[0]+dx,src.p[1]+dy],arr=Array(w*h).fill(0);
 for(let j=0;j<src.h;j++)for(let i=0;i<src.w;i++){
   const x=i+dx,y=j+dy;
   if(x>=0&&y>=0&&x<w&&y<h)arr[y*w+x]=v[j*src.w+i];
 }
 return {shape:{w,h,p},arr};
}
function renderSize(next){
 const a=part(),b=next.shape,parts=[{shape:a,arr:current()},next];
 const W=el('sizeBefore').width,H=el('sizeBefore').height;
 const units=Math.min(Math.floor(W/(Math.max(a.w,b.w)+3)),Math.floor(H/(Math.max(a.h,b.h)+3)));
 const extra=Math.max(0,a.p[1]-source[id].p[1],b.p[1]-source[id].p[1]);
 const z=Math.floor(Math.min(W/(who==='billy'?52:40),H/((who==='billy'?46:41)+extra)));
 parts.forEach(({shape,arr},n)=>{
  const g=el(n?'sizeAfter':'sizeBefore').getContext('2d');
  g.fillStyle='#eef1f6';g.fillRect(0,0,W,H);
  if(sample==='full'){
   const x=W/2,y=H-5*z;g.fillStyle='#19243b22';g.beginPath();g.ellipse(x,y,9*z,z*1.5,0,0,Math.PI*2);g.fill();
   withSample(shape,arr,()=>Hero.draw(g,x,y,{d:dir,weapon},z));
  }else{
   const {w,h}=shape,ox=Math.round((W-w*units)/2),oy=Math.round((H-h*units)/2);
   g.strokeStyle='#bcc6d5';g.lineWidth=2;g.strokeRect(ox-1,oy-1,w*units+2,h*units+2);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    g.fillStyle=(x+y)%2?'#e3e7ee':'#ffffff';g.fillRect(ox+x*units,oy+y*units,units,units);
   }
   paintPixels(g,arr,w,h,units,ox,oy,flipped());
  }
 });
}
function sizePreview(){
 const w=widthBox.valueAsNumber,h=heightBox.valueAsNumber,{w:oldW,h:oldH}=part();
 const notice=el('resizeNotice');
 const valid=[w,h].every(n=>Number.isInteger(n)&&n>=1&&n<=maxSize);
 marks('[data-sample]','sample',sample);marks('[data-anchor]','anchor',anchor);
 el('anchorName').textContent='固定 · '+anchorNames[anchor];
 el('anchorHint').textContent=anchor===7&&isHead()?'固定下巴，从头顶和两侧增减画布。':'选择调整画布时保持不动的位置。';
 el('currentSize').textContent=oldW+' × '+oldH;
 el('resultSize').textContent=valid?w+' × '+h:'—';
 el('resizeApply').disabled=!valid||(oldW===w&&oldH===h);
 draft=valid?resizeCanvas(w,h):null;
 let tip=isHead()?'只调整当前头部。其他独立朝向保持原尺寸。':'所有使用此部件的动作都会更新。';
 if(isHead()&&dir!==mirrorDir(dir)&&!link())tip='此部件由左右共用，两个朝向都会更新。';
 let warn='';
 if(!valid)warn='宽高请输入 1 到 '+maxSize+' 的整数。';
 else if(draft.shape.p.some(n=>Math.abs(n)>maxSize*2)){warn='固定点偏移过大，请选择其他固定位置。';el('resizeApply').disabled=true}
 else if(draft.arr.filter(Boolean).length<current().filter(Boolean).length)warn='缩小画布会裁掉部分像素，应用后可以撤销。';
 else if(isHead()&&draft.shape.p[1]>25)warn='头部过高，部分动作可能超出游戏绘制范围。';
 else if(!visibleParts(dir).has(id))warn='这个部件在站姿中不可见，请查看部件对比。';
 notice.textContent=warn||tip;notice.classList.toggle('warn',!!warn);
 if(draft)renderSize(draft);
}
function sizeStep(diff){
 widthBox.value=minmax((widthBox.valueAsNumber||part().w)+diff,1,maxSize);
 heightBox.value=minmax((heightBox.valueAsNumber||part().h)+diff,1,maxSize);
 sizePreview();
}
for(const [i,name] of anchorNames.entries()){
 const b=document.createElement('button');b.dataset.anchor=i;b.title=name;b.setAttribute('aria-label',name);
 b.onclick=()=>{anchor=i;sizePreview()};el('anchors').append(b);
}
for(const b of all('[data-sample]'))b.onclick=()=>{sample=b.dataset.sample;sizePreview()};
widthBox.oninput=heightBox.oninput=sizePreview;
el('smaller').onclick=()=>sizeStep(-2);
el('bigger').onclick=()=>sizeStep(2);
el('sizeDefault').onclick=()=>{widthBox.value=part().w;heightBox.value=part().h;sizePreview()};
el('resize').onclick=()=>{
 if(stroke)return;
 compare(false);
 anchor=isHead()?7:4;sample='part';
 el('resizeWhat').textContent=heroNames[who]+' · '+el('title').textContent;
 widthBox.value=part().w;heightBox.value=part().h;
 sizePreview();sizeDialog.showModal();widthBox.focus();widthBox.select();
};
el('resizeCancel').onclick=el('closeResize').onclick=()=>sizeDialog.close();
el('resizeApply').onclick=()=>{
 if(!draft||el('resizeApply').disabled)return;
 const rec=before(),{shape,arr}=draft;
 assign(who,id,arr,shape);sizeDialog.close();commit(rec);
 message('已应用 '+shape.w+' × '+shape.h+' 像素，可撤销');
};
sizeDialog.onclose=()=>{draft=null;board.focus({preventScroll:true})};
