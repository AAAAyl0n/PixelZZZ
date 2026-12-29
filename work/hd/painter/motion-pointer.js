 const scene=$('scene'),strip=$('ruler');
 scene.onpointerdown=e=>{
   if(!enabled()||!showBones||e.button!==0)return;
   const [x,y]=coords(e),p=hit(x,y);if(!p)return;
   const roll=!guns()&&e.altKey&&rot(p.i),resize=!roll&&e.shiftKey&&rot(p.i);
   if(p.j!=null)bladeHand=p.j;
   mark=roll?18+p.j:resize?14+2*p.j:p.i;scene.setPointerCapture(e.pointerId);
   grabbing={p,x,y,init:offsets(),resize,roll,changed:false,angle:p.root?Math.atan2(y-oy-p.root[1]*unit,x-ox-p.root[0]*unit):0,total:0};
   render();
 };
 scene.onpointermove=e=>{
   const [x,y]=coords(e);
   if(!grabbing){
     const p=enabled()&&showBones&&hit(x,y);
     scene.style.cursor=p?'grab':'default';
     scene.title=!p?'':rot(p.i)?(guns()?'':'Alt 左右拖动翻刃 · ')+'Shift 拖动改变长度 · 直接拖动改变指向':p.blade?'沿垂直刀身的方向拖动，调整弯曲':'拖动关节';
     return;
   }
   const g=grabbing,i=g.p.i,dx=(x-g.x)/unit,dy=(y-g.y)/unit;
   if(!g.changed){if(Math.hypot(x-g.x,y-g.y)<1)return;remember();g.changed=true}
   const k=keyAt(),set=(a,b)=>k.v[a]=editValue(a,g.init[a]+b*sign(a));
   if(g.roll){
     set(18+g.p.j,(x-g.x)*1.5);
   }else if(g.resize||i>=14){
     const {axis:[c,s],length,scale}=g.p.blade;
     // A gun's reported length already includes its current scale.
     if(g.resize)set(14+2*g.p.j,100*(c*dx+s*dy)/Math.max(1,guns()?length/scale:length));
     else set(i,(c*dy-s*dx)/(.64*.64*(.52+.48*.64)));
   }else if(rot(i)){
     const a=Math.atan2(y-oy-g.p.root[1]*unit,x-ox-g.p.root[0]*unit);
     g.total+=Math.atan2(Math.sin(a-g.angle),Math.cos(a-g.angle))*180/Math.PI;g.angle=a;set(i,g.total);
   }else{set(i,dx);set(i+1,dy)}
   scene.style.cursor='grabbing';render();
 };
 scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=()=>{grabbing=null};
