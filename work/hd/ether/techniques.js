// Times are seconds since the first visible pose. The active interval is
// inclusive, with a single crossing for a ground impact. CD runs from startup.
const EtherMoves=(()=>{
 const {depth}=HammerField,rad=Math.PI/180;
 const profiles={
   normal:{hp:30,entry:.26,ideal:69,close:61,engage:144,pursue:240,buffer:9,
     reaction:.105,interval:.13,flank:.76,retreat:.48,turn:4.85,
     hold:[.22,.44],decideBy:.93,flankCD:.59,retreatCD:1.65,step:33,initiative:1.35,
     moves:['jab','chase','sweep','slam']},
   heavy:{hp:60,entry:.87,rangedEntry:.16,ideal:87,close:74,engage:165,pursue:258,buffer:11,
     reaction:.16,interval:.24,flank:.09,retreat:.15,turn:2.85,
     hold:[.31,.55],decideBy:1.12,flankCD:1.4,retreatCD:2.4,step:22,initiative:1.75,
     moves:['hammer','cleave','leap','backhand','stride']}
 };
 const moves={
   ram:{name:'破阵冲撞',min:105,max:375,cone:42,weight:8,cd:4.3,lock:.44,
     launch:.66,start:.66,end:1.20,recovery:.66,drive:360,from:0,reach:0,radius:55,
     damage:3,impact:62,loss:36,stop:.076,knock:70,stun:.39,armor:[.44,1.2,82],cue:.54,sfx:'surge'},
   gravity:{name:'引力重砸',min:40,max:260,cone:180,weight:7,cd:5.1,lock:0,
     launch:1.20,start:1.44,end:1.44,recovery:.86,drive:0,from:0,reach:0,radius:112,
     pull:260,pullStart:.25,pullEnd:1.20,damage:3,impact:61,loss:34,stop:.082,knock:51,stun:.37,
     down:true,armor:[.42,1.44,51],cue:1.23,sfx:'arm'},
   jab:{impact:21,loss:12,stop:.036,
     name:'近身短拳',min:40,max:83,cone:31,weight:2.2,cd:1.48,lock:.18,
     launch:.23,start:.30,end:.38,recovery:.30,drive:5,from:54,reach:70,radius:17,damage:1,knock:12,stun:.18,cue:.24,sfx:'flick'},
   chase:{impact:40,loss:22,stop:.058,armor:[.34,.70,52],
     name:'跨步追击拳',min:70,max:204,cone:27,weight:1,cd:3,lock:.29,
     launch:.42,start:.60,end:.70,recovery:.58,drive:212,from:58,reach:76,radius:23,damage:2,knock:34,stun:.25,cue:.54,sfx:'arm'},
   sweep:{skew:.32,impact:37,loss:20,stop:.054,armor:[.35,.70,50],
     name:'转身横扫',min:42,max:91,cone:71,weight:1.2,cd:1.92,lock:.29,
     start:.48,end:.70,recovery:.52,drive:0,arc:75,reach:77,radius:15,damage:2,knock:27,stun:.23,cue:.42,sfx:'arm'},
   slam:{damage:3,impact:57,loss:29,stop:.078,down:true,armor:[.37,.64,58],
     name:'纵向重砸',min:46,max:99,cone:34,weight:2.7,cd:2.15,lock:0,
     launch:.442,start:.64,end:.64,recovery:.78,drive:23,ground:true,knock:36,stun:.34,cue:.506,sfx:'arm'},
   cleave:{skew:.32,impact:60,loss:30,stop:.080,armor:[.49,1.02,90],
     name:'单臂大横扫',min:53,max:119,cone:79,weight:1,cd:3.15,lock:.46,
     launch:.89,start:.78,end:1.02,recovery:.86,drive:14,arc:82,reach:101,radius:20,damage:3,knock:48,stun:.36,cue:.755,sfx:'sweepHeavy'},
   leap:{impact:69,loss:35,stop:.090,down:true,armor:[.31,1.08,98],
     name:'追踪跳砸',min:146,max:360,cone:45,weight:2.4,cd:5.6,lock:.62,
     launch:.36,start:1.08,end:1.08,recovery:.96,drive:0,ground:true,jump:true,
     height:118,steer:230,waveChance:.30,radius:76,damage:4,knock:56,stun:.38,cue:.89,sfx:'sweepHeavy'},
   // Combo-only strikes share the normal ground contact and warning.
   // Their shorter windups begin at the preceding sweep or shield release.
   // A single return arm carries less poise damage than the double slam.
   // After sweep + return + sweep a fresh guard still has a way out.
   backhand:{damage:5,impact:72,loss:16,stop:.095,down:true,armor:[.21,.66,98],
     name:'反手重砸',followOnly:true,min:43,max:166,cone:64,cd:0,lock:0,
     launch:.39,start:.66,end:.66,recovery:1.2,drive:28,ground:true,knock:52,stun:.42,cue:.51,sfx:'sweepHeavy'},
   stride:{damage:5,impact:80,loss:42,stop:.095,down:true,armor:[.36,1.08,98],
     name:'跨步重砸',followOnly:true,min:55,max:188,cone:42,cd:0,lock:0,
     launch:.48,start:1.08,end:1.08,recovery:1.2,drive:56,ground:true,knock:52,stun:.42,cue:.91,sfx:'sweepHeavy'},
   hammer:{damage:5,impact:80,loss:42,stop:.095,down:true,armor:[.56,1.38,98],
     name:'双臂重砸',min:54,max:123,cone:43,weight:3.7,cd:3.0,lock:0,
     launch:1.118,start:1.38,end:1.38,recovery:.92,drive:15,ground:true,knock:52,stun:.42,cue:1.226,sfx:'sweepHeavy'}
 };
 for(const [id,s] of Object.entries(moves)){
   s.id=id;s.total=s.end+s.recovery;
   if(s.arc)s.arc*=rad;
   s.cone*=rad
 }
 const gap=.56; // Unreserved time between two opponents' damage windows.
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const delta=(a,b)=>({x:b.x-a.x,y:(b.y-a.y)/depth});
 const point=(a,angle,d)=>({x:a.x+Math.cos(angle)*d,y:a.y+Math.sin(angle)*d*depth});
 const dist=(a,b)=>Math.hypot(b.x-a.x,(b.y-a.y)/depth);
 // Wind into the heavy sweep, accelerate past the centre, then brake.
 // Pose, collision and the short trail all use this same angular clock.
 function progress(s,t){
   const u=cap((t-s.start)/(s.end-s.start||1));
   return s.id==='cleave'?mix(u,ease(u),.78):u
 }
 function drive(s,t){
   if(!s.drive)return 0;
   if(s.id==='ram'){
     const u=progress(s,t);
     // Short push-off and braking ramp around a constant-speed middle.
     return s.drive*(u<.12?u*u/.24:u>.88?.88-(1-u)**2/.24:u-.06)/.88
   }
   return s.drive*ease((t-s.launch)/(s.end-s.launch))
 }
 // Keep both original falls. Remove 154 ms in the raised hold of the
 // regular slam and let it spend more time lifting its hand off the ground.
 function phase(s,t){
   if(!s.ground)return cap(t/s.total);
   const big=s.id!=='slam',contact=Rival.hammer.contact(big);
   if(t>=s.start)return mix(contact,1,cap((t-s.start)/s.recovery));
   if(s.jump){
     if(t<s.launch)return .16*t/s.launch;
     if(t<s.lock)return mix(.16,.42,(t-s.launch)/(s.lock-s.launch));
     if(t<s.cue)return mix(.42,.50,(t-s.lock)/(s.cue-s.lock));
     return mix(.50,contact,(t-s.cue)/(s.start-s.cue))
   }
   if(big)return t/s.start*contact;
   const source=Rival.hammer.seconds(false);
   const lift=.32*source,drop=s.start-(contact-.50)*source;
   if(t<lift)return t/source;
   return t<drop?mix(.32,.50,(t-lift)/(drop-lift)):contact-(s.start-t)/source
 }
 const reach=(s,t)=>s.arc?s.reach:mix(s.from,s.reach,ease(progress(s,t)*2));
 const sweep=(s,t)=>s.arc*(1-2*progress(s,t));
 function motion(v){
   const s=v.spec;
   if(s?.followOnly)return {...s,t:v.time,travel:v.travel,prevTravel:v.prevTravel??moves.cleave.drive,
     prevReach:moves.cleave.reach,prevArc:moves.cleave.arc,prevDrive:moves.cleave.drive,aimOffset:v.prevAim??0};
   if(s?.jump)return {...s,t:v.time};
   if(!s)return null;
   if(s.ground)return {...s,t:v.time,travel:v.travel};
   return {...s,t:v.time,reflected:!!v.reflected,aimOffset:wrap(v.angle-v.facing*Math.PI/4)*(v.facing>=3&&v.facing<=5?-1:1),
     progress:progress(s,v.time),sweepAngle:s.arc?sweep(s,v.time):0,
     travel:v.travel,reach:reach(s,v.time)}
 }
 function landing(v){
   if(v.spec?.jump)return v.target;
   const big=v.form==='heavy',d=v.facing,offset=big?0:d>=3&&d<=5?-7:7;
   const p=point(v,d*Math.PI/4,Rival.hammer.reach(big));
   p.x-=vy(d)*offset;
   return p
 }
 // Each capsule is expressed in the uncompressed ground plane. Fold the
 // strike hand exactly as the octant rasterizer folds its near arm.
 function shape(v,t){
   const s=v.spec,mirror=v.facing>=3&&v.facing<=5;
   const a=v.angle+(s.arc?sweep(s,t)*(mirror?-1:1):0);
   return {a,inner:s.arc?s.reach*.52:43,outer:reach(s,t),radius:s.radius}
 }
 function touches(v,t,x,y){
   const s=v.spec,{a,inner,outer,radius}=shape(v,t);
   if(s.arc&&Math.abs(wrap(Math.atan2(y,x)-v.angle))>s.arc+1e-7)return false;
   const c=Math.cos(a),b=Math.sin(a),along=cap(x*c+y*b,inner,outer);
   return (x-c*along)**2+(y-b*along)**2<=radius*radius
 }
 // Clip to the actual contact interval, interpolate both roots, and
 // subdivide until even the outside knuckle travels <2 units per test.
 function contact(v,prev,dt,oldRoot,player,oldPlayer){
   const s=v.spec,lo=Math.max(s.start,prev),hi=Math.min(s.end,prev+dt);
   if(hi+1e-9<lo||v.hit)return false;
   const a=delta(oldRoot,oldPlayer),b=delta(v,player);
   const path=Math.hypot(b.x-a.x,b.y-a.y)*(hi-lo)/dt;
   const arc=s.arc?s.reach*Math.abs(sweep(s,hi)-sweep(s,lo)):Math.abs(reach(s,hi)-reach(s,lo));
   const n=Math.max(1,Math.ceil((path+arc)/2));
   for(let i=0;i<=n;i++){
     const t=mix(lo,hi,i/n),f=cap((t-prev)/dt);
     if(touches(v,t,mix(a.x,b.x,f),mix(a.y,b.y,f)))return true
   }
   return false
 }
 return {profiles,moves,gap,depth,delta,point,dist,wrap,drive,phase,motion,landing,shape,contact}
})();
