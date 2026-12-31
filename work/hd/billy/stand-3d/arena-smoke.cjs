const path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1344,height:940}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const url=pathToFileURL(path.resolve(process.argv[2]||'../../../../outputs/草间试剑-三兵器.html')).href;
  await page.goto(url+'?hero=billy');
  await page.evaluate(async()=>{await arenaReady;cancelAnimationFrame(loopId);update(0)});
  const projectArt=require('../../../../assets/pixels.json').edits.filter(e=>['billy','manato'].includes(e.hero));
  for(const id of ['b_front','m_front'])assert(projectArt.some(e=>e.id===id));
  const checkArt=async()=>{
    const parts=await page.evaluate(ids=>ids.map(id=>{
      const {w,h,p,v}=Parts[id];
      return {w,h,p,v:Array.from(v)};
    }),projectArt.map(e=>e.id));
    for(const [index,{w,h,p,v}] of parts.entries()){
      const edit=projectArt[index];
      assert.deepEqual([w,h],[edit.w,edit.h]);
      if(edit.p)assert.deepEqual(p,edit.p);
      for(const [i,c] of edit.pixels)assert.equal(v[i],c,edit.id+' pixel '+i);
    }
  };
  await checkArt();
  const times=await page.evaluate(()=>{
   const ms=[],frame=()=>({...playerPose(hero),t:clock});
   const p=frame();if(Hero.pose(p).bodyStyle!=='C06')throw Error('Expected 3D body');
   hero.held=true;
   for(let i=0;i<121;i++){
     const [l,t,z]=cam;cursor=[(hero.x-l+Math.cos(i*.1)*265)*z,(hero.y-t-54+Math.sin(i*.1)*265)*z];
     clock+=1/60;stepPlayer(1/60);
     const ts=performance.now();const q=Hero.raster({...frame(),grassMask:true});ms.push(performance.now()-ts);
     if(q.bodyStyle!=='C06'||!q.rgba.some(Boolean))throw Error('Missing frame '+i);
   }
   hero.held=false;
   const old=Parts.b_front.v[0];
   Parts.b_front.v[0]=0x00ff02;const face=Hero.raster({act:'idle',d:2,weapon:1});
   const ink=face.rgba.some((v,i,a)=>i%4===0&&v===0&&a[i+1]===255&&a[i+2]===2);Parts.b_front.v[0]=old;
   if(!ink)throw Error('Editor custom face did not apply');
   ms.sort((a,b)=>a-b);restart(false);update(0);return {median:ms[60],p95:ms[114]};
  });
  console.log(times);
  // Load the real old save format, then check that switching appearances
  // is reversible and never rewrites the stored pixels.
  const save=await page.evaluate(()=>{
    const edits=['b_gun','b_scarf','b_belt'].map(id=>({
      hero:'billy',id,w:Parts[id].w,h:Parts[id].h,pixels:[[0,0x00ff02]]
    }));
    const record=JSON.stringify({format:'Project-PixelZ/Pixels',version:1,edits});
    localStorage.setItem('project-pixelz.sprites.v1',record);
    return record;
  });
  const checkRig=async expected=>{
    const summary=await page.evaluate(async()=>{
      await arenaReady;
      const frames=['idle','run','attack'].flatMap(act=>Array.from({length:8},(_,d)=>{
        const f=Hero.raster({act,d,weapon:1,t:.22,u:.25});
        if(!f.rgba.some(Boolean))throw Error('Empty '+act);
        return f.bodyStyle;
      }));
      return {frames,save:localStorage.getItem('project-pixelz.sprites.v1'),ink:Parts.b_gun.v[0]};
    });
    assert.equal(summary.ink,0x00ff02);assert.equal(summary.save,save);
    assert(summary.frames.every(v=>v===expected));
  };
  await page.reload();await checkRig('C06');await checkArt();
  const gun=page.locator('#weapons button.on');
  assert.match(await gun.innerText(),/3D/);
  const snapshot=()=>page.evaluate(()=>Array.from({length:8},(_,d)=>{
    const p=Hero.raster({act:'attack',weapon:1,d,t:.16,frame:3});
    return {tips:p.blades.map(g=>g.tip),pixels:p.rgba.reduce((n,c)=>Math.imul(n^c,16777619)>>>0,2166136261)};
  }));
  const model=await snapshot();
  await page.screenshot({path:'arena-C06.png'});
  await gun.click();await checkRig('pixel');assert.match(await gun.innerText(),/像素/);
  const painted=await snapshot();
  assert.deepEqual(model.map(f=>f.tips),painted.map(f=>f.tips));
  assert(painted.every((f,i)=>f.pixels!==model[i].pixels));
  await page.evaluate(()=>{
   // Check the actual atlas path. A marked jacket, cuff or barrel must
   // appear in battle and picking that texel must name the same part.
   const marked=new Set();
   for(const id of ['b_chest','b_oblique','b_profile','b_rear3','b_rear','b_glove','b_sleeve','b_grip','b_shin','b_scarf','b_gun']){
     const part=Parts[id],original=part.v;
     part.v=original.map(c=>c?0x02ff05:0);
     try{
       for(const d of [2,0,1,3,4,5,6,7]){
         const opts={act:'idle',weapon:1,d},q=Hero.raster(opts);
         const index=q.rgba.findIndex((v,i,a)=>i%4===0&&v===2&&a[i+1]===255&&a[i+2]===5);
         if(index<0)continue;
         const pickPart={index:index/4};
         Hero.raster({...opts,pickPart});
         if(pickPart.id!==id)throw Error('Picking mismatch for '+id);
         marked.add(id);break;
       }
       if(!marked.has(id))throw Error('Unreachable painted part: '+id);
     }finally{part.v=original}
   }
  });
  // Reopen the editor with a previously selected coat. The 3D mesh
  // cannot be repainted, so selection must fall back to the visible head.
  await page.click('#paintOpen');await checkRig('pixel');
  await page.click('#dirs [data-dir="2"]');
  await page.click('#list [data-part=b_chest]');
  await page.click('#arenaOpen');await checkRig('pixel');
  await gun.click();await checkRig('C06');assert.deepEqual(await snapshot(),model);
  await page.click('#paintOpen');await checkRig('C06');
  const partIds=()=>page.locator('#list [data-part]').evaluateAll(nodes=>nodes.map(n=>n.dataset.part).sort());
  assert.deepEqual(await partIds(),['b_front']);
  await page.click('#filter [data-list=all]');
  assert.deepEqual(await partIds(),['b_back','b_front','b_side','b_three','b_turn']);
  await page.click('#filter [data-list=pose]');
  await page.click('#motionOpen');await page.locator('#mScene').waitFor();await checkRig('C06');
  await page.screenshot({path:'arena-editor.png'});
  await page.click('#arenaOpen');await checkRig('C06');
  await gun.click();await checkRig('pixel');
  await page.click('#paintOpen');await page.click('#dirs [data-dir="2"]');
  await page.locator('#list [data-part=b_chest]').waitFor();
  await page.click('#motionOpen');await checkRig('pixel');
  await page.reload();await checkRig('C06');await checkArt();
  await page.click('#motionOpen');await page.locator('#mScene').waitFor();await checkRig('C06');
  // One navigation rail drives all views, even when the arena is paused.
  const checkView=async(view,hero)=>{
    assert.equal(await page.locator('#views [aria-current=page]').getAttribute('id'),view+'Open');
    assert.equal(await page.locator('#members [aria-pressed=true]').getAttribute('data-hero'),hero);
    assert.equal(await page.locator('#training').isVisible(),view==='arena');
    assert.equal(await page.evaluate(()=>Parts.front.variant),hero);
  };
  await checkView('motion','billy');
  await page.click('#fold');
  await page.click('#members [data-hero=manato]');await checkView('motion','manato');
  await page.click('#paintOpen');await checkView('paint','manato');
  await page.keyboard.press('c');await checkView('paint','silver');
  await page.click('#arenaOpen');await checkView('arena','silver');
  assert.equal(await page.locator('#fold').getAttribute('aria-expanded'),'false');
  await page.click('#fold');await page.click('#members [data-hero=billy]');
  await page.click('#paintOpen');await page.keyboard.press('Escape');
  await page.click('#motionOpen');await page.locator('#mScene').waitFor({state:'visible'});await checkRig('C06');
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{for(let j=0;j<5;j++)update(1/60)});
  for(const view of ['paint','motion']){
    await page.goto(url+'?hero=billy&view='+view+'#'+view);
    await page.locator(view==='paint'?'#board':'#mScene').waitFor();
    await checkView(view,'billy');
    assert.equal(await page.evaluate(()=>Hero.pose({act:'idle',weapon:1,d:2}).bodyStyle),'C06');
    await checkArt();
  }
  assert.deepEqual(errors,[]);console.log('Default 3D body, optional pixel outfit, saved faces and studio navigation passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
