// Each imprint is baked once, on the same cell grid as the fighter. Its
// world position, equipment, hair and cloth are frozen even during turns.
const DashEcho=(()=>{
 const life=.17,slots=[],active=[];
 let next=0,write=0;
 function clear(){active.length=0;next=write=0}
 function advance(dt){
   for(const e of active)e.age+=dt;
   while(active.length&&active[0].age>=life)active.shift();
 }
 function sample(a){
   if(a.time+1e-8<next||next>.151)return;
   next+=.05;
   if(!fxOn)return;
   const last=active.at(-1);
   if(last&&Math.hypot(a.x-last.x,a.y-last.y)<18)return;
   const {rgba,grid}=Hero.raster({...freePose(a),t:clock,showEdge:false});
   const {W,H,O,B}=grid;
   const canvas=slots[write]??=document.createElement('canvas');
   write=(write+1)%4;
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   // A cool half-tone preserves hair, jacket and weapon colours. Pick out
   // only the trailing rim; no blur, full outline or extra ground shadow.
   const stride=4*(Math.round(vx(a.travel))+Math.round(vy(a.travel))*W);
   for(let i=0;i<rgba.length;i+=4){
     if(!rgba[i+3])continue;
     const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
     const light=(r*3+g*5+b*2)/10;
     if(!rgba[i-stride+3]){
       rgba[i]=147+light*.39;rgba[i+1]=198+light*.26;rgba[i+2]=255;
     }else{
       rgba[i]=r*.72+light*.17+19;
       rgba[i+1]=g*.72+light*.19+17;
       rgba[i+2]=b*.66+light*.18+72;
     }
     // Thin out the last few rows where feet disappear into tall grass.
     rgba[i+3]*=.22+.78*ease((B+1-Math.floor(i/(4*W)))/7);
   }
   canvas.getContext('2d').putImageData(new ImageData(rgba,W,H),0,0);
   active.push({x:a.x,y:a.y,age:0,canvas,O,B});
 }
 function draw(g,p,opacity=1,unit=3.4){
   if(!active.length)return;
   g.save();g.imageSmoothingEnabled=false;
   const alpha=g.globalAlpha*opacity;
   for(const e of active){
     const distance=Math.hypot(p.x-e.x,p.y-e.y);
     const fade=ease((distance-6)/22)*(1-ease(e.age/life));
     if(fade<.01)continue;
     g.globalAlpha=alpha*.50*fade;
     g.drawImage(e.canvas,Math.round(e.x)-e.O*unit,Math.round(e.y)-e.B*unit,
       e.canvas.width*unit,e.canvas.height*unit);
   }
   g.restore();
 }
 return {sample,advance,draw,clear}
})();
