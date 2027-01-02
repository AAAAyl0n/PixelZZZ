// node work/hd/arena/stream-test.cjs [dist/index.html | https://…/]
// Set BROWSER=webkit for the Safari engine.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

// Freeze time and translate the camera by whole backing pixels, including
// a partial art cell. The common interior must be identical pixel for pixel.
function terrain(){
 if(!Stream.enabled)throw Error('stream disabled at zoom '+zoom);
 update(0);
 const [l,top,z]=fieldView(hero),w=game.width,h=game.height;
 const cell=Math.round(StreamArt.step*z);
 if(Math.abs(cell-StreamArt.step*z)>1e-6)throw Error('fractional art cell');
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.scale(z,z);
 Turf.reset();
 function frame(dx,dy){
   ctx.clearRect(0,0,w/z,h/z);
   Turf.draw(ctx,l+dx/z,top+dy/z,w/z,h/z,clock,[]);
   return new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)
 }
 const base=frame(0,0),margin=cell*10;
 if(new Set(base).size<3||Math.min(w,h)<=2*margin)throw Error('empty terrain');
 for(const [dx,dy] of [[cell+1,2*cell-1],[1-3*cell,1-cell]]){
   const next=frame(dx,dy);
   let changed=0;
   for(let y=margin;y<h-margin;y++)for(let x=margin;x<w-margin;x++){
     if(base[y*w+x]!==next[(y-dy)*w+x-dx])changed++
   }
   if(changed)throw Error('moving turf at zoom '+zoom+', shift '+[dx,dy]+': '+changed+' pixels')
 }
 return cell
}

function combat(){
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const {dist}=EtherMoves;
 cancelAnimationFrame(loopId);
 check(Duel.active()&&Quarry.active,'pillar trial inactive');
 const fixed=Stream.obstacles(hero.x,hero.y),pillars=Quarry.pillars;
 function clear(){
   check(pillars.length&&fixed.length,'missing cover');
   for(const p of pillars)for(const q of Quarry.solids){
     if(p!==q)check(dist(p,q)>=p.radius+q.radius,'pillar overlaps '+(q.kind||'pillar'))
   }
 }
 clear();
 // Choose an isolated obstacle in the actual neighbourhood. Neither the
 // spawn point nor the number of trees/rocks is part of the contract.
 const radius=Quarry.bodyRadius(hero);
 const obstacle=fixed.find(p=>Quarry.solids.every(q=>q===p||dist(p,q)>p.radius+q.radius+radius*3));
 check(obstacle,'no isolated solid');
 const edge=radius+obstacle.radius,from={x:obstacle.x-edge-radius,y:obstacle.y};
 const origin={x:hero.x,y:hero.y};
 hero.x=obstacle.x-edge/2;hero.y=obstacle.y;
 Quarry.constrain(hero);
 check(Math.abs(dist(hero,obstacle)-edge)<1e-5,'hero walked through cover');
 hero.x=obstacle.x+edge;
 Quarry.dash(hero,from);
 check(Math.abs(hero.x-(obstacle.x-edge))<1e-5,'dash crossed cover');
 Object.assign(hero,origin);
 const hp=obstacle.hp;
 Quarry.damage(obstacle,hp,0);
 check(obstacle.hp===hp,'destroyed scenery');
 const [enemy]=Duel.targets(),initial=enemy.hp,resolve=hero.resolve;
 Duel.struck(1,false,enemy.slot);
 Quarry.damage(pillars[0],1,0);
 check(enemy.hp<initial,'hit failed');
 const state=()=>JSON.stringify([Duel.result.simulation,Duel.result.wave,Duel.result.life,
   Duel.targets().map(v=>v.hp),Quarry.pillars.map(p=>p.hp)]);
 const before=state();
 for(const name of ['roof','meadow','stream']){
   const enabled=name==='stream';
   $('biome').click();
   check(Biomes.current===name&&Stream.enabled===enabled,'scene switch failed');
   check(Quarry.solids.some(q=>q.scenery)===enabled,'collision state not switched');
   check(Duel.active()&&hero.resolve===resolve&&Duel.targets().includes(enemy)&&
     pillars===Quarry.pillars&&state()===before,'scene switch reset combat');
   update(0)
 }
 clear()
}

async function desktop(page){
 await page.evaluate(()=>cancelAnimationFrame(loopId));
 const cells=[];
 for(let i=0;i<3;i++){
   cells.push(await page.evaluate(terrain));
   await page.click('#distance')
 }
 assert.equal(new Set(cells).size,3,'zoom control did not cycle');
 await page.click('#etherealDuelC');
 await page.evaluate(combat);
 console.log('desktop: stable terrain at '+cells.join('/')+' pixels, collisions and combat continuity passed')
}

async function mobile(page){
 const choice=page.locator('#phoneStart[open] #phoneBiome');
 await choice.waitFor({state:'visible'});
 const name=await choice.innerText();
 assert(name.trim()&&await page.evaluate(()=>Stream.enabled));
 await choice.tap();
 assert.notEqual(await choice.innerText(),name);
 assert.equal(await page.evaluate(()=>Biomes.current),'roof');
 await choice.tap();
 assert.equal(await page.evaluate(()=>Biomes.current),'meadow');
 await choice.tap();
 assert.equal(await choice.innerText(),name);
 await page.tap('[data-challenge=a]');
 await page.tap('#phoneRoster [data-choice=silver]');
 await page.waitForFunction(()=>!$('phoneStart').open&&Duel.active()&&Duel.result.simulation==='a'&&Duel.targets().length);
 assert(await page.evaluate(()=>Stream.enabled&&Quarry.solids.some(p=>p.scenery)));
 console.log('mobile: landscape scene control and wave entry passed')
}

(async()=>{
 const url=new URL(process.argv[2]||'dist/index.html',pathToFileURL('./'));
 url.searchParams.set('scene','stream');
 const browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   for(const test of [desktop,mobile]){
     const page=await browser.newPage(test===mobile?{isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:3}:{});
     const errors=[];
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto(url.href);
     await page.evaluate(()=>arenaReady);
     await test(page);
     assert.deepEqual(errors,[]);
     await page.close()
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
