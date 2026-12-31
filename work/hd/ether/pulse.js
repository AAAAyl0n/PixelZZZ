// A blocked contact charges one plate. The last one cracks the guard
// on contact and launches a detached blast along the incoming strike.
const EtherPulse=(()=>{
 const {depth,delta}=EtherMoves;
 const duration=.16,width=30,life=.42;
 // start is the lead-in for the seekable demonstration only. The live
 // trigger has no timer: it is the final successful frontal block.
 const spec={id:'pulse',name:'定向爆破',start:.40,recovery:.65,max:300,arc:Math.PI/2,
   damage:10,impact:76,loss:38,knock:54,stun:.42,stop:.078,cue:'punch'};
 spec.end=spec.start+duration;spec.total=spec.start+spec.recovery;
 const limits=[4,5,3]; // Anby, Billy, Manato
 const limit=(w=weapon)=>limits[w];
 const guard={hold:3.2,extend:.92,cool:2.3,resist:90,loss:.20};
 const init=()=>({limit:limit(),charge:0,flash:0,recover:0});
 const radius=age=>spec.max*cap(age/duration);
 const ready=v=>v.jade&&v.jade.charge===v.jade.limit-1;
 function absorb(v){
   const j=v.jade,r=v.resolve;
   j.charge++;j.flash=.16;
   r.guard=Math.max(r.guard,guard.extend);r.guardCD=r.guard+guard.cool;
   sound('glint',v.x,.78+.70*j.charge/j.limit,.48,.012)
 }
 function release(v,angle,record){
   const j=v.jade;
   j.charge=j.flash=0;j.recover=spec.recovery;
   v.resolve.guardCD=guard.cool+spec.recovery;
   EnemyRecords.count(record,'start');
   sound('jadeBreak',v.x);
   return {x:v.x,y:v.y,facing:v.facing,angle,owner:v.slot,record,age:0,hits:new Set()}
 }
 function tick(v,dt){
   const j=v.jade;
   j.flash=Math.max(0,j.flash-dt);
   j.recover=Math.max(0,j.recover-dt)
 }
 // Sweep the front across the entire simulation slice. Targets in the
 // wake cannot be hit by walking into the already spent part of the fan.
 function touch(s,prev,v){
   if(prev>=duration||s.hits.has(v.slot)||v.slot===s.owner||!v.hp||v.lift>64)return false;
   const d=delta(s,v),r=Math.hypot(d.x,d.y);
   if(r>radius(s.age)+1e-7||r<radius(prev)-width)return false;
   return d.x*Math.cos(s.angle)+d.y*Math.sin(s.angle)>=r*Math.cos(spec.arc)-1e-7
 }
 // Keep the pressure in the scene colours. Displace a bounded patch
 // along the strike, feathering its edges without drawing a bright rim.
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 // Capture the visible front once. Each feather has its own surface:
 // deferred canvas draws cannot see another wing's pixels.
 const buffers=[];
 function surface(i,w,h){
   const c=buffers[i]??=document.createElement('canvas').getContext('2d');
   if(c.canvas.width<w)c.canvas.width=Math.ceil(w/128)*128;
   if(c.canvas.height<h)c.canvas.height=Math.ceil(h/128)*128;
   c.clearRect(0,0,c.canvas.width,c.canvas.height);
   return c
 }
 function refract(g,a,r,fade,wing){
   if(reduce.matches||r<4||fade<.01)return;
   const m=g.getTransform(),rx=28+r*.08,ry=13+r*.58;
   const {width,height}=g.canvas,parts=[];
   let l=width,t=height,right=0,bottom=0;
   for(const side of [-1,1,0]){
     const alpha=side?wing:fade;
     if(alpha<.01)continue;
     const angle=a+side*spec.arc*2/3,dx=Math.cos(angle),dy=Math.sin(angle);
     const cx=Math.round(m.e+m.a*dx*r)-m.a*dx*r*.09,cy=Math.round(m.f+m.d*dy*r)-m.d*dy*r*.09;
     // Project just the rotated ellipse onto each screen axis.
     const ex=m.a*Math.hypot(dx*rx,dy*ry),ey=m.d*Math.hypot(dy*rx,dx*ry);
     const x=Math.max(0,Math.floor(cx-ex)),y=Math.max(0,Math.floor(cy-ey));
     const x1=Math.min(width,Math.ceil(cx+ex)),y1=Math.min(height,Math.ceil(cy+ey));
     if(x1<=x||y1<=y)continue;
     const sx=x-m.a*dx*5*alpha,sy=y-m.d*dy*5*alpha;
     parts.push({angle,alpha,cx,cy,x,y,w:x1-x,h:y1-y,sx,sy});
     l=Math.min(l,sx);t=Math.min(t,sy);
     right=Math.max(right,sx+x1-x);bottom=Math.max(bottom,sy+y1-y)
   }
   l=Math.max(0,Math.floor(l));t=Math.max(0,Math.floor(t));
   const w=Math.min(width,Math.ceil(right))-l,h=Math.min(height,Math.ceil(bottom))-t;
   if(w<=0||h<=0)return;
   const scene=surface(0,w,h),meadow=g.canvas===game&&EtherRanges.terrain;
   if(meadow)scene.drawImage(meadow,l,t,w,h,0,0,w,h);
   scene.drawImage(g.canvas,l,t,w,h,0,0,w,h);
   g.save();g.resetTransform();
   const opacity=g.globalAlpha;
   for(const [i,p] of parts.entries()){
     const band=surface(i+1,p.w,p.h);
     band.drawImage(scene.canvas,p.sx-l,p.sy-t,p.w,p.h,0,0,p.w,p.h);
     band.save();band.translate(p.cx-p.x,p.cy-p.y);band.scale(m.a,m.d);band.rotate(p.angle);
     band.scale(rx,ry);
     const mask=band.createRadialGradient(0,0,0,0,0,1);
     mask.addColorStop(0,'#000');mask.addColorStop(.53,'#000a');mask.addColorStop(1,'#0000');
     band.globalCompositeOperation='destination-in';
     band.fillStyle=mask;band.fillRect(-1,-1,2,2);band.restore();
     g.globalAlpha=opacity*.83*p.alpha;
     g.drawImage(band.canvas,0,0,p.w,p.h,p.x,p.y,p.w,p.h)
   }
   g.restore()
 }
 // A short fracture at the shell, then a spray of tapered chips in
 // the direction of travel. All paths are deterministic under scrubbing.
 function wave(g,p,age,fx=true){
   if(!fx||age<0||age>=life)return;
   const [x,y]=Rival.jadeCore(p.facing),a=p.angle;
   const u=cap(age/duration),t=ease(age/.11),tail=cap((age-duration)/.13);
   const r=radius(age)+22*tail*(2-tail);
   g.save();g.translate(p.x+x*(1-t),p.y+mix(y,-57,t));g.scale(1,depth);
   // Feather the air distortion across the leading half-circle. Keep
   // the three patches small and avoid stacking them at the origin.
   const fade=1-ease((age-.115)/.17);
   const wing=fade*ease((r-14)/65);
   refract(g,a,r,fade,wing);
   g.rotate(a);
   const flash=1-ease(age/.105);
   if(flash){
     g.save();g.scale(1+u*2.4,1);
     const light=g.createRadialGradient(0,0,0,0,0,39);
     light.addColorStop(0,'#fffff5');light.addColorStop(.33,'#b5ffe5be');light.addColorStop(1,'#76fbd000');
     g.globalAlpha*=flash;g.fillStyle=light;g.fillRect(-39,-39,78,78);g.restore()
   }
   const alpha=g.globalAlpha;
   for(let i=0;i<21;i++){
     const lane=(i*13%21-10)/10,k=(i*7%19)/19;
     const v=age/(.19+.22*k);
     if(v>=1)continue;
     const f=1-(1-v)**3;
     const d=(10+f*spec.max*(.15+.77*k))*(1-.09*lane*lane);
     const len=(4+27*(1-v)**4)*(i%3?.63:1),w=(1.2+2.3*k)*(1-v*v);
     g.save();g.rotate(spec.arc*lane*(.91+.08*f));
     g.translate(d,Math.sin(i*4.37)*6*f);
     g.rotate((i%2?-1:1)*v*v*3);
     g.globalAlpha=alpha*(1-ease((v-.32)/.68));
     g.beginPath();g.moveTo(-len,0);g.lineTo(-1,-w);g.lineTo(4,0);g.lineTo(0,w*.72);g.closePath();
     g.fillStyle=i%4===0?'#236b60':i%3===0?'#68eab9':'#e4ffcf';g.fill();g.restore()
   }
   g.restore()
 }
 return {spec,guard,limit,width,duration,life,init,ready,absorb,release,tick,radius,touch,wave}
})();
