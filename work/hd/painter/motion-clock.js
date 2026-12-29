// Store insertions in edit order. Map positions back in reverse order,
// including when a subframe is inserted inside an earlier hold. A hit
// on the copied frame belongs to the first occurrence only.
Object.assign(StudioMotion,{
 project(cfg,t){
   if(!cfg?.holds?.length)return t;
   for(const at of cfg.holds)if(t>at+1e-8)t++;
   return Math.round(t*1e8)/1e8;
 },
 nativeAt(cfg,t){
   const list=cfg?.holds;
   if(!list?.length)return t;
   for(let i=list.length-1;i>=0;i--)t-=Math.min(1,Math.max(0,t-list[i]));
   return Math.round(t*1e8)/1e8;
 },
 editAt(cfg,t){
   if(!cfg?.holds?.length)return t;
   const q=this.context;
   if(q?.cfg===cfg&&q.tick!=null&&Math.abs(this.nativeAt(cfg,q.tick)-t)<1e-6)return q.tick;
   return this.project(cfg,t);
 },
 // The first hit has two takes. The same sequence still drives combat
 // and contacts, but each take owns its keys, layers and edited clock.
 takeKey(kind,fromLast){return fromLast?kind+'_loop':kind},
 strikeKey(seq,move,entry){return this.takeKey(seq.kind,seq.kind!=='fire'&&move===0&&entry?.act==='attack')},
 strikeConfig(seq,actor){return this.config(this.strikeKey(seq,actor.move,actor.entry),actor.strike)},
 poseConfig(kind){return this.context?.kind===kind?this.context.cfg:this.config(kind)},
 // A native lane can override the shared keys for one facing. An
 // independent clock is needed only after a direction-only insertion.
 config(key,d=this.context?.d){
   if(this.bypass)return;
   const sets=this.sets[Parts.front.variant];
   return (!this.sharedPreview&&d!=null&&sets?.[key+'@'+d])||sets?.[key];
 },
 lane(cfg,key,d=this.context?.d){
   return (!this.sharedPreview&&d!=null?cfg?.[key+'@'+d]:undefined)??cfg?.[key];
 },
 // Draw order is discrete. It belongs to a displayed frame, never to
 // the splines that solve the wrists, sword angle and blade length.
 depthFrame(t){return Math.floor(t+1e-7)},
 // Build a read-only playback view. Only the user's marks go in the
 // project. Shared and local marks are merged per hand before finding
 // neighbours, so a different manual placement always interrupts a span.
 depthCache:new WeakMap(),
 depthTrack(cfg,d,hand){
   const local=d==null?null:cfg?.['depth@'+d],common=cfg?.depth;
   if(!local&&!common)return;
   const key=(local?d:'all')+hand;
   let cache=this.depthCache.get(cfg);
   if(!cache)this.depthCache.set(cfg,cache={});
   if(cache[key])return cache[key];
   const track=[];
   for(const rows of [common,local]){
     if(!rows)continue;
     for(const k of rows)if(k[hand])track[k.f]={mode:k[hand],local:rows===local};
   }
   let from=-1;
   for(let to=0;to<track.length;to++){
     const point=track[to];
     if(!point||point.mode==='auto')continue;
     const prev=track[from];
     if(prev?.mode===point.mode&&to>from+1){
       track.fill({mode:point.mode,from,to,local:prev.local||point.local},from+1,to);
     }
     from=to;
   }
   return cache[key]=track;
 },
 weaponDepth(act,f){
   const {cfg,d,phase,seconds}=this.context;
   if(!cfg||this.bypass)return;
   const local=!this.sharedPreview&&cfg['depth@'+d];
   if(!local&&!cfg.depth)return;
   const n=(act==='run'?20:60)+(cfg.holds?.length||0);
   const tick=act==='attack'?this.depthFrame(this.editAt(cfg,f)):
     (this.depthFrame(act==='run'?phase*n:seconds*60)%n+n)%n;
   const scope=this.sharedPreview?null:d;
   const main=this.depthTrack(cfg,scope,'main')?.[tick]?.mode;
   const off=this.depthTrack(cfg,scope,'off')?.[tick]?.mode;
   if(main||off)return {main,off};
 },
 // Duplicate keys are sampling points until the user changes that track.
 // Retain the unsplit native tangents / easing on either side of the pause.
 // The clock is relative to the last edit, so repeated inserts compose.
 originals:new WeakMap(),
 preserved(cfg,keys){
   if(!cfg?.holds?.length||!keys?.length)return;
   if(this.originals.has(keys))return this.originals.get(keys);
   let first=Infinity;
   for(const k of keys)if(k.generated)first=Math.min(first,k.generated);
   let state;
   if(Number.isFinite(first)){
     const clock={holds:cfg.holds.slice(first-1)};
     const original=keys.filter(k=>!k.generated).map(k=>({...k,f:this.nativeAt(clock,k.f)}));
     state={clock,original};
   }
   this.originals.set(keys,state);
   return state;
 },
 evaluate(cfg,keys,f,sample,n){
   const keep=this.preserved(cfg,keys);
   if(!keep)return sample(keys,f,n);
   return sample(keep.original,this.nativeAt(keep.clock,f),n-keep.clock.holds.length);
 },
 clip(seq,d,fromLast=false){
   const cfg=this.config(this.takeKey(seq.kind,fromLast),d);
   if(!cfg?.holds?.length)return seq;
   const time=t=>this.project(cfg,t);
   return {...seq,frames:seq.frames+cfg.holds.length,entry:time(seq.entry),link:time(seq.link),
     loopEntry:seq.loopEntry!=null?time(seq.loopEntry):undefined,
     contacts:seq.contacts.map(([f,...row])=>[time(f),...row])};
 },
 play(w,m,t,d,entry){
   const cfg=this.config(this.strikeKey(Hero.stages[w][m],m,entry),d);
   const p=Hero.sampleStroke(w,m,this.nativeAt(cfg,t),d,0,entry);
   if(cfg?.holds?.length)p.editFrame=t;
   return p;
 },
 rate(w,sprint,d){
   const count=key=>this.config(key+w,d)?.holds?.length||0;
   return 20/(20+count('walk')*(1-sprint)+count('sprint')*sprint);
 },
 poseClock(opts,solve,seq){
   const last=this.context;
   const {act='idle',weapon=0,sprint=0,u=0,t=0}=opts;
   const key=act==='attack'?this.strikeKey(seq,opts.move??0,opts.entry):(act==='run'?(sprint>.5?'sprint':'walk'):'idle')+weapon;
   const d=opts.d??4,cfg=this.config(key,d),extra=cfg?.holds?.length||0;
   this.context={d,cfg,kind:act==='attack'?seq.kind:null,tick:opts.editFrame,phase:u,seconds:t};
   try{
     if(extra&&act==='run')opts={...opts,u:this.nativeAt(cfg,u*(20+extra))/20};
     if(extra&&act==='idle'){
       const cycles=Math.floor(t*60/(60+extra)),tick=t*60-cycles*(60+extra);
       opts={...opts,t:cycles+this.nativeAt(cfg,tick)/60};
     }
     return solve(opts);
   }finally{this.context=last}
 }
});
