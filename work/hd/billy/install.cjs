'use strict';
const fs=require('fs'),path=require('path');
const read=(name,enc='utf8')=>fs.readFileSync(path.join(__dirname,name),enc);
module.exports=function install(html){
 const change=(a,b)=>{
   if(!html.includes(a))throw Error('Missing Billy hook: '+a.slice(0,125));
   html=html.replace(a,()=>b)
 };
 const before=(a,b)=>change(a,b+'\n'+a);
 const after=(a,b)=>change(a,a+'\n'+b);
 const atlas={...require('./art.cjs'),...require('./limbs.cjs')};
 change('<title>Project-PixelZ · 三兵器</title>','<title>Project-PixelZ · 演武场</title>');
 // Share the selected body across the arena and both editors for this session.
 before('const Hero=(()=>{', 'const billyLook={reference:true};');
 before('const Hero=(()=>{',"const isBilly=()=>Parts.front.variant==='billy';\nObject.assign(Parts,"+JSON.stringify(atlas)+");");
 before('const Hero=(()=>{',read('scarf.js'));
 const runtime=path.join(__dirname,'stand-3d');
 const bundle=require('esbuild').buildSync({
   entryPoints:[path.join(runtime,'arena.mjs')],bundle:true,write:false,format:'iife',globalName:'BillyC',
   minify:true,legalComments:'inline',target:'es2020'}).outputFiles[0].text;
 const license=fs.readFileSync(path.resolve(path.dirname(require.resolve('three')),'../LICENSE'),'utf8');
 before('const pose=opts=>StudioMotion.poseClock(opts,solvePose,','/*'+license+'*/\n'+bundle+'\n'+read('projection.js')+'\n'+read('pose.js'));
 before('for(let {at,id,r,sx,sy,flip,frontArm,napeCut,shape,wrist,pixels,curve} of result.layers){',
   'if(result.stamp)result.stamp(Parts,grid,pix,raised,opts.pickPart);else');
 change('StudioMotion.poseClock(opts,solvePose,','StudioMotion.poseClock(opts,isBilly()?billyPose:solvePose,');
 after('function volt(g,x,y,p,unit=3.4,front=true){',' if(isBilly())return;');
 change('const aboveGrass=new Set([',"const aboveGrass=new Set(['b_gun','b_sleeve','b_glove','b_shoulder','b_wrap','b_scarf',");
 change('sun=(opts.sun||0)*(isManato()?.57:hasSilver()?.48:1)','sun=(opts.sun||0)*(isManato()?.57:hasSilver()||isBilly()?.48:1)');
 before('function refreshPose(a){',read('report.js')+'\n'+read('combat.js'));
 after('function refreshPose(a){',' BillyFire.reset(a);');
 after('function launch(d,m=0,entry=null){',' if(isBilly())return;');
 change('return point(a.x,a.y,a.d,run?\'run\':\'idle\',a.run,0,data)',"const p=point(a.x,a.y,a.d,run?'run':'idle',a.run,0,data);\n return isBilly()?BillyFire.decorate(a,p):p");
 change("manual();if(paused)return;\n if(hero.act==='attack'||hero.act==='dash')","manual();if(paused)return;\n if(isBilly())return BillyFire.press();\n if(hero.act==='attack'||hero.act==='dash')");
 change('if(attackHeld())launch(a.aim)','if(!isBilly()&&attackHeld())launch(a.aim)');
 change('if(a.queue||attackHeld())launch(a.aim);','if(!isBilly()&&(a.queue||attackHeld()))launch(a.aim);');
 before('Duel.tick(step);dt-=step','if(isBilly()&&!Duel.stopped)BillyFire.tick(hero,step);');
 change('isManato()||isSilverHero()?(isManato()?Hero.manatoRate:Hero.silverRate)(sprint)','isManato()||isSilverHero()||isBilly()?(isSilverHero()?Hero.silverRate:Hero.manatoRate)(sprint)');
 // Billy's stride starts at heel contact; the sword clips start at passing.
 // Retain the leading foot across the dash / sprint splice.
 change('const leading=across>.62&&Math.abs(sx)>.1?',`const leading=isBilly()?
   (across>.62?Math.sign(c*sy-s*sx):a.stride>.25&&Math.cos(a.run*TAU)<0?-1:1):
   across>.62&&Math.abs(sx)>.1?`);
 change('a.run=(a.burstClip.leg<0?.5:0)+.37;', 'a.run=(a.burstClip.leg<0?.5:0)+(isBilly()?.057:.37);');
 change('cursor[1]/cam[2]-a.y+46;', 'cursor[1]/cam[2]-a.y+(isBilly()?54:46);');
 change('of enemies)if(age>=0&&age<.16)','of enemies)if(!isBilly()&&age>=0&&age<.16)');
 before('for(let i=0;i<(double?2:1);i++)numbers.push','if(isBilly()){sound(\'bullet\',target.x,1,1,.023);return BillyFire.damage(target,t,d)}');
 change('function field(p){','function fieldView(p){');
 change('cam=[l,top,zoomK];g.save();g.scale(zoomK,zoomK);','return [l,top,zoomK]\n}\nfunction field(p){\n const [l,top,zoomK]=cam=fieldView(p),W=game.width/zoomK,H=game.height/zoomK,age=clock-hitAt;\n g.save();g.scale(zoomK,zoomK);');
 before('Duel.hazards(actors);','if(isBilly())BillyFire.draw(true,p);');
 after('Duel.ground(true);',' if(isBilly())BillyFire.draw(false,p);');
 after('field(p);if(!auto){drawStamina(hero);Duel.hud()}','   BillyFire.reticle();');
 change('const period=isSilverHero()||isManato()?2*silverPass():reel;', 'const period=isBilly()?8:isSilverHero()||isManato()?2*silverPass():reel;');
 change('if(!paused)cueAuto(before,autoTime);\n    p=demo(autoTime)', 'if(isBilly())p=BillyFire.demo(autoTime,paused?0:dt);\n    else {if(!paused)cueAuto(before,autoTime);p=demo(autoTime)}');
 after('function clearInputs(){',' if(hero.guns)hero.guns.queue=0;');
 before('game.oncontextmenu=e=>e.preventDefault();',"game.onpointerleave=()=>{if(isBilly()&&!hero.held)cursor=null};");
 before('</style>','#stage[data-mode="0"] #game.gunner{cursor:none}');
 // Keep the original two sword sets intact, including saved painter edits.
 change("const roster=Object.freeze(['manato','silver']);","const roster=Object.freeze(['billy','manato','silver']);");
 change('Object.assign(hero,{d:0,x:605,y:341});refreshPose(hero);','Object.assign(hero,isBilly()?{d:1,x:505,y:146}:{d:0,x:605,y:341});refreshPose(hero);');
 change('const p=!reset&&mainFrame||point(605,341,0);','const p=!reset&&mainFrame||(isBilly()&&!Duel.active()?point(505,146,1):point(605,341,0));');
 after("const silver=choice===true||choice==='silver',manato=choice==='manato';","   const billy=choice==='billy';");
 change('if(!isSilverHero()&&!isManato())previousWeapon=weapon;','if(!isSilverHero()&&!isManato()&&!isBilly())previousWeapon=weapon;');
 change("Parts.front.variant=manato?'manato':silver?'silver':'classic';","Parts.front.variant=billy?'billy':manato?'manato':silver?'silver':'classic';\n   if(billy)for(const k of Object.keys(Parts))if(k.startsWith('b_'))applyShape('billy',k);");
 change('weapon=manato?2:silver?0:previousWeapon;','weapon=billy?1:manato?2:silver?0:previousWeapon;');
 change('if((silver||manato)&&mode===2)','if((silver||manato||billy)&&mode===2)');
 change("const title=manato?'狛野真斗':silver?'安比':'棕发剑士';","const title=billy?'比利':manato?'狛野真斗':silver?'安比':'棕发剑士';");
 change('drawHeadIcon(icon,isManato()?Parts.m_front:Parts.front);','drawHeadIcon(icon,isBilly()?Parts.b_front:isManato()?Parts.m_front:Parts.front);');
 change('const single=isSilverHero()||isManato();',"const single=isSilverHero()||isManato()||isBilly();\n  names[1]=isBilly()?'双枪':'双匕';$('pad').setAttribute('aria-label',isBilly()?'射击':'攻击');");
 change("game.setAttribute('aria-label','演武场，方向键移动，Shift 闪步后疾跑，停步结束，J 连击'", "game.setAttribute('aria-label',isBilly()?'演武场，移动与瞄准独立，左键或 J 连射，Shift 闪步后疾跑':'演武场，方向键移动，Shift 闪步后疾跑，停步结束，J 连击'");
 change('el.hidden=el.disabled=single&&i!==(isManato()?2:0);\n    if(i!==1){','el.hidden=el.disabled=single&&i!==(isBilly()?1:isManato()?2:0);\n    {');
 change("el.title=single?(isManato()?'狛野真斗 · 大剑'", "el.title=single?(isBilly()?'比利 · 双枪':isManato()?'狛野真斗 · 大剑'");
 before('</style>',`
 #weapons .rigLabel{font:600 11px/1.5 system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap}
 #weapons .rigLabel[data-switch]::after{content:" ⇄";font-size:14px}
 #weapons .rigLabel[hidden]{display:none}
 @media(max-width:470px){#weapons .rigLabel{font-size:10px}}
 `);
 after("el.querySelector('kbd').hidden=single;",`
       if(i===1){
         let tag=el.querySelector('.rigLabel');
         if(!tag){tag=document.createElement('span');tag.className='rigLabel';el.append(tag)}
         tag.hidden=!isBilly();
         if(!tag.hidden){
           tag.textContent=billyLook.reference?'3D':'像素';
           tag.toggleAttribute('data-switch',true);
         }
       }`);
 after(":'切换'+names[i];",`
       if(isBilly()&&i===1){
         el.title=billyLook.reference?'双枪 · 3D 身体，点击切换像素服装':'双枪 · 像素服装，点击切换 3D 身体';
         el.setAttribute('aria-label',el.title);
       }`);
 change('b.onclick=()=>changeWeapon(k);',`b.onclick=()=>{
   if(k!==1||!isBilly())return changeWeapon(k);
   billyLook.reference=!billyLook.reference;Hero.invalidatePose();demoCache.length=0;
   DashEcho.clear();refreshWeapon();update(0);game.focus({preventScroll:true});
 };`);
 change('function changeWeapon(k){\n if(isSilverHero()||isManato())return;', 'function changeWeapon(k){\n if(isSilverHero()||isManato()||isBilly())return;');
 change('if(asAuto)weapon=isManato()?2:0;','if(asAuto)weapon=isBilly()?1:isManato()?2:0;');
 change("let ids=['blade','dirk',isManato()", "let ids=['blade',isBilly()?'b_gun':'dirk',isManato()");
 change('*(k===1?-1:1)+p.p[0]', '*(k===1&&!isBilly()?-1:1)+p.p[0]');
 change('if(k===1){drawIcon(7,20,-.99);', 'if(k===1&&isBilly()){drawIcon(5,13,-.49);drawIcon(10,22,-.49)}else if(k===1){drawIcon(7,20,-.99);');
 change("按住连击</span><span><kbd>Shift</kbd> 闪步后疾跑，停步结束</span>'+((isSilverHero()||isManato())?", "'+(isBilly()?'<span class=tapHint>点射 / </span>按住连射':'按住连击')+'</span><span><kbd>Shift</kbd> 闪步后疾跑，停步结束</span>'+((isSilverHero()||isManato()||isBilly())?");
 before('const manatoFace=new Image();',"const billyFace=new Image();billyFace.src='data:image/png;base64,"+read('../../../assets/portraits/billy.png','base64')+"';");
 change('const ready=Promise.all([face.decode(),manatoFace.decode()', 'const ready=Promise.all([face.decode(),billyFace.decode().catch(()=>{}),manatoFace.decode()');
 change('return {ready,paint,foeMeter,show}', 'return {ready,paint,foeMeter,show,portraits:{silver:face,billy:billyFace,manato:manatoFace}}');
 change('const portrait=manato?manatoFace:silver?face:null;', 'const portrait=isBilly()?billyFace:manato?manatoFace:silver?face:null;');
 change('const key=[manato,silver,loaded','const key=[isBilly(),manato,silver,loaded');
 change('if(manato)c.drawImage(manatoFace,','if(isBilly())c.drawImage(billyFace,345,201,149,55,66,7,163,59);\n     else if(manato)c.drawImage(manatoFace,');
 change("player.setAttribute('aria-label',(manato?", "player.setAttribute('aria-label',(isBilly()?'比利':manato?");
 return html;
};
