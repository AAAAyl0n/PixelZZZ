// Edits belong to a character, an action and a direction. No edits means
// the original arena path runs, including the original draw order.
Object.assign(StudioMotion,{
 sets:{classic:{},silver:{},manato:{},billy:{}},bypass:false,
 // Two grip-relative pairs follow the original joint channels. Length
 // is a percentage delta and flex is a signed tip displacement in cells.
 // Axial roll for each hand, in degrees relative to its authored face.
 // These are local to the blade. Mirroring the body also mirrors its axis.
 blank:Array(20).fill(0),
 mirrored:new Set([0,2,3,5,7,8,10,12,15,17]),
 // Only the two in-plane direction offsets are circular. The independent
 // axial rolls (18/19) and authored strike data can contain whole turns.
 isHeading(i){return i===2||i===7},
 wrap(x){
   const a=x%360;
   return a>180?a-360:a< -180?a+360:a||0;
 },
 headingDelta(a,b){
   a=this.wrap(a);b=this.wrap(b);
   // For an exact half-turn, use the same path for both signs of 180.
   return this.wrap((b===-180?180:b)-(a===-180?180:a));
 },
 blendChannel(i,a,b,t){
   return this.isHeading(i)?this.wrap(a+this.headingDelta(a,b)*t):a+(b-a)*t;
 },
 wrapHeadings(v){
   v[2]=this.wrap(v[2]);v[7]=this.wrap(v[7]);return v;
 },
 expand(v){return this.wrapHeadings(this.blank.map((_,i)=>v[i]??0))},
 combine(common,local,d){
   const sign=this.side(d);
   return this.wrapHeadings(this.blank.map((_,i)=>(common[i]||0)*(this.mirrored.has(i)?sign:1)+(local[i]||0)));
 },
 pose(s,d,f,n){
   const read=keys=>this.evaluate(s,keys,f,(rows,t,end)=>this.sample(rows,t,end),n);
   return this.combine(read(s.all),this.sharedPreview?this.blank:read(s[d]),d);
 },
 // The curve's X coordinate is time. Invert it before measuring Y.
 bezier(c,t){
   if(t<=0||t>=1)return t;
   const evalAt=(s,a,b)=>s*(3*(1-s)*((1-s)*a+s*b)+s*s);
   let l=0,h=1;
   for(let i=0;i<19;i++){
     const s=(l+h)/2;
     if(evalAt(s,c[0],c[2])<t)l=s;else h=s;
   }
   return evalAt((l+h)/2,c[1],c[3]);
 },
 rowsCache:new WeakMap(),
 compile(keys){
   let rows=this.rowsCache.get(keys);
   if(!rows){
     rows=keys.map(k=>[k.f,...k.data]);
     // Retain the built-in sampler for spans whose tangents have not
     // been overridden. Source arrays are never mutated by the editor.
     const joints=keys.map(k=>[k.f,...this.expand(k.v)]);
     // Unwrap before evaluating tangents, so neighbours on opposite sides
     // of the seam don't give the Hermite curve a false change of direction.
     // The leading frame column shifts v[2] and v[7] to columns 3 and 8.
     for(let i=1;i<joints.length;i++)for(const col of [3,8]){
       const prev=joints[i-1][col],curr=joints[i][col];
       const delta=this.headingDelta(prev,curr);
       joints[i][col]=curr+360*Math.round((prev+delta-curr)/360);
     }
     joints.motion={keys,native:joints.slice()};
     rows.motion={keys,native:rows.slice(),joints};
     this.rowsCache.set(keys,rows);
   }
   return rows;
 },
 rows(kind,part,original){
   const cfg=this.poseConfig(kind),keys=this.lane(cfg,part);
   if(!keys||this.lane(cfg,'plain'))return original;
   const keep=this.preserved(cfg,keys);
   const rows=this.compile(keep?keep.original:keys);
   if(!cfg.holds?.length)return rows;
   if(!rows.timed){
     rows.timed=rows.slice();
     rows.timed.motion={...rows.motion,cfg,keep};
   }
   return rows.timed;
 },
 read(rows,t,sampler){
   const {keys,native,cfg}=rows.motion;
   if(cfg)t=this.nativeAt(rows.motion.keep?.clock,this.editAt(cfg,t));
   if(t<=keys[0].f)return rows[0];
   if(t>=keys.at(-1).f)return rows.at(-1);
   let i=1;while(keys[i].f<t)i++;
   if(keys[i].f===t)return rows[i];
   const key=keys[i-1];
   if(key.e===4)return sampler(native,t);
   const a=rows[i-1],b=rows[i],x=(t-a[0])/(b[0]-a[0]);
   const u=key.e===3?this.bezier(key.c,x):key.e===2?0:key.e===1?x*x*(3-2*x):x;
   return a.map((v,j)=>j?v+(b[j]-v)*u:t);
 },
 lookup(act,weapon,mode){
   if(this.bypass)return;
   if(act==='attack')return this.poseConfig(mode);
   if(act==='run'){
     const walk=this.config('walk'+weapon),sprint=this.config('sprint'+weapon);
     return walk||sprint?{walk,sprint}:null;
   }
   return this.config('idle'+weapon);
 },
 loop(config,d,f,n){
   if(!config)return this.blank;
   const sample=(rows,f,n)=>{
     if(!rows?.length)return this.blank;
     if(rows.length===1)return rows[0].v;
     // Close the last-to-first segment with the same interpolation rule
     // as every other pair of keys, even when frame zero has no key.
     const ahead=rows[0],behind=rows.at(-1);
     return this.sample([behind,...rows.map(k=>({...k,f:k.f+n})),{...ahead,f:ahead.f+2*n}],f+n,n*3);
   };
   const read=keys=>this.evaluate(config,keys,f,sample,n);
   return this.combine(read(config.all),this.sharedPreview?this.blank:read(config[d]),d);
 },
 offset(edit,act,d,f,n,u,t,sprint,weapon){
   if(act==='attack'){
     // A volley closes back onto the firing pose. Neither end fades to idle.
     if(this.context?.kind==='fire')return this.loop(edit,d,f,n);
     f=this.editAt(edit,f);n+=edit.holds?.length||0;
     const v=this.pose(edit,d,f,n);
     if(!this.lane(edit,'plain',d))for(const lane of ['source','steel','steps','counter']){
       const keys=this.lane(edit,lane,d);
       if(!keys)continue;
       // Joint handles belong to the key they were dragged on. Move,
       // delete and ease them with the native channels, before corrections.
       this.evaluate(edit,keys,f,(rows,t,len)=>{
         const extra=Hero.sourceJoints(rows,t),end=rows.at(-1).f;
         const fade=t<=end?1:(len-t)/(len-end);
         for(let j=0;j<v.length;j++){
           const value=this.isHeading(j)&&fade<1?this.headingDelta(0,extra[j]):extra[j];
           v[j]+=fade*value*(this.mirrored.has(j)?this.side(d):1);
         }
       },n);
     }
     return this.wrapHeadings(v);
   }
   const sample=cfg=>{
     if(!cfg)return this.blank;
     const period=(act==='run'?20:60)+(cfg.holds?.length||0);
     const tick=act==='run'?(this.context?.phase??u)*period:(this.context?.seconds??t)*60;
     const frame=((tick%period)+period)%period;
     return this.loop(cfg,d,frame,period);
   };
   if(act!=='run')return sample(edit);
   const a=sample(edit.walk),b=sample(edit.sprint);
   return a.map((v,i)=>this.blendChannel(i,v,b[i],sprint));
 },
 // sin(π) and sin(−π) have opposite residuals. One such residual
 // can flip the blade sprite or change a rounded pixel at a tie.
 turnVector(x,y,deg){
   if(Math.abs(deg)===180)return [-x,-y];
   const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
   return [x*c-y*s,x*s+y*c];
 },
 hand(row,v,i){
   row[0]+=v[10]+v[i];row[1]+=v[11]+v[i+1];
   if(v[i+2])[row[2],row[3]]=this.turnVector(row[2],row[3],v[i+2]);
 },
 wrists(pair,v,lock){
   const [right,left]=pair,dx=left[0]-right[0],dy=left[1]-right[1];
   this.hand(right,v,0);this.hand(left,v,5);
   if(lock>0){
     const [x,y]=this.turnVector(dx,dy,v[2]);
     left[0]+=(right[0]+x-left[0])*lock;
     left[1]+=(right[1]+y-left[1])*lock;
   }
 }
});
