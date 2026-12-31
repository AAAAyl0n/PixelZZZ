// Read-only, seekable motion study. A sample is reconstructed from the playhead
// instead of spawning a combatant or advancing combat / audio clocks.
const RecordPreview=(()=>{
 const {point,depth,shape,drive}=EtherMoves;
 const {ring,spikes}=HammerField;
 const moves={...EtherMoves.moves,pulse:EtherPulse.spec};
 const pi=Math.PI;
 function sample(form,s,variant,t,d){
   const angle=d*pi/4,origin={x:0,y:0};
   const body=form==='heavy'?'heavy':'normal';
   const v={...origin,form:body,spec:s,variant,time:t,facing:d,angle,origin,
     hp:1,lift:0,travel:0,resolve:{type:body}};
   if(form==='ram'||form==='gravity')v.kind=form;
   if(form==='jade')v.jade=EtherPulse.init();
   if(s===moves.pulse){
     // Hold one plate short. A blow from the facing side drives
     // the blast behind this creature, away from the attacker.
     v.spec=null;v.angle=angle+pi;
     if(t<s.start){
       Object.assign(v.jade,{charge:v.jade.limit-1,flash:Math.max(0,.16-t)});
       v.resolve.guard=s.start-t;v.resolve.guardHit=true
     }else{
       v.jade.recover=s.total-t;
       const u=cap((t-s.start)/s.recovery);
       v.resolve.reaction={kind:'stun',u,weight:1.2,x:Math.cos(v.angle),y:Math.sin(v.angle),jadeBreak:true}
     }
     return v
   }
   if(!s)return v;
   if(s.jump){
     // Stationary target in the jump's midrange. Same flight curve as
     // EtherLeap.step, without tracking a player or firing a launch sound.
     const u=cap((t-s.launch)/(s.start-s.launch)),range=(s.min+s.max)/2;
     v.target=point(origin,angle,range);
     v.travel=(range-Rival.hammer.reach(true))*mix(u,ease(u),.34);
     v.lift=4*s.height*u*(1-u)
   }else v.travel=drive(s,t);
   Object.assign(v,point(origin,angle,v.travel));
   v.state=t>=s.end?'recover':'attack';
   return v
 }
 function render(g,v){
   const s=v.spec;
   return Rival.draw(g,v.x,v.y-v.lift,v.facing,s?'attack':v.jade?.recover?'hit':'idle',
     s?EtherMoves.phase(s,v.time):mod(v.time*.55,1),.48,0,v.variant,
     EtherMoves.motion(v),EtherImpact.pose(v))
 }
 // Rival shares its pixel atlas between both body types. A reference page
 // never changes the loaded wave, even if a canvas is removed mid-paint.
 function withForm(form,draw){
   const original=Rival.form;
   try{Rival.setForm(form==='heavy'?'heavy':'normal');return draw()}finally{Rival.setForm(original)}
 }
 function icon(canvas,form){
   const g=canvas.getContext('2d'),big=form==='heavy';
   canvas.width=canvas.height=88;
   g.translate(44,big?84:78);
   g.scale(big?.54:.61,big?.54:.61);
   withForm(form,()=>render(g,sample(form,null,'plain',0,2)))
 }
 function viewport(v,land,pulse){
   const {spec:s,angle:a,form}=v,big=form==='heavy';
   // Keep the camera fixed throughout the clip, including the full flight,
   // attack reach, and remote damage. A stationary target never shortens a step.
   let l=0,r=0,t=0,b=0;
   function add(p,w,h,base=h){
     l=Math.min(l,p.x-w);r=Math.max(r,p.x+w);
     t=Math.min(t,p.y-h);b=Math.max(b,p.y+base)
   }
   const w=s?.arc?s.reach+15:big?85:65;
   const h=s?.ground?(big?213:163)-Math.sin(a)*18:big?158:128;
   for(const time of s?.jump?[0,s.launch+(s.start-s.launch)*.38,s.launch+(s.start-s.launch)*.62,s.end]:[0,s?.end]){
     const q=sample(v.kind||form,s,v.variant,time,v.facing);
     add(q,w,h+q.lift,18);
     if(s?.arc)add(q,s.reach+s.radius,0,(s.reach+s.radius)*depth)
   }
   if(pulse){
     // Fit both the ground footprint and the airborne chips. The ends
     // and the cardinal extrema fully bound a half-circle in any view.
     const rim=angle=>add(point(v,angle,pulse.max),0,60,0);
     rim(a-pulse.arc);rim(a+pulse.arc);
     for(let i=0;i<4;i++){
       const angle=i*pi/2;
       if(Math.cos(a-angle)>=-1e-7)rim(angle)
     }
   }else if(s?.id==='ram'){
     for(const d of [0,s.drive])add(point(v.origin,a,d),s.radius,s.radius*depth)
   }else if(s?.id==='gravity'){
     add(v,s.pull,s.pull*depth)
   }else if(land){
     add(land,land.radius,land.radius*depth);
     if(land.variant==='wave'){
       const max=ring.end+ring.width;
       add(land,max,max*land.waveDepth)
     }
     for(const p of land.line)add(p,p.radius,112,p.radius*depth)
   }else if(s&&!s.arc){
     add(point(v.origin,a,s.drive+s.reach),s.radius+9,s.radius*depth+20,s.radius*depth)
   }
   return {x:(l+r)/2,y:(t+b)/2,w:r-l+34,h:b-t+36}
 }
 function grid(g,w,h){
   g.fillStyle='#f5f5f2';g.fillRect(0,0,w,h);
   const step=24;
   g.beginPath();
   for(let x=w/2%step;x<w;x+=step){g.moveTo(x,0);g.lineTo(x,h)}
   for(let y=h/2%step;y<h;y+=step){g.moveTo(0,y);g.lineTo(w,y)}
   g.strokeStyle='#36362c0e';g.lineWidth=1;g.stroke();
   g.beginPath();
   for(let x=w/2%(4*step);x<w;x+=4*step)for(let y=h/2%(4*step);y<h;y+=4*step){
     g.moveTo(x-3,y);g.lineTo(x+3,y);g.moveTo(x,y-3);g.lineTo(x,y+3)
   }
   g.strokeStyle='#36362c20';g.stroke()
 }
 // Match the arena's world-space geometry and timing, with a darker key
 // for the white hairlines against the light inspection grid.
 function ranges(g,v,s,land,k){
   const {time:t,angle:a}=v;
   const hot=t>=s.start,age=t-s.start;
   const lock=s.lock||s.start-(v.form==='heavy'?.46:.29);
   const tone=t>=lock?1:0;
   const color=['#ffffff','#ffc021','#ed4535'];
   function ink(c,dash=false){
     g.setLineDash(dash?[5/k,4/k]:[]);
     g.lineDashOffset=-17*t/k;
     g.lineWidth=(c?2.4:2.7)/k;
     g.strokeStyle=c?'#6d421448':'#4c50536b';g.stroke();
     g.lineWidth=(c===2?1.55:1.15)/k;g.strokeStyle=color[c];g.stroke()
   }
   function arc(p,r,from=0,to=TAU){
     g.beginPath();g.ellipse(p.x,p.y,r,r*depth,0,from,to,to<from)
   }
   function capsule(p,dir,inner,outer,r,c){
     const q=point(p,dir,inner),z=point(p,dir,outer);
     arc(z,r,dir-pi/2,dir+pi/2);
     g.ellipse(q.x,q.y,r,r*depth,0,dir+pi/2,dir+3*pi/2);
     g.closePath();ink(c,!c)
   }
   function arrow(p,dir){
     const l=point(p,dir-2.4,9/k),r=point(p,dir+2.4,9/k);
     g.moveTo(l.x,l.y);g.lineTo(p.x,p.y);g.lineTo(r.x,r.y)
   }
   g.save();g.lineCap=g.lineJoin='round';
   if(s===moves.pulse){
     if(t<=s.end){
       const p=point(v,a,s.max);
       arc(v,s.max,a-s.arc,a+s.arc);g.closePath();ink(0,true);
       g.beginPath();g.moveTo(v.x,v.y);g.lineTo(p.x,p.y);
       for(const side of [-1,1]){
         const tip=point(p,a+side*2.55,12);
         g.moveTo(p.x,p.y);g.lineTo(tip.x,tip.y)
       }
       ink(1);
       if(hot){const r=EtherPulse.radius(age);arc(v,r,a-s.arc,a+s.arc);ink(2)}
     }
   }else if(s.id==='ram'){
     if(t<=s.end){
       // Only the body's current footprint is live. Leave a guide along
       // the unspent length so the gap opening behind the dash is visible.
       capsule(v.origin,a,v.travel,s.drive,s.radius,tone);
       if(hot){arc(v,s.radius);ink(2)}
       g.beginPath();
       for(let d=(t*120)%72;d<s.drive;d+=72){
         if(d>v.travel+s.radius)arrow(point(v.origin,a,d),a)
       }
       ink(tone)
     }
   }else if(s.id==='gravity'){
     if(t<s.pullEnd){
       const pulling=t>=s.pullStart;
       arc(v,s.pull);ink(0,true);
       if(pulling){
         const step=(t-s.pullStart)/(s.pullEnd-s.pullStart);
         const r=mix(s.pull-12,s.radius+12,step*2%1);
         g.beginPath();
         for(let i=0;i<8;i++)arrow(point(v,i*pi/4,r),i*pi/4+pi);
         ink(1)
       }
     }
     if(age<.10){
       arc(v,s.radius);
       ink(hot?2:t>=s.pullEnd?1:0,t<s.pullEnd)
     }
   }else if(land){
     if(age<.10){
       arc(land,land.radius);ink(hot?2:tone,!tone&&!hot);
       if(!hot)for(let j=0;j<4;j++){
         const b=j*pi/2,span=.12+.65*cap((t-lock)/(s.start-lock));
         arc(land,land.radius,b-span,b+span);ink(tone)
       }
     }
     for(const p of land.line){
       const u=age-p.start;
       if(u>p.active)continue;
       arc(p,p.radius);ink(u>=0?2:u>=-.23?1:0,u<-.23)
     }
     if(land.variant==='wave'&&age<=ring.delay+ring.duration){
       const lo=land.radial?0:a-HammerField.openAngle;
       const hi=land.radial?TAU:a+HammerField.openAngle;
       const edge=r=>arc(land,r,lo,hi);
       edge(ring.end+ring.width);ink(0,true);
       if(age>=ring.delay){
         edge(HammerField.radius(age)+ring.width);ink(2);
         edge(HammerField.radius(age)-ring.width);ink(2,true)
       }
     }
   }else if(t<=s.end){
     const q=shape(v,t),b=shape(v,s.end).a;
     if(s.arc){
       arc(v,q.outer+q.radius,q.a,b);ink(tone,!tone);
       arc(v,q.inner-q.radius,q.a,b);ink(0,true);
       if(hot){
         const r=(s.reach+s.radius+2)/Math.cos(s.arc);
         g.beginPath();g.moveTo(v.x,v.y);
         for(const j of [-1,1]){
           const p=point(v,a+j*s.arc,r);g.lineTo(p.x,p.y)
         }
         g.closePath();g.clip()
       }
     }else if(!hot){
       const first=drive(s,s.start)+q.inner,last=s.drive+s.reach;
       capsule(v.origin,a,first,last,s.radius,tone);
       if(s.id==='chase'){
         const tip=point(v.origin,a,first-s.radius);
         g.beginPath();g.moveTo(v.x,v.y);g.lineTo(tip.x,tip.y);ink(0,true)
       }
     }
     if(hot)capsule(v,q.a,q.inner,q.outer,q.radius,2)
   }
   g.restore()
 }
 function draw(canvas,form,move,variant='plain',seconds=0,direction=1,showRange=true){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   const dpr=Math.max(1,Math.min(3,window.devicePixelRatio||1));
   if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);
   if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
   const s=moves[move],d=mod(direction,8);
   const v=sample(form,s,variant,s?cap(seconds,0,s.total):seconds,d);
   let land=null;
   if(s?.ground){
     const p=EtherMoves.landing(sample(form,s,variant,s.start,d));
     land=HammerField.make(p.x,p.y,d,form==='heavy',variant,!!s.jump&&variant==='wave');
     if(s.jump)land.radius=s.radius;
     land.age=seconds-s.start
   }
   const box=viewport(v,land,s===moves.pulse?s:null);
   // On a narrow screen the horns cross one of the top control badges
   // during a diagonal dash. Keep the whole clip below those controls.
   const inset=s?.id==='ram'&&d%2&&w-h*box.w/box.h<150?32:0;
   const k=Math.min(w/box.w,(h-inset)/box.h);
   const g=canvas.getContext('2d');
   g.save();
   g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);grid(g,w,h);
   g.translate(w/2-box.x*k,(h+inset)/2-box.y*k);g.scale(k,k);
   if(showRange&&s)ranges(g,v,s,land,k);
   const actors=[{y:v.y,paint:()=>{
     EtherFX.draw(g,v,false);
     const visible=withForm(form,()=>render(g,v));
     EtherFX.draw(g,v,true,visible)
   }}];
   if(s?.jump)EtherLeap.takeoff(g,v);
   if(variant==='wave'&&s?.ground&&seconds<s.start)HeavyArt.gather(g,v);
   if(s?.id==='gravity'&&seconds>=s.start){
     GroundSlam.draw(g,v.x,v.y,seconds-s.start);
     actors.push({y:v.y+2,paint:()=>GroundSlam.draw(g,v.x,v.y,seconds-s.start,false,true)})
   }
   if(land&&land.age>=0){
     GroundSlam.draw(g,land.x,land.y,land.age,land.big,false);
     actors.push({y:land.y+2,paint:()=>GroundSlam.draw(g,land.x,land.y,land.age,land.big,true)});
     HeavyArt.floor(g,land,true);
     for(const p of land.line){
       const age=land.age-p.start;
       if(age>=0&&age<.41)actors.push({y:p.y-1,paint:()=>HeavyArt.crystal(g,land,p,age,true,1)})
     }
   }
   const r=(form==='heavy'?52:37)*(1-v.lift/400);
   g.fillStyle='#24242324';g.beginPath();g.ellipse(v.x,v.y,r,r*.29,0,0,TAU);g.fill();
   if(!v.lift){g.fillStyle='#24242329';g.beginPath();g.ellipse(v.x,v.y,r*.68,r*.14,0,0,TAU);g.fill()}
   actors.sort((a,b)=>a.y-b.y).forEach(o=>o.paint());
   if(s===moves.pulse)EtherPulse.wave(g,v,seconds-s.start);
   g.restore()
 }
 return {draw,icon,moves}
})();
