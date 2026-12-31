// Inside Turf. Bend the actual rooted stems before their tips and the
// grass in front of the actors are rasterized. Distances are world units.
// A blow flexes one patch of stems. The core stays down under the fist
// after the surrounding grass has sprung back. No paint on the ground.
function partGrass(s){
 const width=s.big?88:57,depth=width*.48,t=s.age/s.life;
 if(t>=1)return;
 const y0=floor((s.y-depth)*.5),y1=floor((s.y+depth)*.5)+10;
 for(let y=y0;y<=y1;y++){
   const row=(y&M)*count;
   for(let k=row;k<row+count;k++){
     const dx=(2*bx[k]-s.x)/width;
     if(abs(dx)>1.1)continue;
     const dy=(2*y-s.y-height[k]*.48)/depth;
     const r=Math.sqrt(dx*dx+dy*dy)+bend[k]*.014;
     if(r>=1||r<-.1)continue;
     const flex=smooth((1-r)/.63);
     const arrive=smooth((s.age+.022-.060*r)/.038);
     const recover=(.39+.49*flex)*(.95+.05*sin(k*1.71));
     const u=t/recover;
     if(u>1.1)continue;
     const sink=arrive*(1-smooth((u-.26)/.72));
     const rebound=smooth((u-.68)/.21)*(1-smooth((u-.89)/.21));
     const drive=cut(dx*2.5+.17*s.ax+bend[k]*.095,-1,1);
     const weight=flex*(s.big?1:.88);
     gustX[k]+=weight*height[k]*drive*(1.18*sink-.13*rebound);
     gustP[k]+=weight*sink*(1.48+.24*dy)
   }
 }
}
// The jade gust brushes the tips and releases them in its wake.
// Derive contact from the live front, without spawning a second wave.
function stirJade(s){
 const {spec,duration,life}=EtherPulse,reach=spec.max,depth=EtherMoves.depth;
 const fade=1-smooth((s.age-duration)/(life-duration));
 const travel=duration/reach,ax=Math.cos(s.angle),ay=Math.sin(s.angle);
 const edge=Math.cos(spec.arc);
 const limit=min(reach,(s.age+.042)/travel);
 for(let y=floor((s.y-limit*depth)*.5);y<=(s.y+limit*depth+20)*.5;y++){
   const row=(y&M)*count;
   for(let k=row;k<row+count;k++){
     const dx=2*grassDx(bx[k]-.5*s.x);
     if(abs(dx)>limit)continue;
     const dy=(2*y-s.y-height[k]*.48)/depth;
     const r=Math.sqrt(dx*dx+dy*dy);
     if(r<8||r>limit)continue;
     const cone=smooth(((dx*ax+dy*ay)/r-edge)/.075);
     if(!cone)continue;
     const t=s.age-r*travel-(height[k]-12)*.0014;
     if(t<-.027||t>.185)continue;
     const amount=1.57*cone*fade*smooth((r-8)/31)*smooth((reach-r)/26);
     const flex=smooth((t+.027)/.057)*(1-smooth((t-.03)/.103));
     const spring=smooth((t-.086)/.045)*(1-smooth((t-.131)/.054));
     gustX[k]+=amount*(height[k]*.65*dx/r+bend[k]*.29)*(flex-.14*spring);
     gustP[k]+=amount*(.49+.12*dy/r)*(flex+.018*spring)
   }
 }
}
// Root positions, incoming directions and contact times are fixed at
// impact. Cache them per strike; only the spring response varies per tick.
const pressureStems=new WeakMap();
function sampleStems(s){
 const {end,drift}=HammerField.ring,depth=s.waveDepth,stems=[];
 const limit=end+drift+7;
 for(let y=floor((s.y-limit*depth)*.5);y<=(s.y+limit*depth+16)*.5;y++){
   const row=(y&M)*count;
   for(let k=row;k<row+count;k++){
     const x=bx[k]*2-s.x;
     if(abs(x)>limit)continue;
     const v=(y*2-s.y-height[k]*.56)/depth;
     const r=Math.sqrt(x*x+v*v);
     if(r<6||r>limit)continue;
     const q=HammerField.ray(s,x,v);
     if(!q.open)continue;
     // Coherent clumps bend together. Individual stems lag slightly with
     // height, then ease back on a different clock from their neighbours.
     const travel=r-q.offset*smooth(r/112);
     if(travel>=end+drift)continue;
     const contact=HammerField.arrival(travel);
     const decay=q.settle*(.95+.07*sin(k*1.71));
     const bendGain=.52+.48*HammerField.rimGain(travel);
     const gain=HammerField.strength(q,contact)*bendGain*smooth((end+drift-travel)/36)*(.97+.075*sin(k*2.57));
     if(gain)stems.push(k,contact,decay,gain*(x/r*height[k]*1.04+bend[k]*.63),gain*(1+.19*v/r))
   }
 }
 pressureStems.set(s,stems);
 return stems
}
function pressMeadow(s){
 const {delay,fadeEnd}=HammerField.ring;
 if(s.age<delay-.04||s.age>delay+fadeEnd+.48)return;
 const stems=pressureStems.get(s)||sampleStems(s);
 for(let i=0;i<stems.length;i+=5){
   const k=stems[i],dt=s.age-stems[i+1]-(height[k]-12)*.0013;
   if(dt<-.032||dt>.48)continue;
   const decay=stems[i+2];
   const press=smooth((dt+.032)/.053)*(1-smooth((dt-.018)/(.225*decay)));
   const spring=smooth((dt-.155*decay)/(.11*decay))*(1-smooth((dt-.265*decay)/(.133*decay)));
   gustX[k]+=stems[i+3]*(press-.14*spring);
   gustP[k]+=stems[i+4]*(press+.025*spring)
 }
}
// A short moving fold refracts only the meadow. Leave sprites, shadows,
// HUD and collision positions unchanged. Sample from a bounded scratch
// region to avoid feeding one already displaced pixel into the next.
let airBuffer=new Uint32Array(0);
function refractMeadow(s,w,h){
 const {delay}=HammerField.ring,depth=s.waveDepth;
 const attack=smooth((s.age-delay+.01)/.058);
 if(!attack||s.age>delay+HammerField.ring.fadeEnd)return;
 const radius=HammerField.visualRadius(s.age),reach=radius+30;
 const contrast=attack*HammerField.rimGain(radius);
 const spread=smooth((radius-45)/135),drift=smooth(radius/112);
 if(contrast<.002)return;
 const x0=max(0,floor((s.x-reach)/2)-viewX-4),x1=min(w-1,floor((s.x+reach)/2)-viewX+4);
 const y0=max(0,floor((s.y-depth*reach)/2)-viewY-4),y1=min(h-1,floor((s.y+depth*reach)/2)-viewY+4);
 const bw=x1-x0+1,bh=y1-y0+1;
 if(bw<3||bh<3)return;
 if(airBuffer.length<bw*bh)airBuffer=new Uint32Array(max(4096,2*airBuffer.length,bw*bh));
 const inner=max(9,radius-29),outer=radius+29;
 for(let y=y0;y<=y1;y++)airBuffer.set(bits.subarray(y*w+x0,y*w+x1+1),(y-y0)*bw);
 for(let y=y0;y<=y1;y++){
   const dy=(2*(y+viewY)+1-s.y)/depth,dy2=dy*dy;
   if(dy2>outer*outer)continue;
   for(let x=x0;x<=x1;x++){
     const dx=2*(x+viewX)+1-s.x,d2=dx*dx+dy2;
     if(d2<inner*inner||d2>outer*outer)continue;
     const r=Math.sqrt(d2);
     const q=HammerField.ray(s,dx,dy);
     const alpha=contrast*HammerField.strength(q,s.age);
     if(alpha<.002)continue;
     const t=r-radius-q.offset*drift+1.25*sin((x+viewX)*.29+(y+viewY)*.72);
     const crest=smooth(1-abs(t-2)/(6+1.6*spread)),wake=smooth(1-abs(t+8)/(11+2*spread));
     if(!crest&&!wake)continue;
     const push=(2.45*crest-1.45*wake)/r;
     const u=cut(round(x-dx*push)-x0,0,bw-1),v=cut(round(y-dy*push*.73)-y0,0,bh-1);
     const c=airBuffer[v*bw+u],i=y*w+x,b=bits[i];
     // Cross-fade the sampled blades, not the displacement: rounding a
     // dwindling offset to the last whole pixel used to snap at the end.
     const sunward=.64+.36*sin((viewX+x)*.091+(viewY+y)*.18);
     const light=(crest*sunward*35-wake*13)*alpha;
     bits[i]=pack(round(mix(b&255,c&255,alpha)+light),round(mix(b>>8&255,c>>8&255,alpha)+light),
                  round(mix(b>>16&255,c>>16&255,alpha)+light*1.16))
   }
 }
}
