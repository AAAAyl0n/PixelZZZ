// "Old Quarter". Render at the same pixel pitch as the combatants. Each
// horizontal platform keeps its axes parallel to the screen at every zoom.
const Rooftop=(()=>{
 const S=StreamArt.step,ox=48,oy=124;
 const {L,T,W,H}=RoofDeck,{round,abs,sin,cos,min,max}=Math;
 const props=[];
 let map;
 function prepare(){
   if(map)return map;
   if(!props.length){
     // The service shelves extend past the rails. Leave the entrances,
     // stair landing and the full width of the south ramp clear.
     for(const [id,x,y] of [
       ['tank',-127,6],['box',-89,7],['cargo',-59,4],
       ['ac',25,0],['cone',58,2],['tower',311,0],['shard',354,2],
       ['cone',101,-25],['cone',248,-25],['cone',65,-84],
       ['box',361,92],['cargo',361,124],['cone',352,142],
       ['shard',-166,95],['cargo',-15,217],['cone',5,214],['cone',52,218],
       ['shard',320,244],['cargo',287,243],['cone',275,242],['cone',57,245],
       ['box',295,295],['cone',61,301]
     ])props.push({id,x,y,sprite:RoofProps.make(id)})
   }
   return map=RoofDeck.build(props)
 }
 function light(x,y){
   const i=round((x-ox)/S)-L,j=round((y-oy)/S)-T;
   if(i<0||i>=W||j<0||j>=H)return .68;
   return .12+prepare().light[i+j*W]*.0034
 }
 function draw(g,left,top,w,h,t){
   const l=(left-ox)/S,b=(top-oy)/S;
   g.save();g.translate(ox-left,oy-top);g.scale(S,S);
   g.imageSmoothingEnabled=false;
   RoofCity.draw(g,l,b,w/S,h/S,t);
   g.drawImage(prepare().base,L,T);
   if(Quarry.active){
     for(const p of Quarry.pillars){
       if(!p.height||!p.hp)continue;
       const r=p.radius/S,x=(p.x-ox)/S,y=(p.y-oy)/S;
       g.fillStyle='#24253877';
       for(let j=-round(.7*r);j<=round(RoofProjection.sy*p.height/S);j++){
         const k=min(p.height/S,max(0,j/RoofProjection.sy)),a=r*(1-.22*k*S/p.height);
         g.fillRect(round(x+RoofProjection.sx*k-a),round(y)+j,round(2*a),1)
       }
     }
   }
   g.restore()
 }
 // Flatten the live character's opaque cells onto the same shadow plane
 // as the steelwork. Merge adjacent stamps before compositing, so a dark
 // patch is never drawn twice. The light map also clips to the roof edge.
 let cast;
 function castActor(g,x,y,rgba,width,cx,cy,lift=0){
   if(!map)return;
   const {sx,sy}=RoofProjection,u=round((x-ox)/S),v=round((y+lift-oy)/S);
   const above=round(lift/S),cols=width+cy,rows=round(sy*cy)+2;
   if(!cast||cast.width<cols||cast.height<rows){
     const canvas=document.createElement('canvas');
     canvas.width=cols;canvas.height=rows;
     const ctx=canvas.getContext('2d'),frame=ctx.createImageData(cols,rows);
     cast={canvas,ctx,frame,width:cols,height:rows,pixels:new Uint32Array(frame.data.buffer)}
   }
   const {canvas,ctx,frame,pixels}=cast;
   pixels.fill(0);
   const x0=u-cx+round(sx*above)-cy,y0=v+round(sy*above);
   for(let h=0;h<cy;h++){
     const j=round(sy*h),dx=cy+round(sx*h);
     const src=(cy-h)*width,row=(y0+j-T)*W+x0+dx-L;
     for(let i=0;i<width;i++){
       if(rgba[(src+i)*4+3]<168)continue;
       const sun=map.light[row+i];
       if(sun)pixels[j*cast.width+dx+i]=((sun>>1)<<24)|0x45332b
     }
   }
   ctx.putImageData(frame,0,0);
   g.save();g.imageSmoothingEnabled=false;
   g.drawImage(canvas,ox+x0*S,oy+y0*S,canvas.width*S,canvas.height*S);g.restore()
 }
 function actors(list,g,p,enemies,t){
   const [left,top,k]=cam;
   function layer(y,paint){
     list.push({y:oy+y*S,draw(){
       g.save();g.imageSmoothingEnabled=false;
       g.translate(ox,oy);g.scale(S,S);paint();g.restore()
     }})
   }
   for(const {id,x,y,sprite} of props){
     const a=x-round(sprite.width/2),b=y-sprite.height;
     if(ox+a*S>left+game.width/k||oy+b*S>top+game.height/k||
        ox+(a+sprite.width)*S<left||oy+y*S<top)continue;
     layer(y,()=>{
       const behind=v=>v.y<oy+y*S&&v.y>oy+(b-2)*S&&abs(v.x-ox-x*S)<(sprite.width*.5+6)*S;
       if(behind(p)||enemies.some(behind))g.globalAlpha*=.4;
       g.drawImage(sprite,a,b);
       if(id==='tower'&&sin(t*3.8)>.45){
         g.fillStyle='#ff8d6055';g.fillRect(a+39,b,5,5);
         g.fillStyle='#ffedc3';g.fillRect(a+41,b+2,2,1)
       }
     })
   }
   layer(390,()=>{
     g.drawImage(map.front,L,T);
     // A windsock tied to the north rail. Animate successive bands of
     // fabric in the same breeze as the paper above the lower platforms.
     g.fillStyle='#353743';g.fillRect(213,-128,2,36);
     g.fillStyle='#d0bf96';g.fillRect(214,-128,1,35);
     for(let i=0;i<25;i++){
       const j=round(i*(.14+.09*sin(t*2))+.09*i*sin(i*.27-t*4)),h=8-round(i*.18);
       g.fillStyle=i%10<6?'#b64927':'#c2b599';g.fillRect(212-i,-127+j,1,h);
       g.fillStyle=i%10<6?'#ee7541':'#fff1cc';g.fillRect(212-i,-127+j,1,h-3)
     }
     if(!fxOn)return;
     for(let i=0;i<19;i++){
       const a=t*(.8+i%3*.22)+i*9.4;
       const x=round(427-((t*(21+i%4*4)+i*157)%628));
       const y=round(-108+i*27+sin(a)*12+6*cos(a*1.3));
       const n=round(2*cos(a*4));
       g.fillStyle=sin(a*3)>.22?'#fff2d1ce':'#7d716690';
       g.fillRect(x,y,3,n||1);g.fillRect(x+3,y-1,1,n||1)
     }
   })
 }
 return {draw,light,castActor,actors,ox,oy,S,invalidate(){map=null},get enabled(){return Biomes.current==='roof'}}
})();
