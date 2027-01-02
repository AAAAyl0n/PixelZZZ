// [BROWSER=webkit] node work/hd/arena/roof-test.cjs [dist/index.html | URL]
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

function checkRoof(){
 cancelAnimationFrame(loopId);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 check(Rooftop.enabled&&$('biome').textContent.includes('旧城天台'),'wrong scene');
 const {ox,oy,S}=Rooftop;
 const at=(x,y)=>({x:ox+x*S,y:oy+y*S});
 const move=(x,y)=>{Object.assign(hero,at(x,y));RoofPath.reset();Quarry.constrain(hero)};
 const u=()=>Math.round((hero.x-ox)/S),v=()=>Math.round((hero.y-oy)/S);
 const step=n=>{
   for(let i=0;i<n;i++){
     clock+=1/60;stepPlayer(1/60);
     for(const a of [hero,...Duel.targets()])check(RoofPath.inside(a,Quarry.bodyRadius(a)),'left the roof')
   }
 };
 const walk=(key,n)=>{keys.add('Key'+key);step(n);keys.clear()};
 // The cap of the crate and a marked square of concrete use the same
 // angle. World north never moves a point horizontally.
 const {at:project}=RoofProjection;
 check(project(32,64,0).join()==='32,32'&&project(32,0,64).join()==='32,-55','view angle');
 const crate=RoofProps.make('cargo');
 check(RoofProps.depth('cargo')===crate.width/2&&crate.height===36,'crate projection');
 for(zoom=0;zoom<3;zoom++){
   update(0);
   const cell=cam[2]*S;
   check(Math.abs(cell-Math.round(cell))<1e-6,'fractional camera grid');
   const px=g.getImageData(0,0,game.width,game.height).data;
   let opaque=0;
   for(let i=3;i<px.length;i+=256)if(px[i]===255)opaque++;
   check(opaque>=px.length/256-1,'gap under the roof')
 }
 zoom=0;
 move(30,166);walk('A',163);check(u()<-117&&v()<136,'ascent');
 walk('D',158);check(u()>10&&v()>151,'descent');
 move(-90,61);walk('D',83);keys.add('KeyD');dash();step(16);keys.clear();
 check(u()<-8&&RoofPath.blocked(hero,at(17,61)),'dashed or fired over the gap');
 move(86,12);walk('W',50);check(v()>=0,'crossed north wall');
 move(84,185);walk('S',80);check(v()<=218,'crossed south wall');
 move(140,17);walk('W',110);check(v()<-75,'north ramp');
 walk('S',410);check(v()>285,'south ramp');
 // Replay the pair crossing paths at the north ramp. The first fighter
 // can already see the player while the second still needs the gate.
 const random=Math.random;
 let seed=47*8765412;
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 Duel.startChallenge('c');move(76,-51);
 for(let i=0;i<900&&Duel.result.life===12;i++)step(1);
 Math.random=random;
 check(Duel.result.life<12,'blocked each other on the ramp');
 for(const mode of ['a','b','c']){
   for(const [x,y] of [[-80,70],[-134,130],[76,-51],[259,278]]){
     Duel.startChallenge(mode);move(x,y);
     for(let i=0;i<2400&&Duel.result.life===12;i++)step(1);
     check(Duel.result.life<12,'pursuer stranded in '+[mode,x,y]);
     update(0)
   }
 }
 Duel.startChallenge('a');move(-89,138);
 for(let i=0;i<3;i++){
   for(const v of Duel.targets())for(let j=0;j<30&&v.hp;j++)Duel.struck(2,true,v.slot);
   step(116);check(Duel.targets().length>0,'empty wave');
   for(const p of Quarry.pillars)check(RoofPath.canPlant(p,p.radius),'pillar on a ramp')
 }
 check(Duel.result.wave===4,'missing final wave')
}

(async()=>{
 const url=new URL(process.argv[2]||'dist/index.html',pathToFileURL('./'));
 url.searchParams.set('scene','roof');
 const browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
   const desktop=await browser.newPage({viewport:{width:1512,height:938}}),errors=[];
   desktop.on('pageerror',e=>errors.push(e.message));
   await desktop.goto(url.href);await desktop.evaluate(()=>arenaReady);
   await desktop.evaluate(checkRoof);
   await desktop.close();
   const phone=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true});
   phone.on('pageerror',e=>errors.push(e.message));
   await phone.goto(url.href);
   await phone.waitForSelector('#phoneStart[open] #phoneBiome');
   assert.equal((await phone.locator('#phoneBiome').innerText()).trim(),'旧城天台');
   await phone.tap('[data-challenge=a]');
   await phone.tap('#phoneRoster [data-choice=silver]');
   await phone.waitForFunction(()=>!$('phoneStart').open&&Rooftop.enabled&&Duel.active()&&Duel.targets().length===2);
   assert.deepEqual(errors,[]);
   console.log('Roof camera, grid, stairs, ramps, pursuit, waves and phone entry passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
