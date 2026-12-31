// Ground positions are in world units. Compress the depth axis only on
// projection. Both the pixel art and collision sample this same timeline.
const HammerField=(()=>{
 const depth=.78;
 const spikes=[38,88,138,188].map((distance,i)=>({
   distance,start:.11+i*.105,active:.116,radius:32,index:i
 }));
 // Both fronts expand in the landing disc's ground plane. Only the
 // ordinary hammer cuts an opening at the back of that disc.
 const ring={delay:.12,duration:.47,start:18,end:170,width:10,depth,drift:19,fadeEnd:.84};
 const clamp=u=>Math.max(0,Math.min(1,u));
 const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
 // Convert the same exposure threshold as the wave collision into a
 // ground-plane angle for the ordinary hammer guide.
 const openForward=.86*(.5-Math.sin(Math.asin(1-2*.18)/3))-.63;
 const openAngle=Math.acos(openForward);
 const stop=ring.delay+ring.duration;
 const coast=ring.drift*ring.duration/((ring.end-ring.start)*.75);
 // Each direction has an unobstructed fraction, a small offset in grass
 // travel, and its own release time. Sample the pattern once per impact.
 const bins=384, stride=bins/(2*Math.PI);
 function rays(x,y,ax,ay,radial){
   const seed=x*.018+y*.027;
   return Array.from({length:bins},(_,i)=>{
     const a=i/stride,forward=Math.cos(a)*ax+Math.sin(a)*ay;
     const open=radial?1:smooth((forward+.63)/.86);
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
 // Test the *same* four discs and pressure ellipse used by secondary().
 // A far target need not also be in reach of the fists. Avoid constructing
 // a full 384-ray effect just to test a potential cast.
 function options(origin,d,a){
   const ax=Math.cos(d*Math.PI/4),ay=Math.sin(d*Math.PI/4);
   const x=a.x-origin.x,y=(a.y-origin.y)/depth;
   const spike=spikes.some(p=>Math.hypot(x-p.distance*ax,y-p.distance*ay)<=p.radius);
   const r=Math.hypot(x,y);
   const wave=r>=ring.start-ring.width&&r<=ring.end+ring.width&&x*ax+y*ay>=r*openForward;
   return {spike,wave}
 }
 function roll(){
   const r=Math.random();
   return r<.4?'spike':r<.7?'wave':'plain'
 }
 const radiusOf=big=>big?72:43;
 function make(x,y,d,big,variant,radial=false){
   const ax=Math.cos(d*Math.PI/4),ay=Math.sin(d*Math.PI/4);
   const line=variant==='spike'?spikes.map(p=>({...p,x:x+ax*p.distance,y:y+ay*depth*p.distance})):[];
   return {x,y,d,big,variant,ax,ay,radial,waveDepth:depth,
     rays:variant==='wave'?rays(x,y,ax,ay,radial):null,age:0,hit:false,line,life:big?1.34:.82,
     radius:radiusOf(big)}
 }
 function radius(t){
   const u=Math.min(1,Math.max(0,(t-ring.delay)/ring.duration));
   return ring.start+(ring.end-ring.start)*u*(1.25-.25*u)
 }
 function secondary(s,a,prev,old=a){
   if(s.hit||s.variant==='plain')return;
   const vx=a.x-old.x,vy=a.y-old.y,dt=s.age-prev||1;
   if(s.variant==='wave'){
     const lo=Math.max(prev,ring.delay),hi=Math.min(s.age,stop);
     if(lo>hi)return;
     // Sweep the two moving surfaces together. A dodge may cross the
     // front between renders, and the area it has passed stays safe.
     const span=Math.hypot(vx,vy/depth)*(hi-lo)/dt+radius(hi)-radius(lo);
     const n=Math.max(1,Math.ceil(span/2));
     for(let i=0;i<=n;i++){
       const t=lo+(hi-lo)*i/n,f=(t-prev)/dt;
       const x=old.x+vx*f-s.x,y=(old.y+vy*f-s.y)/depth,r=Math.hypot(x,y);
       if(Math.abs(r-radius(t))>ring.width)continue;
       // Match both drawn endpoints exactly. Sampled rays are only for
       // the glints and grass, not for the angular collision boundary.
       if(!s.radial&&x*s.ax+y*s.ay<r*openForward)continue;
       return {angle:Math.atan2(y,x)}
     }
   }else{
     // Nearest point on the piece of the player's path that lies inside
     // each shard's lifetime, including motion exactly on its last tick.
     const up=vy/depth;
     for(const p of s.line){
       const lo=Math.max(prev,p.start),hi=Math.min(s.age,p.start+p.active);
       if(lo>hi)continue;
       const x=old.x-p.x,y=(old.y-p.y)/depth;
       const u=-(x*vx+y*up)/(vx*vx+up*up||1);
       const f=Math.min((hi-prev)/dt,Math.max((lo-prev)/dt,u));
       if(Math.hypot(x+vx*f,y+up*f)<=p.radius)
         return {angle:s.d*Math.PI/4}
     }
   }
 }
 return {depth,roll,options,openAngle,spikes,make,radiusOf,radius,arrival,ring,secondary,visualRadius,rimGain,ray,strength}
})();
