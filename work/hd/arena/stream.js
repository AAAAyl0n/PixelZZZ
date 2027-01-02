// Shallows. Place reeds in banks at their projected roots. Submerged
// rocks stay below the moving surface and never obstruct a fighter.
const Stream=(()=>{
 const {step:S,snap,period:size,local}=StreamArt;
 const {floor,round,abs,sin,cos,min,max,ceil}=Math;
 const {bank,channel,index}=StreamFloor;
 const clamp=x=>min(1,max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
 const at=(x,y)=>index(floor(x/2),floor(y/2));
 let enabled=['stream','garden'].includes(new URLSearchParams(location.search).get('scene'));
 const objects=[],solids=[],visible=[],below=[],fish=[],sparkles=[],trees=new Map();
 let atlas,seed=15702;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const rnd=n=>floor(rand()*n);
 function shadow(x,y,w,h,alpha){
   for(let j=floor((y-h)/2);j<=(y+h)/2;j++)for(let i=floor((x-w)/2);i<=(x+w)/2;i++){
     const k=index(i,j),u=(i*2-x)/w,v=(j*2-y)/h,r=1-u*u-v*v;
     if(r<0)continue;
     const a=alpha*ease(r),c=atlas.ground[k],d=1-a;
     atlas.ground[k]=0xff000000|((c&255)*d+10*a)|((((c>>8)&255)*d+22*a)<<8)|((((c>>16)&255)*d+32*a)<<16);
     atlas.light[k]*=1-a
   }
 }
 function place(kind,x,y,n,wet=false){
   const k=at(x,y),light=atlas.light[k]/255;
   const level=round(4*clamp((light-.26)/.74));
   let sprite;
   if(kind==='tree'){
     if(!trees.has(n))trees.set(n,StreamTrees.make(n));
     sprite=trees.get(n);
     solids.push({kind,x,y,radius:n<=8?22:32,height:320,hp:1,stone:true,scenery:true});
     shadow(x-68,y+56,sprite.width*.60,149,.76);
     shadow(x,y,72,44,.8)
   }else if(kind==='herb'){
     sprite=StreamHerbs.make(n,level);
     shadow(x-4,y+1,17,7,.29)
   }else if(kind==='reed'){
     sprite=StreamReeds.make(n,level);
     shadow(x-15,y+6,49,19,.23)
   }else{
     sprite=StreamRocks.make(n,level,wet);
     if(!wet&&sprite.width>=86)solids.push({kind,x,y:y-10,radius:sprite.width*.32,height:sprite.height,hp:1,stone:true,scenery:true});
     shadow(x-8,y-5,sprite.width*.8,sprite.height*.42,wet?.20:.42)
   }
   objects.push({kind,x,y,wet,...sprite})
 }
 function prepare(){
   if(atlas)return atlas;
   atlas=StreamFloor.generate();
   // A few close trees frame the near bank, leaving a continuous open
   // lane across the stream. The same stands cast shade onto the next tile.
   for(const args of [
     [-123,377,2],[-32,501,8],[122,703,1],[210,828,4],[-100,766,6],
     [1042,1009,5],[1314,950,4],[1481,872,2],[871,1090,3],
     [1111,150,8],[1210,232,6],[1382,129,1],[1509,307,2],[1376,354,9],[1535,468,10],
     [57,-260,2],[305,-48,5],[404,-183,3],[-213,-86,1],[853,-200,7],[641,-173,9],
     [452,1417,6],[284,1300,2],[148,1162,3],[557,1206,7],[1164,1286,1],[945,1333,10],
     [-180,1162,6],[-36,1158,4],[695,1442,5],[1389,1403,5],[1520,1212,4]
   ])place('tree',...args);
   for(const [x,y,n] of [[392,258,4],[315,182,8],[809,440,6],[379,288,1],[893,395,1],
       [742,495,0],[942,618,3],[172,146,2],[251,124,0],[1090,552,9],[1259,653,6],
       [481,201,0],[811,393,3],[482,153,5],[92,235,3]]){
     if(atlas.water[at(x,y)])place('rock',x,y,n,true)
   }
   for(let i=0;i<102;i++){
     const x=rnd(size),y=rnd(size);
     if(abs(local(x-627))<708&&abs(local(y-301))<430)continue;
     place('rock',x,y,rnd(12),!!atlas.water[at(x,y)])
   }
   for(const [x,y,n] of [[416,472,10],[443,481,2],[718,100,5],[1041,301,7],
     [1258,225,9],[965,-79,4],[499,-82,7],[867,746,7],[263,424,4],[1169,403,2]]){
     place('rock',x,y,n,!!atlas.water[at(x,y)])
   }
   for(const side of [-1,1]){
     for(let row=0;row<5;row++)for(let x=-350+rnd(48);x<1698;x+=60+rnd(48)){
       const phase=x*Math.PI/1024;
       const cluster=sin(phase*7+row*.73)+cos(phase*13+row*1.33);
       if(cluster<-.7||row>=3&&rand()>.46||row>=4&&cluster<.4)continue;
       const y=bank(x,side)+side*(21+row*42+rnd(30));
       if(atlas.water[at(x,y)]||abs(local(x-620))<125&&abs(local(y-364))<150)continue;
       place('reed',x,y,rnd(12))
     }
   }
   for(const [x,side,offset] of [[269,-1,23],[312,-1,15],[822,-1,24],[922,1,47],[956,1,37],
     [560,1,30],[1102,-1,18],[599,-1,18],[30,1,26],[1497,1,37]]){
     place('reed',x,bank(x,side)-side*offset,rnd(12))
   }
   for(let i=0;i<125;i++){
     const x=rnd(size),y=channel(x)+rnd(332)-167;
     if(atlas.water[at(x,y)]>22)sparkles.push({x,y,phase:rand()*6,i})
   }
   for(const [x,y] of [[290,179],[433,314],[900,443],[1134,543],[62,98],[1345,679],[1534,575]]){
     fish.push({x,y,phase:rand()*6})
   }
   // Mossy pockets hold a few related plants. Dry ridges are sparser,
   // with a rare group of tiny pale blossoms breaking up the seed heads.
   for(let i=0;i<211;i++){
     const cx=rnd(size),cy=rnd(size),k=at(cx,cy);
     if(atlas.water[k]||atlas.density[k]<80)continue;
     const family=rnd(10);
     for(let j=rnd(4);j>=0;j--){
       const x=cx+rnd(108)-54,y=cy+rnd(56)-28,q=at(x,y);
       if(atlas.water[q]||atlas.density[q]<64)continue;
       const blossom=family>7&&j<2&&atlas.light[q]>90;
       place('herb',x,y,(blossom?8:family>3?4:0)+rnd(4))
     }
   }
   for(const [x,y,n] of [[251,527,10],[277,512,9],[280,554,1],[1032,232,11],[986,184,9],[967,206,5],
     [383,625,10],[405,630,9],[357,674,1],[770,-18,9],[792,-13,10],[741,-10,6],[786,47,1],[1061,274,3],[667,651,8],[701,670,5],[579,687,2],[446,114,1]]){
     if(!atlas.water[at(x,y)])place('herb',x,y,n)
   }
   return atlas
 }
 let gridX,gridY,near=[];
 function obstacles(x,y){
   if(!enabled)return [];
   prepare();
   const a=floor(x/512),b=floor(y/512);
   if(a===gridX&&b===gridY)return near;
   gridX=a;gridY=b;
   const left=a*512-1280,top=b*512-1280,previous=near;
   near=[];
   for(const o of solids){
     for(let u=o.x+ceil((left-o.x)/size)*size;u<left+3072;u+=size){
       for(let v=o.y+ceil((top-o.y)/size)*size;v<top+3072;v+=size){
         near.push(previous.find(s=>s.x===u&&s.y===v)??{...o,x:u,y:v})
       }
     }
   }
   return near
 }
 function surface(g,l,top,w,h,t){
   g.save();
   for(const o of sparkles){
     const f=sin(t*2.65+o.phase*17);
     if(f<.26)continue;
     const x=snap(l+w/2+local(o.x-l-w/2)+cos(t*.88+o.i)*7);
     const y=snap(top+h/2+local(o.y-top-h/2)+sin(t*.92+o.i)*3);
     if(x<l-18||x>l+w+18||y<top-12||y>top+h+12)continue;
     g.fillStyle='#e4ffef';g.globalAlpha=f*f*(o.i%3?.65:.92);
     if(o.i%7===1&&f>.82){
       g.fillRect(x-2*S,y,5*S,S);g.fillRect(x,y-S,S,3*S)
     }else g.fillRect(x,y,S*(1+o.i%3),S)
   }
   for(const o of fish){
     const a=o.phase+t*.48;
     const x=snap(l+w/2+local(o.x-l-w/2)+39*sin(a)),y=snap(top+h/2+local(o.y-top-h/2)+19*cos(a*1.7));
     if(!atlas.water[at(x,y)])continue;
     const d=cos(a)>0?1:-1,dy=sin(a*1.7)>0?-1:1;
     g.fillStyle='#0c3544';g.globalAlpha=.42;g.fillRect(x-S*2,y+S*2,5*S,2*S);
     g.fillStyle='#dd833a';g.globalAlpha=.94;
     g.fillRect(x-2*S,y,4*S,2*S);g.fillRect(x+(d>0?0:-2*S),y+dy*S,2*S,2*S);
     g.fillStyle='#fbc457';g.fillRect(x-S,y,2*S,S);
     g.globalAlpha=.75;g.fillRect(x-d*3*S,y-S*dy+round(sin(t*6+o.phase))*S,S,2*S)
   }
   g.restore()
 }
 // Keep wakes where the feet actually touched the water. A dash leaves
 // expanding rings behind it instead of carrying them along with the hero.
 let lastX=0,lastY=0,lastStep=-1;
 const trail=[];
 function splashes(g,p,t){
   const d=Math.hypot(lastX-p.x,lastY-p.y);
   if(t<lastStep||d>145)trail.length=0;
   if(d>29||lastStep>t){
     if(d<145&&atlas.water[at(p.x,p.y)]&&t-lastStep>.052)trail.push({x:p.x,y:p.y,t,run:p.act==='dash'});
     lastX=p.x;lastY=p.y;lastStep=t
   }
   while(trail.length&&t-trail[0].t>.51)trail.shift();
   g.save();
   for(const s of trail){
     const k=(t-s.t)/.51,rad=17+36*k;
     g.fillStyle='#d1ffff';g.globalAlpha=(1-k)*.77;
     for(let i=0;i<22;i++){
       const a=i*Math.PI/11,x=snap(s.x+rad*cos(a)),y=snap(s.y+rad*.6*sin(a));
       if(atlas.water[at(x,y)])g.fillRect(x,y,2*S,S);
       const f=k*(1.3+i%5*.13);
       if(i%2===0&&f<1)g.fillRect(x,y-snap((s.run?144:74)*f*(1-f)),S,i%4?S:2*S)
     }
   }
   g.restore()
 }
 function ground(g,l,top,w,h,t,p){
   prepare();
   let i=0,j=0;
   for(const o of objects){
     const half=o.width*.5;
     for(let x=o.x+size*ceil((l-half-o.x)/size);x<l+w+half;x+=size){
       for(let y=o.y+size*ceil((top-48-o.y)/size);y<top+h+o.height;y+=size){
         const v=o.wet?(below[j++]??={}):(visible[i++]??={});
         v.o=o;v.x=snap(x);v.y=snap(y)
       }
     }
   }
   visible.length=i;below.length=j;
   g.save();g.imageSmoothingEnabled=false;
   for(const {o,x,y} of below){
     g.globalAlpha=.87-.27*atlas.water[at(x,y)]/255;
     o.draw(g,x,y,t)
   }
   g.globalAlpha=1;surface(g,l,top,w,h,t);splashes(g,p,t);
   // Reeds hanging over the water leave a short broken reflection.
   for(const {o,x,y} of visible){
     if(o.kind!=='reed'||!atlas.water[at(x,y+12)])continue;
     g.save();g.globalAlpha=.13;g.translate(x,y);g.scale(1,-.58);
     o.draw(g,0,0,t);
     g.restore()
   }
   g.restore()
 }
 function cover(v,p){
   const {height,width,kind}=v.o,dy=v.y-p.y;
   if(dy<=0||dy>height+36||kind==='herb')return 0;
   const range=kind==='tree'?40+width*.37*ease((dy+22)/124):width*.42;
   return ease(dy/18)*ease((height+18-dy)/46)*ease((range+32-abs(v.x-p.x))/43)
 }
 function actors(list,g,p,enemies,t){
   for(const v of visible){
     let mask=cover(v,p);
     for(const e of enemies)if(e.alpha>.1)mask=max(mask,cover(v,e));
     const {x,y,o}=v;
     list.push({y,draw(){
       g.save();g.imageSmoothingEnabled=false;
       if(mask)g.globalAlpha*=1-mask*.78;
       o.draw(g,x,y,t);g.restore()
     }})
   }
 }
 // Mirror the already rasterised fighter, not a second animation. Sampling
 // narrow strips gives a moving surface without reading the canvas back.
 function reflect(g,x,y,t,source,O,B,unit){
   if(!atlas?.water[at(x,y)])return;
   g.save();g.imageSmoothingEnabled=false;
   g.translate(snap(x),snap(y));g.scale(1,-1);
   const rows=min(B,47),width=source.width;
   for(let i=0;i<rows;i+=2){
     if(!atlas.water[at(x,y+i*S)])break;
     const offset=round(.48*sin(i*.51+t*3.4)+sin(i*.93-t*2)*i/26);
     g.globalAlpha=(.43-i*.004)*(.89+.105*sin(t*2+i));
     g.drawImage(source,0,B-i-2,width,2,-O*unit+offset*S,-(i+2)*S,width*unit,2*S)
   }
   g.restore()
 }
 function wake(g,x,y,t,heavy=false){
   if(!atlas?.water[at(x,y)])return;
   g.save();g.fillStyle='#bdf5e9';
   const r=heavy?13:8;
   for(let j=0;j<2;j++){
     const a=(t*.92+j*.5+x*.005)%1;
     for(let i=0;i<28;i++){
       const u=i*Math.PI/14;
       g.globalAlpha=(1-a)*(.5+.45*sin(3*u+t*5));
       const X=snap(x+cos(u)*(r+a*8)*S),Y=snap(y+sin(u)*(r*.5+a*3)*S);
       if(atlas.water[at(X,Y)])g.fillRect(X-S,Y,3*S,S)
     }
   }
   g.fillStyle='#a9ede4';g.globalAlpha=.53;
   g.fillRect(snap(x)-5*S,snap(y),9*S,S);
   g.fillRect(snap(x)-3*S,snap(y)+S,7*S,S);g.restore()
 }
 function mount(){
   const buttons=[$('biome'),$('phoneBiome')];
   function label(){
     for(const b of buttons){
       const name=enabled?'芦苇浅溪':'原野草地';
       b.querySelector('b').textContent=name;
       b.setAttribute('aria-label','切换场景，当前为'+name);
       b.title='切换至'+(enabled?'原野草地':'芦苇浅溪')
     }
   }
   function swap(){
     enabled=!enabled;trail.length=0;lastStep=-1;
     if(enabled){
       prepare();
       Quarry.fitStream();
       Quarry.constrain(hero);
       for(const v of Duel.targets())Quarry.constrain(v)
     }
     Turf.reset();
     label();
     const u=new URL(location.href);
     u.searchParams.set('scene',enabled?'stream':'meadow');
     try{history.replaceState(history.state,'',u)}catch{} // Local file previews can disallow URL changes.
   }
   for(const b of buttons){
     for(const i of b.querySelectorAll('[data-icon]'))i.innerHTML=uiGlyph(i.dataset.icon);
     b.onclick=swap
   }
   label()
 }
 return {mount,obstacles,ground,actors,reflect,wake,get enabled(){return enabled},get floor(){return prepare()}}
})();
