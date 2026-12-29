'use strict';
const fs=require('fs'),path=require('path');
module.exports=html=>{
 function sub(a,b){
   const i=html.indexOf(a);
   if(i===-1||i!==html.lastIndexOf(a))throw Error('duel hook '+a);
   html=html.slice(0,i)+b+html.slice(i+a.length)
 }
 const js=['hammer-field.js','ground.js','heavy-art.js','duel-runtime.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n');
 sub('[Rival.ready', '[Rival.ready,CombatHUD.ready');
 sub("function update(dt){", "function update(dt){\n CombatHUD.show(!mode&&!auto,Duel.active());");
 // Hook into the grass pass before it paints the stems and just before
 // it composites them. The foreground uses the same deformed grass.
 sub('function impulses(t){',fs.readFileSync(path.join(__dirname,'pressure-grass.js'),'utf8')+'\nfunction impulses(t){');
 sub(' tread(people,t,live);', ` tread(people,t,live);
 const impacts=live&&Duel.impacts;
 let pressure=null;
 if(impacts)for(const s of impacts){
   partGrass(s);
   if(s.variant==='wave'){pressure=s;pressMeadow(s)}
 }`);
 sub(' if(live&&loose.length)fly(t,w,h);',` if(pressure)refractMeadow(pressure,w,h);
 if(live&&loose.length)fly(t,w,h);`);
 sub("function foreground(g,x,y,ox=0,oy=0,raised=null){",`function foreground(g,x,y,ox=0,oy=0,raised=null){
 const crystal=Duel.turfMask(x,y);`);
 sub("let a=rim*inside*smooth((z-1.6)/3.25);",`let a=rim*inside*smooth((z-1.6)/3.25);
     if(crystal){
       const u=(x+dx*2-crystal.x)/crystal.w,v=(y+dy*2-crystal.y)/crystal.h;
       a*=1-smooth((1-u*u-v*v)*2.7)*smooth(crystal.f)
     }`);
 sub("cam=[l,top,zoomK];",`[l,top]=Duel.camera(l,top,W,H,p,zoomK);
 cam=[l,top,zoomK];`);
 sub('let zoomK=[1,1.65,2.6][zoom]', 'let zoomK=Duel.zoom([1,1.65,2.6][zoom])');
 sub('let lastColdHit=false;',js+'\nlet lastColdHit=false;');
 sub('function clearHits(){Turf.reset();','function clearHits(){Duel.reset();Turf.reset();');
 sub('function restart(asAuto=true){clearInputs();','function restart(asAuto=true){if(asAuto)Duel.off();clearInputs();');
 sub('if(v===mode)return;\n mode=v;', 'if(v===mode)return;\n if(v)Duel.off();\n mode=v;');
 sub("  btn('视距 '+", "  Duel.control();\n  btn('视距 '+");
 sub("hero.sprinting?'疾跑':'自由试招'","hero.sprinting?'疾跑':Duel.active()?(Duel.result.simulation==='b'?'战斗模拟b':'战斗模拟a · '+Duel.result.wave+'/2'):'自由试招'");
 sub('cost:20,drain:16,recovery:28','cost:20,drain:1.6,recovery:28');
 sub('cold=isSilverHero()&&hero.move===2){','cold=isSilverHero()&&hero.move===2,target=null){');
 sub('hitAt=t;hitDir=d;', 'if(target)Duel.struck(w,double,target.slot,d,cold);hitAt=t;hitDir=d;');
 sub('x:foe[0]+((no+i)%3-1)*32,y:foe[1]-','x:(target?.x??foe[0])+((no+i)%3-1)*32,y:(target?.y??foe[1])-');
 sub(' const ex=a.x-foe[0],ey=(a.y-foe[1])/.74,l=Math.hypot(ex,ey);', ' for(const unit of Duel.targets()){\n const ex=a.x-unit.x,ey=(a.y-unit.y)/.74,l=Math.hypot(ex,ey);');
 sub('a.x=foe[0]-vx(a.d)*clearance;a.y=foe[1]-vy(a.d)*clearance*.74}', 'a.x=unit.x-vx(a.d)*clearance;a.y=unit.y-vy(a.d)*clearance*.74}');
 sub('a.x=foe[0]+ex/l*clearance;a.y=foe[1]+ey/l*clearance*.74}', 'a.x=unit.x+ex/l*clearance;a.y=unit.y+ey/l*clearance*.74}\n }');
 sub(' const ex=foe[0]-a.x,ey=(foe[1]-a.y)/.78,fwd=ex*vx(dir0)+ey*vy(dir0),lat=ey*vx(dir0)-ex*vy(dir0);','');
 sub('   if(prev<t&&next>=t&&fwd>0',`   if(Duel.ended||!(prev<t&&next>=t))return;
   for(const target of Duel.targets()){
     const ex=target.x-a.x,ey=(target.y-a.y)/.78,fwd=ex*vx(dir0)+ey*vy(dir0),lat=ey*vx(dir0)-ex*vy(dir0);
     if(fwd>0`);
 sub("impact(clock,dir0,weapon,hits,seq.kind==='flurry'&&t===30)", "impact(clock,dir0,weapon,hits,seq.kind==='flurry'&&t===30,undefined,target)\n     }");
 // Let a killing blow finish its natural follow-through while the creature
 // dissolves. Do not buffer another attack against an absent target.
 sub('stepOne(step);dt-=step',`if(!Duel.ended)stepOne(step);
   else if(hero.act==='attack')advanceStrike(hero,null,step);
   Duel.tick(step);dt-=step`);
 sub('const chaining=a.queue||attackHeld();', 'const chaining=!Duel.ended&&(a.queue||attackHeld());');
 sub('function tryAttack(){','function tryAttack(){\n if(Duel.ended)return;');
 sub('function dash(){','function dash(){\n if(Duel.ended)return;');
 sub('field(p);if(!auto)drawStamina(hero);','field(p);if(!auto){drawStamina(hero);Duel.hud()}');
 function section(start,stop,replacement){
   const i=html.indexOf(start),j=html.indexOf(stop,i+start.length);
   if(i<0||j<=i)throw Error('battlefield '+start);
   sub(html.slice(i,j),replacement)
 }
 section(' const strength=[13,8,21][lastWeapon]', ' const paintA=()=>{',` const enemies=Duel.sprites(p);
 if(Duel.recoil)p={...p,shock:Duel.recoil};
 Turf.draw(g,l,top,W,H,clock,[[p.x,p.y,!auto&&hero.act==='dash'],...enemies.map(v=>[v.x,v.y])]);g.translate(-l,-top);
 let light=Turf.light(p.x,p.y);
 const layer=(alpha,fn)=>{
   if(alpha===1){fn();return}
   if(alpha>0){g.save();g.globalAlpha*=alpha;fn();g.restore()}
 };
 Duel.ground(false);
 shadow(g,p.x,p.y,Duel.playerFade);
 for(const v of enemies)shadow(g,v.x,v.y,v.alpha,Rival.form==='heavy'?1.52:1.08);
`);
 section(' const paintB=()=>{Rival.draw(g,tx,ty,', '  for(let {x,y,t,amt} of numbers)',` const actors=[{y:p.y,draw:()=>layer(Duel.playerFade,paintA)}];
 for(const v of enemies){
   actors.unshift({y:v.y,draw:()=>layer(v.alpha,()=>{
     Rival.draw(g,v.x,v.y,...v.pose,Turf.light(v.x,v.y),v.flash,v.variant);
     Turf.foreground(g,v.x,v.y)
   })})
 }
 Duel.hazards(actors);
 actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
 Duel.ground(true);
 layer(Duel.playerFade,()=>actionFx(g,p));
 if(fxOn){
  Duel.reaction(p);
  for(const {x,y,age,v} of enemies)if(age>=0&&age<.16)
    Hero.voltHit(g,x,y,v.dir,isSilverHero()?age:age*4/3,v.cold);
`);
 sub('</style>',`
#combatHud{position:absolute;inset:0;pointer-events:none;user-select:none}
#combatHud canvas{image-rendering:auto;width:100%;height:auto;display:block;filter:drop-shadow(0 1px 2px #10061938)}
#combatHud #foeStatus[hidden]{display:none}
#combatHud #statusStrip{position:absolute;left:1.55%;top:4%;width:36%}
#combatHud #foeStatus{position:absolute;right:1.55%;top:4%;width:19.5%}
#combatHud #hudPause{position:absolute;inset:0 auto 0 0;width:13.2%;height:100%;min-width:0;min-height:0;padding:0;background:transparent;border:none;border-radius:18%;pointer-events:auto;box-shadow:none;cursor:pointer;clip-path:polygon(39% 0,100% 0,70% 100%,0 100%)}
#combatHud #hudPause:hover,#combatHud #hudPause:focus-visible{background:#ffffff32}
@media(max-width:900px){#combatHud #statusStrip{width:43%}#combatHud #foeStatus{width:24%}}
@media(max-width:600px){#combatHud #statusStrip{width:53%;left:2%}#combatHud #foeStatus{width:31%;right:2%}}
#etherealTools{display:inline-flex;align-items:center;gap:2px}
#tools #etherealTools button{gap:6px;padding-inline:11px}
#tools #etherealTools button{border-radius:4px;white-space:nowrap}
#tools #etherealTools button:first-child{border-radius:11px 4px 4px 11px}
#tools #etherealTools button:last-child{border-radius:4px 11px 11px 4px}
#tools #etherealForm svg{display:block}
#tools .simulation::before{display:block;content:"";width:14px;height:8px;border-radius:9px;background:radial-gradient(circle at 4px 4px,#fff 2.3px,transparent 2.7px),#aaaeb7}
#tools .simulation.on::before{background:radial-gradient(circle at 10px 4px,#fff 2.3px,transparent 2.7px),#1072f3}
@media(max-width:1150px),(max-height:700px){#tools #etherealTools button{gap:4px;padding-inline:8px}}
@media(max-width:960px),(max-height:630px){#tools .simulation::before{display:none}}
@media(max-height:490px) and (orientation:landscape){#tools #etherealTools button{padding-inline:6px}#tools #etherealForm svg{width:12px}}
@media(max-width:580px){
 #tools:has(#etherealDuel){display:flex;width:100%;flex-wrap:wrap}
 #tools #etherealTools{flex-basis:100%}
 #tools #etherealTools button{flex:1 1 0;padding-inline:4px}
}
</style>`);
 return html
}
