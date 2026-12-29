const path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const assert=require('node:assert/strict');
process.chdir(__dirname);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1344,height:940}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'../../../../outputs/草间试剑-三兵器.html')).href);
  await page.evaluate(async()=>{await arenaReady;cancelAnimationFrame(loopId);update(0)});
  const times=await page.evaluate(()=>{
   const ms=[],frame=()=>({...playerPose(hero),t:clock});
   const p=frame();if(!Hero.pose(p).stamp)throw Error('No C render');
   hero.held=true;
   for(let i=0;i<121;i++){
     const [l,t,z]=cam;cursor=[(hero.x-l+Math.cos(i*.1)*265)*z,(hero.y-t-54+Math.sin(i*.1)*265)*z];
     clock+=1/60;stepPlayer(1/60);
     const ts=performance.now();const q=Hero.raster({...frame(),grassMask:true});ms.push(performance.now()-ts);
     if(!q.stamp||!q.rgba.some(Boolean))throw Error('Missing frame '+i);
   }
   hero.held=false;
   const old=Parts.b_front.v[0];
   Parts.b_front.v[0]=0x00ff02;const face=Hero.raster({act:'idle',d:2,weapon:1});
   const ink=face.rgba.some((v,i,a)=>i%4===0&&v===0&&a[i+1]===255&&a[i+2]===2);Parts.b_front.v[0]=old;
   if(!ink)throw Error('Editor custom face did not apply');
   const gun=Parts.b_gun.v[0];Parts.b_gun.v[0]=0x00ff02;
   const current=Hero.raster({act:'idle',d:2,weapon:1});Parts.b_gun.v[0]=gun;
   if(!current.stamp||!current.rgba.some(Boolean))throw Error('Body edit changed rig');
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
        return !!f.stamp;
      }));
      return {frames,save:localStorage.getItem('project-pixelz.sprites.v1'),ink:Parts.b_gun.v[0]};
    });
    assert.equal(summary.ink,0x00ff02);assert.equal(summary.save,save);
    assert(summary.frames.every(v=>v===expected));
  };
  await page.reload();await checkRig(true);
  const gun=page.locator('#weapons button.on');
  assert.match(await gun.innerText(),/C06/);
  await page.screenshot({path:'arena-C06.png'});
  await gun.click();await checkRig(false);assert.match(await gun.innerText(),/手绘/);
  await gun.click();await checkRig(true);
  await gun.click();await page.reload();await checkRig(true);
  await page.click('#paintOpen');await page.waitForTimeout(150);
  await checkRig(false);
  const b=page.getByText('骨骼动画',{exact:true});await b.first().click();await page.waitForTimeout(230);await checkRig(true);
  await page.screenshot({path:'arena-editor.png'});await page.keyboard.press('Escape');
  await page.evaluate(()=>{for(let j=0;j<5;j++)update(1/60)});
  assert.deepEqual(errors,[]);console.log('C preview, custom art, editor smoke passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
