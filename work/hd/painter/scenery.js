// Scene sheets stay separate from rig slots. Keep one neutral frame per
// design and repaint only changed cells on each of its light variants.
const isScene=()=>who==='scene';
const scenes=(()=>{
 const entries=new Map(),groups=new Map(),filter=el('sceneFilter');
 const tone=2;
 function add(key,group,name,make,apply,lit=false){
   entries.set(key,{key,group,name,make,apply,lit});
   if(!groups.has(group))groups.set(group,[]);
   groups.get(group).push(key)
 }
 function series(prefix,group,n,make,apply,lit=false){
   for(let i=0;i<n;i++)add(prefix+'-'+(i+1),group,group+' '+String(i+1).padStart(2,'0'),
     light=>make(i,light),apply?pixels=>apply(i,pixels):null,lit)
 }
 add('maple-gold','秋树','金黄秋树',()=>StreamTrees.make(9));
 add('maple-red','秋树','橘红秋树',()=>StreamTrees.make(10));
 series('spruce','云杉',8,i=>StreamTrees.make(i+1));
 series('reed','芦苇',12,i=>({frame:StreamReeds.frame(i,tone)}),(i,p)=>StreamReeds.apply(i,p));
 for(const [id,name,start] of [['fern','蕨类',0],['grass','草丛',4],['flower','野花',8]])
   series(id,name,4,(i,l)=>StreamHerbs.make(i+start,l),null,true);
 series('rock','岸石',12,(i,l)=>StreamRocks.make(i,l,false),null,true);
 series('wet','水下岩石',12,(i,l)=>StreamRocks.make(i,l,true),null,true);
 ['方石柱','倾斜断柱','低矮残柱','斜顶石柱','叠砌高柱'].forEach((name,i)=>
   add('pillar-'+(i+1),'石柱',name,()=>({frame:PillarArt.frame(i)}),p=>PillarArt.apply(i,p)));
 add('fish-1','水面','溪鱼',()=>({frame:Stream.minnow}));
 add('glint-1','水面','水面星光',()=>({frame:Stream.glint}));
 add('burger','补给','回复汉堡',()=>BurgerArt);
 for(const [id,name] of Object.entries({ac:'双扇空调',box:'电控柜',cargo:'货箱',cone:'路锥',shard:'裂晶',tower:'广告钢塔',tank:'楼顶水箱'}))
   add('roof-'+id,'天台',name,()=>({frame:RoofProps.make(id)}));
 for(const [name,keys] of groups)filter.add(new Option(name+' · '+keys.length,name));
 db.scene={};base.scene={};shapes.scene={};
 const storage='project-pixelz.scenery.v1',edits=new Map();
 const format='Project-PixelZ/Scenery';
 function read({frame,left=0,top=0,w=frame.width,h=frame.height}){
   const ctx=frame.getContext('2d');
   return {ctx,left,top,original:ctx.getImageData(left,top,w,h)}
 }
 // Unlike rig parts, plants and water contain semi-transparent pixels.
 function decode(bytes){
   const a=new Array(bytes.length/4);
   for(let i=0,j=0;i<a.length;i++,j+=4)a[i]=((bytes[j+3]<<24)|(bytes[j]<<16)|(bytes[j+1]<<8)|bytes[j+2])>>>0;
   return a
 }
 function set(bytes,i,c){
   const j=i*4;
   bytes[j]=c>>16&255;bytes[j+1]=c>>8&255;bytes[j+2]=c&255;bytes[j+3]=c>>>24
 }
 function load(k){
   const entry=entries.get(k);
   if(entry.image)return entry;
   const tile=read(entry.make(tone)),{width:w,height:h,data}=tile.original;
   entry.tiles=[];entry.tiles[tone]=tile;
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   entry.image=canvas;entry.ctx=canvas.getContext('2d');
   entry.frame=entry.ctx.createImageData(w,h);
   source[k]=shapes.scene[k]={w,h,p:[w>>1,h]};
   base.scene[k]=decode(data);db.scene[k]=base.scene[k].slice();
   entry.ctx.putImageData(tile.original,0,0);
   return entry
 }
 function image(k,values){
   const entry=load(k);
   if(values){
     const frame=entry.frame;
     for(let i=0;i<values.length;i++)set(frame.data,i,values[i]);
     entry.ctx.putImageData(frame,0,0)
   }
   return entry.image
 }
 function apply(k){
   const entry=load(k),arr=db.scene[k],pixels=new Map();
   arr.forEach((c,i)=>{if(c!==base.scene[k][i])pixels.set(i,c)});
   if(pixels.size)edits.set(k,pixels);else edits.delete(k);
   image(k,arr);
   entry.revision=(entry.revision||0)+1;
   if(entry.group==='水面')delete backdrops.water;
   else if(['蕨类','草丛','野花'].includes(entry.group))delete backdrops.land;
   if(entry.apply){entry.apply(pixels);return}
   if(entry.group==='天台')Rooftop.invalidate();
   const {w,h}=source[k],neutral=entry.tiles[tone].original.data;
   for(const light of entry.lit?[0,1,2,3,4]:[tone]){
     const tile=entry.tiles[light]??=read(entry.make(light));
     const {ctx,left,top,original}=tile;
     if(!pixels.size){ctx.putImageData(original,left,top);continue}
     const out=ctx.createImageData(w,h),bytes=out.data;
     bytes.set(original.data);
     for(const [i,c] of pixels){
       set(bytes,i,c);
       // Use the material's own change of illumination at this pixel.
       if(c&&light!==tone&&neutral[4*i+3]){
         for(let j=i*4;j<i*4+3;j++)bytes[j]+=original.data[j]-neutral[j]
       }
     }
     ctx.putImageData(out,left,top)
   }
 }
 function pack(){
   return {format,version:1,edits:[...edits].map(([id,pixels])=>{
     const {w,h}=source[id];return {id,w,h,pixels:[...pixels]}
   })}
 }
 function unpack(data){
   if(data?.format!==format||data.version!==1||!Array.isArray(data.edits)||data.edits.length>entries.size)
     throw Error('请选择场景素材的修改记录');
   const seen=new Set();
   return data.edits.map(({id:k,w,h,pixels})=>{
     if(!entries.has(k)||seen.has(k))throw Error('场景素材编号不匹配');
     seen.add(k);load(k);
     const shape=source[k],arr=base.scene[k].slice();
     if(shape.w!==w||shape.h!==h||!Array.isArray(pixels)||pixels.length>w*h)throw Error('素材尺寸不匹配');
     for(const [i,c] of pixels){
       if(!Number.isInteger(i)||i<0||i>=arr.length||!Number.isInteger(c)||c<0||c>0xffffffff)throw Error('无效的像素数据');
       arr[i]=c
     }
     return {v:'scene',k,arr,shape}
   })
 }
 function restore(){
   const str=localStorage.getItem(storage);
   if(str)for(const {k,arr} of unpack(JSON.parse(str))){db.scene[k]=arr;apply(k)}
 }
 function thumb(button,k){
   const revision=entries.get(k).revision||0;
   if(button.painted===revision)return;
   button.painted=revision;
   const sprite=image(k),canvas=button.firstChild,g=canvas.getContext('2d'),s=canvas.width;
   const scale=(s-4)/Math.max(sprite.width,sprite.height);
   const w=Math.round(sprite.width*scale),h=Math.round(sprite.height*scale);
   g.clearRect(0,0,s,s);g.imageSmoothingEnabled=scale<1;
   g.drawImage(sprite,Math.floor((s-w)/2),Math.floor((s-h)/2),w,h);
   button.classList.toggle('edited',edits.has(k))
 }
 function list(){
   const left=el('list'),strip=el('variants'),group=entries.get(id).group;
   if(filter.value&&filter.value!==group)filter.value='';
   if(left.dataset.category!==filter.value){
     left.dataset.category=filter.value;
     left.replaceChildren();
     let n=0;
     for(const [category,keys] of groups){
       if(filter.value&&filter.value!==category)continue;
       const label=document.createElement('label');label.textContent=category;
       if(!filter.value)left.append(label);
       for(const k of keys){
         const {name}=load(k),{w,h}=source[k],b=card(72,name);
         const size=document.createElement('small');size.textContent=w+'×'+h;
         b.dataset.part=k;b.title=name+' · '+size.textContent+' px';b.append(size);
         b.onclick=()=>{choose('scene',dir,k);showPane('center')};
         left.append(b);n++
       }
     }
     el('partCount').textContent=n+' 件'
   }
   if(strip.dataset.group!==group){
     strip.dataset.group=group;strip.replaceChildren();
     for(const k of groups.get(group)){
       const {name}=entries.get(k),b=card(104,name);
       b.dataset.variant=k;b.title=name;b.onclick=()=>choose('scene',dir,k);
       strip.append(b)
     }
   }
   marks('#variants button','variant',id);
   marks('#list button','part',id);
   strip.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function thumbs(){
   for(const b of all('#list button'))thumb(b,b.dataset.part);
   for(const b of all('#variants button'))thumb(b,b.dataset.variant)
 }
 filter.onchange=()=>{
   if(stroke)return;
   const keys=groups.get(filter.value);
   choose('scene',dir,keys&&!keys.includes(id)?keys[0]:id)
 };
 const backdrops={};
 // Sample the stream's own terrain without switching the live battlefield.
 function backdrop(name){
   if(backdrops[name])return backdrops[name];
   const water=name==='water',c=document.createElement('canvas');
   c.width=144;c.height=126;
   const g=c.getContext('2d'),image=g.createImageData(c.width,c.height),target=new Uint32Array(image.data.buffer);
   const {ground}=Stream.floor;
   for(let y=0,i=0;y<c.height;y++)for(let x=0;x<c.width;x++){
     target[i++]=ground[StreamFloor.index((water?261:213)+x,(water?92:244)+y)]
   }
   g.putImageData(image,0,0);
   if(water){
     for(const [x,y] of [[18,35],[32,93],[107,25],[119,87]])g.drawImage(Stream.glint,x,y)
   }else{
     g.scale(1/StreamArt.step,1/StreamArt.step);
     for(const [i,x,y] of [[2,16,85],[6,34,101],[10,115,79],[9,121,104],[0,25,50]])
       StreamHerbs.make(i,2).draw(g,x*StreamArt.step,y*StreamArt.step)
   }
   return backdrops[name]=c
 }
 let background='plain';
 function previewArt(){
   if(host.hidden||host.classList.contains('animating'))return;
   const g=preview.getContext('2d'),w=preview.width,h=preview.height;
   const c=image(id);
   const scale=Math.min((w*.84)/c.width,(h*.88)/c.height),z=scale>=1?Math.floor(scale):scale;
   const W=Math.round(c.width*z),H=Math.round(c.height*z),x=Math.round((w-W)/2),y=Math.round((h-H)/2);
   g.imageSmoothingEnabled=false;
   if(background==='plain'){g.fillStyle=backgrounds[bg];g.fillRect(0,0,w,h)}
   else g.drawImage(backdrop(background),0,0,w,h);
   g.drawImage(c,x,y,W,H)
 }
 for(const b of all('#habitat button'))b.onclick=()=>{
   background=b.dataset.bg;marks('#habitat button','bg',background);
   el('scene').hidden=background!=='plain';previewArt()
 };
 marks('#habitat button','bg',background);
 return {entries,storage,edits,load,apply,pack,unpack,restore,image,list,thumbs,previewArt,decode,get plain(){return background==='plain'}}
})();
