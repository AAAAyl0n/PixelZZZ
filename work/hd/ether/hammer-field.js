// Ground positions are in world units. Compress the depth axis only on
// projection. Both the pixel art and collision sample this same timeline.
const HammerField=(()=>{
 const depth=.78;
 const spikes=[38,88,138,188].map((distance,i)=>({
   distance,start:.11+i*.105,radius:32,index:i
 }));
 // One projected ellipse drives the grass, the air and the swept hit test.
 const ring={delay:.12,duration:.47,start:18,end:170,width:10,depth:.50,drift:19,fadeEnd:.84};
 const clamp=u=>Math.max(0,Math.min(1,u));
 const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
 const stop=ring.delay+ring.duration;
 const coast=ring.drift*ring.duration/((ring.end-ring.start)*.75);
 // Each direction has an unobstructed fraction, a small offset in grass
 // travel, and its own release time. Sample the pattern once per impact.
 const bins=384, stride=bins/(2*Math.PI);
 function rays(x,y,ax,ay){
   const seed=x*.018+y*.027;
   return Array.from({length:bins},(_,i)=>{
     const a=i/stride,dx=Math.cos(a),dy=Math.sin(a)*ring.depth/depth;
     // Use the attack's locked facing in movement space. This keeps the
     // shadow behind the attacker at every diagonal camera projection.
     const forward=(dx*ax+dy*ay)/Math.hypot(dx,dy);
     const open=smooth((forward+.63)/.86);
     const ripple=Math.sin(5*a+seed)*.48+Math.sin(9*a-seed*.8)*.32+Math.sin(17*a+.7)*.2;
     const tuft=smooth(.49+.60*ripple);
     return {open,
       crest:.68+.32*tuft,
       offset:4.5*Math.cos(3*a-seed)+2.8*ripple,
       settle:.78+.36*tuft,
       falloff:.272+.083*Math.sin(4*a+seed),
       tail:ring.fadeEnd-.20*(1-tuft)}
   })
 }
 // dx and dy are coordinates in the unflattened pressure ellipse.
 function ray(s,dx,dy){
   return s.rays[(Math.round(Math.atan2(dy,dx)*stride)+bins)%bins]
 }
 function strength(q,t){
   const u=t-ring.delay;
   return q.open*q.crest*(1-smooth((u-q.falloff)/(q.tail-q.falloff)))
 }
 // Only residual motion travels beyond the damaging front. Join its
 // velocity continuously at the last active tick, then coast to rest.
 function visualRadius(t){
   return t<=stop?radius(t):ring.end+ring.drift*(1-Math.exp((stop-t)/coast))
 }
 // Let the rim lose contrast as its circumference grows. This starts
 // during the outward sweep, before the later release of bent grass.
 function rimGain(r){
   const u=clamp((r-ring.start)/(ring.end+ring.drift-ring.start));
   return (1-u)*(1+.35*u)
 }
 function arrival(r){
   if(r>ring.end)return stop-coast*Math.log(Math.max(.0001,1-(r-ring.end)/ring.drift));
   const u=clamp((r-ring.start)/(ring.end-ring.start));
   return ring.delay+ring.duration*(5-Math.sqrt(25-16*u))*.5
 }
 function roll(){
   const r=Math.random();
   return r<.4?'spike':r<.7?'wave':'plain'
 }
 function make(x,y,d,big,variant){
   const ax=Math.cos(d*Math.PI/4),ay=Math.sin(d*Math.PI/4);
   const line=variant==='spike'?spikes.map(p=>({...p,x:x+ax*p.distance,y:y+ay*depth*p.distance})):[];
   return {x,y,d,big,variant,ax,ay,rays:variant==='wave'?rays(x,y,ax,ay):null,age:0,hit:false,line,life:big?1.34:.82,
     radius:big?72:43,damage:big?5:3}
 }
 function radius(t){
   const u=Math.min(1,Math.max(0,(t-ring.delay)/ring.duration));
   return ring.start+(ring.end-ring.start)*u*(1.25-.25*u)
 }
 function secondary(s,a,prev){
   if(s.hit||s.variant==='plain')return;
   const dx=a.x-s.x,dy=(a.y-s.y)/depth;
   if(s.variant==='wave'){
     if(s.age<ring.delay||prev>ring.delay+ring.duration)return;
     const v=(a.y-s.y)/ring.depth;
     if(ray(s,dx,v).open<.18)return;
     const r=Math.hypot(dx,v);
     // Sweep the front between ticks. The inside of the ring is safe.
     if(r>=radius(prev)-ring.width&&r<=radius(s.age)+ring.width)
       return {angle:Math.atan2(dy,dx),damage:3,knock:66,duration:.22}
   }else{
     for(const p of s.line){
       if(s.age<p.start||prev>p.start+.116)continue;
       if(Math.hypot(a.x-p.x,(a.y-p.y)/depth)<=p.radius)
         return {angle:s.d*Math.PI/4,damage:3,knock:15}
     }
   }
 }
 return {roll,make,radius,arrival,ring,secondary,visualRadius,rimGain,ray,strength}
})();
