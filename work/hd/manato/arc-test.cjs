'use strict';
// node work/hd/manato/arc-test.cjs [dist/index.html]
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');

async function trials(){
 await arenaReady;cancelAnimationFrame(loopId);
 Wardrobe.select('manato');Duel.debug.visible=false;
 const check=(ok,...label)=>{if(!ok)throw Error(label.join(' '))};
 const step=dt=>{clock+=dt;stepPlayer(dt)};
 const surface=document.createElement('canvas');
 surface.width=surface.height=400;
 const c=surface.getContext('2d',{willReadFrequently:true});
 let cases=0,overlays=0;
 for(const [m,s] of Hero.stages[2].entries())for(const [i,[h,,shape,range]] of s.contacts.entries()){
   check(range===[135,133,137,137,140][m+i],'unexpected reach',m,i);
   for(const heavy of [false,true])for(let d=0;d<8;d++){
     const radius=range+(heavy?11:0),width=(shape===3?61:49)+(heavy?6:0);
     const side=f=>width+.06*f;
     const edge=l=>Math.sqrt(radius*radius-l*l);
     // Probe the front, both curved shoulders, the flanks and the old corners.
     const label=[s.kind,i,d,heavy].join('/');
     function swing(f,l,expected){
       const v=Duel.debug.force(heavy?'hammer':'slam',(d+4)%8,300);
       v.resolve.stop=3;launch(d,m);
       const at=StudioMotion.project(StudioMotion.strikeConfig(s,hero),h);
       step((at-2)/60);
       const advance=Hero.driveAt(s,h)-Hero.driveAt(s,hero.frame);
       const p=EtherMoves.point(hero,d*Math.PI/4,advance+f);
       Object.assign(v,EtherMoves.point(p,(d+2)*Math.PI/4,l));
       step(1.9/60);
       check(!hero.mask&&v.hp===v.maxHp,'early damage',label);
       step(1/30);
       const cut=hero.lastCut;
       check(cut.i===i&&cut.targets[0].hit===expected&&v.maxHp-v.hp===(expected?4:0),
         'contact mismatch',label,f,l);
       cases++
     }
     for(const sign of [-1,1]){
       for(const l of [0,48,-48])swing(edge(l)+sign*.5,l,sign<0);
       swing(88,side(88)+sign*.5,sign<0);
       swing(radius-8,sign*(side(radius-8)-1),false)
     }
     // Sample the rendered T overlay independently of the collision helper.
     // Centre the canvas on the contact snapshot even if the feet have moved.
     const cut=hero.lastCut;
     c.resetTransform();c.clearRect(0,0,400,400);c.translate(200-cut.x,200-cut.y);
     EtherRanges.sword(c,playerPose(hero));
     for(const l of [0,36,-36])for(const sign of [-1,1]){
       const f=edge(l)+sign*5;
       const alpha=c.getImageData(200+f*vx(d)-l*vy(d),200+.78*(f*vy(d)+l*vx(d)),1,1).data[3];
       check((alpha>0)===(sign<0),'overlay mismatch',label,l,sign)
     }
     overlays++
   }
 }
 return {cases,overlays}
}

(async()=>{
 const file=path.resolve(process.argv[2]||path.join(__dirname,'../../../dist/index.html'));
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const page=await browser.newPage({offline:true});
   await page.goto(pathToFileURL(file).href+'?hero=manato&etherDebug=1');
   await page.keyboard.press('t');
   console.log('Manato',await page.evaluate(trials))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
