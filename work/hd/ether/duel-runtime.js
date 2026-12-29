// Both simulations share the same combat loop. Members share art, but
// each one owns its attack, stagger, health, motion and death timelines.
const Duel=(()=>{
 const home=foe.slice(),max=12;
 const heavy=()=>Rival.form==='heavy';
 let simulation=null,training='normal',life=max,units=[],slams=[],wave=0;
 let push=null;
 let end=0,elapsed=0,hurt=-1,hurtDir=0,framing=0,nextWave=-1;
 const active=()=>!!simulation&&!mode&&!auto;
 const repeatHeavy=()=>simulation==='b';
 const formName=()=>heavy()?'重型以骸':'普通以骸';
 function make(slot,x,y,wait){
   const maxHp=heavy()?60:30;
   return {slot,x:cap(x,50,1210),y:cap(y,heavy()?166:132,489),wait,hp:maxHp,maxHp,
     form:Rival.form,act:'idle',variant:'plain',phase:0,facing:4,angle:0,deadTime:0,
     lastHit:-12,dir:0,weapon:0,cold:false}
 }
 const primary=()=>units.find(v=>v.hp>0)||units.at(-1);
 function sync(){
   const first=primary();
   foe[0]=first?.x??home[0];foe[1]=first?.y??home[1]
 }
 function spawn(n){
   wave=n;nextWave=-1;
   const side=hero.x<918?1:-1;
   Rival.setForm(n===1?'normal':'heavy');
   if(n===1){
     const y=cap(hero.y,197,416);
     units=[make(0,hero.x+108*side,y-26,.72),make(1,hero.x+205*side,y+54,1.59)];
   }else{
     units=[make(0,hero.x+188*side,hero.y-6,.87)];
     hitAt=-12;hits=0;streak=0
   }
   for(const v of units)v.facing=dir(hero.x-v.x,(hero.y-v.y)/.78);
   sync()
 }
 function reset(){
   life=max;wave=0;units=[];slams=[];framing=elapsed=end=0;hurt=-1;nextWave=-1;
   push=null;
   if(active())spawn(repeatHeavy()?2:1);else sync()
 }
 function off(){
   if(simulation)Rival.setForm(training);
   simulation=null;reset()
 }
 function control(){
   if($('backToWork'))return;
   const group=document.createElement('div');
   group.id='etherealTools';group.setAttribute('role','group');group.setAttribute('aria-label','以骸');
   if(!active()){
     btn(formName(),()=>{
       Rival.setForm(heavy()?'normal':'heavy');
       syncButton();game.focus({preventScroll:true})
     });
     const choose=buttons.lastElementChild;
     choose.id='etherealForm';
     choose.insertAdjacentHTML('afterbegin','<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35"><path d="M2 5h11.5L10.5 2M14 11H2.5l3 3"/></svg>');
     function syncButton(){
       choose.dataset.form=Rival.form;
       choose.querySelector('span').textContent=formName();
       choose.title=heavy()?'切换为普通以骸':'切换为重型以骸';
       choose.setAttribute('aria-label',formName()+'，'+choose.title)
     }
     syncButton();group.append(choose)
   }
   for(const [id,name,description] of [
     ['a','etherealDuel','先迎战两只普通以骸，再挑战一只重型以骸'],
     ['b','etherealDuelB','单独迎战重型以骸，击破后自动刷新']
   ]){
     const selected=active()&&simulation===id;
     const label='战斗模拟'+id;
     btn(label,()=>{
       if(selected)off();
       else{
         if(!simulation)training=Rival.form;
         simulation=id
       }
       restart(false);game.focus({preventScroll:true})
     },selected,selected?'退出战斗模拟，返回自由试招':description);
     const button=buttons.lastElementChild;
     button.id=name;button.classList.add('simulation');
     button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(selected));
     group.append(button)
   }
   buttons.append(group)
 }
 function finish(result){
   end=result;elapsed=0;clearInputs()
 }
 function targets(){
   if(!active())return [{slot:-1,x:foe[0],y:foe[1]}];
   return units.filter(v=>v.hp>0)
 }
 function struck(w,double,index=0,d=0,cold=false){
   const v=units[index];
   if(!active()||end||!v||!v.hp)return;
   const damage=(w===2?4:w===1?1:2)*(double?2:1);
   v.hp=Math.max(0,v.hp-damage);v.dir=d;v.weapon=w;v.cold=cold;v.lastHit=clock;
   // Nonlethal hits still flash and remove HP through hyperarmor. Never
   // rewind a heavy's approach or its next-attack timer with repeated hits.
   if(v.hp&&v.form==='heavy'){
     if(v.act==='attack'){
       if(v.phase<Rival.hammer.contact(true))return;
       v.wait=(1-v.phase)*Rival.hammer.seconds(true)+.66
     }
   }else v.wait=.44;
   v.act=v.hp?'idle':'death';v.phase=0;v.variant='plain';
   if(!v.hp){
     sync();
     if(!units.some(other=>other.hp)){
       if(repeatHeavy())nextWave=1;
       else if(wave===1)nextWave=1.05;
       else finish(1)
     }
   }
 }
 function travel(v,x,y){
   v.x=cap(v.x+x,48,1212);v.y=cap(v.y+.78*y,heavy()?166:132,494)
 }
 function separate(){
   if(units.length!==2||!units[0].hp||!units[1].hp)return;
   const [a,b]=units,x=b.x-a.x,y=(b.y-a.y)/.78,r=Math.hypot(x,y);
   if(r>=81)return;
   const k=a.act==='attack'?0:b.act==='attack'?1:.5;
   const dx=(81-r)*(r?x/r:0),dy=(81-r)*(r?y/r:1);
   travel(a,-dx*k,-dy*k);travel(b,dx*(1-k),dy*(1-k))
 }
 // Displace the player with the existing world collision rules on every
 // tick. A cubic ease-out keeps the impulse independent of render FPS.
 function advancePush(dt){
   if(!push)return;
   const p=push,remaining=1-p.time/p.duration;
   p.time=Math.min(p.duration,p.time+dt);
   const distance=p.travel*(remaining**3-(1-p.time/p.duration)**3);
   hero.x+=p.nx*distance;hero.y+=p.ny*distance*.78;bound(hero);
   if(p.time>=p.duration)push=null
 }
 function hurtPlayer(s,angle,damage,knock,duration=0){
   if(s.hit||end||hero.act==='dash')return;
   s.hit=true;life=Math.max(0,life-damage);hurt=clock;
   const nx=Math.cos(angle),ny=Math.sin(angle);
   hurtDir=dir(nx,ny);
   if(duration)push={nx,ny,travel:knock,time:0,duration};
   else{hero.x+=nx*knock;hero.y+=ny*knock*.78;bound(hero)}
   if(!life)finish(-1)
 }
 function tickGround(dt){
   for(const s of slams){
     const prev=s.age;s.age+=dt;
     if(!end&&nextWave<0){
       const hit=HammerField.secondary(s,hero,prev);
       if(hit){
         // A dash through a travelling front clears it for this player.
         if(hero.act==='dash')s.hit=true;
         else hurtPlayer(s,hit.angle,hit.damage,hit.knock,hit.duration)
       }
     }
   }
   if(slams.some(s=>s.age>=s.life))slams=slams.filter(s=>s.age<s.life)
 }
 function advance(v,dt){
   const a=hero,dx=a.x-v.x,dy=(a.y-v.y)/.78,dist=Math.hypot(dx,dy)||1;
   v.wait=Math.max(0,v.wait-dt);
   if(v.form!=='heavy'&&clock-v.lastHit<.32)return;
   if(v.act!=='attack'){
     v.facing=dir(dx,dy);
     if(dist>89){
       // The second attacker circles toward the open flank as it closes.
       const partner=units[1-v.slot];
       const arc=partner?.hp&&dist>97?(v.slot===1?-.37:.15)*(a.x<v.x?1:-1):0;
       const stride=Math.min(dist-85,dt*(dist>240?149:119));
       const vx=(dx-dy*arc)/dist,vy=(dy+dx*arc)/dist;
       travel(v,vx*stride,vy*stride);
       v.phase=mod(v.phase+stride/61,1);v.act='run'
     }else if(v.wait===0&&!units.some(u=>u!==v&&u.act==='attack'&&u.phase<.55)){
       v.act='attack';v.phase=0;v.angle=Math.atan2(dy,dx);
       v.variant=v.form==='heavy'?HammerField.roll():'plain'
     }else{v.act='idle';v.phase=0}
     return
   }
   // Each wind-up fixes its own direction so the player can sidestep.
   const prev=v.phase,ca=Math.cos(v.angle),sa=Math.sin(v.angle);
   const big=heavy(),contact=Rival.hammer.contact(big),whoosh=big?.533:.515;
   v.phase=cap(prev+dt/Rival.hammer.seconds(big));
   const lunge=t=>big?15*ease((t-.486)/.096):23*ease((t-.445)/.139);
   if(prev<whoosh&&v.phase>=whoosh)sound('swing');
   const reach=dx*ca+dy*sa;
   const shift=Math.min(Math.max(0,reach-(heavy()?77:62)),lunge(v.phase)-lunge(prev));
   if(shift>0)travel(v,ca*shift,sa*shift);
   if(prev<contact&&v.phase>=contact){
     const distance=Rival.hammer.reach(big),d=v.facing;
     // Two planted fists share one strike at their midpoint.
     const lateral=big?0:(d>=3&&d<=5?-7:7);
     const x=v.x+vx(d)*distance-vy(d)*lateral;
     const y=v.y+.78*vy(d)*distance;
     const slam=HammerField.make(x,y,d,big,v.variant);
     slams.push(slam);sound('crush');
     if(reach>shift&&Math.hypot(a.x-x,(a.y-y)/.78)<slam.radius)
       hurtPlayer(slam,v.angle,slam.damage,big?23:13)
   }
   if(v.phase>=1){v.act='idle';v.wait=.66;v.phase=0;v.variant='plain'}
 }
 function tick(dt){
   if(!active())return;
   const winding=units.some(v=>v.act==='attack'&&v.phase<(heavy()?.765:.68))
     ||slams.some(s=>s.variant!=='plain'&&s.age<.69);
   framing=cap(framing+dt*(winding?2.58:-2.6));
   tickGround(dt);advancePush(dt);
   for(const v of units){
     if(!v.hp){v.deadTime+=dt;v.phase=cap(v.deadTime/.68)}
     else if(end&&v.act==='attack'){
       v.phase=cap(v.phase+dt/Rival.hammer.seconds(heavy()));
       if(v.phase>=1){v.act='idle';v.phase=0}
     }
   }
   if(end){
     elapsed+=dt;
     if(elapsed>=(repeatHeavy()?1.1:1.55))restart(false);
     return
   }
   if(nextWave>=0){
     nextWave-=dt;
     if(nextWave<=1e-8){
       if(repeatHeavy()){
         // Refresh resources without teleporting the player or resetting
         // their weapon, facing, or held movement keys between targets.
         life=max;hurt=-1;push=null;slams=[];
         hero.stamina=hero.afterCost=pace.max;
         hero.tired=hero.cooldown=0
       }
       spawn(2)
     }
     return
   }
   for(const v of units)if(v.hp&&!end)advance(v,dt);
   separate();sync()
 }
 function sprites(p){
   const list=active()?units:[{x:foe[0],y:foe[1],lastHit:hitAt,dir:hitDir,weapon:lastWeapon,cold:lastColdHit,act:'idle',deadTime:0}];
   return list.filter(v=>v.deadTime<.68).map(v=>{
     const age=clock-v.lastHit,w=v.weapon;
     const strength=[13,8,21][w],delay=[.061,.042,.074][w];
     const off=strength*(1-Math.pow(1-cap(age/delay),3))*(1-ease((age-delay)/.24));
     const kick=Math.round((1-cap(age/.103))*Math.cos(age*123)*strength*.17);
     const braced=v.form==='heavy'&&v.act==='attack';
     const x=braced?v.x:v.x+(off+kick)*vx(v.dir);
     const y=braced?v.y:v.y+(off+kick)*vy(v.dir)*.78-Math.sin(cap(age/.19)*Math.PI)*(w===2?4:2);
     const pose=v.act!=='idle'?[v.facing,v.act,v.phase]:
       [dir(p.x-x,(p.y-y)/.78),age<.32?'hit':'idle',age<.32?Math.pow(age/.32,.78):mod(clock*.55+(v.slot||0)*.37,1)];
     return {x,y,v,pose,variant:v.variant,age,alpha:1-ease((v.deadTime-.45)/.23),flash:cap(1-age/.060)*(braced?.29:w===1?.57:w===2?.76:.68)}
   })
 }
 function hud(){
   if(!active())return;
   const scale=meterWidth<580?1.68:meterWidth<790?1.26:1;
   g.save();g.scale(scale,scale);g.textBaseline='middle';
   const box=(x,y,w,h,r,c)=>{
     if(w<=0)return;
     g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(r,w/2));g.fill()
   };
   CombatHUD.foeMeter(Duel.result);
   if(end||nextWave>0){
     const cx=game.width/scale/2;
     const message=end>0?'战斗胜利':end<0?'重新迎战':repeatHeavy()?'击破 · 即将刷新':'下一波 · 重型以骸';
     box(cx-72,65,144,34,12,'#101017ef');g.fillStyle='#fff';g.textAlign='center';g.font='600 14px Microsoft YaHei, sans-serif';
     g.fillText(message,cx,82)
   }
   g.restore()
 }
 // Ease the camera out for a raised arm and damp the impact vertically.
 // HUD and input tracking stay in screen space.
 function framingBox(){
   // Frame the attacker's reach, not a point above the player's head.
   // An upward dash must still leave room for the descending fist.
   let top=hero.y-126,bottom=hero.y+36;
   // As the fists descend, move framing from the raised hands to the
   // hazard footprint. Keep the same envelope if recovery is interrupted.
   const special=slams.find(s=>s.variant!=='plain');
   const follow=special?ease(special.age/.27)*(1-ease((special.age-.7)/.26)):0;
   for(const v of units){
     if(!v.hp)continue;
     const reach=Math.max(0,vy(v.facing))*.78*Rival.hammer.reach(heavy());
     top=Math.min(top,v.y-(heavy()?244-83*follow:199));
     bottom=Math.max(bottom,v.y+reach+36)
   }
   if(follow){
     const s=special,wave=s.variant==='wave';
     const extent=HammerField.ring.end*HammerField.ring.depth+26;
     const high=wave?s.y-extent:Math.min(s.y,s.line.at(-1).y)-119;
     const low=wave?s.y+extent:Math.max(s.y,s.line.at(-1).y)+36;
     top=mix(top,Math.min(top,high),follow);
     bottom=mix(bottom,Math.max(bottom,low),follow)
   }
   return {top,bottom}
 }
 function zoom(base){
   if(!active()||!framing)return base;
   const box=framingBox(),height=Math.min(530,box.bottom-box.top);
   return mix(base,Math.min(base,530/height),ease(framing))
 }
 function camera(l,top,w,h,p,k){
   if(!active())return [l,top];
   const box=framingBox();
   const aim=Math.max(box.bottom-h,Math.min(top,box.top));
   top=mix(top,Math.min(aim,p.y-112),ease(framing));
   for(const slam of slams){
     const age=slam.age;
     if(fxOn&&age>=0&&age<.225){
       const force=(slam.big?12:8)*Math.pow(1-age/.225,2)/k;
       top+=Math.cos(age*96)*force;l+=Math.sin(age*119)*force*.42
     }
   }
   return [Math.round(l),Math.round(top)]
 }
 function ground(front){
   if(!active())return;
   for(const s of slams){
     if(fxOn)GroundSlam.draw(g,s.x,s.y,s.age,s.big,front,Turf.light(s.x,s.y));
     if(!front)HeavyArt.floor(g,s,fxOn)
   }
 }
 function hazards(actors){
   if(!active())return;
   for(const s of slams)for(const p of s.line){
     const t=s.age-p.start;
     if(t>=0&&t<.41)actors.push({y:p.y-1,draw:()=>{
       const overlap=cap(1-Math.abs(hero.x-p.x)/52)*cap(1-Math.abs(hero.y-p.y)/93);
       HeavyArt.crystal(g,s,p,t,fxOn,1-.45*overlap)
     }})
   }
 }
 // Prevent the foreground fringe from covering erupting crystals.
 function turfMask(x,y){
   if(!active())return null;
   for(const s of slams){
     if(!s.big)continue;
     for(const p of s.line){
       const t=s.age-p.start;
       if(t>=-.04&&t<.42&&Math.abs(x-p.x)<54&&Math.abs(y-p.y)<30)
         return {x:p.x,y:p.y,w:56,h:27,f:cap((.42-t)/.16)}
     }
   }
   return null
 }
 function reaction(p){
   const age=clock-hurt;
   if(active()&&age>=0&&age<.15)Hero.voltHit(g,p.x,p.y,hurtDir,age,false)
 }
 return {active,control,off,reset,struck,tick,targets,sprites,hud,reaction,camera,zoom,ground,hazards,turfMask,
   get recoil(){
     if(!push||!active())return null;
     const u=push.time/push.duration;
     const weight=ease(u/.18)*(1-ease((u-.21)/.65));
     const drop=-.94*weight+.96*ease((u-.46)/.22)*(1-ease((u-.70)/.30));
     return {x:push.nx,y:push.ny,weight,drop}
   },
   get impacts(){return active()?slams:null},
   get ended(){return active()&&!!end},
   get playerFade(){return active()&&end===-1?1-ease((elapsed-.09)/.33):1},
   get result(){
     const v=primary();
     return {enabled:!!simulation,simulation,life,hp:v?.hp??(heavy()?60:30),maxLife:max,maxHp:v?.maxHp??(heavy()?60:30),
       hurtAge:clock-hurt,act:v?.act||'idle',phase:v?.phase||0,end,wave,units}
   }
 }
})();
