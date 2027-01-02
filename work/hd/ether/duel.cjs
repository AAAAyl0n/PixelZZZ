'use strict';
const fs=require('fs'),path=require('path');
module.exports=html=>{
 function sub(a,b){
   const i=html.indexOf(a);
   if(i===-1||i!==html.lastIndexOf(a))throw Error('duel hook '+a);
   html=html.slice(0,i)+b+html.slice(i+a.length)
 }
 const js=['hammer-field.js','ground.js','heavy-art.js','techniques.js','pillar-art.js','quarry.js','pulse.js','impact.js','deflect.js','riposte.js','tactics.js','strike-fx.js','leap.js','range-guides.js','combat-debug.js','record-preview.js','records.js','burger.js','duel-runtime.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n');
 // Apply pose changes above the shared wrist, elbow, depth and blade solvers.
 sub('stepWeight,sprint=0,gaitPhase=0,settle=-1,exchange=0,previous=null,',
     'stepWeight,sprint=0,gaitPhase=0,settle=-1,exchange=0,guard:brace=null,previous=null,');
 sub(' const roots=[[4,-1]',` if(brace){
   const w=brace.weight,load=w*(brace.perfect?-.8:1)*brace.pulse;
   chest[0]+=dx*(w*.85-load*1.6);neck[0]+=dx*(w*1.3-load*2);
   chest[1]+=w*1.1+load*.65;neck[1]+=w*1.5+load;
   hip[1]+=w*.8+load*.5
 }
 const roots=[[4,-1]`);
 sub('   pair=dock.pair;',`   if(brace&&(brace.weight>.05||brace.cutHands)){
     // The blade is already drawn when guarding between two cuts.
     const draw=smooth((brace.weight-.05)/.95);
     const hand=brace.cutHands?.[0]||turnWrist(rail,dock.pair[0],draw);
     dock={pair:[hand,brace.cutHands?.[1]||dock.pair[1]],equipped:true,
       grabbing:false,load:brace.cutHands?0:1-draw,fresh:brace.cutHands?0:1,reverse:0}
   }
   pair=dock.pair;`);
 sub(' let two=0;',` // Polar interpolation keeps the edge rigid in profile. In axial
 // views the blade crosses the chest from the leading hip.
 if(brace&&(silverSword||manato)){
   const k=brace.weight,jolt=brace.pulse*(brace.perfect?-1:1),axis=Math.abs(dy);
   const sign=dx<-.1?-1:dx>.1?1:dy>0?1:-1;
   const reach=(manato?5.8:6.8)-jolt*1.2;
   const handX=chest[0]+dx*reach-sign*axis*3.6;
   const handY=chest[1]+(manato?2.8:1.7)+dy*1.7+jolt;
   const angle=(manato?1.16:1.15)-axis*.69+jolt*.16;
   const size=(manato?19:16)*(1-.15*axis);
   const target=[handX,handY,sign*size*Math.cos(angle),-size*Math.sin(angle),dy<-.4?-.96:1,0,0];
   // The greatsword stays in hand. Rotate directly from the exact
   // strike wrist instead of detouring through its shoulder rest.
   if(manato&&brace.cutHands)pair[1]=between(brace.cutHands[1],rest[1],k);
   pair[0]=turnWrist(brace.cutHands?.[0]||pair[0],target,k);
   if(silverSword){
     pair[1]=between(pair[1],[chest[0]+dx*3.1+axis*sign*3,chest[1]+1.3+dy,0,0,dy],k);
     dock.steel=pair[0]
   }
 }
 let two=0;`);
 sub(' const linked=two>0', ' if(brace&&manato)two=mix(brace.cutHands?entry?.two||0:0,1,brace.weight);\n const linked=two>0');
 // The saved wrist already includes sub-pixel motion-editor offsets.
 sub('for(const row of pair){row[0]=Math.round(row[0]);', 'if(!brace?.cutHands)for(const row of pair){row[0]=Math.round(row[0]);');
 sub('const steelZ=lay+.23;', 'const steelZ=brace&&silverSword&&dy>-.4&&brace.weight>.38?10.25:lay+.23;');
 sub('[Rival.ready', '[Rival.ready,CombatHUD.ready');
 sub("function update(dt){", "function update(dt){\n CombatHUD.show(!mode&&!auto,Duel.active());");
 // Hook into the grass pass before it paints the stems and just before
 // it composites them. The foreground uses the same deformed grass.
 sub('function impulses(t){',fs.readFileSync(path.join(__dirname,'pressure-grass.js'),'utf8')+'\nfunction impulses(t){');
 sub(' tread(people,t,live);', ` tread(people,t,live);
 if(live&&fxOn&&!Duel.ended)for(const s of Duel.pulses)stirJade(s);
 const impacts=live&&Duel.impacts;
 let pressure=null;
 if(impacts)for(const s of impacts){
   partGrass(s);
   if(s.variant==='wave'){pressure=s;pressMeadow(s)}
 }`);
 sub(' if(live&&loose.length)fly(t,w,h);',` if(live&&Quarry.active)PillarArt.shade(Quarry.pillars,bits,roots,field.sun,index,x0,y0,w,h);
 if(pressure)refractMeadow(pressure,w,h);
 if(live&&loose.length)fly(t,w,h);`);
 sub("function foreground(g,x,y,ox=0,oy=0,raised=null){",`function foreground(g,x,y,ox=0,oy=0,raised=null){
 const crystal=Duel.turfMask(x,y);`);
 sub("let a=rim*inside*smooth((z-1.6)/3.25);",`let a=rim*inside*smooth((z-1.6)/3.25);
     if(crystal){
       const u=(x+dx*2-crystal.x)/crystal.w,v=(y+dy*2-crystal.y)/crystal.h;
       a*=1-smooth((1-u*u-v*v)*2.7)*smooth(crystal.f)
     }`);
 sub("cam=[l,top,zoomK];",`[l,top]=Duel.camera(l,top,W,H,p,zoomK);
 // Snap the shared camera in backing pixels, before terrain, actors and
 // targeting are projected. Rounding separately makes grass shimmer.
 l=Math.round(l*zoomK)/zoomK;top=Math.round(top*zoomK)/zoomK;
 cam=[l,top,zoomK];`);
 sub('let zoomK=[1,1.65,2.6][zoom]', 'let zoomK=Duel.zoom([1,1.65,2.6][zoom])');
 sub('let lastColdHit=false;',js+'\nlet lastColdHit=false;');
 sub('function clearHits(){Turf.reset();','function clearHits(){lockPan.reset();Duel.reset();Turf.reset();');
 sub('function restart(asAuto=true){clearInputs();','function restart(asAuto=true){if(asAuto)Duel.off();clearInputs();');
 sub('if(v===mode)return;\n mode=v;', 'if(v===mode)return;\n if(v)Duel.off();\n mode=v;');
 sub('cold=isSilverHero()&&hero.move===2){','cold=isSilverHero()&&hero.move===2,target=null,segment=0,at=null,clip=hero.attack){');
 sub('hitAt=t;hitDir=d;', 'if(target&&Duel.active()){Duel.struck(w,double,target.slot,d,cold,segment,at);return}hitAt=t;hitDir=d;');
 sub('x:foe[0]+((no+i)%3-1)*32,y:foe[1]-','x:(target?.x??foe[0])+((no+i)%3-1)*32,y:(target?.y??foe[1])-');
 sub(" const clearance=Rival.form==='heavy'?66:55;",'');
 sub(' const ex=a.x-foe[0],ey=(a.y-foe[1])/.74,l=Math.hypot(ex,ey);', ' for(const unit of Duel.targets()){\n const clearance=(unit.form??Rival.form)==="heavy"?66:55;\n const ex=a.x-unit.x,ey=(a.y-unit.y)/.78,l=Math.hypot(ex,ey);\n if(Duel.passBody(a,unit,l,clearance))continue;');
 sub('a.x=foe[0]-vx(a.d)*clearance;a.y=foe[1]-vy(a.d)*clearance*.74}', 'a.x=unit.x-vx(a.d)*clearance;a.y=unit.y-vy(a.d)*clearance*.78}');
 sub('a.x=foe[0]+ex/l*clearance;a.y=foe[1]+ey/l*clearance*.74}', 'a.x=unit.x+ex/l*clearance;a.y=unit.y+ey/l*clearance*.78}\n }\n Quarry.constrain(a);');
 // Let a killing blow finish its natural follow-through while the creature
 // dissolves. Do not buffer another attack against an absent target.
 sub('stepOne(step);dt-=step',`Duel.beforeStep();
   if(!Duel.ended)stepOne(step);
   else if(hero.act==='attack')advanceStrike(hero,null,step);
   Duel.tick(step);dt-=step`);
 sub('const chaining=a.queue||attackHeld();', 'const chaining=!Duel.ended&&(a.queue||attackHeld());');
 sub('function playerPose(a){',`function playerPose(a){
 if(a.guard?.weight&&a.act!=='attack')return PlayerGuard.pose(a);`);

 sub('function tryAttack(){','function tryAttack(){\n if(Duel.ended||Riposte.request(hero)||PlayerGuard.held()||hero.guard.brace||Duel.buffer(false))return;');
 sub(' stepStamina(a,dt);',' stepStamina(a,dt);\n if(Duel.stunned||Duel.stopped)return;');
 sub('let step=Math.min(dt,1/60);','let step=Math.min(dt,1/60,Duel.slice());');
 sub('function beginDash(d){','function beginDash(d){\n if(Duel.stunned||Duel.stopped)return false;');
 sub("const status=paused?'已暂停':","const status=paused?'已暂停':Duel.stunned?'受击':hero.guard.perfect&&hero.guard.pulse?'完美格挡':hero.riposte?(hero.riposte.phase==='ready'?'追击就绪':'格挡反击'):hero.guard.active?'格挡':");
 sub('function dash(){','function dash(){\n if(Duel.ended||Duel.buffer(true))return;');
 const dashStep='a.x+=vx(a.travel)*k*107;a.y+=vy(a.travel)*k*83;';
 sub(dashStep,`const from={x:a.x,y:a.y};
    ${dashStep}
    Quarry.dash(a,from);`);
 sub('field(p);if(!auto)drawStamina(hero);','field(p);if(!auto){drawStamina(hero);Duel.hud()}');
 function section(start,stop,replacement){
   const i=html.indexOf(start),j=html.indexOf(stop,i+start.length);
   if(i<0||j<=i)throw Error('battlefield '+start);
   sub(html.slice(i,j),replacement)
 }
 section(' const strength=[13,8,21][lastWeapon]', ' const paintA=()=>{',` const enemies=Duel.sprites(p);
 if(Duel.recoil)p={...p,shock:Duel.recoil};
 let light=Turf.light(p.x,p.y);
 p={...p,illumination:Pigment.probe(p.x,p.y)};
 for(const v of enemies)v.prepared={arena:true,lift:v.lift,slot:v.v.slot,form:v.v.form,entryTime:v.v.entryTime,illumination:Pigment.probe(v.x,v.y,v.lift)};
 Turf.draw(g,l,top,W,H,clock,[[p.x,p.y,!auto&&hero.act==='dash'],...enemies.filter(v=>!v.lift).map(v=>[v.x,v.y])]);g.translate(-l,-top);
 const layer=(alpha,fn)=>{
   if(alpha===1){fn();return}
   if(alpha>0){g.save();g.globalAlpha*=alpha;fn();g.restore()}
 };
 if(Stream.enabled)Stream.ground(g,l,top,W,H,clock,p);
 Duel.ground(false);
 shadow(g,p.x,p.y,Duel.playerFade);
 for(const v of enemies)shadow(g,v.x,v.y,v.alpha*(1-.52*v.air),v.v.form==='heavy'?1.52-.45*v.air:1.08);
`);
 section(' const paintB=()=>{Rival.draw(g,tx,ty,', '  for(let {x,y,t,amt} of numbers)',` const actors=[{y:p.y,draw:()=>layer(Duel.playerFade,paintA)}];
 for(const v of enemies){
   actors.unshift({y:v.y,draw:()=>layer(v.alpha,()=>{
     // Both halves of a wake belong to this fighter. A nearer actor
     // occludes the entire effect along with the attacking body.
     const fx=fxOn&&!Duel.ended&&v.v.spec;
     if(fx)EtherFX.draw(g,v.v,false);
     const visible=Rival.draw(g,v.x,v.y-v.lift,...v.pose,Turf.light(v.x,v.y),v.flash,v.variant,v.motion,v.reaction,true,v.prepared);
     if(fx)EtherFX.draw(g,v.v,true,visible);
     if(!v.lift&&Stream.enabled)Stream.wake(g,v.x,v.y,clock,v.v.form==='heavy',v.v.slot==null?foe:v.v);
     if(!v.lift)Turf.foreground(g,v.x,v.y)
   })})
 }
 if(Stream.enabled)Stream.actors(actors,g,p,enemies,clock);
 if(Rooftop.enabled)Rooftop.actors(actors,g,p,enemies,clock);
 Duel.hazards(actors);
 actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
 Duel.ground(true);
 Duel.debug?.draw(g);
 layer(Duel.playerFade,()=>actionFx(g,p));
 if(fxOn){
  if(Stream.enabled)StreamAir.draw(g,l,top,W,H,clock,p);
  Duel.reaction();
  if(!Duel.active())for(const {x,y,age,v} of enemies)if(age>=0&&age<.16)
    Hero.voltHit(g,x,y-(v.lift||0),v.dir,isSilverHero()?age:age*4/3,v.cold);
`);
 sub('for(let {x,y,t,amt} of numbers)','for(let {x,y,t,amt,crit} of numbers)');
 sub("Hero.pixelDamage(g,cap(x,l+18,l+W-18),Math.max(top+26,k),amt);","Hero.pixelDamage(g,cap(x,l+18,l+W-18),Math.max(top+26,k),amt,crit?4.5:3.4,crit);");
 sub('<dialog id="shortcuts"',fs.readFileSync(path.join(__dirname,'records.html'),'utf8')+'<dialog id="shortcuts"');
 sub('</style>',`
${fs.readFileSync(path.join(__dirname,'records.css'),'utf8')}
#stage #brace{display:none}
@media(pointer:coarse){
 #stage[data-mode="0"] #brace{position:absolute;display:grid;place-items:center;z-index:2;right:calc(8% + var(--attack-width) + clamp(47px,11%,94px));bottom:9%;width:clamp(44px,10%,80px);height:auto;aspect-ratio:1;padding:0;background:#152231d9;color:white;border:2px solid #b7dcff;border-radius:50%;touch-action:none;user-select:none}
 #stage #brace:active{background:#22698b}
}
#combatHud{position:absolute;inset:0;pointer-events:none;user-select:none}
#combatHud canvas{image-rendering:auto;width:100%;height:auto;display:block;filter:drop-shadow(0 1px 2px #10061938)}
#combatHud #foeStatus[hidden]{display:none}
#combatHud #statusStrip{position:absolute;left:1.55%;top:4%;width:36%}
#combatHud #foeStatus{position:absolute;right:1.55%;top:4%;width:19.5%}
#combatHud #hudPause{position:absolute;inset:0 auto 0 0;width:13.2%;height:100%;min-width:0;min-height:0;padding:0;background:transparent;border:none;border-radius:18%;pointer-events:auto;box-shadow:none;cursor:pointer;clip-path:polygon(39% 0,100% 0,70% 100%,0 100%)}
#combatHud #hudPause:hover,#combatHud #hudPause:focus-visible{background:#ffffff32}
@media(max-width:900px){#combatHud #statusStrip{width:43%}#combatHud #foeStatus{width:24%}}
@media(max-width:600px){#combatHud #statusStrip{width:53%;left:2%}#combatHud #foeStatus{width:31%;right:2%}}
</style>`);
 sub('loopId=requestAnimationFrame(loop)});', 'loopId=requestAnimationFrame(loop);Duel.boot();EnemyRecords.boot()});');
 return html
}
