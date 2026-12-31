// Optional SVG overlay. Only the simulation clocks drive its animation, so
// pause, hit stop and single stepping always agree with the attack pose.
const EtherRanges=(()=>{
 const ns='http://www.w3.org/2000/svg',toggle=$('showRanges');
 const storageKey='pixelz.arena.rangeHints';
 const svg=name=>document.createElementNS(ns,name);
 const layer=svg('svg');
 layer.id='enemyRanges';layer.setAttribute('aria-hidden','true');
 layer.setAttribute('preserveAspectRatio','none');
 layer.setAttribute('fill','none');
 layer.setAttribute('stroke-linecap','round');
 layer.setAttribute('stroke-linejoin','round');
 const meadow=document.createElement('canvas');
 meadow.id='rangeMeadow';meadow.setAttribute('aria-hidden','true');
 const base=meadow.getContext('2d',{alpha:false});
 game.before(meadow,layer);
 const {depth,point,shape}=EtherMoves,{ring,spikes}=HammerField;
 const pi=Math.PI,half=pi/2;
 const colors={white:'#ffffff',yellow:'#ffcf24',red:'#ff4037'};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 // Paint in threat order, even if the nearer fist belongs to the first unit.
 const inks=Object.keys(colors).map(tone=>({tone,group:svg('g'),lines:[],used:0}));
 const [white,yellow,red]=inks;
 const art=svg('g'),inkLayer=svg('g'),key=svg('use'),defs=svg('defs'),clips=[];
 // Re-use the actual stroke geometry once behind the ink. Even a thin,
 // transparent line stays legible on grass without a luminous filled zone.
 inkLayer.id='etherInk';
 for(const ink of inks)inkLayer.append(ink.group);
 key.setAttribute('href','#etherInk');
 key.style.cssText='--rim:2.75px;--pen:#241706;opacity:.54';
 art.append(key,inkLayer);
 // At this point Turf has painted only the meadow. Keep that exact image
 // below the vector lines and leave the frontmost blades on the actor
 // canvas. All later passes occlude normally, including gaps in sprites.
 function frame(){
   const [x,y,k]=cam;
   layer.setAttribute('viewBox',[x,y,game.width/k,game.height/k].join(' '));
   if(meadow.width!==game.width||meadow.height!==game.height){
     meadow.width=game.width;meadow.height=game.height
   }
   base.drawImage(game,0,0);
   Turf.occludeGuides(g)
 }
 let size=1;
 function clear(){
   if(layer.firstChild)layer.replaceChildren()
 }
 // A preview link opts in for this visit without changing saved preferences.
 if(new URLSearchParams(location.search).get('ranges')==='1')toggle.checked=true;
 else try{toggle.checked=localStorage.getItem(storageKey)==='1'}catch{}
 toggle.onchange=()=>{
   try{localStorage.setItem(storageKey,toggle.checked?'1':'0')}catch{}
   if(!toggle.checked)clear()
 };
 function stroke(ink,d,opacity,width=1,dash='none',offset=0,clip='none'){
   if(!d||opacity<=.01)return;
   const i=ink.used++,tone=ink.tone;
   let path=ink.lines[i];
   if(!path){
     path=ink.lines[i]=svg('path');
     path.setAttribute('data-tone',tone);
     path.style.stroke='var(--pen,'+colors[tone]+')';
     path.setAttribute('vector-effect','non-scaling-stroke')
   }
   if(!path.parentNode)ink.group.append(path);
   path.setAttribute('d',d);
   path.style.strokeWidth='var(--rim,'+width+'px)';
   path.setAttribute('stroke-opacity',opacity);
   path.setAttribute('stroke-dasharray',dash);
   path.setAttribute('stroke-dashoffset',reduce.matches?0:offset);
   path.setAttribute('clip-path',clip)
 }
 const xy=p=>p.x+' '+p.y;
 const segment=(p,q)=>'M '+xy(p)+' L '+xy(q);
 function edge(p,r,a,b,move='M '){
   const at=t=>(p.x+r*Math.cos(t))+' '+(p.y+depth*r*Math.sin(t));
   const arc=' A '+r+' '+(r*depth)+' 0 0 '+(b>a?1:0)+' ';
   return move+at(a)+arc+at((a+b)/2)+arc+at(b)
 }
 const circle=(p,r)=>edge(p,r,0,TAU);
 function arrow(p,a,k=1){
   const w=8.6*size*k;
   return segment(point(p,a+2.4,w),p)+' L '+xy(point(p,a-2.4,w))
 }
 // The four marks move in to the exact edge, then the gaps close in
 // proportion to the time remaining. The actual radius never shrinks.
 function landing(p,r,t,gain,u,flash=false){
   if(flash){stroke(red,circle(p,r),gain,1.45);return}
   const tone=u>0?yellow:white;
   stroke(white,circle(p,r),gain*(.77-.38*u),1.08,'5 5',-18*t);
   let arcs='',marks='';
   for(let i=0;i<4;i++){
     const a=i*half,span=(.043+.207*u)*pi;
     const inset=(1-u)*9*size;
     arcs+=edge(p,r,a-span,a+span);
     marks+=arrow(point(p,a,r+inset+2*size),a+pi,.96)
   }
   stroke(tone,arcs,gain*(.9+.10*u),1.45);
   stroke(tone,marks,gain*.95,1.24)
 }
 // The hammer has an opening behind the caster. A jumping wave instead
 // uses the whole circle in the ground plane, including the rear edge.
 function waveArc(p,r,a,radial){
   if(radial)return circle(p,r);
   return edge(p,r,a-HammerField.openAngle,a+HammerField.openAngle)
 }
 function wave(p,a,radial,t,gain){
   const elapsed=t-ring.delay,max=ring.end+ring.width;
   if(elapsed>ring.duration)return;
   const active=elapsed>=0,r=HammerField.radius(t);
   const fade=active?1-ease((r-ring.end+36)/36):1;
   stroke(white,waveArc(p,max,a,radial),gain*fade*.66,1.02,'8 6',-t*14);
   // Restrict the arrows to the open sector, following the projection
   // of each ray rather than the perpendicular of the screen ellipse.
   let arrows='';
   for(const b of (radial?[0,half,pi,-half]:[0,1.2,-1.2])){
     const u=a+b;
     const ahead=max-(1-ease((t+.46)/.58))*9*size;
     arrows+=arrow(point(p,u,ahead),u,.87)
   }
   stroke(t<-.19?white:yellow,arrows,gain*fade*.94,1.24);
   if(active){
     stroke(red,waveArc(p,r+ring.width,a,radial),.95,1.42);
     stroke(red,waveArc(p,r-ring.width,a,radial),.58,.96,'5 4',-t*21)
   }else if(t>=0){
     stroke(yellow,waveArc(p,ring.start+ring.width,a,radial),.86,1.12,'4 3',-t*25)
   }
 }
 function shards(p,a,t,gain){
   for(const b of spikes){
     const dt=t-b.start;
     if(dt>b.active)continue;
     const q=point(p,a,b.distance),hot=dt>=0,soon=dt>=-.23;
     const tone=hot?red:soon?yellow:white;
     // Join adjoining future discs along their outer arcs. Only a live
     // crystal gets a full red perimeter, and each expires independently.
     const prev=spikes[b.index-1],next=spikes[b.index+1];
     const near=prev&&t<=prev.start+prev.active?Math.acos((b.distance-prev.distance)/(2*b.radius)):0;
     const far=next?Math.acos((next.distance-b.distance)/(2*b.radius)):0;
     const outline=hot?circle(q,b.radius):
       edge(q,b.radius,a+far,a+pi-near)+edge(q,b.radius,a+pi+near,a+TAU-far);
     stroke(tone,outline,gain*(hot?.99:soon?.95:.68),hot?1.42:1.12,soon?'none':'5 4',-t*21);
     if(!hot){
       const tip=point(q,a,3+10*ease((dt+.38)/.38));
       stroke(tone,arrow(tip,a,soon?1.26:1),gain*(soon?.97:.80),1.26)
     }
   }
 }
 // A capsule with round ends, in the same projected coordinates as touches().
 function fist(p,a,inner,outer,r){
   const start=point(p,a,inner),end=point(p,a,outer);
   return edge(end,r,a-half,a+half)+edge(start,r,a+half,a+pi+half,' L ')+' Z'
 }
 function punch(v,gain,u,live){
   const {spec:s,time:t,angle:a}=v;
   if(live){
     const h=shape(v,t);
     stroke(red,fist(v,a,h.inner,h.outer,h.radius),.97,1.38);return
   }
   const tone=u>0?yellow:white;
   const first=Duel.projectedStep(v,s.start)+shape(v,s.start).inner;
   const last=Duel.projectedStep(v,s.end)+s.reach;
   const r=s.radius,tip=point(v,a,last+r);
   stroke(tone,fist(v,a,first,last,r),gain*(.75+.23*u),1.19,u?'none':'4 4',-t*22);
   stroke(tone,edge(point(v,a,last),r,a-1,a+1),gain*.94,1.36);
   // The approach is harmless. Show its axis only, never a red corridor.
   if(s.id==='chase'&&first-r>38){
     stroke(white,segment(point(v,a,23),point(v,a,first-r-4)),gain*.74,1.06,'6 5',-t*45);
     const head=point(v,a,mix(30,first-r-3,ease((t-.07)/(s.launch-.07))));
     stroke(tone,arrow(head,a,1.28)+arrow(point(head,a,-10*size),a),gain*.85,1.2)
   }
   stroke(tone,arrow(point(tip,a,(4+7*u)*size),a),gain*.94,1.25)
 }
 // Clip the moving fist at the first and last rays of the strike. This
 // preserves the same rear blind zone as EtherMoves.touches().
 function sector(v){
   let clip=clips[v.slot];
   if(!clip){
     clip=clips[v.slot]=svg('clipPath');clip.id='etherArc'+v.slot;
     clip.append(svg('polygon'))
   }
   if(!clip.parentNode)defs.append(clip);
   const {spec:s,angle:a}=v,k=(s.reach+s.radius+2)/Math.cos(s.arc);
   clip.firstChild.setAttribute('points',[v,point(v,a-s.arc,k),point(v,a+s.arc,k)].map(xy).join(' '));
   return 'url(#'+clip.id+')'
 }
 function sweep(v,gain,u,live){
   const {spec:s,time:t}=v;
   const h=shape(v,t),a=h.a,b=shape(v,s.end).a,dir=Math.sign(b-a);
   const r=h.outer+h.radius,inner=h.inner-h.radius;
   const tone=u||live?yellow:white;
   if(Math.abs(b-a)>.02){
     stroke(tone,edge(v,r,a,b),gain*(.78+.21*u),1.30,u?'none':'6 5',-t*26);
     stroke(white,edge(v,inner,a,b),gain*.59,.98,'3 5',-t*14);
     const end=angle=>segment(point(v,angle,r-10*size),point(v,angle,r+3*size));
     stroke(tone,end(b)+(live?'':end(a)),gain*.95,1.26);
     // A moving notch previews the swing direction before the arm moves.
     if(!live){
       const angle=mix(a,b,.08+.29*ease(t/s.start));
       const tip=point(v,angle,r);
       stroke(tone,arrow(tip,angle+dir*half,1.25),gain,1.34)
     }
   }
   if(live)stroke(red,fist(v,a,h.inner,h.outer,h.radius),.97,1.38,'none',0,sector(v))
 }
 function warning(v){
   const s=v.spec,t=v.time;
   if(!v.hp||!s||v.state==='recover'||t>s.end||(v.hit&&!v.resolve.stop))return;
   if(s.id==='ram'){
     const live=t>=s.start,tone=live?red:v.locked?yellow:white;
     const a=v.angle,left=s.drive-v.travel;
     const r=Quarry.pillars.length?Quarry.trace(v,a,left).length:left;
     const q=point(v,a,r),u=ease(t/.12);
     if(live)stroke(red,circle(v,s.radius),.89,1.28);
     let edges='';
     for(const j of [-1,1]){
       const b=a+j*half;
       edges+=segment(point(v,b,s.radius),point(q,b,s.radius))
     }
     stroke(tone,edges,u*.68,1.1,live?'none':'6 6',-t*22);
     stroke(tone,edge(q,s.radius,a-half,a+half)+arrow(q,a,1.3),u*.92,1.24);
     return
   }
   if(s.id==='gravity'){
     const u=cap((t-s.pullStart)/(s.pullEnd-s.pullStart)),pull=t<s.pullEnd;
     if(pull){
       stroke(white,circle(v,s.pull),.6,1.06,'6 6',-t*18);
       let marks='';
       for(let j=0;j<8;j++){
         const a=j*pi/4;
         marks+=arrow(point(v,a,mix(s.pull-8,s.radius+10,(u*2)%1)),a+pi,1.16)
       }
       stroke(white,marks,.8,1.16)
     }
     landing(v,s.radius,t,ease(t/.16),cap((t-.91)/.53),false);
     return
   }
   const lead=s.jump?s.start:Math.min(s.start,s.ground?.92:s.arc?.56:.52);
   const gain=ease((t-s.start+lead)/.075);
   if(!gain)return;
   const live=t>=s.start;
   // Fixed hammers are locked from the outset. Reserve yellow for
   // their final drop so the long lift doesn't look like an active hit.
   const locked=s.lock||s.start-(v.form==='heavy'?.46:.29);
   const u=v.locked?cap((t-locked)/(s.start-locked)):0;
   if(s.ground){
     const p=Duel.forecast(v);
     landing(p,s.jump?s.radius:HammerField.radiusOf(v.form==='heavy'),t,gain,u);
     if(v.variant==='wave')wave(p,v.angle,s.jump,t-s.start,gain);
     if(v.variant==='spike')shards(p,v.angle,t-s.start,gain)
   }else if(s.arc)sweep(v,gain,u,live);
   else punch(v,gain,u,live)
 }
 // The last charged plate is an opportunity. The pale guide projects
 // the line through both bodies until the actual hit fixes its heading.
 function pulse(p,a,age){
   const {spec,duration,radius}=EtherPulse;
   if(age>=duration)return;
   const r=age<0?spec.max:radius(age);
   if(r<1)return;
   const out=point(p,a,r),side=spec.arc;
   const d=segment(point(p,a-side,r),p)+' L '+xy(point(p,a+side,r));
   stroke(white,d,.55,1,'5 5');
   stroke(age<0?white:yellow,edge(p,r,a-side,a+side),age<0?.62:.86,1.1,age<0?'7 6':'none');
   stroke(age<0?white:yellow,segment(p,out)+arrow(out,a,1.25),.87,1.25,'7 4',-age*50)
 }
 function draw(units,slams,pulses=[]){
   if(!toggle.checked)return;
   const w=game.width/cam[2];
   size=cap(w/meterWidth,.60,1.6);

   for(const ink of inks)ink.used=0;
   for(const v of units){
     warning(v);
     if(v.resolve.guard&&EtherPulse.ready(v)){
       const d=EtherMoves.delta(hero,v);
       const angle=hero.act==='attack'&&weapon!==1?hero.strike*pi/4:Math.atan2(d.y,d.x);
       pulse(v,angle,-1)
     }
   }
   for(const s of pulses)pulse(s,s.angle,s.age);
   for(const s of slams){
     const t=s.age,a=s.d*pi/4;
     if(t<.105)landing(s,s.radius,t,1-ease(t/.105),1,true);
     if(s.hit)continue;
     if(s.variant==='wave')wave(s,a,s.radial,t,1);
     if(s.variant==='spike')shards(s,a,t,1)
   }
   for(const ink of inks)
     while(ink.group.childElementCount>ink.used)ink.group.lastChild.remove();
   if(inks.every(ink=>!ink.used)){clear();return}
   if(!layer.firstChild)layer.append(defs,art);
   frame()
 }
 // Cut the shadow of each solid pillar out of the footprint. The two
 // tangent rays meet the near side of the same disc as Quarry.obstructed.
 function clipCover(c,origin,stone){
   const {x,y}=EtherMoves.delta(origin,stone),r=stone.radius,d=Math.hypot(x,y);
   if(d>200+r||d<=r)return;
   const a=Math.atan2(y,x),b=Math.asin(r/d);
   c.beginPath();c.rect(-500,-500,1000,1000);
   c.moveTo(400*Math.cos(a-b),400*Math.sin(a-b));
   c.arc(x,y,r,a-half-b,a+half+b,true);
   c.arc(0,0,400,a+b,a-b,true);
   c.closePath();c.clip('evenodd')
 }
 // Draw above the sprites so a blade or a training dummy cannot hide the
 // boundary. The dashed preview moves with the fighter. The solid outline
 // is a short-lived snapshot, never an extension of the damage window.
 function sword(c,p){
   if(!toggle.checked||!isManato()||p.act!=='attack'||p.weapon!==2||p.deflect||Duel.ended)return;
   const seq=Hero.stages[2][p.move],last=!auto&&hero.lastCut;
   const age=last?p.frame-last.t:Infinity,live=age>=0&&age<7;
   const i=live?last.i:seq.contacts.findIndex(([t])=>t>p.frame);
   if(i<0)return;
   const [,,shape,range]=seq.contacts[i];
   const origin=live?last:p,targets=live?last.targets:Duel.targets();
   const big=v=>live?v.big:(v.form??Rival.form)==='heavy';
   const heavy=targets.some(big),normal=!heavy||targets.some(v=>!big(v));
   const unit=viewScale/cam[2],cyan='#52fff2',violet='#d6acff';
   c.save();
   c.globalAlpha=live?1-ease((age-4)/3):.85;
   c.lineJoin='round';c.lineCap='round';
   c.save();c.translate(origin.x,origin.y);c.scale(1,depth);
   for(const stone of live?last.stones:Quarry.pillars)if(live||stone.hp&&stone.height)clipCover(c,origin,stone);
   c.rotate(origin.d*pi/4);
   function outline(large,color){
     const {reach,corner,halfAt,arcAngle}=meleeBounds(shape,range,large);
     const angle=arcAngle();
     c.beginPath();
     c.moveTo(0,-halfAt(0));
     c.lineTo(corner,-halfAt(corner));
     c.arc(0,0,reach,-angle,angle);
     c.lineTo(corner,halfAt(corner));
     c.lineTo(0,halfAt(0));
     c.closePath();
     if(live){c.fillStyle=color+'19';c.fill()}
     c.setLineDash(live?[]:[6*unit,5*unit]);
     c.strokeStyle='#10202c';c.lineWidth=4*unit;c.stroke();
     c.strokeStyle=color;c.lineWidth=(live?2.3:1.65)*unit;c.stroke()
   }
   if(heavy)outline(true,normal?violet:cyan);
   if(normal)outline(false,cyan);
   c.restore();
   // The collision test consumes the enemy footpoint, not the sprite edge.
   for(const v of targets){
     const color=normal&&big(v)?violet:cyan;
     c.beginPath();c.arc(v.x,v.y,5*unit,0,TAU);
     c.strokeStyle='#10202c';c.lineWidth=4*unit;c.stroke();
     c.fillStyle=live&&v.hit?color:'#10202c';c.fill();
     c.strokeStyle=color;c.lineWidth=1.7*unit;c.stroke()
   }
   c.restore()
 }
 return {clear,draw,sword,get terrain(){return layer.firstChild?meadow:null}}
})();
