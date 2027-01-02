// Project the combat fronts onto the stream. All motion is evaluated at
// the attack's age, including hit stop. Nothing is integrated per frame.
const StreamPressure=(()=>{
 const {step:S,snap}=StreamArt;
 const {min,max,abs,sqrt,sin,cos,round,ceil,floor,PI}=Math;
 const ease=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
 const fronts=[];
 let count=0;
 function add(source,x,y,age,reach,duration,power,hammer=false,fan=false){
   if(age<0||age>duration+.45)return;
   const f=fronts[count++]??={};
   f.x=x;f.y=y;f.age=age;f.reach=reach;f.duration=duration;f.power=power;
   f.source=source;f.hammer=hammer;f.fan=fan;
   f.depth=hammer?source.waveDepth:EtherMoves.depth;
   if(fan){
     f.ax=cos(source.angle);f.ay=sin(source.angle);f.edge=cos(EtherPulse.spec.arc)
   }
 }
 function update(){
   count=0;
   const impacts=Duel.impacts;
   if(!impacts)return;
   for(const s of impacts){
     // A short displacement under the fist precedes the larger wave.
     const r=s.radius;
     add(s,s.x,s.y,s.age,r+24,.22,s.big?.88:.68);
     if(s.variant==='wave'){
       const h=HammerField.ring;
       add(s,s.x,s.y,s.age,h.end+h.drift,h.delay+h.fadeEnd,1,true)
     }
     for(const p of s.line)add(s,p.x,p.y,s.age-p.start,p.radius+16,.16,.53)
   }
   for(const p of Duel.pulses)add(p,p.x,p.y,p.age,EtherPulse.spec.max,EtherPulse.duration,.94,false,true)
 }
 // Reeds and reflected strips share a contact time. A strip follows the
 // short crest and trough, while a stalk stores momentum and springs back.
 function sample(x,y,v,water=false){
   let bend=0,press=0;
   for(let i=0;i<count;i++){
     const f=fronts[i],dx=x-f.x,dy=(y-f.y)/f.depth;
     if(abs(dx)>f.reach+12||abs(dy)>f.reach+12)continue;
     const r=sqrt(dx*dx+dy*dy)||1;
     let contact=r*f.duration/f.reach,power=f.power;
     if(f.hammer){
       const q=HammerField.ray(f.source,dx,dy);
       if(!q.open)continue;
       const travel=r-q.offset*ease(r/112);
       if(travel>=f.reach)continue;
       contact=HammerField.arrival(travel);
       power=HammerField.strength(q,contact)*(.75+.25*HammerField.rimGain(travel))
     }else if(f.fan)power*=ease(((dx*f.ax+dy*f.ay)/r-f.edge)/.12);
     const age=f.age-contact;
     if(age<0||age>.4)continue;
     const load=power*ease((f.reach+9-r)/40);
     if(water){
       const u=age/(f.fan?.048:.087);
       const displacement=load*(ease(u/.28)*(1-ease((u-.28)/.49))-.48*ease(1-abs(u-1)/.39));
       bend+=dx/r*displacement;
       press+=dy/r*displacement
     }else{
       const push=ease(age/.048)*(1-ease((age-.05)/.17));
       const spring=ease((age-.15)/.09)*(1-ease((age-.24)/.16));
       bend+=load*(dx/r)*(push-.23*spring);
       press+=load*abs(dy/r)*push
     }
   }
   v.bend=min(1,max(-1,bend));v.press=min(1,max(-1,press))
 }
 const shift={};
 function offset(x,y){
   sample(x,y,shift,true);
   return shift
 }
 // Two short trains of crests and troughs. Sample only their perimeter,
 // clipping each art cell against the same shoreline as the reflections.
 function ripple(g,water,f,trail){
   const age=f.age-(trail?(f.fan?.048:.087):0);
   if(age<=0||age>=f.duration)return;
   const h=HammerField.ring;
   let r=age/f.duration*f.reach;
   let alpha=f.power*ease(age/.045)*(1-ease((age/f.duration-.45)/.55));
   if(f.hammer){
     if(age<h.delay)return;
     r=HammerField.visualRadius(age);
     alpha=ease((age-h.delay)/.045)*(.42+.58*HammerField.rimGain(r))
   }
   if(trail)alpha*=.38;
   if(alpha<.018||r<5)return;
   const arc=f.fan?EtherPulse.spec.arc:PI;
   const start=(f.fan?f.source.angle:0)-arc,n=ceil(2*arc*r/S),drift=ease(r/112);
   const phase=f.x*.018+f.y*.027;
   for(let j=0;j<n;j++){
     const a=start+2*arc*j/n,dx=cos(a),dy=sin(a);
     const run=sin(9*a+phase)+.64*sin(17*a-phase);
     let strength=alpha*(.48+.52*ease(.4+run)),radius=r+run*1.8;
     if(f.hammer){
       const q=HammerField.ray(f.source,dx,dy);
       radius+=q.offset*drift;
       strength*=HammerField.strength(q,age)
     }else if(f.fan)strength*=ease((arc-abs(a-f.source.angle))/.17);
     if(strength<.025)continue;
     const x=snap(f.x+dx*radius),y=snap(f.y+dy*radius*f.depth);
     const k=StreamFloor.index(floor(x/2),floor(y/2));
     if(!water[k])continue;
     strength*=.54+.46*min(1,water[k]/49);
     const u=x-round(1.65*dx)*S,v=y-round(1.65*dy*f.depth)*S;
     if(water[StreamFloor.index(floor(u/2),floor(v/2))]){
       g.fillStyle='#08394c';g.globalAlpha=.42*strength;g.fillRect(u,v,S,S)
     }
     g.fillStyle='#acebd9';g.globalAlpha=.77*strength;g.fillRect(x,y,S,S)
   }
 }
 function surface(g,visible,water){
   update();
   for(const v of visible)if(v.o.kind==='reed')sample(v.x,v.y,v);
   if(!count)return;
   g.save();
   for(let i=0;i<count;i++){
     ripple(g,water,fronts[i],true);
     ripple(g,water,fronts[i],false)
   }
   g.restore()
 }
 return {surface,offset,get active(){return count>0}}
})();
