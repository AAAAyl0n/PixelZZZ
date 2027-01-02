// Training pillars use the same ground coordinates for movement and attacks.
const Quarry=(()=>{
 const {depth,delta,dist,point}=EtherMoves;
 // Offsets from the player's spawn and rise order. The clear charge lane works
 // when a wave starts on either side of the open field.
 const layout=[[-367,-161,3],[165,-191,2],[93,220,1],[-229,0,0],[429,4,4]];
 let pillars=[],active=false,bursts=[],nearby,combined,spawn;
 function scenery(origin){
   if(typeof Stream==='undefined'||!Stream.enabled)return null;
   const p=origin||hero;
   return Stream.obstacles(p.x,p.y)
 }
 // Stream caches each neighbourhood. Keep references to the live stones
 // so that rising, broken and newly exposed cover agree on the same tick.
 function solids(){
   const fixed=scenery();
   if(!fixed?.length)return pillars;
   if(!pillars.length)return fixed;
   if(nearby!==fixed){nearby=fixed;combined=pillars.concat(fixed)}
   return combined
 }
 function fitPillars(origin,side,fixed){
   // Keep the charge lane and both spawn points clear when the wave starts
   // beside a tree or boulder. Try the nearest open ring, facing out first.
   const second={x:origin.x-150*side,y:origin.y+121};
   for(const p of pillars){
     const fits=q=>{
       if(Rooftop.enabled&&(!RoofPath.canPlant(q,p.radius)||dist(origin,q)<140))return false;
       const front=(q.x-origin.x)*side;
       if((front>-90&&front<355&&Math.abs(q.y-origin.y)<72)||dist(q,second)<84)return false;
       // Allow a heavy to pass between stones.
       const close=o=>o!==p&&dist(o,q)<o.radius+p.radius+72;
       return !fixed.some(close)&&!pillars.some(close)
     };
     if(fits(p))continue;
     const start=Math.atan2((p.y-origin.y)/depth,p.x-origin.x);
     const range=Rooftop.enabled?1920:480;
     search:for(let r=48;r<=range;r+=48)for(let i=0;i<16;i++){
       const q=point(p,start+i*Math.PI/8,r);
       if(fits(q)){Object.assign(p,q);break search}
     }
   }
 }
 function fitStream(){
   if(!spawn||spawn.fitted)return;
   const fixed=scenery(spawn);
   if(!fixed?.length)return;
   fitPillars(spawn,spawn.side,fixed);
   spawn.fitted=true
 }
 // Keep the stairs free even if the next wave starts on the upper level.
 // Reuse the living pillars and their damage when changing scenes.
 function fitRoof(origin,side=spawn?.side||1){
   if(!pillars.length)return;
   // A previous, unbounded scene may have started very far away.
   for(const p of pillars)if(dist(origin,p)>760){
     const [dx,dy]=layout[p.id];p.x=origin.x+side*dx;p.y=origin.y+dy
   }
   fitPillars(origin,side,[]);
   if(spawn)spawn.fitted=false
 }
 function reset(on,origin,side=1,emerge=false){
   active=on;bursts=[];nearby=combined=null;
   pillars=on?layout.map(([dx,dy,order],id)=>{
     const x=origin.x+side*dx,y=origin.y+dy;
     const {radius,height}=PillarArt.dimensions(id);
     // Raise the nearest stones first. Staggering the first visible frame
     // also spreads five mesh and shadow builds across separate frames.
     const rise=emerge?{time:-order*.045,u:0,height}:null;
     return {x,y,id,radius,height:rise?0:height,rise,hp:6,maxHp:6,flash:0,age:0,angle:0,stone:true}
   }):[];
   spawn=on?{x:origin.x,y:origin.y,side,fitted:false}:null;
   if(Rooftop.enabled)fitRoof(origin,side);
   else fitStream()
 }
 function damage(p,n,angle){
   if(!p.hp||p.scenery)return;
   p.hp=Math.max(0,p.hp-n);p.flash=1;p.angle=angle;
   if(!p.hp)sound('stoneFall',p.x);
   else sound('stoneChip',p.x,1.06-.025*p.hp,n===1?.65:1)
 }
 // First entry on a directed segment, including tangencies and contact
 // starts. A departing actor must be free to move away from a surface.
 function entry(a,p,c,b,r){
   const {x,y}=delta(a,p),along=x*c+y*b,side=x*b-y*c;
   if(along<=0||Math.abs(side)>r)return Infinity;
   return Math.max(0,along-Math.sqrt(Math.max(0,r*r-side*side)))
 }
 const bodyRadius=v=>v===hero?19:v.form==='heavy'?35:26;
 function trace(v,angle,length,size=bodyRadius(v),objects=solids()){
   const c=Math.cos(angle),b=Math.sin(angle);
   let stop=Infinity,stone=null;
   if(Rooftop.enabled){
     const edge=RoofPath.reach(v,c,b,length,size);
     if(edge<length)stop=edge
   }
   for(const p of objects)if(p.hp&&(v.lift||0)<p.height){
     const t=entry(v,p,c,b,size+p.radius);
     if(t<stop){stop=t;stone=p}
   }
   return {length:Math.max(0,Math.min(length,stop)),blocked:stop<=length,stone:stop<=length?stone:null}
 }
 function constrain(v){
   const objects=solids();
   const radius=bodyRadius(v);
   if(Rooftop.enabled)RoofPath.constrain(v,radius);
   if(!objects.length)return;
   // A cluster of rocks can have several touching discs. Resolve neighbours
   // again after a push, with a small bound on work in tight corners.
   for(let pass=0;pass<3;pass++){
     let moved=false;
     for(const p of objects)if(p.hp&&(v.lift||0)<p.height){
       const dx=v.x-p.x,dy=(v.y-p.y)/depth,size=p.radius+radius,d2=dx*dx+dy*dy;
       if(d2<size*size-1e-7){
         const a=d2>1e-12?Math.atan2(dy,dx):Math.PI;
         Object.assign(v,point(p,a,size));moved=true
       }
     }
     if(!moved)break
     if(Rooftop.enabled)RoofPath.constrain(v,radius)
   }
 }
 // Test the entire segment before applying a dodge. Actors are intentionally
 // absent from this sweep, so the dash still passes through opponents.
 function dash(a,from){
   if(Rooftop.enabled)RoofPath.constrain(a,bodyRadius(a),from);
   const objects=solids();
   if(!objects.length)return;
   const {x,y}=delta(from,a),len=Math.hypot(x,y);
   if(!len)return;
   const angle=Math.atan2(y,x),path=trace(from,angle,len,bodyRadius(a),objects);
   if(path.stone)Object.assign(a,point(from,angle,path.length))
 }
 function obstructed(a,p,objects=solids(),size=0){
   if(Rooftop.enabled&&RoofPath.blocked(a,p,size))return true;
   if(!objects.length)return false;
   const d=delta(a,p),r=Math.hypot(d.x,d.y);
   return r>0&&objects.some(q=>q.hp&&q.height&&q!==p&&entry(a,q,d.x/r,d.y/r,q.radius+size)<r)
 }
 // Pick a tangent on the same side until the waypoint is clear. Keep
 // attacking through cover a deliberate option for the shoulder rush.
 function steer(v,q){
   const objects=solids();
   if(!objects.length)return q;
   const d=delta(v,q),r=Math.hypot(d.x,d.y);
   if(r<1)return q;
   const a=Math.atan2(d.y,d.x),size=bodyRadius(v)+1;
   const p=trace(v,a,r,size,objects).stone;
   if(!p){v.detour=null;return q}
   if(v.detour?.stone!==p){
     // Carry the chosen side across adjoining rocks. Recalculating
     // at each join can trap a pursuer between two opposing tangents.
     const prev=v.detour?.stone;
     const linked=(p.scenery||prev?.scenery)&&prev?.hp&&dist(prev,p)<prev.radius+p.radius+2*size;
     const side=linked?v.detour.side:Math.sign(Math.cos(a)*(v.y-p.y)/depth-Math.sin(a)*(v.x-p.x))||1;
     v.detour={stone:p,side}
   }
   const angle=Math.atan2((p.y-v.y)/depth,p.x-v.x);
   const offset=Math.asin(cap((p.radius+size+3)/dist(v,p)))+.035;
   return point(v,angle+offset*v.detour.side,45)
 }
 function slash(a,dir0,range,shape,weapon){
   if(!active)return;
   for(const p of pillars)if(p.hp&&p.height){
     const {x,y}=delta(a,p),fwd=x*vx(dir0)+y*vy(dir0),lat=y*vx(dir0)-x*vy(dir0);
     const box=meleeBounds(shape,range,false,p.radius);
     if(box.contains(fwd,lat,a.attack?.heavy)&&!obstructed(a,p)){
       damage(p,weapon===2?3:2,dir0*Math.PI/4)
     }
   }
 }
 function smash(o,r,n){
   for(const p of pillars)if(p.hp&&p.height&&dist(p,o)<=r+p.radius)
     damage(p,n,Math.atan2((p.y-o.y)/depth,p.x-o.x))
 }
 function iron(v,prev,dt,old){
   const s=v.spec;
   if(!active||prev>s.end||prev+dt<s.start)return;
   // Expand the swept fist by this pillar's footprint without changing
   // the shared attack radius or its contact with the player.
   const fist={x:v.x,y:v.y,facing:v.facing,angle:v.angle,hit:v.hit,spec:{...s}};
   for(const p of pillars)if(p.hp&&p.height&&!v.stones.has(p.id)){
     fist.spec.radius=s.radius+p.radius;
     if(!EtherMoves.contact(fist,prev,dt,old,p,p))continue;
     v.stones.add(p.id);damage(p,s.id==='jab'?2:4,v.angle)
   }
 }
 function collapse(v){
   bursts.push({x:v.x,y:v.y,owner:v.slot,t:0});
   sound('surge',v.x,.72,.84);sound('glint',v.x,.68,.64,.05)
 }
 function tick(dt,attract){
   for(const p of pillars){
     if(p.rise){
       const s=p.rise;
       s.time+=dt;s.u=cap(s.time/.41);
       // Cover, pistol rays and airborne clearance follow the visible cap.
       p.height=Math.round(s.height*ease(s.u));
       if(s.u===1)p.rise=null
     }
     p.flash=cap(p.flash-dt/.14);
     if(!p.hp)p.age+=dt
   }
   for(const s of bursts){
     const prev=s.t;s.t+=dt;
     const reach=EtherMoves.moves.gravity.pull;
     attract(s,reach,238*(ease(s.t/.30)-ease(prev/.30)),true)
   }
   if(bursts.length)bursts=bursts.filter(s=>s.t<.36)
 }
 function ground(g){
   // Interrupting the gravity variant also creates a burst on open ground.
   if(!bursts.length)return;
   g.save();
   if(fxOn)for(const s of bursts){
     const k=s.t/.36;
     g.globalAlpha=Math.sin(k*Math.PI);
     for(let i=0;i<34;i++){
       const a=i*2.4,d=EtherMoves.moves.gravity.pull*(1-ease(k))*(.6+.4*(i%6)/5);
       const p=point(s,a,d),q=point(s,a,d+18*(1-k));
       g.beginPath();g.moveTo(p.x,p.y-20*k);g.lineTo(q.x,q.y-20*k);
       g.strokeStyle=i%2?'#ecdcff':'#9161f4';g.lineWidth=2;g.stroke()
     }
   }
   g.restore()
 }
 function actors(list,units){
   for(const p of pillars)if(p.height)list.push({x:p.x,y:p.y,draw:()=>{
     g.save();
     // Ease through the edge of occlusion. An actor skimming a corner
     // should not switch a whole pillar between opaque and half opacity.
     if(p.hp){
       const cover=a=>a.hp===0?0:Math.min(p.y-a.y,p.height+4-(p.y-a.y),
         p.radius+(a.form==='heavy'?43:26)-Math.abs(p.x-a.x));
       let overlap=cover(hero);
       for(const v of units)overlap=Math.max(overlap,cover(v));
       g.globalAlpha*=1-.52*ease(overlap/16)
     }
     PillarArt.draw(g,p);g.restore()
   }})
 }
 return {get pillars(){return pillars},get active(){return active},get bursts(){return bursts},
   get solids(){return solids()},
   bodyRadius,fitStream,fitRoof,reset,damage,entry,trace,constrain,obstructed,dash,steer,slash,smash,iron,tick,collapse,ground,actors}
})();
