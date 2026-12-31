// Exercise the published file with the network disabled.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('url'),path=require('path');
async function test(){
 await arenaReady;cancelAnimationFrame(loopId);
 const check=(a,b)=>{if(!a)throw Error(b)};
 check(isBilly()&&weapon===1,'Billy not selected');
 const selected=group=>[...$(group).querySelectorAll('button[aria-pressed="true"]')];
 const currentHero=id=>{
   const [b,...others]=selected('members');
   const name={billy:'比利',manato:'狛野真斗',silver:'安比'}[id];
   check(!others.length&&b?.dataset.hero===id&&b.innerText.includes(name),'selected character '+id);
 };
 currentHero('billy');
 check(selected('etherealTools')[0]?.id==='freePlay','free practice not selected');
 const poses=new Set();
 const aim=(x,y)=>{const [l,t,k]=cam=fieldView(hero);cursor=[(x-l)*k,(y-t)*k]};
 const tick=(n)=>{for(let i=0;i<n;i++){clock+=1/60;stepPlayer(1/60)}};
 let total=0;
 for(zoom=0;zoom<3;zoom++){
   restart(false);update(0);
   for(let i=0;i<72;i++){
     const angle=(i*5+2.17)*Math.PI/180;
     const x=hero.x+Math.cos(angle)*245,y=hero.y-54+Math.sin(angle)*245;
     aim(x,y);hero.guns.next=i%2;hero.guns.cool=hero.guns.heat=0;
     tryAttack();if(i===0)tick(9);
     const line=BillyFire.last,dist=Math.abs(line.ux*(y-line.y)-line.uy*(x-line.x));
     check(line.hand===i%2&&dist<1e-5,'Aim missed at '+[zoom,i,dist,line.hand]);
     check(line.ux*(x-line.x)+line.uy*(y-line.y)>0,'facing backwards');
     check(Number.isInteger(hero.d),'body rotated off grid');
     poses.add(hero.d);total++
   }
 }
 check(poses.size===8,'missing octants');
 zoom=0;
 for(const form of ['normal','heavy']){
   Rival.setForm(form);
   const r=form==='normal'?55:66;
   for(let i=0;i<72;i++){
     const a=i*Math.PI/36;
     hero.x=foe[0]-Math.cos(a)*r;hero.y=foe[1]-Math.sin(a)*r*.74;cam=fieldView(hero);
     aim(foe[0],foe[1]-(form==='normal'?56:72));
     for(let hand=0;hand<2;hand++){
       hero.guns.cool=0;hero.guns.heat=0;tryAttack();
       check(BillyFire.last.hit,'point blank miss '+[form,i,hand]);
     }
   }
 }
 Rival.setForm('normal');cursor=null;restart(false);update(0);
 const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 key('KeyJ',true);tick(8);check(!BillyFire.last,'premature ignition');tick(1);
 const hands=[BillyFire.last.hand];
 for(let t=1;t<=120;t++){
   tick(1);
   check(hero.guns.shots===Math.floor(t/8)+1,'cadence '+t);
   if(t%8===0)hands.push(BillyFire.last.hand);
 }
 check(hands.every((h,i)=>h===i%2)&&hits===16,'alternation or keyboard hit');
 key('KeyJ',false);tick(36);
 check(hero.guns.heat===0&&hero.guns.shots===16,'trigger reset');
 const start=hero.x;
 aim(hero.x+370,hero.y-54);key('KeyA',true);key('KeyJ',true);tick(12);
 check(hero.x<start-48&&hero.d===0&&hero.travel===4,'backpedal');
 key('ShiftLeft',true);key('ShiftLeft',false);const count=hero.guns.shots;tick(11);
 check(hero.act==='dash'&&hero.guns.shots===count,'shot during dash');
 tick(6);check(hero.guns.shots===count+1&&hero.sprinting&&hero.dashCooldown>1,'resume after dash');
 key('KeyA',false);key('KeyJ',false);
 restart(false);cursor=null;update(0);tryAttack();paused=true;update(.5);
 check(hero.guns.shots===0&&hero.guns.up===0,'paused clock');
 paused=false;tick(9);check(hits===1,'one shot');
 restart(false);update(0);
 aim(hero.x,hero.y-365);tryAttack();tick(9);
 check(!BillyFire.last.hit&&!hits,'miss must not count');
 for(let id of ['etherealDuel','etherealDuelB']){
   $(id).click();update(0);
   check(selected('etherealTools')[0]?.id===id,'selected training mode '+id);
   const units=Duel.targets();
   check(units.length===(id==='etherealDuel'?2:1),'invalid roster');
   const front=units[0],back=units[1];
   front.x=hero.x+210;front.y=hero.y;
   if(back){back.x=hero.x+360;back.y=hero.y}
   aim(hero.x+400,hero.y-54);
   const hp=front.hp;tryAttack();tick(9);
   check(front.hp===hp-1&&(!back||back.hp===30),'first target collision');
   if(back){
     front.x=hero.x-115;aim(back.x,back.y-56);tick(8);tryAttack();
     // Live combat resolves hits together at the end of a simulation slice.
     check(back.hp===30,'shot resolved outside simulation');tick(1);
     check(front.hp===hp-1&&back.hp===29,'must hit target behind vacated lane');
   }
   if(!back){
     // Keep shooting at the moving heavy even after the first impact.
     hero.held=true;
     // Keep the original fire budget. A confirmed block costs one
     // eight-frame shot, never credit a miss or a delayed trigger.
     // Cap compensation at two holds so an immortal target still fails.
     const maxExtra=2*Math.ceil(EtherImpact.guard.hold*60/8)*8;
     let enabled=0,extra=0;
     for(let i=0;i<550+maxExtra&&enabled<490+extra&&front.hp>0;i++){
       const locked=Duel.stunned, shots=hero.guns.shots,last=front.resolve.last;
       // Track the body in flight and make space after taking a hit.
       joy=Duel.result.life<12&&EtherMoves.dist(hero,front)<245?4:null;
       aim(front.x,front.y-(front.lift||0)-65);tick(1);
       const hit=front.resolve.last;
       if(hit!==last&&hit?.kind==='guard'){
         check(!hit.clash&&!hit.damage&&hero.guns.shots===shots+1,'invalid blocked shot');
         extra=Math.min(maxExtra,extra+8)
       }
       if(!locked)enabled++;
       else if(Duel.stunned)check(hero.guns.shots===shots,'shot during hit stun');
     }
     hero.held=false;joy=null;
     check(front.hp===0,'heavy did not die, hp='+front.hp);
     tick(175);check(Duel.targets().length===1&&Duel.targets()[0].hp===60,'heavy respawn');
   }
   $(id).click();update(0);
 }
 restart(true);for(let i=0;i<180;i++)update(.05);
 check(auto&&hero.act==='idle'&&mainFrame.weapon===1&&hits>0,'autoplay');
 restart(false);update(0);
 for(const id of ['manato','silver','billy']){
   key('KeyC',true);key('KeyC',false);
   currentHero(id);
   check(Parts.front.variant===id&&!BillyFire.last,'switch '+id);
   tryAttack();update(.03);if(isBilly())tick(9);check(isBilly()?hero.guns.shots===1:hero.act==='attack','attack '+id)
 }
 for(const id of ['silver','manato','billy']){
   $('members').querySelector('[data-hero="'+id+'"]').click();
   currentHero(id);
   check(Parts.front.variant===id,'direct selection '+id)
 }
 return {total,octants:poses.size,hands:hands.join(''),simulations:2};
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const p=await browser.newPage({offline:true,viewport:{width:1280,height:900}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const url=pathToFileURL(path.resolve(process.argv[2]||'manato/test.html')).href;
   await p.goto(url);
   assert.deepEqual(await p.evaluate(async()=>{await arenaReady;return [Parts.front.variant,weapon,hero.x,hero.y]}),['silver',0,605,341]);
   await p.goto(url+'?hero=billy');
   assert.deepEqual(await p.evaluate(()=>StudioMotion.sets),require('../../../assets/motions.json').sets);
   console.log(await p.evaluate(test));
   const pos=await p.evaluate(()=>{
     cursor=null;restart(false);update(0);
     const rect=game.getBoundingClientRect(),[l,t,z]=cam;
     return [rect.left+(foe[0]-l)*z*rect.width/game.width,rect.top+(foe[1]-t-56)*z*rect.height/game.height];
   });
   await p.mouse.move(...pos);await p.mouse.down();
   await p.evaluate(()=>{for(let i=0;i<30;i++)update(1/60)});
   await p.mouse.up();
   assert.deepEqual(await p.evaluate(()=>[hero.guns.shots,hits,hero.held]),[3,3,false]);
   assert.deepEqual(errors,[]);console.log('Pointer, firing, movement, pause, duel, respawn, demo and switching passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1})
