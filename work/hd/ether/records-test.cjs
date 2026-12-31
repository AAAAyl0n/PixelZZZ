'use strict';
// node work/hd/ether/records-test.cjs [dist/index.html]
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

function arenaState(){
  const r=Duel.result;
  return {
    clock,simulation:r.simulation,wave:r.wave,life:r.life,form:Rival.form,
    player:[hero.x,hero.y,hero.act,hero.resolve.stun],
    enemies:r.units.map(v=>[v.form,v.kind,v.hp,v.x,v.y,v.act,v.state,v.time,v.phase,v.resolve.stun,v.jade])
  }
}

// Inspect the canvas itself. Text changes in the sidebar or a moving time
// indicator alone must not count as an animated preview.
function frameHash(canvas){
  const {width:w,height:h}=canvas;
  if(!w||!h)throw Error('Empty preview');
  const ctx=canvas.getContext('2d');
  const px=new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer);
  let hash=0,changed=0;
  for(let i=0;i<px.length;i+=3){
    if(px[i]!==px[0])changed++;
    hash=(Math.imul(hash,31)+px[i])|0
  }
  if(changed<32)throw Error('Blank preview');
  return hash
}

async function check(page){
  const expectVisible=sel=>page.locator(sel).first().waitFor({state:'visible'});
  const click=sel=>page.locator(sel+':visible').first().click();
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const canvas=page.locator('#recordCanvas'),time=page.locator('#recordTime');
  const hash=()=>canvas.evaluate(frameHash);
  async function open(){
    await click('#recordsOpen');
    await expectVisible('#enemyRecords');
    await expectVisible('#recordCanvas');
    await expectVisible('#recordTime');
    await settle()
  }
  async function options(kind,expected){
    const attr='data-record-'+kind;
    const got=await page.locator('['+attr+']:visible').evaluateAll((xs,k)=>xs.map(x=>x.getAttribute(k)),attr);
    assert.deepEqual(got.sort(),[...expected].sort(),kind+' choices')
  }
  const select=(kind,id)=>click('[data-record-'+kind+'="'+id+'"]');
  async function seek(fraction){
    await time.evaluate((el,f)=>{
      const lo=Number(el.min||0),hi=Number(el.max||100);
      if(!(hi>lo))throw Error('Invalid preview time limits');
      el.value=String(lo+(hi-lo)*f);
      el.dispatchEvent(new Event('input',{bubbles:true}));
      el.dispatchEvent(new Event('change',{bubbles:true}))
    },fraction);
    await settle();
    return hash()
  }
  async function playing(){
    await settle();
    const before=await time.inputValue(),first=await hash();
    await page.evaluate(()=>new Promise(resolve=>{
      let frames=0;
      function next(){if(++frames>=10)resolve();else requestAnimationFrame(next)}
      requestAnimationFrame(next)
    }));
    const moved=before!==await time.inputValue();
    if(moved)assert.notEqual(await hash(),first,'Time advanced but pixels did not');
    return moved
  }

  // Keep the real RAF loop alive. The preview must neither restart nor tick
  // the two opponents in the background.
  await page.evaluate(async()=>{await arenaReady});
  const initial=await page.evaluate(arenaState);
  assert.equal(initial.simulation,'a');
  assert.equal(initial.enemies.length,2);
  await open();
  const frozen=await page.evaluate(arenaState);
  assert.equal(frozen.simulation,'a');
  assert.equal(frozen.enemies.length,2);
  const basic=['jab','chase','sweep','slam'];
  const forms={normal:basic,jade:['pulse',...basic],ram:['ram',...basic],gravity:['gravity',...basic],
    heavy:['hammer','cleave','leap','backhand','stride']};
  await options('form',Object.keys(forms));
  const variants={hammer:['plain','spike','wave'],leap:['plain','wave']};
  const specials={ram:['普通以骸变体-2','破阵冲撞','方向锁定','冲撞'],gravity:['普通以骸变体-3','引力重砸','吸引','命中判定']};
  const animations=[];
  const icons=new Set();
  for(const [form,moves] of Object.entries(forms)){
    await select('form',form);
    await options('move',moves);
    const icon=await page.locator('[data-record-form="'+form+'"] canvas').evaluate(frameHash);
    assert(!icons.has(icon),form+' thumbnail duplicates an existing creature');
    icons.add(icon);
    if(form==='jade'){
      assert.equal(await page.locator('#recordMove').innerText(),'定向爆破');
      assert.match(await page.locator('#recordValues').innerText(),/格挡 4 次/);
      assert.match(await page.locator('#recordTell').innerText(),/安比 4 刀、真斗 3 刀或比利 5 发子弹/);
      await click('#recordPhases [data-phase="命中判定"]');
      assert.equal(await page.locator('#recordPhase').innerText(),'爆破');
      const edges=await hash();
      await click('#recordRange');
      assert.notEqual(await hash(),edges,'Pulse guide did not toggle');
      assert.notEqual(await seek(.41),await seek(.53),'Pulse must travel with guides hidden');
      await click('#recordRange')
    }
    if(specials[form]){
      const [title,name,windup,active]=specials[form];
      assert.equal(await page.locator('#recordTitle').innerText(),title);
      assert.equal(await page.locator('#recordMove').innerText(),name);
      const values=await page.locator('#recordValues').innerText();
      assert.match(values,form==='ram'?/360\D+55/:/260\D+112/);
      await click('#recordPhases [data-phase="前摇"]');
      assert.equal(await page.locator('#recordPhase').innerText(),windup);
      const guide=await hash();
      await click('#recordRange');
      assert.notEqual(await hash(),guide,form+' guide did not toggle');
      const angles=new Set();
      for(let d=0;d<8;d++){
        angles.add(await hash());
        await click('#recordTurn')
      }
      assert.equal(angles.size,8,form+' direction previews');
      await click('#recordPhases [data-phase="命中判定"]');
      assert.equal(await page.locator('#recordPhase').innerText(),active);
      const hit=await hash();
      await click('#recordRange');
      assert.notEqual(await hash(),hit,form+' contact marker missing');
      await click('#recordPhases [data-phase="收招"]');
      assert.equal(await page.locator('#recordPhase').innerText(),'收招')
    }
    for(const move of moves){
      await select('move',move);
      if(variants[move])await options('variant',variants[move]);
      const snapshots=new Set();
      for(const variant of variants[move]||[null]){
        if(variant)await select('variant',variant);
        const name=[form,move,variant].filter(Boolean).join('/');
        const start=await seek(.15),windup=await seek(.44),end=await seek(.69);
        assert.notEqual(start,end,name+' static canvas');
        const key=[windup,end].join('/');
        assert(!snapshots.has(key),name+' did not change the preview');
        snapshots.add(key);
        animations.push(name)
      }
    }
  }
  // Accommodate either autoplay or paused-by-default. Check both directions
  // and leave playback stopped before testing the controls.
  await select('move','cleave');
  await seek(.2);
  const wasPlaying=await playing();
  await click('#recordPlay');
  assert.equal(await playing(),!wasPlaying,'Playback did not toggle');
  if(!wasPlaying){
    await click('#recordPlay');
    assert(!await playing(),'Pause did not stop the timeline')
  }
  const base=await seek(.34);
  await click('#recordTurn');
  await settle();
  assert.notEqual(await hash(),base,'Turning did not update the preview');
  const range=page.locator('#recordRange');
  const rangeControl=await range.isVisible()?range:page.locator('label[for=recordRange],label:has(#recordRange)').first();
  const rangeState=()=>range.evaluate(el=>el.matches('input')?el.checked:el.getAttribute('aria-pressed'));
  const before=await rangeState(),old=await hash();
  await rangeControl.click();
  await settle();
  if(before!==null)assert.notEqual(await rangeState(),before,'Range did not toggle');
  else assert.notEqual(await hash(),old,'Range toggle had no visible effect');
  await rangeControl.click();
  if(before!==null)assert.equal(await rangeState(),before,'Range did not restore');

  const widths=[];
  for(const [width,height] of [[320,640],[390,844],[844,390],[768,1024]]){
    await page.setViewportSize({width,height});
    await settle();
    for(const form of Object.keys(forms)){
      await select('form',form);
      await select('move',form==='heavy'?'leap':forms[form][0]);
      await settle();
      await expectVisible('#recordCanvas');
      const w=await page.evaluate(()=>({
        viewport:document.documentElement.clientWidth,
        content:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),
        panel:document.querySelector('#enemyRecords').scrollWidth-document.querySelector('#enemyRecords').clientWidth,
        roster:[...document.querySelectorAll('[data-record-form]')].every(b=>b.scrollWidth<=b.clientWidth+1)
      }));
      assert(w.content<=w.viewport+1,form+' overflow '+JSON.stringify(w));
      assert(w.panel<=1,form+' panel overflow '+JSON.stringify(w));
      assert(w.roster,'Roster overflow '+JSON.stringify(w));
      widths.push([form,width,w.content])
    }
  }
  await page.setViewportSize({width:1380,height:940});
  await settle();
  assert.deepEqual(await page.evaluate(arenaState),frozen,'Battle changed while browsing');
  await click('#arenaOpen');
  await page.locator('#enemyRecords').waitFor({state:'hidden'});
  await page.waitForFunction(t=>clock>t,frozen.clock);
  assert.equal((await page.evaluate(arenaState)).simulation,'a');

  // Editors can be mounted as separate layers. Check the destination canvas
  // rather than requiring the underlying arena or editor to be unmounted.
  for(const [button,target] of [['#paintOpen','#board'],['#motionOpen','#mScene']]){
    await open();
    await click(button);
    await expectVisible(target);
    await open();
    await select('form','normal');
    await select('move','jab');
    await seek(.42);
    await click('#arenaOpen');
    await page.locator('#enemyRecords').waitFor({state:'hidden'})
  }
  // Reopen the direct link from a fresh document. A replay must not count
  // as a combat attempt or overwrite the original shared attack counters.
  await page.evaluate(()=>{
    EnemyRecords.count('jadeBurst/plain','start');
    EnemyRecords.count('jadeBurst/plain','hit');
    EnemyRecords.count('ram/plain','start');
    EnemyRecords.count('ram/plain','perfect');
    EnemyRecords.count('gravity/plain','start');
    EnemyRecords.count('gravity/plain','cut')
  });
  await open();
  await page.goto(page.url().split('#')[0]+'&check=jade#records/jade');
  await expectVisible('#recordCanvas');
  assert.equal(await page.locator('#recordTitle').innerText(),'普通以骸变体-1');
  assert.equal(await page.locator('#recordMove').innerText(),'定向爆破');
  await seek(.45);
  assert.deepEqual(await page.locator('[data-record-move=pulse] span').allTextContents(),['定向爆破','1','0','1','0','0']);
  await click('#recordBack');
  assert.equal(await page.evaluate(()=>location.hash),'');
  await page.goto(page.url()+'#records/jade');
  await expectVisible('#recordCanvas');
  assert.equal(await page.locator('#recordMove').innerText(),'定向爆破');
  await click('#recordBack');
  for(const [hero,name,limit] of [['manato','真斗',3],['billy','比利',5],['silver','安比',4]]){
    const url=new URL(page.url());
    url.searchParams.set('hero',hero);url.hash='records/jade';
    await page.goto(url.href);
    await expectVisible('#recordCanvas');
    const values=await page.locator('#recordValues').innerText();
    assert(values.includes('触发 · '+name)&&values.includes('格挡 '+limit+' 次'),hero+' trigger '+values);
    assert(values.includes('300 / 180°'),hero+' half-circle '+values);
    assert.notEqual(await seek(.14),await seek(.48),hero+' preview');
    assert.deepEqual(await page.locator('[data-record-move=pulse] span').allTextContents(),['定向爆破','1','0','1','0','0'])
  }
  // Enter C from the arena and from a direct link. Hash navigation between
  // variants must keep both the current fight and their separate logs intact.
  await click('#recordBack');
  await click('#etherealDuelC');
  assert.equal((await page.evaluate(arenaState)).simulation,'c');
  assert.equal(await page.locator('#sessionName').innerText(),'石柱试炼');
  const link=new URL(page.url());link.searchParams.set('duel','c');link.hash='records';
  await page.goto(link.href);
  await expectVisible('#recordCanvas');
  assert.equal(await page.locator('#recordMove').innerText(),'破阵冲撞');
  const quarry=await page.evaluate(arenaState);
  assert.equal(quarry.simulation,'c');
  for(const form of ['gravity','ram']){
    const [title,name]=specials[form];
    link.hash='records/'+form;
    await page.goto(link.href);
    await page.waitForFunction(id=>document.querySelector('#recordTitle').textContent===id,title);
    assert.equal(await page.locator('#recordMove').innerText(),name);
    await seek(.43);
    assert.deepEqual(await page.locator('[data-record-move='+form+'] span').allTextContents(),
      form==='ram'?[name,'1','0','0','0','1']:[name,'1','1','0','0','0']);
    assert.deepEqual(await page.evaluate(arenaState),quarry,'C changed during '+form+' preview')
  }
  await click('#recordBack');
  assert.equal(await page.evaluate(()=>location.hash),'');
  assert.equal((await page.evaluate(arenaState)).simulation,'c');
  return {animations,widths,pausedAt:frozen.clock,editors:['paint','motion'],routes:['jade','gravity','ram']}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1380,height:940}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?duel=a');
    const report=await check(page);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(report,null,2))
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
