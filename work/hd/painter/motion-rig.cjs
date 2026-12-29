// Mount the workshop on the current arena rig, after all character patches.
// The original editor runtime supplies its 14 channels and key interpolation.
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
module.exports=function addMotion(html){
 function patch(key,replace){
   if(html.split(key).length!==2)throw Error('Motion hook mismatch: '+key);
   html=html.replace(key,()=>replace);
 }
 // Resolve native data per hero, including shared move names. All consumers
 // (anticipation, release, tail and weapon guides) sample the same keys.
 html=html.replaceAll('book[mode]',"studioRows(mode)")
  .replaceAll('step(book[seq.kind],','step(studioRows(seq.kind),')
  .replaceAll('step(book.cut,',"step(studioRows('cut'),")
  .replaceAll('step(book.riposte,',"step(studioRows('riposte'),");
 patch('heavySample(heavyBook.vault,f)',"heavySample(studioRows('vault'),f)");
 patch('heavySample(heavyCuts[move],f)',"heavySample(studioRows(stages[2][move].kind,'steel'),f)");
 patch('heavySample(vaultKeys,f)',"heavySample(studioRows('vault','steel'),f)");
 patch('heavySample(counterKeys,f)',"heavySample(studioRows('cleave','counter'),f)");
 patch('heavySample(vault?vaultSteps:heavySteps[mode],f)',"heavySample(studioRows(mode,'steps'),f)");
 patch('const step=(rows,u)=>{','const step=(rows,u)=>{if(rows.motion)return StudioMotion.read(rows,u,step);');
 patch('function heavySample(keys,f){','function heavySample(keys,f){if(keys.motion)return StudioMotion.read(keys,f,heavySample);');
 patch('const Hero=(()=>{',read('../author/runtime.js')+'\n'+read('motion-runtime.js')+`
const Hero=(()=>{
 function sourceKeys(kind,lane='source'){
   if(lane==='source')return book[kind];
   if(!isManato())return;
   if(lane==='counter'&&kind==='cleave')return counterKeys;
   if(lane==='steps')return kind==='vault'?vaultSteps:heavySteps[kind];
   if(lane==='steel')return kind==='vault'?vaultKeys:heavyCuts[heavyStages.findIndex(s=>s.kind===kind)];
 }
 function studioRows(kind,lane='source'){
   return StudioMotion.rows(kind,lane,sourceKeys(kind,lane));
 }
 function sourceValue(keys,t){
   const rows=StudioMotion.compile(keys);
   return (isManato()?heavySample:step)(rows,t).slice(1);
 }
 function sourceJoints(keys,t){
   const rows=StudioMotion.compile(keys).motion.joints;
   return StudioMotion.wrapHeadings((isManato()?heavySample:step)(rows,t).slice(1));
 }`);
 patch('else if(a.e===2)t=0;', 'else if(a.e===2)t=0;else if(a.e===3)t=this.bezier(a.c,t);');
 patch('return a.v.map((v,i)=>v+(b.v[i]-v)*t)', 'return a.v.map((v,i)=>this.blendChannel(i,v,b.v[i],t))');
 patch("const attack=act==='attack'&&f>0&&f<seq.frames,run=act==='run',baseD=d;",`
 const motionEdit=!rawRelease&&StudioMotion.lookup(act,weapon,mode);
 const corr=motionEdit?StudioMotion.offset(motionEdit,act,d,f,seq.frames,u,t,sprint,weapon):StudioMotion.blank;
 const attack=act==='attack'&&f>0&&f<seq.frames&&!StudioMotion.lane(motionEdit,'plain'),run=act==='run',baseD=d;`);
 patch(' let v=view(torso),hv=',` if(motionEdit&&!manato){x+=corr[10];y+=corr[11]}
 let v=view(torso),hv=`);
 patch(' const roots=[[4,-1]',` if(motionEdit){
   neck[0]+=corr[12];neck[1]+=corr[13];
   chest[0]+=corr[12]*.52;chest[1]+=corr[13]*.52;
   if(silver&&run){neck[1]+=corr[11];chest[1]+=corr[11]}
 }
 const roots=[[4,-1]`);
 patch(' // The grip is solved after entry',` if(motionEdit&&!manato){
   StudioMotion.wrists(pair,corr,0);
   if(dock?.equipped&&dock.steel&&dock.steel!==pair[0])StudioMotion.hand(dock.steel,corr,0);
 }
 // The grip is solved after entry`);
 // His airborne wrists are positioned relative to the animated chest.
 // Translate those three joints only after solving the grip, so dragging
 // the pelvis once cannot translate the sword twice.
 patch('   manatoFrame({put,bone,pair,',`   if(motionEdit){
     StudioMotion.wrists(pair,corr,two);
     const crown=bones.find(b=>b[2]==='head')[1];
     for(const p of [hip,chest,neck,crown]){
       p[0]+=corr[10];p[1]+=corr[11];
     }
   }
   manatoFrame({corr,put,bone,pair,`);
 patch('function manatoFrame({put,bone,pair,','function manatoFrame({corr,put,bone,pair,');
 patch("   segment(far?3.26:5.8,j?'plate':'deltoid',",`   if(corr){elbow[0]+=corr[j*5+3];elbow[1]+=corr[j*5+4]}
   segment(far?3.26:5.8,j?'plate':'deltoid',`);
 patch("   bone(chest,from,'shoulder'+index);",`   if(motionEdit){joint[0]+=corr[index*5-2];joint[1]+=corr[index*5-1]}
   bone(chest,from,'shoulder'+index);`);
 patch("     bone(chest,sh,'shoulder'+n);",`     if(motionEdit){joint[0]+=corr[j*5+3];joint[1]+=corr[j*5+4]}
     bone(chest,sh,'shoulder'+n);`);
 patch("   const seHold=attackWeight",`   const customGrip=motionEdit&&corr.slice(j*5,j*5+5).some(v=>Math.abs(v)>.001)||!!corr[14+j*2]||!!corr[15+j*2];
   if(customGrip)special='';
   const seHold=!customGrip&&attackWeight`);
 patch("const relaxed=!silverSword&&nearSide", "const relaxed=!customGrip&&!silverSword&&nearSide");
 // On the original sabre's profile the baked silhouette overrides three
 // channels. Preserve its baseline but let edits reach those poses too.
 patch('if(stride>0){let shift=stride',`if((windup||slam)&&StudioMotion.lane(motionEdit,'source')){
     const ref=step(book[mode],f);
     y+=q-ref[1];lean+=row[2]-ref[2];nod+=row[3]-ref[3];
   }
   if(stride>0){let shift=stride`);
 patch('if(dirkRun){\n   neck[0]',`if((windup||slam)&&StudioMotion.lane(motionEdit,'source')){
   const ref=step(book[mode],f);
   neck[0]+=dx*(lean-(slam||f>25?1:0));
   neck[1]+=nod-1+(slam?q-ref[1]:0);
 }
 if(dirkRun){
   neck[0]`);
 patch('return {manatoRate,updateBrush,',`return {sourceKeys,sourceValue,sourceJoints,invalidatePose(){
   StudioMotion.rowsCache=new WeakMap();
   StudioMotion.depthCache=new WeakMap();
   StudioMotion.originals=new WeakMap();
   if(typeof greatswordTrack!=='undefined')greatswordTrack.clear();
   if(typeof releasePoses!=='undefined')releasePoses.clear();
 },manatoRate,updateBrush,`);
 require('./weapon-render.cjs')(patch,read);
 require('./weapon-fx.cjs')(patch);
 require('./motion-clock.cjs')(patch,read);
 return html;
};
